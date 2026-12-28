/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFileSync, execSync } from 'node:child_process';
import { lstatSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Bump the root and every workspace package to one consistent version and
// sync the sandbox image tag. Everything is validated before the first
// mutation: a partial bump reported as success is worse than no bump.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VERSION_TYPES = ['patch', 'minor', 'major', 'prerelease'];
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;
const PACKAGE_NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function runNpm(args) {
  console.log(`> npm ${args.join(' ')}`);
  if (process.platform === 'win32') {
    // npm is a .cmd shim on Windows and cannot be exec'd without a shell.
    // Every argument reaching here is allowlist/regex validated above.
    execSync(`npm ${args.join(' ')}`, { stdio: 'inherit', cwd: root });
  } else {
    execFileSync('npm', args, { stdio: 'inherit', cwd: root });
  }
}

function readManifest(filePath, label) {
  let stat;
  try {
    stat = lstatSync(filePath);
  } catch {
    fail(`${label} manifest not found: ${filePath}`);
  }
  if (!stat.isFile()) {
    fail(`${label} manifest is not a regular file: ${filePath}`);
  }
  let data;
  try {
    data = JSON.parse(readFileSync(filePath, 'utf-8'));
  } catch (e) {
    fail(`${label} manifest is not valid JSON (${filePath}): ${e.message}`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    fail(`${label} manifest is not a JSON object: ${filePath}`);
  }
  return data;
}

function writeManifest(filePath, data) {
  writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n');
}

function checkManifest(data, label, expectedName) {
  if (typeof data.name !== 'string' || !PACKAGE_NAME.test(data.name)) {
    fail(`${label} manifest has no valid package name.`);
  }
  if (expectedName && data.name !== expectedName) {
    fail(
      `${label} manifest is ${data.name}, expected ${expectedName}; refusing to version the wrong package.`,
    );
  }
  if (typeof data.version !== 'string' || !SEMVER.test(data.version)) {
    fail(`${label} manifest has no valid semver version: ${data.version}`);
  }
}

// Replace (or append) the tag of a container image reference, preserving a
// registry port: localhost:5000/img -> localhost:5000/img:<version>, never
// localhost:<version>. A digest reference cannot be retagged by version.
function retagImageUri(uri, version, label) {
  if (typeof uri !== 'string' || uri.trim() === '' || /\s/.test(uri)) {
    fail(`${label} sandboxImageUri is missing or invalid: ${uri}`);
  }
  if (uri.includes('@')) {
    fail(
      `${label} sandboxImageUri is a digest reference and cannot be retagged: ${uri}`,
    );
  }
  const lastSlash = uri.lastIndexOf('/');
  const lastColon = uri.lastIndexOf(':');
  const image = lastColon > lastSlash ? uri.slice(0, lastColon) : uri;
  if (!image) fail(`${label} sandboxImageUri is invalid: ${uri}`);
  return `${image}:${version}`;
}

const versionArg = process.argv[2];
if (!versionArg || process.argv.length > 3) {
  console.error(
    'Usage: npm run release:version -- <patch|minor|major|prerelease|x.y.z>',
  );
  process.exit(1);
}
if (!VERSION_TYPES.includes(versionArg) && !SEMVER.test(versionArg)) {
  fail(
    `Invalid version "${versionArg}". Expected one of ${VERSION_TYPES.join('|')} or an explicit semver version.`,
  );
}

// --- Preflight: root, cli and every workspace, before touching anything. ---
const rootManifestPath = join(root, 'package.json');
const rootManifest = readManifest(rootManifestPath, 'root');
checkManifest(rootManifest, 'root', '@imperio-pro/imperio-pro');
const currentVersion = rootManifest.version;
retagImageUri(rootManifest.config?.sandboxImageUri, currentVersion, 'root');

const workspacePatterns = Array.isArray(rootManifest.workspaces)
  ? rootManifest.workspaces
  : rootManifest.workspaces?.packages;
if (!Array.isArray(workspacePatterns) || workspacePatterns.length === 0) {
  fail('root manifest declares no workspaces; refusing a root-only bump.');
}

const workspaceDirs = [];
for (const pattern of workspacePatterns) {
  if (typeof pattern !== 'string' || pattern.includes('..')) {
    fail(`Unsupported workspace pattern: ${pattern}`);
  }
  if (pattern.endsWith('/*')) {
    const base = join(root, pattern.slice(0, -2));
    let entries;
    try {
      if (!lstatSync(base).isDirectory()) throw new Error('not a directory');
      entries = readdirSync(base, { withFileTypes: true });
    } catch {
      fail(`Workspace directory not found: ${base}`);
    }
    for (const entry of entries) {
      if (entry.isDirectory()) workspaceDirs.push(join(base, entry.name));
    }
  } else if (!pattern.includes('*')) {
    workspaceDirs.push(join(root, pattern));
  } else {
    fail(`Unsupported workspace pattern: ${pattern}`);
  }
}

const workspaces = [];
for (const dir of workspaceDirs.sort()) {
  const manifestPath = join(dir, 'package.json');
  let stat;
  try {
    stat = lstatSync(manifestPath);
  } catch {
    continue; // A directory without a manifest is not a workspace package.
  }
  if (!stat.isFile()) {
    fail(`Workspace manifest is not a regular file: ${manifestPath}`);
  }
  const manifest = readManifest(manifestPath, dir);
  checkManifest(manifest, dir);
  workspaces.push({ dir, manifestPath, manifest });
}
if (workspaces.length === 0) {
  fail('No workspace packages found; refusing a root-only bump.');
}
const cli = workspaces.find(
  (ws) => ws.manifest.name === '@imperio-pro/imperio-pro',
);
if (!cli) {
  fail('CLI workspace @imperio-pro/imperio-pro not found among workspaces.');
}
retagImageUri(cli.manifest.config?.sandboxImageUri, currentVersion, 'cli');

const diverged = workspaces.filter(
  (ws) => ws.manifest.version !== currentVersion,
);
if (diverged.length > 0) {
  fail(
    `Workspace versions diverge from root ${currentVersion}: ` +
      diverged
        .map((ws) => `${ws.manifest.name}@${ws.manifest.version}`)
        .join(', ') +
      '. Align them before bumping; a relative bump would keep them apart.',
  );
}

// --- Bump root and every workspace. ---
runNpm(['version', versionArg, '--no-git-tag-version', '--allow-same-version']);
const newVersion = readManifest(rootManifestPath, 'root').version;
if (!SEMVER.test(newVersion)) {
  fail(`Root version after bump is not valid semver: ${newVersion}`);
}
if (VERSION_TYPES.includes(versionArg) && newVersion === currentVersion) {
  fail(`Version did not change (${currentVersion}); bump did not apply.`);
}
for (const ws of workspaces) {
  runNpm([
    'version',
    versionArg,
    '--workspace',
    ws.manifest.name,
    '--no-git-tag-version',
    '--allow-same-version',
  ]);
}

// --- Verify every manifest landed on the same version. ---
const mismatched = workspaces.filter(
  (ws) => readManifest(ws.manifestPath, ws.dir).version !== newVersion,
);
if (mismatched.length > 0) {
  fail(
    `Bump left workspaces off ${newVersion}: ` +
      mismatched.map((ws) => ws.manifest.name).join(', ') +
      '. The tree is partially bumped; fix before committing.',
  );
}

// --- Sync sandbox image tags (root + cli) and verify. ---
for (const [manifestPath, label] of [
  [rootManifestPath, 'root'],
  [cli.manifestPath, 'cli'],
]) {
  const manifest = readManifest(manifestPath, label);
  manifest.config.sandboxImageUri = retagImageUri(
    manifest.config.sandboxImageUri,
    newVersion,
    label,
  );
  writeManifest(manifestPath, manifest);
  const written = readManifest(manifestPath, label);
  if (!written.config.sandboxImageUri.endsWith(`:${newVersion}`)) {
    fail(`${label} sandboxImageUri was not updated to ${newVersion}.`);
  }
  console.log(
    `Updated sandboxImageUri in ${label} to ${written.config.sandboxImageUri}`,
  );
}

// --- Refresh the lockfile for every workspace and verify it. ---
runNpm(['install', '--package-lock-only', '--ignore-scripts']);
const lock = readManifest(join(root, 'package-lock.json'), 'lockfile');
const lockPackages = lock.packages ?? {};
const lockMismatched = [];
if (lockPackages['']?.version !== newVersion) lockMismatched.push('root');
for (const ws of workspaces) {
  const rel = relative(root, ws.dir).split(sep).join('/');
  if (lockPackages[rel]?.version !== newVersion) {
    lockMismatched.push(ws.manifest.name);
  }
}
if (lockMismatched.length > 0) {
  fail(
    `package-lock.json does not carry ${newVersion} for: ${lockMismatched.join(', ')}`,
  );
}

console.log(
  `Successfully bumped root and ${workspaces.length} workspace(s) to v${newVersion}.`,
);
