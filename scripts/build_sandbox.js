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

import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import cliPkgJson from '../packages/cli/package.json' with { type: 'json' };

// Anchor every repository path to this script, not to the caller's cwd:
// running from another directory used to fail sandbox detection and exit 0
// (non-CI) without building anything.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const argv = yargs(hideBin(process.argv))
  .strict()
  .option('s', {
    alias: 'skip-npm-install-build',
    type: 'boolean',
    default: false,
    description: 'skip npm install + npm run build',
  })
  .option('f', {
    alias: 'dockerfile',
    type: 'string',
    default: 'Dockerfile',
    description: 'use <dockerfile> for custom image',
  })
  .option('i', {
    alias: 'image',
    type: 'string',
    default: cliPkgJson.config.sandboxImageUri,
    description: 'use <image> name for custom image',
  })
  .option('output-file', {
    type: 'string',
    description:
      'Path to write the final image URI. Used for CI/CD pipeline integration.',
  }).argv;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

function isTruthyEnv(value) {
  return (
    value !== undefined &&
    value !== '' &&
    value !== '0' &&
    value.toLowerCase() !== 'false'
  );
}

// A publish/CI caller expects an image to exist afterwards. Only the
// opportunistic local path (`build:all` on a machine without a container
// runtime, or macOS seatbelt) may skip, and it must say so.
const mustBuild = isTruthyEnv(process.env.CI) || Boolean(argv.outputFile);

// Parse an image reference keeping any registry port intact:
// "localhost:5000/team/img:v1" has repository "localhost:5000/team/img"
// and tag "v1" (splitting on the first ':' used to drop the path, and an
// untagged image used to become "team/img:undefined").
function parseImage(image, envTag) {
  if (typeof image !== 'string') {
    fail('--image must be given once with a single value');
  }
  const trimmed = image.trim();
  if (!trimmed) {
    fail('no sandbox image specified (empty --image / sandboxImageUri)');
  }
  // Same charset the runtime accepts in packages/cli/src/utils/sandbox.ts.
  if (!/^[a-zA-Z0-9_.:/-]+$/.test(trimmed)) {
    fail(`invalid sandbox image name: ${JSON.stringify(trimmed)}`);
  }
  const lastSlash = trimmed.lastIndexOf('/');
  const lastColon = trimmed.lastIndexOf(':');
  let repository = trimmed;
  let tag = null;
  if (lastColon > lastSlash) {
    repository = trimmed.slice(0, lastColon);
    tag = trimmed.slice(lastColon + 1);
  }
  if (
    !repository ||
    repository.startsWith('/') ||
    repository.endsWith('/') ||
    repository.includes('//') ||
    /[A-Z]/.test(repository)
  ) {
    fail(`invalid sandbox image repository: ${JSON.stringify(repository)}`);
  }
  const finalTag = envTag || tag || 'latest';
  if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/.test(finalTag)) {
    fail(`invalid sandbox image tag: ${JSON.stringify(finalTag)}`);
  }
  return `${repository}:${finalTag}`;
}

// BUILD_SANDBOX_FLAGS is a flag list (e.g. "--platform linux/amd64 --load"),
// not a shell program. Tokenize it and reject shell metacharacters instead
// of interpolating it into a shell command line.
function parseBuildFlags(flags) {
  if (!flags) {
    return [];
  }
  const args = [];
  let current = '';
  let quote = null;
  let hasCurrent = false;
  for (let i = 0; i < flags.length; i++) {
    const ch = flags[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else if (quote === '"' && (ch === '$' || ch === '`')) {
        fail('BUILD_SANDBOX_FLAGS must not contain shell expansions');
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      hasCurrent = true;
    } else if (ch === '\\' && i + 1 < flags.length) {
      current += flags[++i];
      hasCurrent = true;
    } else if (/\s/.test(ch)) {
      if (hasCurrent) {
        args.push(current);
        current = '';
        hasCurrent = false;
      }
    } else if (';&|<>$`\n'.includes(ch)) {
      fail(
        `BUILD_SANDBOX_FLAGS must be plain build flags, found shell metacharacter ${JSON.stringify(ch)}`,
      );
    } else {
      current += ch;
      hasCurrent = true;
    }
  }
  if (quote) {
    fail('BUILD_SANDBOX_FLAGS has an unterminated quote');
  }
  if (hasCurrent) {
    args.push(current);
  }
  return args;
}

function run(command, args, { cwd = root, stdio = 'inherit' } = {}) {
  let finalCommand = command;
  let finalArgs = args;
  let shell = false;
  // On Windows npm is a batch file and needs a shell; its arguments here
  // are fixed literals and repository paths, quoted for that shell.
  if (os.platform() === 'win32' && command === 'npm') {
    finalCommand = 'npm.cmd';
    shell = true;
    finalArgs = args.map((arg) =>
      /[\s"]/.test(arg) ? `"${arg.replaceAll('"', '\\"')}"` : arg,
    );
  }
  const result = spawnSync(finalCommand, finalArgs, { cwd, stdio, shell });
  if (result.error) {
    fail(`could not run ${command}: ${result.error.message}`);
  }
  if (result.status !== 0) {
    fail(
      `${command} ${args.join(' ')} failed with ${
        result.signal ? `signal ${result.signal}` : `exit code ${result.status}`
      }${stdio === 'ignore' ? ' (rerun with VERBOSE=1 for build output)' : ''}`,
    );
  }
  return result;
}

function readPackageJson(relativePath) {
  const path = join(root, relativePath);
  try {
    return JSON.parse(readFileSync(path, 'utf-8'));
  } catch (e) {
    fail(`could not read ${relativePath}: ${e.message}`);
  }
}

// --- Validate everything cheap before installing/building/packing. ---
const finalImageName = parseImage(
  argv.i,
  process.env.IMPERIO_PRO_SANDBOX_IMAGE_TAG,
);
const buildFlags = parseBuildFlags(process.env.BUILD_SANDBOX_FLAGS || '');

if (typeof argv.f !== 'string' || !argv.f) {
  fail('--dockerfile must be given once with a single value');
}
if (argv.outputFile !== undefined && typeof argv.outputFile !== 'string') {
  fail('--output-file must be given once with a single value');
}
let dockerFile = argv.f;
if (!isAbsolute(dockerFile)) {
  const fromCwd = resolve(process.cwd(), dockerFile);
  const fromRoot = join(root, dockerFile);
  dockerFile = existsSync(fromCwd) ? fromCwd : fromRoot;
}
if (!existsSync(dockerFile) || !lstatSync(dockerFile).isFile()) {
  fail(`dockerfile not found: ${argv.f}`);
}

let outputFile = null;
if (argv.outputFile) {
  outputFile = resolve(process.cwd(), argv.outputFile);
  // The publish step supports one image; refuse to overwrite. Check now,
  // not after an expensive image build has already happened.
  if (existsSync(outputFile)) {
    fail(
      `CI artifact file ${argv.outputFile} already exists. Refusing to overwrite.`,
    );
  }
  if (!existsSync(dirname(outputFile))) {
    fail(`output-file directory does not exist: ${dirname(outputFile)}`);
  }
}

const rootPkg = readPackageJson('package.json');
const cliPkg = readPackageJson(join('packages', 'cli', 'package.json'));
const corePkg = readPackageJson(join('packages', 'core', 'package.json'));
for (const [label, pkg] of [
  ['root', rootPkg],
  ['packages/cli', cliPkg],
  ['packages/core', corePkg],
]) {
  if (!pkg.name || !pkg.version) {
    fail(`${label} package.json is missing name or version`);
  }
}
if (cliPkg.version !== rootPkg.version || corePkg.version !== rootPkg.version) {
  fail(
    `package versions diverge (root ${rootPkg.version}, ` +
      `packages/cli ${cliPkg.version}, packages/core ${corePkg.version}); ` +
      'the sandbox image would embed tarballs that do not match CLI_VERSION_ARG',
  );
}
const packageVersion = rootPkg.version;

// --- Detect the container command. ---
const detection = spawnSync(
  process.execPath,
  [join(root, 'scripts', 'sandbox_command.js')],
  // Keep the caller's cwd so settings/.env discovery matches the runtime.
  { cwd: process.cwd(), encoding: 'utf-8' },
);
const sandboxCommand = (detection.stdout || '').trim();
if (
  detection.error ||
  detection.status !== 0 ||
  !/^[A-Za-z0-9_.\/-]+$/.test(sandboxCommand)
) {
  const message =
    'could not detect sandbox container command' +
    (detection.stderr ? `: ${detection.stderr.trim()}` : '');
  if (mustBuild) {
    fail(message);
  }
  console.warn(`WARNING: ${message}; skipping sandbox image build`);
  process.exit(0);
}

if (sandboxCommand === 'sandbox-exec') {
  const message =
    'container-based sandboxing is disabled (see README.md#sandboxing)';
  if (mustBuild) {
    fail(`${message}; no sandbox image was built`);
  }
  console.warn(`WARNING: ${message}; skipping sandbox image build`);
  process.exit(0);
}

console.log(`using ${sandboxCommand} for sandboxing`);

if (!argv.s) {
  run('npm', ['install']);
  run('npm', ['run', 'build', '--workspaces']);
}

// Packing a workspace whose dist/ was never built produces a tarball
// without the entry point and a broken image that still "builds".
function packWorkspace(label, pkg, packageDir) {
  const distDir = join(root, packageDir, 'dist');
  const entry = join(distDir, 'index.js');
  if (
    !existsSync(entry) ||
    !lstatSync(entry).isFile() ||
    lstatSync(entry).size === 0
  ) {
    fail(
      `${label} entry point missing or empty: ${entry} ` +
        '(build the workspaces first, or drop -s)',
    );
  }
  mkdirSync(distDir, { recursive: true });
  // npm pack names scoped tarballs "@scope/name" -> "scope-name-<version>.tgz".
  const tarballPrefix = `${pkg.name.replace('@', '').replace('/', '-')}-`;
  const expectedTarball = `${tarballPrefix}${pkg.version}.tgz`;
  for (const archive of readdirSync(distDir)) {
    if (archive.startsWith(tarballPrefix) && archive.endsWith('.tgz')) {
      const archivePath = join(distDir, archive);
      if (lstatSync(archivePath).isDirectory()) {
        fail(`refusing to pack over directory ${archivePath}`);
      }
      rmSync(archivePath, { force: true });
    }
  }
  console.log(`packing ${pkg.name} ...`);
  run('npm', ['pack', '-w', pkg.name, '--pack-destination', distDir]);
  const tarballPath = join(distDir, expectedTarball);
  if (
    !existsSync(tarballPath) ||
    !lstatSync(tarballPath).isFile() ||
    lstatSync(tarballPath).size === 0
  ) {
    fail(`npm pack did not produce ${expectedTarball} in ${distDir}`);
  }
  const leftovers = readdirSync(distDir).filter(
    (archive) =>
      archive.startsWith(tarballPrefix) &&
      archive.endsWith('.tgz') &&
      archive !== expectedTarball,
  );
  if (leftovers.length > 0) {
    fail(
      `stale tarballs next to ${expectedTarball} would make the Dockerfile COPY glob ambiguous: ${leftovers.join(', ')}`,
    );
  }
  chmodSync(tarballPath, 0o755);
}

packWorkspace('CLI', cliPkg, join('packages', 'cli'));
packWorkspace('core', corePkg, join('packages', 'core'));

// --- Build the image with an argument array, never a shell string. ---
console.log(`building ${finalImageName} ... (can be slow first time)`);
const buildArgs = ['build'];
let tempAuthDir = '';
try {
  if (/(^|\/)podman(\.exe)?$/.test(sandboxCommand)) {
    // Empty auth file: do not inherit registry credentials for this build.
    // A private temp directory replaces both the predictable
    // imperio-auth-<timestamp>.json name and the bash process substitution.
    tempAuthDir = mkdtempSync(join(os.tmpdir(), 'imperio-auth-'));
    const tempAuthFile = join(tempAuthDir, 'auth.json');
    writeFileSync(tempAuthFile, '{}', { flag: 'wx', mode: 0o600 });
    buildArgs.push(`--authfile=${tempAuthFile}`);
  }
  buildArgs.push(
    ...buildFlags,
    '--build-arg',
    `CLI_VERSION_ARG=${packageVersion}`,
    '-f',
    dockerFile,
    '-t',
    finalImageName,
    root,
  );
  run(sandboxCommand, buildArgs, {
    stdio: isTruthyEnv(process.env.VERBOSE) ? 'inherit' : 'ignore',
  });
} finally {
  if (tempAuthDir) {
    rmSync(tempAuthDir, { recursive: true, force: true });
  }
}
console.log(`built ${finalImageName}`);

if (outputFile) {
  console.log(`Writing final image URI for CI artifact to: ${argv.outputFile}`);
  // 'wx' keeps the no-overwrite guarantee if the file appeared meanwhile.
  writeFileSync(outputFile, finalImageName, { flag: 'wx' });
}

// Deliberately no `<runtime> image prune -f` here: it deleted every
// dangling image on the host, and its failure used to fail this script
// after the image (and CI artifact) had already been built successfully.
