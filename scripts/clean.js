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

import { rmSync, readFileSync, readdirSync, lstatSync } from 'node:fs';
import { dirname, join, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const RMRF_OPTIONS = { recursive: true, force: true };

// Read and validate the workspace list before deleting anything: a
// malformed package.json must not leave a half-cleaned tree behind.
const rootPackageJson = JSON.parse(
  readFileSync(join(root, 'package.json'), 'utf-8'),
);
if (
  !Array.isArray(rootPackageJson.workspaces) ||
  rootPackageJson.workspaces.length === 0 ||
  rootPackageJson.workspaces.some((w) => typeof w !== 'string' || w === '')
) {
  console.error(
    'package.json "workspaces" must be a non-empty array of strings; ' +
      'refusing to clean (an empty list would leave every workspace ' +
      'dist/ stale while exiting 0).',
  );
  process.exit(1);
}
// Only "dir/*" globs and exact workspace directories are understood.
// Anything else (packages/**, packages/c*) must fail instead of
// silently cleaning the wrong directories -- or none -- with exit 0:
// the old dirname() handling cleaned every sibling of an exact
// workspace and only one level of a recursive glob.
for (const workspace of rootPackageJson.workspaces) {
  const isStarGlob = workspace.endsWith('/*');
  const base = isStarGlob ? workspace.slice(0, -2) : workspace;
  if (
    base === '' ||
    base.includes('*') ||
    base.includes('?') ||
    base.startsWith('/') ||
    base.split('/').includes('..')
  ) {
    console.error(
      `Unsupported workspace pattern ${JSON.stringify(workspace)}; ` +
        'refusing to clean.',
    );
    process.exit(1);
  }
}

// rmSync on a symlink removes only the link, but rmSync on a path
// *through* a symlinked directory deletes the target's contents. Only
// descend into real directories that resolve inside the repository: a
// symlinked packages/<pkg> must never make clean delete an outside
// dist/ (same rule as scripts/copy_bundle_assets.js).
function isRealDirInsideRoot(dir) {
  let lst;
  try {
    lst = lstatSync(dir);
  } catch {
    return false;
  }
  if (lst.isSymbolicLink() || !lst.isDirectory()) {
    return false;
  }
  const rel = relative(root, dir);
  return (
    rel === '' ||
    (rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel))
  );
}

// remove npm install/build artifacts
rmSync(join(root, 'node_modules'), RMRF_OPTIONS);
rmSync(join(root, 'bundle'), RMRF_OPTIONS);
if (isRealDirInsideRoot(join(root, 'packages/cli/src'))) {
  rmSync(join(root, 'packages/cli/src/generated/'), RMRF_OPTIONS);
}
// Dynamically clean dist directories in all workspaces
for (const workspace of rootPackageJson.workspaces) {
  if (workspace.endsWith('/*')) {
    const workspaceDir = join(root, workspace.slice(0, -2));
    if (!isRealDirInsideRoot(workspaceDir)) {
      continue;
    }
    for (const pkg of readdirSync(workspaceDir)) {
      const pkgDir = join(workspaceDir, pkg);
      if (isRealDirInsideRoot(pkgDir)) {
        rmSync(join(pkgDir, 'dist'), RMRF_OPTIONS);
      }
    }
  } else {
    // Exact workspace directory: clean only it, never its siblings.
    const pkgDir = join(root, workspace);
    if (isRealDirInsideRoot(pkgDir)) {
      rmSync(join(pkgDir, 'dist'), RMRF_OPTIONS);
    }
  }
}

// Clean up vscode-ide-companion package
const vscodeCompanionDir = join(root, 'packages/vscode-ide-companion');
if (isRealDirInsideRoot(vscodeCompanionDir)) {
  rmSync(join(vscodeCompanionDir, 'node_modules'), RMRF_OPTIONS);
  for (const file of readdirSync(vscodeCompanionDir)) {
    if (file.endsWith('.vsix')) {
      rmSync(join(vscodeCompanionDir, file), RMRF_OPTIONS);
    }
  }
}
