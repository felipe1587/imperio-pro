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
  copyFileSync,
  existsSync,
  mkdirSync,
  cpSync,
  readdirSync,
  rmSync,
  statSync,
} from 'node:fs';
import { dirname, join, basename, sep } from 'node:path';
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

// A required asset that exists but is empty (truncated checkout/copy) or a
// bundled directory holding only stray files copies "successfully" and
// still ships a broken bundle, so required files must exist non-empty.
function requireNonEmptyFile(file, description) {
  requireAsset(
    existsSync(file) && statSync(file).isFile() && statSync(file).size > 0,
    `${description} (${file})`,
    'The file must exist and be non-empty in the checkout to bundle.',
  );
}

function countFiles(dir) {
  if (!existsSync(dir)) {
    return 0;
  }
  return readdirSync(dir, { withFileTypes: true }).reduce(
    (total, entry) =>
      total + (entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1),
    0,
  );
}

// Copying into a previous bundle merges stale files (renamed/removed
// sources would keep shipping) and a source holding only empty or
// excluded subdirectories copies zero files with exit 0. Replace the
// destination outright and require at least one copied file.
function replaceAssetDir(source, dest, description, options = {}) {
  rmSync(dest, { recursive: true, force: true });
  cpSync(source, dest, { recursive: true, dereference: true, ...options });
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
});
requireAsset(
  sbFiles.length > 0,
  'sandbox definitions (packages/**/*.sb)',
  'The CLI sandbox profiles must be present in the checkout to bundle.',
);
// Profiles are copied flat into bundle/, so two packages shipping the
// same basename would silently overwrite each other and lose a profile.
const sbBasenames = sbFiles.map((file) => basename(file));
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
});
requireAsset(
  policyFiles.length > 0,
  'policy definitions (packages/core/src/policy/policies/*.toml)',
  'Bundling with zero policies would ship a CLI/a2a-server without its policy engine definitions.',
);
for (const file of policyFiles) {
  requireNonEmptyFile(join(root, file), 'policy definition');
}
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
function countExampleFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).reduce((total, entry) => {
    if (EXCLUDED_EXAMPLE_DIRS.includes(entry.name)) {
      return total;
    }
    return (
      total +
      (entry.isDirectory() ? countExampleFiles(join(dir, entry.name)) : 1)
    );
  }, 0);
}
requireAsset(
  countExampleFiles(extensionExamplesSrc) > 0,
  `extension example files (${extensionExamplesSrc})`,
  'Examples holding only excluded directories would copy zero files.',
);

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
  {
    // Match whole path segments only: a substring match would also drop
    // legitimate example files whose names merely contain e.g. "dist".
    filter: (src) =>
      !src
        .split(sep)
        .some((segment) => EXCLUDED_EXAMPLE_DIRS.includes(segment)),
  },
);
console.log('Copied extension examples to bundle/examples/');

console.log('Assets copied to bundle/');
