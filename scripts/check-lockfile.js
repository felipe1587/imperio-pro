/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const lockfilePath = join(root, 'package-lock.json');

function readJsonFile(filePath) {
  try {
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error) {
    console.error(`Error reading or parsing ${filePath}:`, error);
    return null;
  }
}

console.log('Checking lockfile...');

const lockfile = readJsonFile(lockfilePath);
if (lockfile === null) {
  process.exit(1);
}
// A lockfile without a packages map (truncated, wrong file, pre-v2
// format) must fail closed: iterating an empty map would otherwise
// report "Lockfile check passed" having checked nothing.
if (
  !lockfile ||
  typeof lockfile !== 'object' ||
  !lockfile.packages ||
  typeof lockfile.packages !== 'object' ||
  !('' in lockfile.packages) ||
  Object.keys(lockfile.packages).length < 2
) {
  console.error(
    'Error: package-lock.json has no usable "packages" map (root entry plus dependencies). Refusing to pass an unchecked lockfile.',
  );
  process.exit(1);
}
const packages = lockfile.packages;
const invalidPackages = [];

const DIGEST_LENGTHS = { sha1: 20, sha256: 32, sha384: 48, sha512: 64 };
function isValidIntegrity(integrity) {
  if (typeof integrity !== 'string' || integrity.trim() === '') {
    return false;
  }
  // SRI allows several space-separated hashes; every one must be valid.
  return integrity
    .trim()
    .split(/\s+/)
    .every((entry) => {
      const match = entry.match(
        /^(sha1|sha256|sha384|sha512)-([A-Za-z0-9+/]+={0,2})$/,
      );
      if (!match) {
        return false;
      }
      const decoded = Buffer.from(match[2], 'base64');
      return (
        decoded.length === DIGEST_LENGTHS[match[1]] &&
        decoded.toString('base64') === match[2]
      );
    });
}

for (const [location, details] of Object.entries(packages)) {
  // 1. Skip the root package itself.
  if (location === '') {
    continue;
  }

  // A null/non-object entry is an invalid package, not a crash: the
  // check must report it and fail, never die on details.link.
  if (!details || typeof details !== 'object') {
    if (location.includes('node_modules')) {
      invalidPackages.push(location);
    }
    continue;
  }

  // 2. Skip local workspace packages.
  // They are identifiable in two ways:
  // a) As a symlink within node_modules.
  // b) As the source package definition, whose path is not in node_modules.
  if (details.link === true) {
    // A workspace link must resolve to a real directory inside the
    // repository: a link entry pointing outside (or nowhere) satisfies
    // the root-dependency presence check below while installing
    // nothing the checkout contains.
    const resolved = details.resolved;
    const target =
      typeof resolved === 'string' && resolved !== '' && !isAbsolute(resolved)
        ? join(root, resolved)
        : null;
    const rel = target ? relative(root, target) : '..';
    let targetOk = false;
    try {
      targetOk =
        target !== null &&
        rel !== '..' &&
        !rel.startsWith('..' + sep) &&
        fs.lstatSync(target).isDirectory() &&
        !fs.lstatSync(target).isSymbolicLink();
    } catch {
      targetOk = false;
    }
    if (!targetOk) {
      invalidPackages.push(location);
    }
    continue;
  }
  if (!location.includes('node_modules')) {
    continue;
  }

  // 3. Any remaining package should be a third-party dependency with a
  // version and a verifiable source. Presence alone is not enough:
  // garbage "resolved"/"integrity" strings would otherwise pass.
  if (!details.version) {
    invalidPackages.push(location);
    continue;
  }
  // 1) Registry package: http(s) tarball URL plus a well-formed
  // Subresource Integrity hash. The base64 payload must decode to the
  // digest length of its algorithm: "sha512-====" matches a loose
  // character class but verifies nothing.
  const isRegistryDep =
    /^https?:\/\//.test(details.resolved || '') &&
    isValidIntegrity(details.integrity);
  if (isRegistryDep) {
    continue;
  }
  // 2) Git and file dependencies only need a well-formed "resolved" field.
  const isGitOrFileDep =
    /^(git\+(https?|ssh|git):\/\/|git@|github:|file:)/.test(
      details.resolved || '',
    );
  if (isGitOrFileDep) {
    continue;
  }

  // Mark the left dependency as invalid.
  invalidPackages.push(location);
}

if (invalidPackages.length > 0) {
  console.error(
    '\nError: The following dependencies in package-lock.json are missing the "resolved" or "integrity" field:',
  );
  invalidPackages.forEach((pkg) => console.error(`- ${pkg}`));
  process.exitCode = 1;
} else {
  console.log('Lockfile check passed.');
}

// Check that gaxios v7+ with stream corruption bug is NOT resolved in any workspace node_modules.
// gaxios v7.x (versions < 7.1.6) has a bug where Array.toString() joins stream chunks with
// commas, corrupting error response JSON at TCP chunk boundaries.
// See: https://github.com/imperio-pro/imperio-pro/pull/21884
function isCorruptedGaxios(version) {
  if (!version) return false;
  const match = version.match(/^7\.(\d+)\.(\d+)/);
  if (match) {
    const minor = parseInt(match[1], 10);
    const patch = parseInt(match[2], 10);
    if (minor < 1 || (minor === 1 && patch < 6)) {
      return true;
    }
  }
  return false;
}

const gaxiosViolations = [];
for (const [location, details] of Object.entries(packages)) {
  if (
    details &&
    typeof details === 'object' &&
    location.match(/(^|\/)node_modules\/gaxios$/) &&
    !location.includes('@google/genai/node_modules') &&
    isCorruptedGaxios(details.version)
  ) {
    gaxiosViolations.push(`${location} (v${details.version})`);
  }
}

if (gaxiosViolations.length > 0) {
  console.error(
    '\nError: gaxios versions with stream corruption bug (v7.x < 7.1.6) detected in workspace node_modules.',
  );
  console.error('See: https://github.com/imperio-pro/imperio-pro/pull/21884');
  gaxiosViolations.forEach((v) => console.error(`- ${v}`));
  console.error(
    '\nPlease ensure gaxios resolves to a version containing the fix (>= 7.1.6).',
  );
  process.exitCode = 1;
}

// A lockfile can be internally well-formed yet truncated: root
// dependencies with no entry in the packages map were never checked
// above and would only fail at install time. Every dependency the root
// package declares (peer dependencies excluded: they are provided by
// the consumer) must resolve to a lockfile entry, either installed
// under some node_modules or provided by a workspace package.
const rootEntry = packages[''] || {};
const declaredDeps = new Set([
  ...Object.keys(rootEntry.dependencies || {}),
  ...Object.keys(rootEntry.devDependencies || {}),
  ...Object.keys(rootEntry.optionalDependencies || {}),
]);
// A name appearing only as a nested transitive entry
// (node_modules/bar/node_modules/foo) does not satisfy a root
// declaration of foo: npm resolves root dependencies from the top-level
// node_modules/<name> entry (workspace links included), so that exact
// entry must exist in the lockfile.
const missingDeps = [...declaredDeps].filter(
  (name) => !(`node_modules/${name}` in packages),
);
if (missingDeps.length > 0) {
  console.error(
    '\nError: package-lock.json is missing entries for root dependencies:',
  );
  missingDeps.forEach((dep) => console.error(`- ${dep}`));
  console.error(
    'Regenerate the lockfile so every declared dependency is locked.',
  );
  process.exitCode = 1;
}

// The lockfile must mirror the root package.json it claims to lock: a
// dependency added to package.json without regenerating the lockfile
// (or a lockfile from another package/version) passes every check
// above, because they only look inside the lockfile itself.
const rootManifest = readJsonFile(join(root, 'package.json'));
if (rootManifest === null) {
  process.exitCode = 1;
} else {
  const mirrorErrors = [];
  if (
    lockfile.name !== rootManifest.name ||
    lockfile.version !== rootManifest.version ||
    rootEntry.name !== rootManifest.name ||
    rootEntry.version !== rootManifest.version
  ) {
    mirrorErrors.push(
      `name/version (lockfile ${lockfile.name}@${lockfile.version}, ` +
        `package.json ${rootManifest.name}@${rootManifest.version})`,
    );
  }
  for (const field of [
    'dependencies',
    'devDependencies',
    'optionalDependencies',
  ]) {
    const declared = rootManifest[field] || {};
    const locked = rootEntry[field] || {};
    const names = new Set([...Object.keys(declared), ...Object.keys(locked)]);
    for (const name of names) {
      if (declared[name] !== locked[name]) {
        mirrorErrors.push(
          `${field}.${name} (package.json ${JSON.stringify(declared[name])}, ` +
            `lockfile ${JSON.stringify(locked[name])})`,
        );
      }
    }
  }
  if (mirrorErrors.length > 0) {
    console.error(
      '\nError: package-lock.json does not mirror the root package.json:',
    );
    mirrorErrors.forEach((entry) => console.error(`- ${entry}`));
    console.error('Regenerate the lockfile (npm install) and re-check.');
    process.exitCode = 1;
  }
}

// Workspace dependencies must be locked too: a truncated lockfile
// missing a workspace-only dependency passes the root check above and
// only fails at install/build time. npm resolves a workspace
// dependency from the top-level node_modules or the workspace's own
// nested node_modules; one of those entries must exist.
const missingWorkspaceDeps = [];
for (const [location, details] of Object.entries(packages)) {
  if (
    location === '' ||
    location.includes('node_modules') ||
    !details ||
    typeof details !== 'object'
  ) {
    continue;
  }
  const workspaceDeps = new Set([
    ...Object.keys(details.dependencies || {}),
    ...Object.keys(details.devDependencies || {}),
  ]);
  for (const name of workspaceDeps) {
    if (
      !(`node_modules/${name}` in packages) &&
      !(`${location}/node_modules/${name}` in packages)
    ) {
      missingWorkspaceDeps.push(`${location}: ${name}`);
    }
  }
}
if (missingWorkspaceDeps.length > 0) {
  console.error(
    '\nError: package-lock.json is missing entries for workspace dependencies:',
  );
  missingWorkspaceDeps.forEach((dep) => console.error(`- ${dep}`));
  console.error(
    'Regenerate the lockfile so every declared dependency is locked.',
  );
  process.exitCode = 1;
}

if (!process.exitCode) {
  process.exitCode = 0;
}
