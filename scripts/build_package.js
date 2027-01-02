/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import { execSync } from 'node:child_process';
import {
  writeFileSync,
  existsSync,
  copyFileSync,
  lstatSync,
  mkdirSync,
  rmSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
} from 'node:fs';
import { join, basename, dirname, isAbsolute, relative, sep } from 'node:path';

// The parent directory must be exactly "packages": a substring check
// also accepts e.g. packages-evil/<pkg>, where ../../scripts and
// ../../docs resolve somewhere unintended.
if (basename(dirname(process.cwd())) !== 'packages') {
  console.error('must be invoked from a package directory');
  process.exit(1);
}

// A required build script that exists but is empty (truncated checkout)
// runs with exit 0 and silently skips its step, so presence is not
// enough: it must be a non-empty regular file.
function requireScript(script, label) {
  let ok = false;
  try {
    // A symlinked build script resolving outside the repository would
    // be executed as part of the build; only in-checkout scripts run.
    const repoRoot = realpathSync(join(process.cwd(), '..', '..'));
    const real = realpathSync(script);
    const rel = relative(repoRoot, real);
    ok =
      statSync(script).isFile() &&
      statSync(script).size > 0 &&
      rel !== '..' &&
      !rel.startsWith('..' + sep) &&
      !isAbsolute(rel);
  } catch {
    ok = false;
  }
  if (!ok) {
    console.error(
      `Required ${label} not found or empty: ${script}. ` +
        'Refusing to produce an incomplete dist.',
    );
    process.exit(1);
  }
}

const packageName = basename(process.cwd());

// Drop the previous build marker before anything can fail: a stale
// dist/.last_build surviving a failed build marks a broken or partial
// dist as built for anything that checks the marker instead of the exit
// code. A symlinked dist/ would make the removal (and every write
// below) land outside the package, so refuse it up front.
const distDir = join(process.cwd(), 'dist');
if (existsSync(distDir)) {
  const lst = lstatSync(distDir);
  if (lst.isSymbolicLink() || !lst.isDirectory()) {
    console.error(
      `Refusing to build into ${distDir}: it is not a real directory ` +
        '(symlink or file). Remove it and rebuild.',
    );
    process.exit(1);
  }
  rmSync(join(distDir, '.last_build'), { force: true });
  // A symlinked dist/src makes tsc itself write outside the package
  // before copy_files.js gets a chance to refuse it; check up front.
  const distSrcDir = join(distDir, 'src');
  if (existsSync(distSrcDir)) {
    const srcLst = lstatSync(distSrcDir);
    if (srcLst.isSymbolicLink() || !srcLst.isDirectory()) {
      console.error(
        `Refusing to build into ${distSrcDir}: it is not a real directory ` +
          '(symlink or file). Remove it and rebuild.',
      );
      process.exit(1);
    }
  }
}

// build typescript files
// tsc on the core package needs more than Node's default ~4GB heap
// (CI runners OOM in the build step); give it 8GB unless the caller
// already configured NODE_OPTIONS.
execSync('tsc --build', {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_OPTIONS: process.env.NODE_OPTIONS ?? '--max-old-space-size=8192',
  },
});

// The core package must bundle the chrome devtools MCP server: a missing
// bundling script would otherwise ship a core dist without it and still
// exit 0 (fail closed, same rule as scripts/copy_bundle_assets.js).
const bundleScript = join(process.cwd(), 'scripts', 'bundle-browser-mcp.mjs');
if (packageName === 'core') {
  requireScript(bundleScript, 'core bundling script');
  console.log('Running chrome devtools MCP bundling...');
  execSync('npm run bundle:browser-mcp', {
    stdio: 'inherit',
  });
  // The npm script exiting 0 is not proof it bundled anything (a
  // renamed/no-op script would ship core without the MCP server and
  // still get marked built below): require the exact outputs.
  for (const output of [
    join(process.cwd(), 'dist', 'bundled', 'chrome-devtools-mcp.mjs'),
    join(process.cwd(), 'dist', 'bundled', 'third_party', 'index.js'),
  ]) {
    let ok = false;
    try {
      const lst = lstatSync(output);
      ok = lst.isFile() && !lst.isSymbolicLink() && lst.size > 0;
    } catch {
      ok = false;
    }
    if (!ok) {
      console.error(
        `Bundled chrome-devtools-mcp output missing or empty: ${output}. ` +
          'Refusing to mark an incomplete core dist as built.',
      );
      process.exit(1);
    }
  }
}

// copy .{md,json} files
requireScript(
  join(process.cwd(), '..', '..', 'scripts', 'copy_files.js'),
  'asset copy script',
);
execSync('node ../../scripts/copy_files.js', { stdio: 'inherit' });

// Compile the native Windows sandbox helper (ImperioSandbox.exe) for the
// core package. The script is a no-op off Windows and fails the build if
// csc.exe is present but compilation fails; without csc.exe it warns and
// first-run compilation in WindowsSandboxManager remains the fallback.
if (packageName === 'core') {
  requireScript(
    join(process.cwd(), 'scripts', 'compile-windows-sandbox.js'),
    'Windows sandbox compile script',
  );
  execSync('node scripts/compile-windows-sandbox.js', { stdio: 'inherit' });
}

// Copy documentation for the core package (required asset: fail closed
// instead of shipping a core dist without docs).
if (packageName === 'core') {
  const docsSource = join(process.cwd(), '..', '..', 'docs');
  const docsTarget = join(process.cwd(), 'dist', 'docs');
  if (!existsSync(docsSource) || readdirSync(docsSource).length === 0) {
    console.error(
      `Required documentation directory not found or empty: ${docsSource}. ` +
        'Refusing to produce an incomplete dist.',
    );
    process.exit(1);
  }
  // cpSync with dereference ships whatever a docs symlink points at,
  // including files outside the repository. Validate the tree and copy
  // entry by entry, materializing in-repository content only (same
  // rule as scripts/copy_bundle_assets.js).
  const repoRoot = realpathSync(join(process.cwd(), '..', '..'));
  // Validate the whole tree before replacing dist/docs: discovering a
  // broken symlink or an empty page midway would destroy the previous
  // docs and leave a partial copy behind (same rule as
  // scripts/copy_bundle_assets.js).
  const validateDocs = (source, ancestors) => {
    const real = realpathSync(source);
    const rel = relative(repoRoot, real);
    if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) {
      console.error(
        `Documentation resolves outside the repository: ${source} -> ${real}. ` +
          'Refusing to ship files from outside the checkout.',
      );
      process.exit(1);
    }
    if (ancestors.has(real)) {
      console.error(`Documentation symlink cycle: ${source} -> ${real}.`);
      process.exit(1);
    }
    ancestors.add(real);
    for (const entry of readdirSync(source, { withFileTypes: true })) {
      const src = join(source, entry.name);
      let stat;
      try {
        stat = statSync(src);
      } catch {
        console.error(
          `Broken symlink in documentation: ${src}. ` +
            'It would ship as a dangling symlink in dist/docs.',
        );
        process.exit(1);
      }
      const entryReal = realpathSync(src);
      const entryRel = relative(repoRoot, entryReal);
      if (
        entryRel === '..' ||
        entryRel.startsWith('..' + sep) ||
        isAbsolute(entryRel)
      ) {
        console.error(
          `Documentation symlink points outside the repository: ${src} -> ${entryReal}. ` +
            'Refusing to ship files from outside the checkout.',
        );
        process.exit(1);
      }
      if (stat.isDirectory()) {
        validateDocs(src, ancestors);
      } else if (stat.isFile()) {
        if (entry.name.toLowerCase().endsWith('.md') && stat.size === 0) {
          console.error(
            `Empty documentation file: ${src}. ` +
              'Refusing to ship a truncated page in dist/docs.',
          );
          process.exit(1);
        }
      } else {
        console.error(
          `Only regular files and directories can be documentation: ${src}.`,
        );
        process.exit(1);
      }
    }
    ancestors.delete(real);
  };
  validateDocs(docsSource, new Set());
  const copyDocs = (source, dest, ancestors) => {
    const real = realpathSync(source);
    const rel = relative(repoRoot, real);
    if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) {
      console.error(
        `Documentation resolves outside the repository: ${source} -> ${real}. ` +
          'Refusing to ship files from outside the checkout.',
      );
      process.exit(1);
    }
    if (ancestors.has(real)) {
      console.error(`Documentation symlink cycle: ${source} -> ${real}.`);
      process.exit(1);
    }
    ancestors.add(real);
    mkdirSync(dest, { recursive: true });
    for (const entry of readdirSync(source, { withFileTypes: true })) {
      const src = join(source, entry.name);
      const dst = join(dest, entry.name);
      let stat;
      try {
        stat = statSync(src);
      } catch {
        console.error(
          `Broken symlink in documentation: ${src}. ` +
            'It would ship as a dangling symlink in dist/docs.',
        );
        process.exit(1);
      }
      const entryReal = realpathSync(src);
      const entryRel = relative(repoRoot, entryReal);
      if (
        entryRel === '..' ||
        entryRel.startsWith('..' + sep) ||
        isAbsolute(entryRel)
      ) {
        console.error(
          `Documentation symlink points outside the repository: ${src} -> ${entryReal}. ` +
            'Refusing to ship files from outside the checkout.',
        );
        process.exit(1);
      }
      if (stat.isDirectory()) {
        copyDocs(src, dst, ancestors);
      } else if (stat.isFile()) {
        copyFileSync(src, dst);
      } else {
        console.error(
          `Only regular files and directories can be documentation: ${src}.`,
        );
        process.exit(1);
      }
    }
    ancestors.delete(real);
  };
  if (existsSync(docsTarget)) {
    rmSync(docsTarget, { recursive: true, force: true });
  }
  copyDocs(docsSource, docsTarget, new Set());
  console.log('Copied documentation to dist/docs');
}

// tsc --build is incremental: with a stale .tsbuildinfo and a deleted
// dist it exits 0 emitting nothing, and copy_files.js then recreates
// dist/src with assets only. Never mark such a dist as built: require
// at least one compiled .js under dist/src (example/skill sources
// copied as assets do not count).
function countCompiledJs(dir) {
  if (!existsSync(dir)) {
    return 0;
  }
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const entryPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'examples' || entry.name === 'builtin') {
        continue;
      }
      total += countCompiledJs(entryPath);
    } else if (entry.name.endsWith('.js') && entry.isFile()) {
      // An empty .js (truncated emit) or a symlinked one is not compiled
      // output: counting it would mark an asset-only dist as built.
      if (lstatSync(entryPath).size > 0) {
        total += 1;
      }
    }
  }
  return total;
}
if (countCompiledJs(join(process.cwd(), 'dist', 'src')) === 0) {
  console.error(
    'No compiled .js output under dist/src after tsc --build. ' +
      'Refusing to mark an incomplete dist as built; ' +
      'delete the stale .tsbuildinfo and rebuild.',
  );
  process.exit(1);
}

// The declared entry points must exist in the built dist: compiled
// files under dist/src alone do not prove dist/index.js (the core/cli
// "main"/"bin") was emitted, and a package without it is broken on
// import/exec while still getting marked built.
if (packageName === 'core' || packageName === 'cli') {
  let pkgJson;
  try {
    pkgJson = JSON.parse(
      readFileSync(join(process.cwd(), 'package.json'), 'utf-8'),
    );
  } catch {
    pkgJson = null;
  }
  const entryPoints = new Set();
  if (typeof pkgJson?.main === 'string') {
    entryPoints.add(pkgJson.main);
  }
  if (typeof pkgJson?.bin === 'string') {
    entryPoints.add(pkgJson.bin);
  } else if (pkgJson?.bin && typeof pkgJson.bin === 'object') {
    for (const value of Object.values(pkgJson.bin)) {
      if (typeof value === 'string') {
        entryPoints.add(value);
      }
    }
  }
  if (!pkgJson || entryPoints.size === 0) {
    console.error(
      'package.json "main"/"bin" missing or unreadable. ' +
        'Refusing to mark an unverifiable dist as built.',
    );
    process.exit(1);
  }
  for (const entryPoint of entryPoints) {
    const output = join(process.cwd(), entryPoint);
    let ok = false;
    try {
      const lst = lstatSync(output);
      ok = lst.isFile() && !lst.isSymbolicLink() && lst.size > 0;
    } catch {
      ok = false;
    }
    if (!ok) {
      console.error(
        `Declared entry point missing or empty after build: ${output}. ` +
          'Refusing to mark an incomplete dist as built.',
      );
      process.exit(1);
    }
  }
}

// touch dist/.last_build
writeFileSync(join(process.cwd(), 'dist', '.last_build'), '');
process.exit(0);
