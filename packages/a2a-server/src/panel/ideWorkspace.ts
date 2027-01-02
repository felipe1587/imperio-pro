/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * IDE view backend for the unified panel: file explorer, editor with
 * diff preview, and project-script execution — all confined to the
 * workspace. No arbitrary shell from the web: only scripts declared
 * in the workspace package.json can run, with timeout and capped
 * output. Secret files (.env, keys, credentials) are never listed,
 * read or written through the panel.
 */

import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

export class IdeError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'IdeError';
  }
}

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'coverage',
  '.next',
  '.turbo',
  '.cache',
]);
const SECRET_BASENAME =
  /^(\.env(\..*)?|.*\.env|\.npmrc|\.netrc|\.envrc|.*\.(pem|key|p12|pfx|keystore)|credentials.*|.*secret.*|id_rsa.*|id_ed25519.*)$/i;
const SECRET_DIRS = new Set(['.ssh', '.aws', '.docker', '.gnupg']);
const MAX_ENTRIES = 500;
const MAX_READ_BYTES = 256 * 1024;
const MAX_WRITE_BYTES = 512 * 1024;
const MAX_OUTPUT_BYTES = 64 * 1024;
const MAX_DIFF_LINES = 2000;

export interface IdeEntry {
  name: string;
  path: string;
  kind: 'dir' | 'file';
  size?: number;
}

function isSecretName(name: string): boolean {
  return SECRET_BASENAME.test(name);
}

/** Resolve a workspace-relative path, rejecting escapes and secrets. */
export function resolveIdePath(root: string, rel: string): string {
  if (typeof rel !== 'string' || rel.length > 1024) {
    throw new IdeError('Caminho inválido.', 400);
  }
  const normalized = rel.replace(/\\/g, '/').replace(/^\/+/, '');
  const segments = normalized.split('/').filter((s) => s && s !== '.');
  if (segments.some((s) => s === '..')) {
    throw new IdeError('Caminho fora do workspace.', 400);
  }
  if (
    segments.some(
      (s) => isSecretName(s) || IGNORED_DIRS.has(s) || SECRET_DIRS.has(s),
    )
  ) {
    throw new IdeError('Arquivo protegido não é acessível pelo painel.', 403);
  }
  const abs = path.resolve(root, ...segments);
  const rootAbs = path.resolve(root);
  if (abs !== rootAbs && !abs.startsWith(rootAbs + path.sep)) {
    throw new IdeError('Caminho fora do workspace.', 400);
  }
  // Symlink escape: the real target (or, for a new file, its nearest
  // existing ancestor) must stay inside the real root.
  {
    let probe = abs;
    while (!fs.existsSync(probe) && probe !== rootAbs) {
      probe = path.dirname(probe);
    }
    const real = fs.realpathSync(probe);
    const realRoot = fs.realpathSync(rootAbs);
    if (real !== realRoot && !real.startsWith(realRoot + path.sep)) {
      throw new IdeError('Caminho fora do workspace.', 400);
    }
  }
  return abs;
}

function toRel(root: string, abs: string): string {
  return path.relative(path.resolve(root), abs).split(path.sep).join('/');
}

export function listIdeTree(
  root: string,
  dir = '',
): { dir: string; entries: IdeEntry[]; truncated: boolean } {
  const abs = resolveIdePath(root, dir);
  let stat: fs.Stats;
  try {
    stat = fs.statSync(abs);
  } catch {
    throw new IdeError('Pasta não encontrada.', 404);
  }
  if (!stat.isDirectory()) throw new IdeError('Não é uma pasta.', 400);
  const entries: IdeEntry[] = [];
  let truncated = false;
  for (const name of fs.readdirSync(abs).sort()) {
    if (IGNORED_DIRS.has(name) || isSecretName(name)) continue;
    const child = path.join(abs, name);
    let childStat: fs.Stats;
    try {
      childStat = fs.lstatSync(child);
    } catch {
      continue;
    }
    if (childStat.isSymbolicLink()) continue;
    if (entries.length >= MAX_ENTRIES) {
      truncated = true;
      break;
    }
    entries.push({
      name,
      path: toRel(root, child),
      kind: childStat.isDirectory() ? 'dir' : 'file',
      ...(childStat.isFile() ? { size: childStat.size } : {}),
    });
  }
  entries.sort((a, b) =>
    a.kind === b.kind
      ? a.name.localeCompare(b.name)
      : a.kind === 'dir'
        ? -1
        : 1,
  );
  return { dir: toRel(root, abs), entries, truncated };
}

export function hashContent(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

export function readIdeFile(
  root: string,
  rel: string,
): { path: string; content: string; hash: string; lines: number } {
  const abs = resolveIdePath(root, rel);
  // Open once and check + read through the same fd: no stat-by-path
  // then read-by-path window for the file to be swapped in between.
  let fd: number;
  try {
    fd = fs.openSync(abs, 'r');
  } catch {
    throw new IdeError('Arquivo não encontrado.', 404);
  }
  let buffer: Buffer;
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile()) throw new IdeError('Não é um arquivo.', 400);
    if (stat.size > MAX_READ_BYTES) {
      throw new IdeError(
        `Arquivo grande demais para o editor do painel (máx. ${MAX_READ_BYTES / 1024} KB).`,
        413,
      );
    }
    buffer = fs.readFileSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  if (buffer.includes(0)) {
    throw new IdeError('Arquivo binário não abre no editor.', 415);
  }
  const content = buffer.toString('utf8');
  return {
    path: toRel(root, abs),
    content,
    hash: hashContent(content),
    lines: content.split('\n').length,
  };
}

/**
 * Save with optimistic concurrency: the caller sends the hash it
 * read; if the file changed underneath (agent editing at the same
 * time), the save is refused with 409 instead of clobbering.
 */
export function writeIdeFile(
  root: string,
  rel: string,
  content: string,
  expectedHash: string,
): { path: string; hash: string } {
  if (
    typeof content !== 'string' ||
    Buffer.byteLength(content) > MAX_WRITE_BYTES
  ) {
    throw new IdeError('Conteúdo grande demais para salvar pelo painel.', 413);
  }
  const abs = resolveIdePath(root, rel);
  let current = '';
  let mode: number | undefined;
  try {
    // Same fd for the check and the read (no path swap in between).
    const fd = fs.openSync(abs, 'r');
    try {
      const stat = fs.fstatSync(fd);
      if (!stat.isFile()) throw new IdeError('Não é um arquivo.', 400);
      mode = stat.mode;
      current = fs.readFileSync(fd, 'utf8');
    } finally {
      fs.closeSync(fd);
    }
  } catch (error) {
    if (error instanceof IdeError) throw error;
    if (expectedHash) throw new IdeError('Arquivo não encontrado.', 404);
  }
  if (expectedHash && hashContent(current) !== expectedHash) {
    throw new IdeError(
      'O arquivo mudou desde que foi aberto (agente ou outra edição). Recarregue antes de salvar.',
      409,
    );
  }
  const tmp = `${abs}.imperio-tmp-${randomUUID()}`;
  try {
    fs.writeFileSync(tmp, content, { encoding: 'utf8', mode });
    fs.renameSync(tmp, abs);
  } finally {
    if (fs.existsSync(tmp)) fs.rmSync(tmp, { force: true });
  }
  return { path: toRel(root, abs), hash: hashContent(content) };
}

/** Small unified-style diff (LCS), capped for the panel preview. */
export function diffIdeContent(
  before: string,
  after: string,
): { lines: string[]; added: number; removed: number; truncated: boolean } {
  const a = before.split('\n');
  const b = after.split('\n');
  if (a.length > MAX_DIFF_LINES || b.length > MAX_DIFF_LINES) {
    return {
      lines: ['(diff grande demais para prévia no painel)'],
      added: 0,
      removed: 0,
      truncated: true,
    };
  }
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: string[] = [];
  let added = 0;
  let removed = 0;
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push(`  ${a[i]}`);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push(`- ${a[i]}`);
      removed++;
      i++;
    } else {
      out.push(`+ ${b[j]}`);
      added++;
      j++;
    }
  }
  while (i < a.length) {
    out.push(`- ${a[i++]}`);
    removed++;
  }
  while (j < b.length) {
    out.push(`+ ${b[j++]}`);
    added++;
  }
  // Keep only changed lines with 2 lines of context.
  const keep = new Set<number>();
  out.forEach((line, idx) => {
    if (line.startsWith('+') || line.startsWith('-')) {
      for (
        let k = Math.max(0, idx - 2);
        k <= Math.min(out.length - 1, idx + 2);
        k++
      ) {
        keep.add(k);
      }
    }
  });
  const lines: string[] = [];
  let skipped = false;
  out.forEach((line, idx) => {
    if (keep.has(idx)) {
      if (skipped) lines.push('  …');
      skipped = false;
      lines.push(line);
    } else {
      skipped = true;
    }
  });
  return {
    lines: lines.slice(0, 400),
    added,
    removed,
    truncated: lines.length > 400,
  };
}

/** Scripts the panel may run: only those declared in package.json. */
export function listIdeScripts(root: string): string[] {
  try {
    const parsed: unknown = JSON.parse(
      fs.readFileSync(path.join(path.resolve(root), 'package.json'), 'utf8'),
    );
    const scripts =
      parsed && typeof parsed === 'object' && 'scripts' in parsed
        ? parsed.scripts
        : undefined;
    return Object.keys(scripts && typeof scripts === 'object' ? scripts : {})
      .filter((name) => /^[A-Za-z0-9:_-]+$/.test(name))
      .sort();
  } catch {
    return [];
  }
}

export interface IdeRunResult {
  script: string;
  exitCode: number | null;
  timedOut: boolean;
  durationMs: number;
  output: string;
}

/**
 * Run one declared project script (tests, build, lint...). This is
 * the panel terminal: no free-form shell, no arguments from the web,
 * hard timeout, capped output, cwd pinned to the workspace.
 */
export function runIdeScript(
  root: string,
  script: string,
  timeoutMs = 120_000,
): Promise<IdeRunResult> {
  if (!listIdeScripts(root).includes(script)) {
    return Promise.reject(
      new IdeError(
        'Script não declarado no package.json do workspace. O terminal do painel só roda scripts do projeto.',
        400,
      ),
    );
  }
  const started = Date.now();
  const isWindows = process.platform === 'win32';
  // Windows: npm is npm.cmd, and Node refuses to spawn .cmd/.bat files
  // without a shell (EINVAL, CVE-2024-27980 fix), so go through cmd.exe
  // explicitly. The script name is already validated above against the
  // declared package.json scripts and a strict name pattern, so it can
  // never smuggle shell syntax into this command line.
  const command = isWindows ? (process.env['ComSpec'] ?? 'cmd.exe') : 'npm';
  const args = isWindows
    ? ['/d', '/s', '/c', `npm run --silent ${script}`]
    : ['run', '--silent', script];
  // Allowlist only: workspace scripts never inherit server secrets
  // (auth token, API keys). The Windows entries are the minimum cmd.exe
  // and npm.cmd need to start at all (SystemRoot/ComSpec/PATHEXT and
  // the per-user temp/profile locations).
  const env: Record<string, string> = {
    LANG: process.env['LANG'] ?? 'C.UTF-8',
    CI: '1',
    NO_COLOR: '1',
    FORCE_COLOR: '0',
  };
  for (const key of [
    'PATH',
    'HOME',
    'TMPDIR',
    'SystemRoot',
    'ComSpec',
    'PATHEXT',
    'APPDATA',
    'LOCALAPPDATA',
    'TEMP',
    'TMP',
    'USERPROFILE',
    'ProgramFiles',
    'ProgramData',
  ]) {
    const value = process.env[key];
    if (value) {
      env[key] = value;
    }
  }
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: path.resolve(root),
      shell: false,
      env,
      detached: !isWindows,
    });
    let output = '';
    let timedOut = false;
    const append = (chunk: Buffer) => {
      output += chunk.toString('utf8');
      if (output.length > MAX_OUTPUT_BYTES) {
        output = output.slice(output.length - MAX_OUTPUT_BYTES);
      }
    };
    child.stdout.on('data', append);
    child.stderr.on('data', append);
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        if (process.platform !== 'win32' && child.pid) {
          process.kill(-child.pid, 'SIGKILL');
        } else {
          child.kill('SIGKILL');
        }
      } catch {
        child.kill('SIGKILL');
      }
    }, timeoutMs);
    child.on('error', (error) => {
      clearTimeout(timer);
      resolve({
        script,
        exitCode: null,
        timedOut,
        durationMs: Date.now() - started,
        output: `${output}\n${error.message}`.slice(-MAX_OUTPUT_BYTES),
      });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        script,
        exitCode: code,
        timedOut,
        durationMs: Date.now() - started,
        output,
      });
    });
  });
}
