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

function copyFilesRecursive(source, target) {
  if (!fs.existsSync(target)) {
    fs.mkdirSync(target, { recursive: true });
  }

  const items = fs.readdirSync(source, { withFileTypes: true });

  for (const item of items) {
    const sourcePath = path.join(source, item.name);
    const targetPath = path.join(target, item.name);

    if (item.isDirectory()) {
      copyFilesRecursive(sourcePath, targetPath);
    } else if (extensionsToCopy.includes(path.extname(item.name))) {
      fs.copyFileSync(sourcePath, targetPath);
    }
  }
}

// Required package assets must fail closed: a missing or empty source
// directory would otherwise produce an incomplete dist that still exits 0
// (same rule as scripts/copy_bundle_assets.js). This applies to the
// package source itself, not only to the cli/core asset subdirectories
// below: an empty src/ copies "successfully" and exits 0 today.
function requireAssetDir(source, label) {
  const hasFile =
    fs.existsSync(source) &&
    fs
      .readdirSync(source, { recursive: true, withFileTypes: true })
      .some((item) => item.isFile());
  if (!hasFile) {
    console.error(
      `Required ${label} not found or empty: ${source}. ` +
        'Refusing to produce an incomplete dist.',
    );
    process.exit(1);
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

// Copying merges into the previous dist: an asset renamed or removed in
// src would keep shipping from dist/src forever. Drop the asset files
// this script owns before copying; tsc outputs (.js/.d.ts) are untouched.
function removeStaleAssets(target) {
  if (!fs.existsSync(target)) {
    return;
  }
  for (const item of fs.readdirSync(target, { withFileTypes: true })) {
    const targetPath = path.join(target, item.name);
    if (item.isDirectory()) {
      removeStaleAssets(targetPath);
    } else if (extensionsToCopy.includes(path.extname(item.name))) {
      fs.rmSync(targetPath, { force: true });
    }
  }
}
removeStaleAssets(targetDir);

copyFilesRecursive(sourceDir, targetDir);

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
  fs.cpSync(examplesSource, examplesTarget, { recursive: true });
}

// Copy built-in skills for the core package.
if (packageName === 'core') {
  const builtinSkillsTarget = path.join(targetDir, 'skills', 'builtin');
  // Replace, never merge: removed built-in skills must not keep shipping.
  fs.rmSync(builtinSkillsTarget, { recursive: true, force: true });
  fs.cpSync(builtinSkillsSource, builtinSkillsTarget, { recursive: true });
}

console.log('Successfully copied files.');
