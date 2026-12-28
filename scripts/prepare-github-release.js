/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  cpSync,
  lstatSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function requireRealDir(dir, label) {
  let stat;
  try {
    stat = lstatSync(dir);
  } catch {
    fail(`${label} directory not found: ${dir}`);
  }
  if (!stat.isDirectory()) {
    fail(`${label} is not a real directory (symlink or file): ${dir}`);
  }
}

function readManifest(relPath, label) {
  const filePath = resolve(rootDir, relPath);
  let stat;
  try {
    stat = lstatSync(filePath);
  } catch {
    fail(`${label} manifest not found: ${relPath}`);
  }
  if (!stat.isFile()) {
    fail(`${label} manifest is not a regular file: ${relPath}`);
  }
  let data;
  try {
    data = JSON.parse(readFileSync(filePath, 'utf-8'));
  } catch (e) {
    fail(`${label} manifest is not valid JSON (${relPath}): ${e.message}`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    fail(`${label} manifest is not a JSON object: ${relPath}`);
  }
  return data;
}

function checkManifest(data, label, expectedName, expectedVersion) {
  if (data.name !== expectedName) {
    fail(
      `${label} manifest is ${data.name ?? '(unnamed)'}, expected ${expectedName}; refusing to prepare the wrong package.`,
    );
  }
  if (typeof data.version !== 'string' || !SEMVER.test(data.version)) {
    fail(`${label} manifest has no valid semver version: ${data.version}`);
  }
  if (expectedVersion && data.version !== expectedVersion) {
    fail(
      `${label} version ${data.version} does not match root version ${expectedVersion}.`,
    );
  }
}

function writeManifest(relPath, data) {
  const filePath = resolve(rootDir, relPath);
  const tempPath = `${filePath}.tmp-${process.pid}`;
  writeFileSync(tempPath, JSON.stringify(data, null, 2) + '\n', {
    flag: 'wx',
  });
  renameSync(tempPath, filePath);
}

// Validate the bundle before anything is copied or rewritten: an empty or
// entry-less bundle/ used to produce a "successful" release package whose
// bin pointed at a file that does not exist.
function validateBundle() {
  const sourceBundleDir = resolve(rootDir, 'bundle');
  requireRealDir(sourceBundleDir, 'bundle/');
  const entry = join(sourceBundleDir, 'imperio.js');
  let stat;
  try {
    stat = lstatSync(entry);
  } catch {
    fail('bundle/imperio.js not found. Please run `npm run bundle` first.');
  }
  if (!stat.isFile() || stat.size === 0) {
    fail('bundle/imperio.js is not a non-empty regular file.');
  }
  const stack = [sourceBundleDir];
  while (stack.length > 0) {
    const dir = stack.pop();
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const itemPath = join(dir, item.name);
      if (item.isSymbolicLink()) {
        fail(
          `bundle contains a symlink (${itemPath}); refusing to ship a link that may point outside the release.`,
        );
      }
      if (item.isDirectory()) stack.push(itemPath);
      else if (!item.isFile()) fail(`bundle contains a non-file: ${itemPath}`);
    }
  }
  return sourceBundleDir;
}

function copyBundleIntoCli(sourceBundleDir) {
  const cliDir = resolve(rootDir, 'packages/cli');
  requireRealDir(cliDir, 'packages/cli');
  const destBundleDir = join(cliDir, 'bundle');
  try {
    const stat = lstatSync(destBundleDir);
    if (!stat.isDirectory()) {
      fail(
        'packages/cli/bundle exists and is not a real directory; refusing to delete through it.',
      );
    }
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const tempDest = join(cliDir, `.bundle.tmp-${process.pid}`);
  cpSync(sourceBundleDir, tempDest, { recursive: true, dereference: false });
  const copiedEntry = join(tempDest, 'imperio.js');
  const copiedStat = lstatSync(copiedEntry);
  if (!copiedStat.isFile() || copiedStat.size === 0) {
    rmSync(tempDest, { recursive: true, force: true });
    fail('Copied bundle is missing a non-empty imperio.js.');
  }
  rmSync(destBundleDir, { recursive: true, force: true });
  renameSync(tempDest, destBundleDir);
  console.log('Copied bundle/ directory to packages/cli/');
}

function inheritedOptionalDependencies(rootPkg) {
  const optionalDependencies = rootPkg.optionalDependencies;
  if (
    !optionalDependencies ||
    typeof optionalDependencies !== 'object' ||
    Array.isArray(optionalDependencies) ||
    Object.keys(optionalDependencies).length === 0
  ) {
    fail(
      'Root package.json has no optionalDependencies to inherit; the bundled CLI would ship without its native dependencies.',
    );
  }
  for (const [name, range] of Object.entries(optionalDependencies)) {
    if (typeof range !== 'string' || range.trim() === '') {
      fail(`Root optionalDependency ${name} has an invalid range: ${range}`);
    }
  }
  const inherited = { ...optionalDependencies };
  delete inherited['imperio-pro-devtools'];
  delete inherited['@imperio-pro/imperio-pro-devtools'];
  if (Object.keys(inherited).length === 0) {
    fail('No optionalDependencies left to inherit after excluding devtools.');
  }
  return inherited;
}

function prepareCliManifest(rootPkg, optionalDependencies) {
  const cliPkg = readManifest('packages/cli/package.json', 'cli');
  checkManifest(cliPkg, 'cli', '@imperio-pro/imperio-pro', rootPkg.version);
  cliPkg.files = ['bundle/'];
  cliPkg.bin = {
    imperio: 'bundle/imperio.js',
  };
  delete cliPkg.dependencies;
  delete cliPkg.devDependencies;
  delete cliPkg.scripts;
  delete cliPkg.main;
  delete cliPkg.config;
  cliPkg.optionalDependencies = optionalDependencies;
  return cliPkg;
}

// --- Preflight everything before mutating the tree. ---
const rootPkg = readManifest('package.json', 'root');
checkManifest(rootPkg, 'root', '@imperio-pro/imperio-pro');
const optionalDependencies = inheritedOptionalDependencies(rootPkg);
const cliPkg = prepareCliManifest(rootPkg, optionalDependencies);

// Core and A2A keep their own names/versions: verify them instead of
// overwriting the name, which used to mask a wrong or stale manifest.
const corePkg = readManifest('packages/core/package.json', 'core');
checkManifest(
  corePkg,
  'core',
  '@imperio-pro/imperio-pro-core',
  rootPkg.version,
);
const a2aPkg = readManifest('packages/a2a-server/package.json', 'a2a-server');
checkManifest(
  a2aPkg,
  'a2a-server',
  '@imperio-pro/imperio-pro-a2a-server',
  rootPkg.version,
);
requireRealDir(resolve(rootDir, 'packages/core'), 'packages/core');
const coreNpmrcPath = resolve(rootDir, 'packages/core/.npmrc');
try {
  if (!lstatSync(coreNpmrcPath).isFile()) {
    fail('packages/core/.npmrc exists and is not a regular file.');
  }
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}
const sourceBundleDir = validateBundle();

// --- Mutate: bundle, registry pointer, then the CLI manifest. The CLI
// bundle externalizes the same native optional dependencies on the GitHub
// registry as on npm, so it inherits them here too. ---
copyBundleIntoCli(sourceBundleDir);
writeFileSync(
  coreNpmrcPath,
  '@imperio-pro:registry=https://npm.pkg.github.com/\n',
);
console.log('Wrote .npmrc for @imperio-pro scope to packages/core/');
writeManifest('packages/cli/package.json', cliPkg);

const written = readManifest('packages/cli/package.json', 'cli');
if (
  written.bin?.imperio !== 'bundle/imperio.js' ||
  !written.files?.includes('bundle/') ||
  !written.optionalDependencies
) {
  fail('packages/cli/package.json was not prepared as expected.');
}
console.log('Successfully prepared packages for GitHub release.');
