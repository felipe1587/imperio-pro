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
  writeFileSync,
  existsSync,
  cpSync,
  rmSync,
  readdirSync,
} from 'node:fs';
import { join, basename } from 'node:path';

if (!process.cwd().includes('packages')) {
  console.error('must be invoked from a package directory');
  process.exit(1);
}

const packageName = basename(process.cwd());

// build typescript files
execSync('tsc --build', { stdio: 'inherit' });

// The core package must bundle the chrome devtools MCP server: a missing
// bundling script would otherwise ship a core dist without it and still
// exit 0 (fail closed, same rule as scripts/copy_bundle_assets.js).
const bundleScript = join(process.cwd(), 'scripts', 'bundle-browser-mcp.mjs');
if (packageName === 'core') {
  if (!existsSync(bundleScript)) {
    console.error(
      `Required core bundling script not found: ${bundleScript}. ` +
        'Refusing to produce an incomplete dist.',
    );
    process.exit(1);
  }
  console.log('Running chrome devtools MCP bundling...');
  execSync('npm run bundle:browser-mcp', {
    stdio: 'inherit',
  });
}

// copy .{md,json} files
execSync('node ../../scripts/copy_files.js', { stdio: 'inherit' });

// Compile the native Windows sandbox helper (ImperioSandbox.exe) for the
// core package. The script is a no-op off Windows and fails the build if
// csc.exe is present but compilation fails; without csc.exe it warns and
// first-run compilation in WindowsSandboxManager remains the fallback.
if (packageName === 'core') {
  execSync('node scripts/compile-windows-sandbox.js', { stdio: 'inherit' });
}

// Copy documentation for the core package (required asset: fail closed
// instead of shipping a core dist without docs).
if (packageName === 'core') {
  const docsSource = join(process.cwd(), '..', '..', 'docs');
  const docsTarget = join(process.cwd(), 'dist', 'docs');
  if (!existsSync(docsSource) || readdirSync(docsSource).length === 0) {
    console.error(
      `Required documentation directory not found or empty: ${docsSource}. ` +
        'Refusing to produce an incomplete dist.',
    );
    process.exit(1);
  }
  if (existsSync(docsTarget)) {
    rmSync(docsTarget, { recursive: true, force: true });
  }
  cpSync(docsSource, docsTarget, { recursive: true, dereference: true });
  console.log('Copied documentation to dist/docs');
}

// touch dist/.last_build
writeFileSync(join(process.cwd(), 'dist', '.last_build'), '');
process.exit(0);
