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

import { execSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

// The package script exiting 0 is not proof a .vsix was produced: a
// renamed/no-op script (or vsce writing elsewhere) would leave a stale
// .vsix from a previous build looking like this build's output.
// Snapshot the expected artifact and require it fresh afterwards.
const companionDir = join(root, 'packages/vscode-ide-companion');
let companionManifest;
try {
  companionManifest = JSON.parse(
    readFileSync(join(companionDir, 'package.json'), 'utf-8'),
  );
} catch {
  console.error(
    `VS Code companion manifest not found or invalid: ${join(companionDir, 'package.json')}`,
  );
  process.exit(1);
}
const vsixPath = join(
  companionDir,
  `${companionManifest.name}-${companionManifest.version}.vsix`,
);
const vsixBefore = existsSync(vsixPath) ? lstatSync(vsixPath).mtimeMs : null;

execSync('npm --workspace=imperio-pro-vscode-ide-companion run package', {
  stdio: 'inherit',
  cwd: root,
});

let vsixOk = false;
try {
  const lst = lstatSync(vsixPath);
  vsixOk =
    lst.isFile() &&
    !lst.isSymbolicLink() &&
    lst.size > 0 &&
    (vsixBefore === null || lst.mtimeMs > vsixBefore);
} catch {
  vsixOk = false;
}
if (!vsixOk) {
  console.error(
    `VS Code companion package did not produce a fresh .vsix at ${vsixPath}. ` +
      'Refusing to report a stale or missing artifact as built.',
  );
  process.exit(1);
}
console.log(`VS Code companion packaged: ${vsixPath}`);
