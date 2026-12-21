/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootDir = path.resolve(__dirname, '..');
const rootReal = fs.realpathSync(rootDir);

function fail(message) {
  console.error(message);
  process.exit(1);
}

function isWithinRoot(real) {
  const rel = path.relative(rootReal, real);
  return (
    rel === '' ||
    (rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel))
  );
}

// Validate every copy before performing any of them: a missing, empty or
// escaping source, or a symlinked destination, must fail the whole
// preparation instead of shipping a package with a truncated
// README/LICENSE/.npmrc -- or writing through a destination symlink to
// a file outside the repository -- while exiting 0 (same fail-closed
// rule as scripts/copy_bundle_assets.js).
function planCopies(packageName, filesToCopy) {
  const packageDir = path.resolve(rootDir, 'packages', packageName);
  let packageLst;
  try {
    packageLst = fs.lstatSync(packageDir);
  } catch {
    fail(`Error: Package directory not found at ${packageDir}`);
  }
  if (
    packageLst.isSymbolicLink() ||
    !packageLst.isDirectory() ||
    !isWithinRoot(fs.realpathSync(packageDir))
  ) {
    fail(
      `Error: Package directory is not a real directory inside the repository: ${packageDir}`,
    );
  }
  return Object.entries(filesToCopy).map(([source, dest]) => {
    const sourcePath = path.resolve(rootDir, source);
    const destPath = path.resolve(packageDir, dest);
    let sourceStat;
    try {
      sourceStat = fs.statSync(sourcePath);
      fs.accessSync(sourcePath, fs.constants.R_OK);
    } catch {
      fail(
        `Error: Required package file not found or unreadable: ${sourcePath}`,
      );
    }
    if (!sourceStat.isFile() || sourceStat.size === 0) {
      fail(
        `Error: Required package file is empty or not a regular file: ${sourcePath}. ` +
          'Refusing to prepare a package with a truncated file.',
      );
    }
    if (!isWithinRoot(fs.realpathSync(sourcePath))) {
      fail(
        `Error: Required package file resolves outside the repository: ${sourcePath}. ` +
          'Refusing to ship files from outside the checkout.',
      );
    }
    if (fs.existsSync(destPath)) {
      const destLst = fs.lstatSync(destPath);
      if (destLst.isSymbolicLink() || !destLst.isFile()) {
        fail(
          `Error: Refusing to copy over ${destPath}: it is not a regular file ` +
            '(symlink or directory). Remove it and re-run.',
        );
      }
    }
    return { source, packageName, sourcePath, destPath };
  });
}

const plan = [
  // Prepare 'core' package
  ...planCopies('core', {
    'README.md': 'README.md',
    LICENSE: 'LICENSE',
    '.npmrc': '.npmrc',
  }),
  // Prepare 'cli' package
  ...planCopies('cli', {
    'README.md': 'README.md',
    LICENSE: 'LICENSE',
  }),
];

for (const { source, packageName, sourcePath, destPath } of plan) {
  console.log(`Preparing package: ${packageName}`);
  try {
    fs.copyFileSync(sourcePath, destPath);
    console.log(`Copied ${source} to packages/${packageName}/`);
  } catch (err) {
    console.error(`Error copying ${source}:`, err);
    process.exit(1);
  }
}

console.log('Successfully prepared all packages.');
