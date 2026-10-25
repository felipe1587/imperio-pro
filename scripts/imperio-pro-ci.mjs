#!/usr/bin/env node
/**
 * Imperio Pro CI — offline, dependency-free repository validation.
 * Uses Node.js built-ins only. It does not install packages, build, or run tests.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const findings = [];
let failures = 0;
const jsonOutput = process.argv.includes('--json');

function report(level, check, message) {
  findings.push({ level, check, message });
  if (level === 'FAIL') failures += 1;
}
function exists(relative) {
  return fs.existsSync(path.join(root, relative));
}
function readJson(relative) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
  } catch (error) {
    report('FAIL', relative, `Cannot read valid JSON (${error.message}).`);
    return null;
  }
}
function walkPackageDirs(base) {
  if (!exists(base)) return [];
  return fs.readdirSync(path.join(root, base), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'node_modules')
    .map((entry) => path.posix.join(base, entry.name))
    .filter((dir) => exists(path.posix.join(dir, 'package.json')))
    .sort();
}

report('INFO', 'mode', 'Offline/static mode: no dependency installation, build, lint, or tests are run.');
const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor >= 20) report('PASS', 'runtime', `Node.js ${process.versions.node} satisfies the repository minimum (20).`);
else report('FAIL', 'runtime', `Node.js ${process.versions.node} is too old; repository requires Node.js >=20.`);

for (const file of [
  'package.json',
  'package-lock.json',
  'README.md',
  'scripts/build.js',
  'scripts/audit-imperio-migration.mjs',
  'scripts/scan-provider-references.mjs',
  'scripts/check-lockfile.js',
]) {
  if (exists(file)) report('PASS', 'required-file', `Found ${file}.`);
  else report('FAIL', 'required-file', `Missing required file: ${file}.`);
}

const rootManifest = readJson('package.json');
const lock = readJson('package-lock.json');
if (rootManifest) {
  if (rootManifest.name === '@imperio-pro/imperio-pro') report('PASS', 'manifest', 'Root package name is correct.');
  else report('FAIL', 'manifest', `Unexpected root package name: ${rootManifest.name ?? '(missing)'}.`);

  if (rootManifest.type === 'module') report('PASS', 'manifest', 'Root package uses ES modules.');
  else report('FAIL', 'manifest', 'Root package must declare type=module.');

  if (rootManifest.engines?.node && Number(String(rootManifest.engines.node).match(/\d+/)?.[0]) <= 20) {
    report('PASS', 'manifest', `Node engine requirement is declared: ${rootManifest.engines.node}.`);
  } else report('FAIL', 'manifest', 'Node engine requirement is missing or does not include the expected minimum.');

  if (Array.isArray(rootManifest.workspaces) && rootManifest.workspaces.includes('packages/*')) {
    report('PASS', 'workspaces', 'Workspace pattern packages/* is declared.');
  } else report('FAIL', 'workspaces', 'Workspace pattern packages/* is missing.');

  const requiredScripts = ['build', 'lint:ci', 'typecheck', 'test:ci', 'audit:migration', 'scan:providers', 'check:lockfile'];
  for (const name of requiredScripts) {
    if (typeof rootManifest.scripts?.[name] === 'string') report('PASS', 'scripts', `Script "${name}" is declared.`);
    else report('FAIL', 'scripts', `Required script "${name}" is missing.`);
  }
}
if (lock && rootManifest) {
  if (lock.lockfileVersion >= 2) report('PASS', 'lockfile', `Lockfile version ${lock.lockfileVersion} is supported.`);
  else report('FAIL', 'lockfile', 'package-lock.json must use lockfile version 2 or newer.');

  if (lock.name && lock.name !== rootManifest.name) report('FAIL', 'lockfile', `Lockfile name "${lock.name}" differs from package name "${rootManifest.name}".`);
  else report('PASS', 'lockfile', 'Lockfile package name matches the root manifest (or is not specified).');

  const packageDirs = walkPackageDirs('packages');
  const lockPackages = lock.packages ?? {};
  for (const dir of packageDirs) {
    const manifest = readJson(path.posix.join(dir, 'package.json'));
    if (!manifest) continue;
    if (typeof manifest.name !== 'string' || !manifest.name.trim()) {
      report('FAIL', 'workspace-manifest', `${dir}/package.json has no package name.`);
      continue;
    }
    report('PASS', 'workspace-manifest', `Valid workspace manifest: ${manifest.name} (${dir}).`);
    const lockEntry = lockPackages[dir];
    if (lockEntry && lockEntry.name && lockEntry.name !== manifest.name) {
      report('FAIL', 'workspace-lock', `Lockfile entry for ${dir} names "${lockEntry.name}", expected "${manifest.name}".`);
    } else if (lockEntry) {
      report('PASS', 'workspace-lock', `Lockfile contains workspace ${dir}.`);
    } else {
      report('WARN', 'workspace-lock', `No direct lockfile entry found for ${dir}; verify npm workspace lock data.`);
    }
  }
  report('INFO', 'workspaces', `Inspected ${packageDirs.length} workspace package directories.`);
}

const result = {
  tool: 'Imperio Pro CI',
  mode: 'offline-static',
  status: failures ? 'FAIL' : 'PASS',
  failures,
  checks: findings.length,
  findings,
};
if (jsonOutput) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log('\nImperio Pro CI — offline validation');
  console.log('====================================');
  for (const item of findings) {
    const tag = item.level.padEnd(4);
    console.log(`[${tag}] ${item.check}: ${item.message}`);
  }
  console.log('\n' + (failures ? `RESULT: FAIL (${failures} failure(s))` : 'RESULT: PASS (static checks only)'));
  console.log('Note: this mode does not install dependencies or execute build/lint/typecheck/tests.');
}
process.exitCode = failures ? 1 : 0;
