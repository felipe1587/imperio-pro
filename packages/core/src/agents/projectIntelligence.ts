/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Império Project Intelligence: entendimento persistente do projeto.
 *
 * Não duplica o que já existe: o codebase_investigator continua
 * investigando sob demanda, a memória por agente (agentMemory.ts)
 * continua guardando decisões/erros/lições e as auditorias de
 * boundary do CI continuam no CI. O que faltava era um mapa
 * arquitetural PERSISTENTE que o agente consulta ANTES de tarefa
 * pesada: dependências, módulos, riscos, duplicações, relação
 * funcionalidade↔arquivos e saúde arquitetural — atualizado de
 * forma incremental (só relê arquivo que mudou) e sobrevivendo
 * entre sessões em arquivo JSON com escrita atômica.
 */

import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

export interface IntelFile {
  path: string;
  module: string;
  feature: string;
  lines: number;
  functions: number;
  /** Imports internos resolvidos (caminhos relativos ao root). */
  imports: string[];
  exports: string[];
  hash: string;
  mtimeMs: number;
  size: number;
}

export interface IntelModule {
  name: string;
  files: number;
  lines: number;
  /** Módulos dos quais depende / que dependem dele. */
  dependsOn: string[];
  usedBy: string[];
  features: string[];
}

export interface IntelIssue {
  kind:
    | 'cycle'
    | 'huge-file'
    | 'high-fan-out'
    | 'high-fan-in'
    | 'orphan'
    | 'duplicate-content'
    | 'duplicate-export';
  severity: 'high' | 'medium' | 'low';
  message: string;
  files: string[];
}

export interface ProjectIntelSnapshot {
  version: 1;
  root: string;
  scannedAt: string;
  files: IntelFile[];
  modules: IntelModule[];
  /** Funcionalidade (pasta) → arquivos que a implementam. */
  features: Array<{ name: string; files: string[] }>;
  issues: IntelIssue[];
  health: { score: number; grade: string };
  totals: { files: number; lines: number; functions: number; links: number };
  /** Histórico de decisões (vem da memória dos agentes). */
  decisions: string[];
  /** true quando a varredura parou no teto de arquivos (mapa parcial). */
  truncated?: boolean;
}

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'coverage',
  '.next',
  'out',
]);
const CODE_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const MAX_FILES = 20000;

/** Caminhos do índice são sempre POSIX, mesmo varrendo no Windows. */
const normalizeRelPath = (rel: string): string => rel.replace(/\\/g, '/');

const isString = (value: unknown): value is string => typeof value === 'string';

function isProjectIntelSnapshot(value: unknown): value is ProjectIntelSnapshot {
  if (typeof value !== 'object' || value === null) return false;
  const data: Record<string, unknown> = { ...value };
  return (
    data['version'] === 1 &&
    isString(data['root']) &&
    isString(data['scannedAt']) &&
    Array.isArray(data['files'])
  );
}

const moduleOf = (rel: string): string => {
  const parts = rel.split('/');
  if (parts[0] === 'packages' && parts[1]) return `packages/${parts[1]}`;
  return parts.length > 1 ? parts[0] : '(raiz)';
};

const featureOf = (rel: string): string => {
  const parts = rel.split('/');
  const src = parts.indexOf('src');
  if (src >= 0 && parts[src + 1] && !parts[src + 1].includes('.')) {
    return `${moduleOf(rel)}/${parts[src + 1]}`;
  }
  return moduleOf(rel);
};

function parseFile(
  rel: string,
  text: string,
): Omit<IntelFile, 'hash' | 'mtimeMs' | 'size'> {
  const rawImports: string[] = [];
  const importRe =
    /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|require\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;
  for (const m of text.matchAll(importRe)) {
    const spec = m[1] ?? m[2] ?? m[3] ?? m[4];
    if (spec) rawImports.push(spec);
  }
  const exports: string[] = [];
  const exportRe =
    /export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g;
  for (const m of text.matchAll(exportRe)) exports.push(m[1]);
  const functions = (
    text.match(
      /(?:function\s+[A-Za-z_$]|=>\s*\{|^\s*(?:async\s+)?[A-Za-z_$][\w$]*\s*\([^)]*\)\s*\{)/gm,
    ) ?? []
  ).length;
  return {
    path: rel,
    module: moduleOf(rel),
    feature: featureOf(rel),
    lines: text.split('\n').length,
    functions,
    imports: rawImports, // resolvidos depois, com o conjunto de arquivos
    exports,
  };
}

export class ProjectIntelligence {
  private cache = new Map<string, IntelFile>();
  private snapshotCache: ProjectIntelSnapshot | null = null;
  private lastScanAt = 0;

  /**
   * @param root Raiz do projeto.
   * @param filePath Onde persistir o índice (sobrevive entre sessões).
   * @param decisionsProvider Histórico de decisões (memória dos agentes).
   */
  constructor(
    private readonly root: string,
    private readonly filePath?: string,
    private readonly decisionsProvider?: () => string[],
    /** Teto de arquivos da varredura (testes usam teto menor). */
    private readonly maxFiles: number = MAX_FILES,
  ) {
    this.load();
  }

  private load(): void {
    if (!this.filePath) return;
    try {
      const data: unknown = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      if (isProjectIntelSnapshot(data) && data.root === this.root) {
        let hadWindowsSeparator = false;
        for (const f of data.files) {
          // Índice gravado no Windows vem com '\': normaliza caminho
          // e imports, recalcula módulo/feature e guarda cópia no
          // cache (filtrar depois não muta o objeto cacheado).
          const normalizedPath = normalizeRelPath(f.path);
          if (normalizedPath !== f.path) hadWindowsSeparator = true;
          this.cache.set(normalizedPath, {
            ...f,
            path: normalizedPath,
            module: moduleOf(normalizedPath),
            feature: featureOf(normalizedPath),
            imports: f.imports.map(normalizeRelPath),
          });
        }
        if (hadWindowsSeparator) {
          // Snapshot gravado tem módulos/features com separador
          // errado: força reconstruir no próximo scan a partir do
          // cache já normalizado.
          this.snapshotCache = null;
          this.lastScanAt = 0;
        } else {
          this.snapshotCache = data;
          // Sem isto, minIntervalMs nunca acerta após restart e o
          // índice persistido é revarrido à toa na primeira leitura.
          const scannedAtMs = Date.parse(data.scannedAt);
          this.lastScanAt = Number.isNaN(scannedAtMs)
            ? Date.now()
            : scannedAtMs;
        }
      }
    } catch {
      // Índice ausente/corrompido: reconstrói no próximo scan.
    }
  }

  private persist(snapshot: ProjectIntelSnapshot): void {
    if (!this.filePath) return;
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(snapshot), { mode: 0o600 });
      fs.renameSync(tmp, this.filePath);
    } catch {
      // Persistência é otimização; nunca derruba o agente.
    }
  }

  /** Retorna true se parou no teto havendo arquivo de código fora. */
  private walk(dir: string, out: string[]): boolean {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return false;
    }
    for (const e of entries) {
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) {
          if (this.walk(path.join(dir, e.name), out)) return true;
        }
      } else if (CODE_EXT.has(path.extname(e.name))) {
        if (out.length >= this.maxFiles) return true;
        out.push(
          normalizeRelPath(path.relative(this.root, path.join(dir, e.name))),
        );
      }
    }
    return false;
  }

  /** Nome do pacote workspace → pasta (resolve imports @escopo/nome). */
  private workspacePackages(): Map<string, string> {
    const map = new Map<string, string>();
    const pkgsDir = path.join(this.root, 'packages');
    try {
      for (const name of fs.readdirSync(pkgsDir)) {
        try {
          const pkg: unknown = JSON.parse(
            fs.readFileSync(path.join(pkgsDir, name, 'package.json'), 'utf8'),
          );
          if (
            typeof pkg === 'object' &&
            pkg !== null &&
            'name' in pkg &&
            isString(pkg.name)
          ) {
            map.set(pkg.name, `packages/${name}`);
          }
        } catch {
          /* sem package.json válido: ignora */
        }
      }
    } catch {
      /* projeto sem packages/: ok */
    }
    return map;
  }

  private resolveImport(
    fromRel: string,
    spec: string,
    known: Set<string>,
    pkgs: Map<string, string>,
  ): string | null {
    spec = normalizeRelPath(spec);
    let base: string | null = null;
    if (spec.startsWith('.')) {
      base = path.posix.normalize(
        path.posix.join(path.posix.dirname(fromRel), spec),
      );
    } else {
      for (const [name, dir] of pkgs) {
        if (spec === name || spec.startsWith(`${name}/`)) {
          base = `${dir}/src/index`;
          break;
        }
      }
    }
    if (!base) return null;
    const candidates = [
      base,
      base.replace(/\.js$/, '.ts'),
      base.replace(/\.js$/, '.tsx'),
      `${base}.ts`,
      `${base}.tsx`,
      `${base}.js`,
      `${base}/index.ts`,
      `${base}/index.js`,
    ];
    return candidates.find((c) => known.has(c)) ?? null;
  }

  /**
   * Varre o projeto de forma incremental: arquivo sem mudança de
   * mtime+tamanho reaproveita o parse persistido. `minIntervalMs`
   * evita revarrer a cada refresh do painel.
   */
  scan(minIntervalMs = 0): ProjectIntelSnapshot {
    const now = Date.now();
    if (this.snapshotCache && now - this.lastScanAt < minIntervalMs) {
      return this.snapshotCache;
    }
    this.lastScanAt = now;

    const relFiles: string[] = [];
    const truncated = this.walk(this.root, relFiles);
    const known = new Set(relFiles);
    const pkgs = this.workspacePackages();

    const files: IntelFile[] = [];
    // Cache guarda o parse sem filtro; snapshot recebe cópias. Filtrar
    // import p/ arquivo removido nunca muta o objeto cacheado — se o
    // arquivo voltar, o link reaparece sem precisar reler o importador.
    const nextCache = new Map<string, IntelFile>();
    for (const rel of relFiles) {
      const abs = path.join(this.root, rel);
      // Open once and stat/read through the same fd, so the cached
      // mtime/size and the parsed text describe the same file.
      let fd: number;
      try {
        fd = fs.openSync(abs, 'r');
      } catch {
        continue;
      }
      let stat: fs.Stats;
      let text: string | null = null;
      try {
        stat = fs.fstatSync(fd);
        if (stat.size > 2_000_000) continue;
        const cached = this.cache.get(rel);
        if (
          cached &&
          cached.mtimeMs === stat.mtimeMs &&
          cached.size === stat.size
        ) {
          nextCache.set(rel, cached);
          files.push({ ...cached, imports: [...cached.imports] });
          continue;
        }
        text = fs.readFileSync(fd, 'utf8');
      } catch {
        continue;
      } finally {
        fs.closeSync(fd);
      }
      if (text === null) continue;
      const parsed = parseFile(rel, text);
      const file: IntelFile = {
        ...parsed,
        imports: parsed.imports
          .map((spec) => this.resolveImport(rel, spec, known, pkgs))
          .filter((x): x is string => !!x && x !== rel),
        hash: crypto.createHash('sha256').update(text).digest('hex'),
        mtimeMs: stat.mtimeMs,
        size: stat.size,
      };
      nextCache.set(rel, file);
      files.push({ ...file, imports: [...file.imports] });
    }
    // Imports de arquivos reaproveitados podem apontar p/ removidos:
    // filtra só nas cópias do snapshot, nunca no cache.
    const snapshotFiles = files.map((f) => ({
      ...f,
      imports: [...new Set(f.imports.filter((i) => known.has(i)))],
    }));
    this.cache = nextCache;

    const snapshot = this.buildSnapshot(snapshotFiles, truncated);
    this.snapshotCache = snapshot;
    this.persist(snapshot);
    return snapshot;
  }

  private buildSnapshot(
    files: IntelFile[],
    truncated: boolean,
  ): ProjectIntelSnapshot {
    const byPath = new Map(files.map((f) => [f.path, f]));
    const fanIn = new Map<string, number>();
    for (const f of files) {
      for (const i of f.imports) fanIn.set(i, (fanIn.get(i) ?? 0) + 1);
    }

    // Módulos + dependências entre módulos.
    const modMap = new Map<string, IntelModule>();
    for (const f of files) {
      let mod = modMap.get(f.module);
      if (!mod) {
        mod = {
          name: f.module,
          files: 0,
          lines: 0,
          dependsOn: [],
          usedBy: [],
          features: [],
        };
        modMap.set(f.module, mod);
      }
      mod.files += 1;
      mod.lines += f.lines;
      if (!mod.features.includes(f.feature)) mod.features.push(f.feature);
    }
    for (const f of files) {
      for (const i of f.imports) {
        const target = byPath.get(i);
        if (!target || target.module === f.module) continue;
        const from = modMap.get(f.module)!;
        const to = modMap.get(target.module)!;
        if (!from.dependsOn.includes(to.name)) from.dependsOn.push(to.name);
        if (!to.usedBy.includes(from.name)) to.usedBy.push(from.name);
      }
    }
    const modules = [...modMap.values()].sort((a, b) => b.lines - a.lines);

    // Funcionalidade → arquivos.
    const featMap = new Map<string, string[]>();
    for (const f of files) {
      const list = featMap.get(f.feature) ?? [];
      list.push(f.path);
      featMap.set(f.feature, list);
    }
    const features = [...featMap.entries()]
      .map(([name, list]) => ({ name, files: list }))
      .sort((a, b) => b.files.length - a.files.length);

    const issues: IntelIssue[] = [];

    // Ciclos entre módulos (DFS).
    const state = new Map<string, number>();
    const stack: string[] = [];
    const visit = (name: string): void => {
      state.set(name, 1);
      stack.push(name);
      for (const dep of modMap.get(name)?.dependsOn ?? []) {
        if (state.get(dep) === 1) {
          const cycle = [...stack.slice(stack.indexOf(dep)), dep];
          issues.push({
            kind: 'cycle',
            severity: 'high',
            message: `Ciclo de dependência entre módulos: ${cycle.join(' → ')}`,
            files: [],
          });
        } else if (!state.get(dep)) {
          visit(dep);
        }
      }
      stack.pop();
      state.set(name, 2);
    };
    for (const m of modules) if (!state.get(m.name)) visit(m.name);

    for (const f of files) {
      if (f.lines > 1500) {
        issues.push({
          kind: 'huge-file',
          severity: f.lines > 3000 ? 'high' : 'medium',
          message: `Arquivo gigante (${f.lines} linhas): ${f.path}`,
          files: [f.path],
        });
      }
      if (f.imports.length > 25) {
        issues.push({
          kind: 'high-fan-out',
          severity: 'medium',
          message: `Acoplamento alto: ${f.path} importa ${f.imports.length} arquivos internos`,
          files: [f.path],
        });
      }
      const incoming = fanIn.get(f.path) ?? 0;
      if (incoming > 40) {
        issues.push({
          kind: 'high-fan-in',
          severity: 'low',
          message: `Arquivo central (risco de impacto): ${f.path} é importado por ${incoming} arquivos`,
          files: [f.path],
        });
      }
      const isEntry =
        /(^|\/)(index|main|cli|server|app)\.[tj]sx?$/.test(f.path) ||
        f.path.includes('.test.') ||
        f.path.includes('.spec.');
      if (incoming === 0 && !isEntry && files.length > 20) {
        issues.push({
          kind: 'orphan',
          severity: 'low',
          message: `Possível código morto (ninguém importa): ${f.path}`,
          files: [f.path],
        });
      }
    }

    // Duplicações: conteúdo idêntico e export repetido.
    const byHash = new Map<string, string[]>();
    for (const f of files) {
      if (f.lines < 20) continue;
      const list = byHash.get(f.hash) ?? [];
      list.push(f.path);
      byHash.set(f.hash, list);
    }
    for (const list of byHash.values()) {
      if (list.length > 1) {
        issues.push({
          kind: 'duplicate-content',
          severity: 'medium',
          message: `Arquivos com conteúdo idêntico: ${list.join(', ')}`,
          files: list,
        });
      }
    }
    const byExport = new Map<string, string[]>();
    for (const f of files) {
      if (f.path.includes('.test.')) continue;
      for (const name of f.exports) {
        const list = byExport.get(name) ?? [];
        if (!list.includes(f.path)) list.push(f.path);
        byExport.set(name, list);
      }
    }
    for (const [name, list] of byExport) {
      const mods = new Set(list.map((p) => byPath.get(p)?.module));
      if (list.length > 2 && mods.size > 1) {
        issues.push({
          kind: 'duplicate-export',
          severity: 'low',
          message: `Export "${name}" definido em ${list.length} arquivos de módulos diferentes (possível duplicação)`,
          files: list.slice(0, 6),
        });
      }
    }

    const penalty = issues.reduce(
      (sum, i) =>
        sum + (i.severity === 'high' ? 8 : i.severity === 'medium' ? 3 : 1),
      0,
    );
    const score = Math.max(5, Math.min(100, 100 - penalty));
    const grade =
      score >= 90
        ? 'A'
        : score >= 75
          ? 'B'
          : score >= 60
            ? 'C'
            : score >= 40
              ? 'D'
              : 'E';

    return {
      version: 1,
      root: this.root,
      scannedAt: new Date().toISOString(),
      files,
      modules,
      features,
      issues: issues
        .sort(
          (a, b) =>
            ({ high: 0, medium: 1, low: 2 })[a.severity] -
            { high: 0, medium: 1, low: 2 }[b.severity],
        )
        .slice(0, 200),
      health: { score, grade },
      totals: {
        files: files.length,
        lines: files.reduce((s, f) => s + f.lines, 0),
        functions: files.reduce((s, f) => s + f.functions, 0),
        links: files.reduce((s, f) => s + f.imports.length, 0),
      },
      decisions: this.decisionsProvider?.() ?? [],
      truncated,
    };
  }

  /**
   * Briefing arquitetural p/ entrar no prompt ANTES de tarefa pesada:
   * saúde, módulos relevantes ao objetivo, riscos e decisões.
   */
  briefing(objective = ''): string {
    const snap = this.scan(60_000);
    const words = objective
      .toLowerCase()
      .split(/[^a-zà-ÿ0-9]+/)
      .filter((w) => w.length > 3);
    const relevant = snap.features
      .filter((f) => words.some((w) => f.name.toLowerCase().includes(w)))
      .slice(0, 5);
    const lines = [
      `Project Intelligence: saúde arquitetural ${snap.health.score}/100 (${snap.health.grade}), ${snap.totals.files} arquivos, ${snap.totals.lines} linhas, ${snap.modules.length} módulos.`,
      `Módulos: ${snap.modules
        .slice(0, 8)
        .map(
          (m) =>
            `${m.name} (${m.files} arq${m.dependsOn.length ? `, depende de ${m.dependsOn.join('/')}` : ''})`,
        )
        .join('; ')}.`,
    ];
    if (snap.truncated) {
      lines.push(
        'Atenção: varredura truncada no teto de arquivos; o mapa arquitetural está parcial.',
      );
    }
    if (relevant.length) {
      lines.push(
        `Funcionalidades relacionadas ao objetivo: ${relevant
          .map((f) => `${f.name} (${f.files.length} arquivos)`)
          .join('; ')}.`,
      );
    }
    const topIssues = snap.issues.slice(0, 5);
    if (topIssues.length) {
      lines.push('Riscos arquiteturais conhecidos (não piore):');
      lines.push(...topIssues.map((i) => `- ${i.message}`));
    }
    if (snap.decisions.length) {
      lines.push('Decisões recentes registradas:');
      lines.push(...snap.decisions.slice(-5).map((d) => `- ${d}`));
    }
    return lines.join('\n');
  }
}
