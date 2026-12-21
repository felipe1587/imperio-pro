#!/usr/bin/env node

/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

// Copyright 2025 Google LLC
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

import fs from 'node:fs';
import path from 'node:path';

const sourceDir = path.join('src');
const targetDir = path.join('dist', 'src');

const extensionsToCopy = ['.md', '.json', '.sb', '.toml', '.cs', '.exe'];

// Asset extensions match case-insensitively: a PROMPT.MD or policy.TOML
// in src is an asset the runtime expects in dist, and silently dropping
// it (exit 0, incomplete dist) is worse than copying it under its name.
function isCopyableAsset(name) {
  return extensionsToCopy.includes(path.extname(name).toLowerCase());
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function isWithinDir(parent, child) {
  const rel = path.relative(parent, child);
  return (
    rel === '' ||
    (rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel))
  );
}

// Assets may symlink to shared files elsewhere in the checkout, but a
// symlink resolving outside the repository would be dereferenced by the
// copy and ship content that was never in the repo (same rule as
// scripts/copy_bundle_assets.js). This script runs from packages/<pkg>,
// so the repository root is two levels up when it exists.
const repoRoot = fs.existsSync(path.join('..', '..'))
  ? fs.realpathSync(path.join('..', '..'))
  : fs.realpathSync(process.cwd());

// Walk a source tree before touching dist and fail closed on anything
// the copy would silently drop or ship broken: broken/cyclic/escaping
// symlinks (cpSync copies them as dangling or absolute build-machine
// links), special files, unreadable entries and empty asset files (a
// truncated .md/.toml/.sb copies "successfully" and breaks at runtime).
// Symlinked directories are followed: Dirent.isDirectory() is false for
// them, so the old recursive copy skipped their assets with exit 0.
function validateSourceTree(source, label, ancestors = new Set()) {
  let real;
  try {
    real = fs.realpathSync(source);
    fs.accessSync(source, fs.constants.R_OK | fs.constants.X_OK);
  } catch {
    fail(
      `Required ${label} not found or unreadable: ${source}. ` +
        'Refusing to produce an incomplete dist.',
    );
  }
  if (!isWithinDir(repoRoot, real)) {
    fail(
      `Required ${label} resolves outside the repository: ${source} -> ${real}. ` +
        'Refusing to ship files from outside the checkout.',
    );
  }
  if (ancestors.has(real)) {
    fail(
      `Required ${label} contains a symlink cycle: ${source} -> ${real}. ` +
        'Refusing to produce an incomplete dist.',
    );
  }
  ancestors.add(real);
  let fileCount = 0;
  const seenNames = new Map();
  for (const item of fs.readdirSync(source, { withFileTypes: true })) {
    // Sibling names differing only by case (Prompt.md vs prompt.md)
    // overwrite each other in dist on case-insensitive filesystems
    // (Windows/macOS), silently losing one asset with exit 0.
    const folded = item.name.toLowerCase();
    if (seenNames.has(folded)) {
      fail(
        `Case-colliding names in ${label}: ${seenNames.get(folded)} and ` +
          `${item.name} in ${source}. They would overwrite each other ` +
          'in dist on a case-insensitive filesystem.',
      );
    }
    seenNames.set(folded, item.name);
    const itemPath = path.join(source, item.name);
    const lst = fs.lstatSync(itemPath);
    let stat;
    try {
      stat = fs.statSync(itemPath);
    } catch {
      fail(
        `Broken symlink in ${label}: ${itemPath}. ` +
          'It would ship as a dangling symlink in dist.',
      );
    }
    if (lst.isSymbolicLink()) {
      const targetReal = fs.realpathSync(itemPath);
      if (!isWithinDir(repoRoot, targetReal)) {
        fail(
          `Symlink in ${label} points outside the repository: ` +
            `${itemPath} -> ${targetReal}. ` +
            'Refusing to ship files from outside the checkout.',
        );
      }
    }
    if (stat.isDirectory()) {
      fileCount += validateSourceTree(itemPath, label, ancestors);
    } else if (stat.isFile()) {
      fileCount += 1;
      try {
        fs.accessSync(itemPath, fs.constants.R_OK);
      } catch {
        fail(`Unreadable file in ${label}: ${itemPath}.`);
      }
      if (isCopyableAsset(item.name) && stat.size === 0) {
        fail(
          `Empty asset file in ${label}: ${itemPath}. ` +
            'Refusing to ship a truncated asset in dist.',
        );
      }
    } else {
      fail(
        `Only regular files and directories can be package assets: ${itemPath}.`,
      );
    }
  }
  ancestors.delete(real);
  return fileCount;
}

// Required package assets must fail closed: a missing or empty source
// directory would otherwise produce an incomplete dist that still exits 0
// (same rule as scripts/copy_bundle_assets.js). This applies to the
// package source itself, not only to the cli/core asset subdirectories
// below: an empty src/ copies "successfully" and exits 0 today.
function requireAssetDir(source, label) {
  if (validateSourceTree(source, label) === 0) {
    fail(
      `Required ${label} not found or empty: ${source}. ` +
        'Refusing to produce an incomplete dist.',
    );
  }
}

// Copy entry by entry, following validated symlinks so the shipped dist
// holds regular files, never links into the build machine. With
// `allFiles` every file is copied (example extensions, built-in skills);
// otherwise only asset extensions are.
function copyTreeRecursive(source, target, allFiles) {
  fs.mkdirSync(target, { recursive: true });
  for (const item of fs.readdirSync(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, item.name);
    const targetPath = path.join(target, item.name);
    if (fs.statSync(sourcePath).isDirectory()) {
      copyTreeRecursive(sourcePath, targetPath, allFiles);
    } else if (allFiles || isCopyableAsset(item.name)) {
      fs.copyFileSync(sourcePath, targetPath);
    }
  }
}

const packageName = path.basename(process.cwd());
const examplesSource = path.join(
  sourceDir,
  'commands',
  'extensions',
  'examples',
);
const builtinSkillsSource = path.join(sourceDir, 'skills', 'builtin');

// Validate every required source before touching dist: failing after a
// partial copy would leave a dist that looks built but is incomplete.
requireAssetDir(sourceDir, 'package source directory');
if (packageName === 'cli') {
  requireAssetDir(examplesSource, 'example extensions');
}
if (packageName === 'core') {
  requireAssetDir(builtinSkillsSource, 'built-in skills');
}

// A symlinked dist/ or dist/src would make every write below land
// outside the package (and the stale-asset cleanup delete there) while
// the package itself ships without assets, still exiting 0.
for (const dir of ['dist', targetDir]) {
  if (fs.existsSync(dir)) {
    const lst = fs.lstatSync(dir);
    if (lst.isSymbolicLink() || !lst.isDirectory()) {
      fail(
        `Refusing to copy into ${dir}: it is not a real directory ` +
          '(symlink or file). Remove it and rebuild.',
      );
    }
  }
}

// Copying merges into the previous dist: an asset renamed or removed in
// src would keep shipping from dist/src forever. Drop the asset files
// this script owns before copying; tsc outputs (.js/.d.ts) are untouched.
// Symlinked directories in dist/src are removed as links, never followed:
// stale assets behind them would otherwise survive (or be deleted from
// wherever the link points).
// Files tsc emits next to the copied assets; everything else regular
// in dist/src is stale or foreign and must not ship.
function isTscOutput(name) {
  return /\.(?:js|mjs|cjs|d\.ts|d\.mts|d\.cts)(?:\.map)?$/.test(name);
}

function removeStaleAssets(target) {
  if (!fs.existsSync(target)) {
    return;
  }
  for (const item of fs.readdirSync(target, { withFileTypes: true })) {
    const targetPath = path.join(target, item.name);
    if (item.isSymbolicLink()) {
      // Every symlink, not only directory/asset ones: a stale link with
      // a non-asset name (evil.txt -> /etc/hostname) is not a tsc output
      // and would otherwise ship in dist as a pointer into the build
      // machine.
      fs.rmSync(targetPath, { force: true });
    } else if (item.isDirectory()) {
      removeStaleAssets(targetPath);
    } else if (isCopyableAsset(item.name) || !isTscOutput(item.name)) {
      // A stale regular file with a non-asset name (evil.txt, an old
      // config.yaml) is not a tsc output either: leaving it ships it
      // in dist forever. Only compiled outputs survive the cleanup;
      // assets are recopied from src right after.
      fs.rmSync(targetPath, { force: true });
    }
  }
}
removeStaleAssets(targetDir);

copyTreeRecursive(sourceDir, targetDir, false);

// Copy example extensions into the bundle.
if (packageName === 'cli') {
  const examplesTarget = path.join(
    targetDir,
    'commands',
    'extensions',
    'examples',
  );
  // Replace, never merge: removed examples must not keep shipping.
  fs.rmSync(examplesTarget, { recursive: true, force: true });
  copyTreeRecursive(examplesSource, examplesTarget, true);
}

// Copy built-in skills for the core package.
if (packageName === 'core') {
  const builtinSkillsTarget = path.join(targetDir, 'skills', 'builtin');
  // Replace, never merge: removed built-in skills must not keep shipping.
  fs.rmSync(builtinSkillsTarget, { recursive: true, force: true });
  copyTreeRecursive(builtinSkillsSource, builtinSkillsTarget, true);
}

console.log('Successfully copied files.');
