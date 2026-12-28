/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

// Anchored to the repository root (this script's parent), never to the
// caller's cwd: checking some other tree and calling it up-to-date is a
// false green.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliPackageDir = path.join(root, 'packages', 'cli');
const buildDir = path.join(cliPackageDir, 'dist');
const buildTimestampPath = path.join(buildDir, '.last_build');
const sourceDirs = [path.join(cliPackageDir, 'src')];
const filesToWatch = [
  path.join(cliPackageDir, 'package.json'),
  path.join(cliPackageDir, 'tsconfig.json'),
];
const warningsFilePath = path.join(os.tmpdir(), 'imperio-pro-warnings.txt');

// The warnings path is predictable in a shared tmpdir. Never write through
// a planted symlink, and create the file exclusively.
function writeWarnings(message) {
  try {
    const stat = fs.lstatSync(warningsFilePath);
    if (!stat.isFile()) fs.unlinkSync(warningsFilePath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  try {
    fs.writeFileSync(warningsFilePath, message, { flag: 'wx' });
  } catch (err) {
    if (err.code === 'EEXIST') {
      fs.writeFileSync(warningsFilePath, message);
    } else {
      throw err;
    }
  }
}

function clearWarnings() {
  try {
    fs.unlinkSync(warningsFilePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn(
        `[Check Script] Warning: Could not delete previous warnings file: ${err.message}`,
      );
    }
  }
}

function reportProblems(problems) {
  // Missing build/source is shown by the app, so this still exits 0 -- but
  // it must never claim the build is up-to-date.
  const message = problems.join('\n');
  console.error(message);
  try {
    writeWarnings(message);
  } catch (err) {
    console.error(`[Check Script] Error writing warning file: ${err.message}`);
  }
  process.exit(0);
}

function getMtime(filePath) {
  try {
    return fs.statSync(filePath).mtimeMs;
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    console.error(`Error getting stats for ${filePath}:`, err);
    process.exit(1);
  }
}

function findSourceFiles(dir, allFiles, visitedRealDirs) {
  let realDir;
  try {
    realDir = fs.realpathSync(dir);
  } catch {
    return;
  }
  if (visitedRealDirs.has(realDir)) return; // symlink cycle
  visitedRealDirs.add(realDir);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    let isDirectory = entry.isDirectory();
    let isFile = entry.isFile();
    if (entry.isSymbolicLink()) {
      // A symlinked source file/dir is still source: skipping it would
      // miss edits and report a stale build as fresh.
      try {
        const target = fs.statSync(fullPath);
        isDirectory = target.isDirectory();
        isFile = target.isFile();
      } catch {
        allFiles.push(fullPath); // dangling link: surface via mtime check
        continue;
      }
    }
    if (isDirectory && entry.name !== 'node_modules' && fullPath !== buildDir) {
      findSourceFiles(fullPath, allFiles, visitedRealDirs);
    } else if (isFile) {
      allFiles.push(fullPath);
    }
  }
}

console.log('Checking build status...');
clearWarnings();

const problems = [];

// The CLI entry point declared in its manifest must exist and be non-empty;
// a fresh timestamp next to a missing bundle is not a build.
let cliMain = 'dist/index.js';
try {
  const cliManifest = JSON.parse(
    fs.readFileSync(path.join(cliPackageDir, 'package.json'), 'utf-8'),
  );
  if (typeof cliManifest.main === 'string' && cliManifest.main) {
    cliMain = cliManifest.main;
  }
} catch {
  problems.push(
    `ERROR: CLI package.json (${path.relative(root, path.join(cliPackageDir, 'package.json'))}) is missing or invalid.`,
  );
}
const cliMainPath = path.resolve(cliPackageDir, cliMain);
if (!cliMainPath.startsWith(cliPackageDir + path.sep)) {
  problems.push(`ERROR: CLI main entry escapes the CLI package: ${cliMain}`);
} else {
  try {
    const stat = fs.statSync(cliMainPath);
    if (!stat.isFile() || stat.size === 0) {
      problems.push(
        `ERROR: CLI entry point ${path.relative(root, cliMainPath)} is missing or empty. Run \`npm run build\` first.`,
      );
    }
  } catch {
    problems.push(
      `ERROR: CLI entry point ${path.relative(root, cliMainPath)} not found. Run \`npm run build\` first.`,
    );
  }
}

let buildMtime = null;
try {
  const stat = fs.statSync(buildTimestampPath);
  if (stat.isFile()) {
    buildMtime = stat.mtimeMs;
  } else {
    problems.push(
      `ERROR: Build timestamp (${path.relative(root, buildTimestampPath)}) is not a regular file. Run \`npm run build\` first.`,
    );
  }
} catch (err) {
  if (err.code === 'ENOENT') {
    problems.push(
      `ERROR: Build timestamp file (${path.relative(root, buildTimestampPath)}) not found. Run \`npm run build\` first.`,
    );
  } else {
    console.error(`Error getting stats for ${buildTimestampPath}:`, err);
    process.exit(1);
  }
}

const allSourceFiles = [];
for (const dir of sourceDirs) {
  if (fs.existsSync(dir)) {
    findSourceFiles(dir, allSourceFiles, new Set());
  } else {
    problems.push(
      `ERROR: Source directory "${path.relative(root, dir)}" not found; cannot verify build freshness.`,
    );
  }
}
for (const file of filesToWatch) {
  if (fs.existsSync(file)) {
    allSourceFiles.push(file);
  } else {
    problems.push(
      `ERROR: Watched file "${path.relative(root, file)}" not found; cannot verify build freshness.`,
    );
  }
}

if (problems.length > 0 || buildMtime === null) {
  reportProblems(
    problems.length > 0
      ? problems
      : [
          'ERROR: Build status could not be verified. Run `npm run build` first.',
        ],
  );
}

const warningMessages = [];
for (const file of allSourceFiles) {
  const sourceMtime = getMtime(file);
  if (sourceMtime === null) {
    warningMessages.push(
      `Warning: Source file "${path.relative(root, file)}" disappeared during the check.`,
    );
  } else if (sourceMtime > buildMtime) {
    const warning = `Warning: Source file "${path.relative(root, file)}" has been modified since the last build.`;
    console.warn(warning);
    warningMessages.push(warning);
  }
}

if (warningMessages.length > 0) {
  warningMessages.push(
    '\nRun "npm run build" to incorporate changes before starting.',
  );
  console.warn(warningMessages[warningMessages.length - 1]);
  try {
    writeWarnings(warningMessages.join('\n'));
  } catch (err) {
    console.error(`[Check Script] Error writing warnings file: ${err.message}`);
  }
} else {
  console.log('Build is up-to-date.');
  clearWarnings();
}

process.exit(0); // Always exit successfully so the app can show warnings.
