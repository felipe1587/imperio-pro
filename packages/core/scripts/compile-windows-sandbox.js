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
  const envSystemRoot = process.env['SystemRoot'];
  const systemRoot =
    envSystemRoot && /^[a-zA-Z]:\\/.test(envSystemRoot)
      ? envSystemRoot.replace(/\\+$/, '')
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

  if (result.status === 0 && fs.existsSync(srcHelperPath)) {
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
    // Fail closed: never let a Windows build pass without the helper.
    // (csc.exe absent above stays a warning: first-run compilation in
    // WindowsSandboxManager is the designed fallback for that case.)
    console.error('Failed to compile Windows sandbox helper.');
    process.exitCode = 1;
  }
}

compileWindowsSandbox();
