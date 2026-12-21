/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/* eslint-env node */

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Compiles the ImperioSandbox C# helper on Windows.
 * Existing GeminiSandbox.exe installs remain a read-only runtime fallback
 * (see WindowsSandboxManager.resolveHelperPath); new builds write only
 * the canonical name.
 * This is used to provide native restricted token sandboxing.
 */
function compileWindowsSandbox() {
  if (os.platform() !== 'win32') {
    return;
  }

  const srcHelperPath = path.resolve(
    __dirname,
    '../src/sandbox/windows/ImperioSandbox.exe',
  );
  const distHelperPath = path.resolve(
    __dirname,
    '../dist/src/sandbox/windows/ImperioSandbox.exe',
  );
  const sourcePath = path.resolve(
    __dirname,
    '../src/sandbox/windows/ImperioSandbox.cs',
  );

  if (!fs.existsSync(sourcePath)) {
    // Fail closed: a missing helper source is a broken tree, not a
    // skippable build step.
    console.error(`Sandbox source not found at ${sourcePath}`);
    process.exitCode = 1;
    return;
  }

  // Ensure directories exist
  [srcHelperPath, distHelperPath].forEach((p) => {
    const dir = path.dirname(p);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });

  // Find csc.exe, the C# compiler built into Windows .NET Framework.
  // Absolute candidates only: a bare 'csc.exe' (or a bare 'where')
  // would resolve through PATH / the current directory and run a
  // planted compiler unsandboxed. Keep in sync with
  // cscCandidatePaths in src/sandbox/windows/windowsSandboxPaths.ts.
  const envSystemRoot = process.env['SystemRoot']?.replace(/\\+$/, '');
  // A drive-letter prefix alone is not enough: "C:\\evil\\..\\planted"
  // would point at a planted csc.exe. Reject traversal components.
  const systemRoot =
    envSystemRoot &&
    /^[a-zA-Z]:\\[^\\/:*?"<>|]+(\\[^\\/:*?"<>|]+)*$/.test(envSystemRoot) &&
    !envSystemRoot
      .slice(3)
      .split('\\')
      // All-dot/space components traverse in Win32 (".. " and "..."
      // included: trailing dots/spaces are stripped first).
      .some((component) => /^[. ]+$/.test(component))
      ? envSystemRoot
      : 'C:\\Windows';
  const cscPaths = [
    path.join(
      systemRoot,
      'Microsoft.NET',
      'Framework64',
      'v4.0.30319',
      'csc.exe',
    ),
    path.join(
      systemRoot,
      'Microsoft.NET',
      'Framework',
      'v4.0.30319',
      'csc.exe',
    ),
  ];

  let csc = undefined;
  for (const p of cscPaths) {
    if (fs.existsSync(p)) {
      csc = p;
      break;
    }
  }

  if (!csc) {
    // First-run compilation is the designed fallback only when no
    // stale helper would ship: an exe older than ImperioSandbox.cs
    // silently runs the previous protocol, so that build fails here
    // instead of packaging the stale helper. Both the src and dist
    // copies are checked: a fresh src exe does not excuse a stale
    // dist exe, which is the one a packaged run resolves. Mtime is
    // not enough either -- a pre-HMAC exe copied in with a fresh
    // timestamp treats the manifest MAC line as a path, so the exe
    // must carry the manifest-auth protocol marker (the key env
    // name as a UTF-16LE string literal; keep in sync with
    // helperSupportsManifestAuth in windowsSandboxManifest.ts).
    const protocolMarker = Buffer.from(
      'IMPERIO_SANDBOX_MANIFEST_KEY',
      'utf16le',
    );
    const isStaleHelper = (helperPath) =>
      fs.existsSync(helperPath) &&
      (fs.statSync(helperPath).size === 0 ||
        fs.statSync(sourcePath).mtimeMs > fs.statSync(helperPath).mtimeMs ||
        !fs.readFileSync(helperPath).includes(protocolMarker));
    const stale =
      isStaleHelper(srcHelperPath) || isStaleHelper(distHelperPath);
    if (stale) {
      console.error(
        'Windows C# compiler (csc.exe) not found and the existing ' +
          'ImperioSandbox.exe is empty, older than ImperioSandbox.cs ' +
          'or predates manifest authentication; ' +
          'refusing to package a stale sandbox helper.',
      );
      process.exitCode = 1;
      return;
    }
    console.warn(
      'Windows C# compiler (csc.exe) not found. Native sandboxing will attempt to compile on first run.',
    );
    return;
  }

  console.log(`Compiling native Windows sandbox helper...`);
  // Compile to src
  let result = spawnSync(
    csc,
    [`/out:${srcHelperPath}`, '/optimize', sourcePath],
    {
      stdio: 'inherit',
    },
  );

  if (
    result.status === 0 &&
    fs.existsSync(srcHelperPath) &&
    fs.statSync(srcHelperPath).size > 0
  ) {
    console.log('Successfully compiled ImperioSandbox.exe to src');
    // Copy to dist if dist exists
    const distDir = path.resolve(__dirname, '../dist');
    if (fs.existsSync(distDir)) {
      const distScriptsDir = path.dirname(distHelperPath);
      if (!fs.existsSync(distScriptsDir)) {
        fs.mkdirSync(distScriptsDir, { recursive: true });
      }
      fs.copyFileSync(srcHelperPath, distHelperPath);
      console.log('Successfully copied ImperioSandbox.exe to dist');
    }
  } else {
    // Fail closed: never let a Windows build pass without the helper,
    // and remove any stale exe so a later packaging step that ignores
    // this exit code cannot ship the previous protocol.
    // (csc.exe absent above stays a warning only when no stale helper
    // exists: first-run compilation in WindowsSandboxManager is the
    // designed fallback for that case.)
    for (const stalePath of [srcHelperPath, distHelperPath]) {
      try {
        fs.rmSync(stalePath, { force: true });
      } catch {
        // Best effort; the exit code below is the primary signal.
      }
    }
    console.error('Failed to compile Windows sandbox helper.');
    process.exitCode = 1;
  }
}

compileWindowsSandbox();
