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

import { execFileSync, execSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

// Interactive/local builds may restore dependencies, but the local CI profile must never install.
// An empty directory, a file or a broken symlink named node_modules
// is not an install: treating it as one skips npm install and lets
// no-op build scripts report success with nothing built.
function hasUsableNodeModules() {
  try {
    const dir = join(root, 'node_modules');
    const lst = lstatSync(dir);
    return (
      lst.isDirectory() && !lst.isSymbolicLink() && readdirSync(dir).length > 0
    );
  } catch {
    return false;
  }
}
if (!hasUsableNodeModules()) {
  if (process.env.CI === 'true') {
    throw new Error(
      'node_modules is missing; refusing to install dependencies during CI validation. Prepare the checkout before running Imperio Pro CI.',
    );
  }
  execSync('npm install', { stdio: 'inherit', cwd: root });
}

// build all workspaces/packages
execSync('npm run generate', { stdio: 'inherit', cwd: root });

if (process.env.CI) {
  console.log('CI environment detected. Building workspaces sequentially...');
  execSync('npm run build --workspaces', { stdio: 'inherit', cwd: root });
} else {
  // Build core first because everyone depends on it
  console.log('Building @imperio-pro/imperio-pro-core...');
  execSync('npm run build -w @imperio-pro/imperio-pro-core', {
    stdio: 'inherit',
    cwd: root,
  });

  // Build the rest in parallel
  console.log('Building other workspaces in parallel...');
  const workspaceInfo = JSON.parse(
    execSync('npm query .workspace --json', { cwd: root, encoding: 'utf-8' }),
  );
  const parallelWorkspaces = workspaceInfo
    .map((w) => w.name)
    .filter((name) => name !== '@imperio-pro/imperio-pro-core');
  // An empty list means npm query found nothing besides core (broken
  // workspace config): npm-run-all with no tasks exits 0 and the rest
  // of the packages would silently never build.
  if (
    parallelWorkspaces.length === 0 ||
    parallelWorkspaces.some(
      (name) =>
        typeof name !== 'string' ||
        !/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(name),
    )
  ) {
    throw new Error(
      'npm query returned no (or invalid) non-core workspaces; ' +
        'refusing to report a partial build as complete.',
    );
  }

  // Argument array, never a shell string: a workspace name must not be
  // able to inject shell syntax into the build.
  execFileSync(
    'npx',
    [
      '--no-install',
      'npm-run-all',
      '--parallel',
      ...parallelWorkspaces.map((w) => `build -w ${w}`),
    ],
    { stdio: 'inherit', cwd: root },
  );
}

// also build container image if sandboxing is enabled
// skip (-s) npm install + build since we did that above
const buildSandbox =
  process.env.BUILD_SANDBOX === '1' || process.env.BUILD_SANDBOX === 'true';
try {
  execSync('node scripts/sandbox_command.js -q', {
    stdio: 'inherit',
    cwd: root,
  });
  if (buildSandbox) {
    execSync('node scripts/build_sandbox.js -s', {
      stdio: 'inherit',
      cwd: root,
    });
  }
} catch (error) {
  // An explicitly requested sandbox image must fail the build when it
  // cannot be built; only the opportunistic probe (no BUILD_SANDBOX)
  // may be ignored, otherwise the build exits 0 without the image.
  if (buildSandbox) {
    throw error;
  }
}
