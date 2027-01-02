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

import {
  accessSync,
  constants,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
} from 'node:fs';
import { dirname, join, basename, isAbsolute, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { glob } from 'glob';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const bundleDir = join(root, 'bundle');

// Required bundle assets must never be skipped silently: a bundle without
// sandbox profiles, policies, docs, built-in skills or extension examples
// is broken at runtime, so fail the build instead of shipping it incomplete
// (same fail-closed rule already applied to the chrome-devtools-mcp bundle
// below and to the a2a-server esbuild step).
function requireAsset(condition, description, hint) {
  if (!condition) {
    console.error(`Error: required bundle asset missing: ${description}.`);
    // Surface as a GitHub Actions annotation so CI failures are diagnosable
    // from the public check annotations without admin log access.
    console.error(
      `::error title=Bundle asset missing::${description}${hint ? ` ${hint}` : ''}`,
    );
    if (hint) {
      console.error(hint);
    }
    process.exit(1);
  }
}

// An existing but empty directory copies "successfully" and still ships
// an incomplete bundle, so required asset directories must be non-empty
// (same rule as scripts/copy_files.js).
function requireAssetDir(dir, description) {
  requireAsset(
    existsSync(dir) && readdirSync(dir).length > 0,
    `${description} (${dir})`,
    'The directory must exist and be non-empty in the checkout to bundle.',
  );
}

function isWithinDir(parent, child) {
  const rel = relative(parent, child);
  return (
    rel === '' ||
    (rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel))
  );
}

// A required asset that exists but is empty (truncated checkout/copy) or a
// bundled directory holding only stray files copies "successfully" and
// still ships a broken bundle, so required files must exist non-empty.
// They must also be readable and resolve inside the checkout: a symlink
// to a file outside the repository would otherwise be dereferenced by
// the copy below and ship content that was never in the repo.
function requireNonEmptyFile(file, description) {
  let ok = false;
  try {
    ok =
      statSync(file).isFile() &&
      statSync(file).size > 0 &&
      isWithinDir(realpathSync(root), realpathSync(file));
    accessSync(file, constants.R_OK);
  } catch {
    ok = false;
  }
  requireAsset(
    ok,
    `${description} (${file})`,
    'The file must exist, be non-empty and readable in the checkout to bundle.',
  );
}

// Existence/non-emptiness of the top directory is not enough for asset
// trees copied with dereference: cpSync copies a broken symlink as a
// dangling symlink and a symlink pointing outside the checkout as the
// target's content, both with exit 0, and an unreadable file deep in
// the tree only fails after the previous bundle was already replaced.
// Walk every entry before mutating bundle/ and fail closed on broken,
// cyclic or escaping symlinks, unreadable entries and special files.
function validateAssetTree(
  dir,
  description,
  excludedSegments = [],
  nonEmptyExtensions = [],
) {
  const rootReal = realpathSync(root);
  // A truncated (empty) markdown asset -- an empty SKILL.md or docs page
  // -- copies "successfully" and ships a broken skill/doc; exact entry
  // files already had to be non-empty, extend that to .md tree assets.
  const requireNonEmptyAsset = (file, size) => {
    if (
      nonEmptyExtensions.some((ext) => file.toLowerCase().endsWith(ext)) &&
      size === 0
    ) {
      requireAsset(
        false,
        `${description} (${file})`,
        'Asset files must be non-empty in the checkout to bundle.',
      );
    }
  };
  const walk = (current, ancestors) => {
    let real;
    try {
      real = realpathSync(current);
      accessSync(current, constants.R_OK | constants.X_OK);
    } catch {
      requireAsset(
        false,
        `${description} (${current})`,
        'Asset directories must exist and be readable in the checkout to bundle.',
      );
    }
    requireAsset(
      isWithinDir(rootReal, real),
      `${description} (${current} -> ${real})`,
      'Asset symlinks must not point outside the repository; the dereferenced copy would ship files from outside the checkout.',
    );
    requireAsset(
      !ancestors.has(real),
      `${description} (${current} -> ${real})`,
      'Asset symlink cycle would make the bundle copy fail or recurse.',
    );
    let entries;
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      requireAsset(
        false,
        `${description} (${current})`,
        'Asset directories must exist and be readable in the checkout to bundle.',
      );
    }
    ancestors.add(real);
    const seenNames = new Map();
    for (const entry of entries) {
      if (excludedSegments.includes(entry.name)) {
        continue;
      }
      // Sibling names differing only by case overwrite each other in
      // the bundle on case-insensitive filesystems, losing one asset.
      const folded = entry.name.toLowerCase();
      requireAsset(
        !seenNames.has(folded),
        `${description} (${current}: ${seenNames.get(folded)} vs ${entry.name})`,
        'Case-colliding asset names would overwrite each other in the bundle on a case-insensitive filesystem.',
      );
      seenNames.set(folded, entry.name);
      const entryPath = join(current, entry.name);
      const lst = lstatSync(entryPath);
      if (lst.isSymbolicLink()) {
        let targetStat;
        try {
          targetStat = statSync(entryPath);
        } catch {
          requireAsset(
            false,
            `${description} (${entryPath})`,
            'Broken asset symlink would ship as a dangling symlink in the bundle.',
          );
        }
        const targetReal = realpathSync(entryPath);
        requireAsset(
          isWithinDir(rootReal, targetReal),
          `${description} (${entryPath} -> ${targetReal})`,
          'Asset symlinks must not point outside the repository; the dereferenced copy would ship files from outside the checkout.',
        );
        if (targetStat.isDirectory()) {
          walk(entryPath, ancestors);
        } else {
          requireAsset(
            targetStat.isFile(),
            `${description} (${entryPath})`,
            'Only regular files and directories can be bundled assets.',
          );
          try {
            accessSync(entryPath, constants.R_OK);
          } catch {
            requireAsset(
              false,
              `${description} (${entryPath})`,
              'Asset files must be readable in the checkout to bundle.',
            );
          }
          requireNonEmptyAsset(entryPath, targetStat.size);
        }
      } else if (entry.isDirectory()) {
        walk(entryPath, ancestors);
      } else if (entry.isFile()) {
        try {
          accessSync(entryPath, constants.R_OK);
        } catch {
          requireAsset(
            false,
            `${description} (${entryPath})`,
            'Asset files must be readable in the checkout to bundle.',
          );
        }
        requireNonEmptyAsset(entryPath, lst.size);
      } else {
        requireAsset(
          false,
          `${description} (${entryPath})`,
          'Only regular files and directories can be bundled assets.',
        );
      }
    }
    ancestors.delete(real);
  };
  walk(dir, new Set());
}

function countFiles(dir, ancestors = new Set()) {
  let real;
  try {
    real = realpathSync(dir);
  } catch {
    return 0;
  }
  if (ancestors.has(real)) {
    return 0;
  }
  ancestors.add(real);
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const entryPath = join(dir, entry.name);
    let stat;
    try {
      stat = statSync(entryPath);
    } catch {
      continue;
    }
    total += stat.isDirectory() ? countFiles(entryPath, ancestors) : 1;
  }
  ancestors.delete(real);
  return total;
}

// Copy asset trees entry by entry instead of cpSync: cpSync copies
// nested symlinks as symlinks (rewritten to absolute build-machine
// paths) even with dereference: true, so the shipped bundle would
// contain links that dangle on the user's machine. statSync/copyFileSync
// follow symlinks, materializing the validated in-repository content
// as regular files. Excluded segments match whole path segments only:
// a substring match would also drop legitimate files whose names merely
// contain e.g. "dist".
function copyAssetTree(source, dest, excludedSegments = []) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    if (excludedSegments.includes(entry.name)) {
      continue;
    }
    const src = join(source, entry.name);
    const dst = join(dest, entry.name);
    if (statSync(src).isDirectory()) {
      copyAssetTree(src, dst, excludedSegments);
    } else {
      copyFileSync(src, dst);
    }
  }
}

// Copying into a previous bundle merges stale files (renamed/removed
// sources would keep shipping) and a source holding only empty or
// excluded subdirectories copies zero files with exit 0. Replace the
// destination outright and require at least one copied file.
function replaceAssetDir(source, dest, description, excludedSegments = []) {
  rmSync(dest, { recursive: true, force: true });
  copyAssetTree(source, dest, excludedSegments);
  requireAsset(
    countFiles(dest) > 0,
    `${description} copied to ${dest}`,
    'The copy produced no files; refusing to ship an incomplete bundle.',
  );
}

// Validate every required asset BEFORE mutating bundle/: failing midway
// (e.g. policies missing after .sb profiles were already replaced) would
// destroy the previous bundle and leave a partial one next to the old
// imperio.js, looking runnable. A failed run must leave bundle/ intact.
//
// Sandbox definitions live in package sources only: the copies that
// scripts/copy_files.js puts in packages/*/dist/src (and anything under
// node_modules) must not count, or bundling after a normal build finds
// every profile twice and fails on duplicate basenames.
const sbFiles = glob.sync('packages/**/*.sb', {
  cwd: root,
  ignore: ['**/node_modules/**', '**/dist/**'],
  nocase: true,
});
// The runtime looks profiles up by their lowercase .sb name: an
// extra.SB matched only case-insensitively would ship under a name
// nothing loads, so fail instead of silently bundling it (or, without
// nocase, silently missing it altogether).
for (const file of sbFiles) {
  requireAsset(
    file.endsWith('.sb'),
    `sandbox definition name (${file})`,
    'Rename the profile to a lowercase .sb extension so it is bundled and found at runtime.',
  );
}
requireAsset(
  sbFiles.length > 0,
  'sandbox definitions (packages/**/*.sb)',
  'The CLI sandbox profiles must be present in the checkout to bundle.',
);
// Profiles are copied flat into bundle/, so two packages shipping the
// same basename would silently overwrite each other and lose a profile.
const sbBasenames = sbFiles.map((file) => basename(file).toLowerCase());
requireAsset(
  new Set(sbBasenames).size === sbBasenames.length,
  `unique sandbox profile names (${sbFiles.join(', ')})`,
  'Duplicate .sb basenames would overwrite each other in bundle/.',
);
for (const file of sbFiles) {
  requireNonEmptyFile(join(root, file), 'sandbox definition');
}
const policyFiles = glob.sync('packages/core/src/policy/policies/*.toml', {
  cwd: root,
  nocase: true,
});
for (const file of policyFiles) {
  requireAsset(
    file.endsWith('.toml'),
    `policy definition name (${file})`,
    'Rename the policy to a lowercase .toml extension so it is bundled and loaded at runtime.',
  );
}
requireAsset(
  policyFiles.length > 0,
  'policy definitions (packages/core/src/policy/policies/*.toml)',
  'Bundling with zero policies would ship a CLI/a2a-server without its policy engine definitions.',
);
for (const file of policyFiles) {
  requireNonEmptyFile(join(root, file), 'policy definition');
}
// Policies are copied flat into bundle/policies/: names differing only
// by case overwrite each other on case-insensitive filesystems.
const policyBasenames = policyFiles.map((file) => basename(file).toLowerCase());
requireAsset(
  new Set(policyBasenames).size === policyBasenames.length,
  `unique policy definition names (${policyFiles.join(', ')})`,
  'Duplicate .toml basenames (case-insensitive) would overwrite each other in bundle/policies/.',
);
const docsSrc = join(root, 'docs');
requireAssetDir(docsSrc, 'documentation');
requireAsset(countFiles(docsSrc) > 0, `documentation files (${docsSrc})`);
const builtinSkillsSrc = join(root, 'packages/core/src/skills/builtin');
requireAssetDir(builtinSkillsSrc, 'built-in skills');
requireAsset(
  countFiles(builtinSkillsSrc) > 0,
  `built-in skill files (${builtinSkillsSrc})`,
);
const bundleMcpSrc = join(root, 'packages/core/dist/bundled');
if (!existsSync(bundleMcpSrc) || readdirSync(bundleMcpSrc).length === 0) {
  console.error(
    `Error: chrome-devtools-mcp bundle not found or empty at ${bundleMcpSrc}.\n` +
      `Run "npm run bundle:browser-mcp -w @imperio-pro/imperio-pro-core" first.`,
  );
  process.exit(1);
}
// A non-empty directory is not enough: without the exact outputs of
// bundle-browser-mcp.mjs the shipped browser agent cannot start.
requireNonEmptyFile(
  join(bundleMcpSrc, 'chrome-devtools-mcp.mjs'),
  'bundled chrome-devtools-mcp entry',
);
requireNonEmptyFile(
  join(bundleMcpSrc, 'third_party', 'index.js'),
  'bundled chrome-devtools-mcp third_party assets',
);
const extensionExamplesSrc = join(
  root,
  'packages/cli/src/commands/extensions/examples',
);
const EXCLUDED_EXAMPLE_DIRS = ['node_modules', 'dist'];
requireAssetDir(extensionExamplesSrc, 'extension examples');
function countExampleFiles(dir, ancestors = new Set()) {
  let real;
  try {
    real = realpathSync(dir);
  } catch {
    return 0;
  }
  if (ancestors.has(real)) {
    return 0;
  }
  ancestors.add(real);
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_EXAMPLE_DIRS.includes(entry.name)) {
      continue;
    }
    const entryPath = join(dir, entry.name);
    let stat;
    try {
      stat = statSync(entryPath);
    } catch {
      continue;
    }
    total += stat.isDirectory() ? countExampleFiles(entryPath, ancestors) : 1;
  }
  ancestors.delete(real);
  return total;
}
requireAsset(
  countExampleFiles(extensionExamplesSrc) > 0,
  `extension example files (${extensionExamplesSrc})`,
  'Examples holding only excluded directories would copy zero files.',
);
validateAssetTree(docsSrc, 'documentation', [], ['.md', '.json', '.toml']);
validateAssetTree(
  builtinSkillsSrc,
  'built-in skills',
  [],
  ['.md', '.json', '.toml'],
);
validateAssetTree(
  bundleMcpSrc,
  'bundled chrome-devtools-mcp',
  [],
  ['.js', '.mjs', '.cjs', '.json'],
);
validateAssetTree(
  extensionExamplesSrc,
  'extension examples',
  EXCLUDED_EXAMPLE_DIRS,
  ['.md', '.json', '.toml'],
);

function requireRealDir(dir, description) {
  if (existsSync(dir)) {
    const lst = lstatSync(dir);
    requireAsset(
      lst.isDirectory() && !lst.isSymbolicLink(),
      `${description} (${dir})`,
      'It must be a real directory, not a symlink or file; refusing to delete or write through it.',
    );
  }
}
requireRealDir(bundleDir, 'bundle directory');
requireRealDir(join(bundleDir, 'worker'), 'bundle worker directory');
requireRealDir(
  join(root, 'packages/a2a-server/dist'),
  'a2a-server dist directory',
);

// This script is the last bundle step (package.json "bundle": esbuild,
// then copy_bundle_assets): assembling assets around a missing, empty or
// symlinked imperio.js/worker/a2a-server would exit 0 and ship a bundle
// with no CLI in it if the earlier esbuild failure was ignored. The
// outputs must be real non-empty files, not links into the checkout.
function requireBundleOutput(file, description) {
  let ok = false;
  try {
    const lst = lstatSync(file);
    ok = lst.isFile() && !lst.isSymbolicLink() && lst.size > 0;
    accessSync(file, constants.R_OK);
  } catch {
    ok = false;
  }
  requireAsset(
    ok,
    `${description} (${file})`,
    'Run the esbuild bundle step first; refusing to assemble assets around a missing bundle output.',
  );
}
requireBundleOutput(join(bundleDir, 'imperio.js'), 'bundled CLI entry');
requireBundleOutput(
  join(bundleDir, 'worker', 'worker-entry.js'),
  'bundled worker entry',
);
requireBundleOutput(
  join(root, 'packages/a2a-server/dist/a2a-server.mjs'),
  'bundled a2a-server entry',
);
// The three entries being healthy is not enough when this script runs
// without a fresh esbuild sweep: an empty chunk, a symlinked file or a
// stale foreign file next to imperio.js ships wholesale via
// package.json "files": ["bundle/"] and breaks (or leaks) at runtime.
// Asset directories and flat .sb profiles are replaced below; every
// other entry in bundle/ and bundle/worker/ must be a regular
// non-empty file or a real directory holding such files.
const BUNDLE_ASSET_DIRS = [
  'docs',
  'builtin',
  'bundled',
  'examples',
  'policies',
];
function validateBundleOutputs(dir, isBundleRoot) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const entryPath = join(dir, entry.name);
    if (isBundleRoot && BUNDLE_ASSET_DIRS.includes(entry.name)) {
      continue;
    }
    if (isBundleRoot && entry.name.endsWith('.sb')) {
      continue;
    }
    if (entry.isDirectory()) {
      validateBundleOutputs(entryPath, false);
    } else {
      let ok = false;
      try {
        const lst = lstatSync(entryPath);
        ok = lst.isFile() && !lst.isSymbolicLink() && lst.size > 0;
      } catch {
        ok = false;
      }
      requireAsset(
        ok,
        `bundled output (${entryPath})`,
        'Bundle outputs must be regular non-empty files; refusing to ship an empty, symlinked or stale file in bundle/. Re-run the esbuild bundle step.',
      );
    }
  }
}
validateBundleOutputs(bundleDir, true);
// Same for a2a-server dist scripts next to the entry (policies/ is
// replaced below).
for (const entry of readdirSync(join(root, 'packages/a2a-server/dist'), {
  withFileTypes: true,
})) {
  if (entry.isDirectory()) {
    continue;
  }
  // dist/.last_build is the build system's empty completion marker
  // (scripts/build_package.js writes it empty on purpose); it is not a
  // shipped output, so the non-empty rule does not apply to it.
  if (entry.name === '.last_build') {
    continue;
  }
  const entryPath = join(root, 'packages/a2a-server/dist', entry.name);
  let ok = false;
  try {
    const lst = lstatSync(entryPath);
    ok = lst.isFile() && !lst.isSymbolicLink() && lst.size > 0;
  } catch {
    ok = false;
  }
  requireAsset(
    ok,
    `bundled a2a-server output (${entryPath})`,
    'a2a-server dist outputs must be regular non-empty files; refusing to ship an empty or symlinked file.',
  );
}

// All assets validated; only now mutate bundle/.
if (!existsSync(bundleDir)) {
  mkdirSync(bundleDir);
}

// 1. Copy Sandbox definitions (.sb)
// Drop profiles from a previous bundle whose source was renamed/removed.
for (const entry of readdirSync(bundleDir)) {
  if (entry.endsWith('.sb')) {
    rmSync(join(bundleDir, entry), { force: true });
  }
}
for (const file of sbFiles) {
  copyFileSync(join(root, file), join(bundleDir, basename(file)));
}

// 2. Copy Policy definitions (.toml)
const policyDir = join(bundleDir, 'policies');
// Replace, never merge: stale policies from a previous bundle must not ship.
rmSync(policyDir, { recursive: true, force: true });
mkdirSync(policyDir);

for (const file of policyFiles) {
  copyFileSync(join(root, file), join(policyDir, basename(file)));
}

console.log(`Copied ${policyFiles.length} policy files to bundle/policies/`);

// Also copy policies to a2a-server dist directory for bundled execution
const a2aPolicyDir = join(root, 'packages/a2a-server/dist/policies');
rmSync(a2aPolicyDir, { recursive: true, force: true });
mkdirSync(a2aPolicyDir, { recursive: true });
for (const file of policyFiles) {
  copyFileSync(join(root, file), join(a2aPolicyDir, basename(file)));
}
console.log(
  `Copied ${policyFiles.length} policy files to packages/a2a-server/dist/policies/`,
);

// 3. Copy Documentation (docs/)
const docsDest = join(bundleDir, 'docs');
replaceAssetDir(docsSrc, docsDest, 'documentation');
console.log('Copied docs to bundle/docs/');

// 4. Copy Built-in Skills (packages/core/src/skills/builtin)
const builtinSkillsDest = join(bundleDir, 'builtin');
replaceAssetDir(builtinSkillsSrc, builtinSkillsDest, 'built-in skills');
console.log('Copied built-in skills to bundle/builtin/');

// 5. Copy bundled chrome-devtools-mcp
const bundleMcpDest = join(bundleDir, 'bundled');
replaceAssetDir(bundleMcpSrc, bundleMcpDest, 'bundled chrome-devtools-mcp');
console.log('Copied bundled chrome-devtools-mcp to bundle/bundled/');

// 6. Copy Extension Examples
const extensionExamplesDest = join(bundleDir, 'examples');
replaceAssetDir(
  extensionExamplesSrc,
  extensionExamplesDest,
  'extension examples',
  EXCLUDED_EXAMPLE_DIRS,
);
console.log('Copied extension examples to bundle/examples/');

console.log('Assets copied to bundle/');
