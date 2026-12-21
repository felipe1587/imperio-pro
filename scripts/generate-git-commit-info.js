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
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const scriptPath = relative(root, fileURLToPath(import.meta.url));
const generatedCliDir = join(root, 'packages/cli/src/generated');
const cliGitCommitFile = join(generatedCliDir, 'git-commit.ts');
const generatedCoreDir = join(root, 'packages/core/src/generated');
const coreGitCommitFile = join(generatedCoreDir, 'git-commit.ts');
let gitCommitInfo = 'N/A';

// The version baked into the bundle must come from this repository's
// package.json, not from whatever package.json a search upward from the
// caller's cwd finds first, and a missing/invalid version must fail the
// bundle instead of silently shipping CLI_VERSION = 'UNKNOWN'.
let cliVersion;
try {
  cliVersion = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf-8'),
  ).version;
} catch {
  cliVersion = undefined;
}
if (
  typeof cliVersion !== 'string' ||
  !/^[0-9]+\.[0-9]+\.[0-9]+(?:-(?:[0-9A-Za-z-]+\.)*[0-9A-Za-z-]+)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(
    cliVersion,
  )
) {
  console.error(
    `Invalid or missing "version" in ${join(root, 'package.json')}: ` +
      `${JSON.stringify(cliVersion)}. Refusing to generate version info.`,
  );
  process.exit(1);
}

// A malformed GIT_COMMIT supplied explicitly (Docker build) must fail
// instead of silently baking whatever `git rev-parse` finds -- or
// 'N/A' -- into the bundle while exiting 0.
if (
  process.env.GIT_COMMIT &&
  !/^[0-9a-f]{7,40}$/i.test(process.env.GIT_COMMIT)
) {
  console.error(
    `Invalid GIT_COMMIT environment variable: ${JSON.stringify(process.env.GIT_COMMIT)}. ` +
      'Refusing to generate version info.',
  );
  process.exit(1);
}

// A symlinked generated/ directory (or a symlinked git-commit.ts inside
// it) would make the writes below land outside the repository while the
// bundle silently keeps stale generated info. The ancestors count too:
// a symlinked packages/cli/src makes generated/ a real directory
// *outside* the repository, which the generated/ check alone misses.
for (const dir of [
  join(root, 'packages'),
  join(root, 'packages/cli'),
  join(root, 'packages/cli/src'),
  join(root, 'packages/core'),
  join(root, 'packages/core/src'),
]) {
  if (existsSync(dir)) {
    const lst = lstatSync(dir);
    if (lst.isSymbolicLink() || !lst.isDirectory()) {
      console.error(
        `Refusing to generate through ${dir}: it is not a real directory ` +
          '(symlink or file). Remove it and rebuild.',
      );
      process.exit(1);
    }
  }
}
for (const dir of [generatedCliDir, generatedCoreDir]) {
  if (existsSync(dir)) {
    const lst = lstatSync(dir);
    if (lst.isSymbolicLink() || !lst.isDirectory()) {
      console.error(
        `Refusing to generate into ${dir}: it is not a real directory ` +
          '(symlink or file). Remove it and rebuild.',
      );
      process.exit(1);
    }
  } else {
    mkdirSync(dir, { recursive: true });
  }
}
for (const file of [cliGitCommitFile, coreGitCommitFile]) {
  if (existsSync(file)) {
    const lst = lstatSync(file);
    if (lst.isSymbolicLink() || !lst.isFile()) {
      console.error(
        `Refusing to overwrite ${file}: it is not a regular file ` +
          '(symlink or directory). Remove it and rebuild.',
      );
      process.exit(1);
    }
  }
}

try {
  // Check for GIT_COMMIT env var first (e.g. when building inside Docker
  // without a .git directory available). A malformed value must not be
  // baked in, and a too-short hex string is not a commit hash.
  const envCommit = process.env.GIT_COMMIT;
  if (envCommit && /^[0-9a-f]{7,40}$/i.test(envCommit)) {
    gitCommitInfo = envCommit;
  } else {
    const gitHash = execSync('git rev-parse --short HEAD', {
      cwd: root,
      encoding: 'utf-8',
    }).trim();
    if (/^[0-9a-f]{7,40}$/i.test(gitHash)) {
      gitCommitInfo = gitHash;
    }
  }
} catch {
  // No git metadata available (e.g. Docker build without .git):
  // GIT_COMMIT_INFO stays 'N/A', as before.
}

const fileContent = `/**
 * @license
 * Copyright ${new Date().getUTCFullYear()} Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

// This file is auto-generated by the build script (${scriptPath})
// Do not edit this file manually.
export const GIT_COMMIT_INFO = ${JSON.stringify(gitCommitInfo)};
export const CLI_VERSION = ${JSON.stringify(cliVersion)};
`;

writeFileSync(cliGitCommitFile, fileContent);
writeFileSync(coreGitCommitFile, fileContent);
