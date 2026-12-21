/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  existsSync,
  lstatSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

// Drop stale bundle outputs BEFORE resolving esbuild, the wasm plugin,
// package.json or ink: any of those failing first (missing dependency,
// malformed manifest) used to exit non-zero with the previous
// imperio.js still in place, and a downstream step ignoring the exit
// code would assemble assets around the stale bundle as if fresh.
const BUNDLE_ASSET_DIRS = [
  'docs',
  'builtin',
  'bundled',
  'examples',
  'policies',
];

function requireRealDir(dir, description) {
  if (!existsSync(dir)) {
    return;
  }
  const lst = lstatSync(dir);
  if (lst.isSymbolicLink() || !lst.isDirectory()) {
    console.error(
      `Refusing to build into ${description} (${dir}): it is not a real ` +
        'directory (symlink or file); stale-output cleanup and esbuild ' +
        'would delete and write through it, outside the repository.',
    );
    process.exit(1);
  }
}

function removeStaleOutputs() {
  const bundleDir = path.resolve(__dirname, 'bundle');
  requireRealDir(bundleDir, 'bundle directory');
  requireRealDir(path.join(bundleDir, 'worker'), 'bundle worker directory');
  requireRealDir(
    path.resolve(__dirname, 'packages/a2a-server/dist'),
    'a2a-server dist directory',
  );
  const sweep = (dir, isBundleRoot) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const entryPath = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) {
        rmSync(entryPath, { force: true });
      } else if (entry.isDirectory()) {
        if (isBundleRoot && BUNDLE_ASSET_DIRS.includes(entry.name)) {
          continue;
        }
        sweep(entryPath, false);
        if (readdirSync(entryPath).length === 0) {
          rmSync(entryPath, { recursive: true, force: true });
        }
      } else if (!(isBundleRoot && entry.name.endsWith('.sb'))) {
        rmSync(entryPath, { force: true });
      }
    }
  };
  if (existsSync(bundleDir)) {
    sweep(bundleDir, true);
  }
  rmSync(path.resolve(__dirname, 'packages/a2a-server/dist/a2a-server.mjs'), {
    force: true,
  });
}
removeStaleOutputs();

let esbuild;
let wasmLoader;
try {
  esbuild = (await import('esbuild')).default;
  wasmLoader = (await import('esbuild-plugin-wasm')).wasmLoader;
} catch {
  console.error('esbuild not available - cannot build bundle');
  process.exit(1);
}

const pkg = require(path.resolve(__dirname, 'package.json'));
// The version and sandbox image baked into the bundle must be real:
// an absent/invalid value used to reach esbuild as an undefined define
// and fail (or ship) without saying which manifest field was wrong.
if (
  typeof pkg.version !== 'string' ||
  !/^[0-9]+\.[0-9]+\.[0-9]+(?:-(?:[0-9A-Za-z-]+\.)*[0-9A-Za-z-]+)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(
    pkg.version,
  ) ||
  typeof pkg.config?.sandboxImageUri !== 'string' ||
  pkg.config.sandboxImageUri.trim() === ''
) {
  console.error(
    'package.json "version" and "config.sandboxImageUri" must be valid ' +
      'non-empty strings to bundle; refusing to bake undefined values ' +
      'into the CLI.',
  );
  process.exit(1);
}

function createWasmPlugins() {
  const wasmBinaryPlugin = {
    name: 'wasm-binary',
    setup(build) {
      build.onResolve({ filter: /\.wasm\?binary$/ }, (args) => {
        const specifier = args.path.replace(/\?binary$/, '');
        const resolveDir = args.resolveDir || '';
        const isBareSpecifier =
          !path.isAbsolute(specifier) &&
          !specifier.startsWith('./') &&
          !specifier.startsWith('../');

        let resolvedPath;
        if (isBareSpecifier) {
          resolvedPath = require.resolve(specifier, {
            paths: resolveDir ? [resolveDir, __dirname] : [__dirname],
          });
        } else {
          resolvedPath = path.isAbsolute(specifier)
            ? specifier
            : path.join(resolveDir, specifier);
        }

        return { path: resolvedPath, namespace: 'wasm-embedded' };
      });
    },
  };

  return [wasmBinaryPlugin, wasmLoader({ mode: 'embedded' })];
}

const external = [
  '@lydell/node-pty',
  'node-pty',
  '@lydell/node-pty-darwin-arm64',
  '@lydell/node-pty-darwin-x64',
  '@lydell/node-pty-linux-x64',
  '@lydell/node-pty-win32-arm64',
  '@lydell/node-pty-win32-x64',
  '@github/keytar',
  // Optional legacy Google dependencies: loaded only through dynamic
  // import() behind the legacy adapter, so they must never be inlined into
  // the Império bundle. When absent at runtime the legacy path fails
  // closed; without these entries the bundle build also fails whenever the
  // optional dependencies are not installed.
  '@google/genai',
  'google-auth-library',
  '@google-cloud/logging',
  '@google-cloud/opentelemetry-cloud-monitoring-exporter',
  '@google-cloud/opentelemetry-cloud-trace-exporter',
  '@google-cloud/storage',
];

const baseConfig = {
  bundle: true,
  platform: 'node',
  format: 'esm',
  external,
  loader: { '.node': 'file' },
  write: true,
};

const commonAliases = {
  punycode: 'punycode/',
  'https-proxy-agent': path.resolve(
    __dirname,
    'packages/cli/src/patches/https-proxy-agent.ts',
  ),
  'http-proxy-agent': path.resolve(
    __dirname,
    'packages/cli/src/patches/http-proxy-agent.ts',
  ),
};

const cliConfig = {
  ...baseConfig,
  banner: {
    js: `const require = (await import('node:module')).createRequire(import.meta.url); const __chunk_filename = (await import('node:url')).fileURLToPath(import.meta.url); const __chunk_dirname = (await import('node:path')).dirname(__chunk_filename);`,
  },
  entryPoints: {
    imperio: path.resolve(__dirname, 'packages/cli/index.ts'),
  },
  outdir: path.resolve(__dirname, 'bundle'),
  splitting: true,
  define: {
    __filename: '__chunk_filename',
    __dirname: '__chunk_dirname',
    'process.env.CLI_VERSION': JSON.stringify(pkg.version),
    'process.env.IMPERIO_PRO_SANDBOX_IMAGE_DEFAULT': JSON.stringify(
      pkg.config?.sandboxImageUri,
    ),
    'process.env.NODE_ENV': JSON.stringify(
      process.env.NODE_ENV || 'production',
    ),
    'process.env.DEV': JSON.stringify(process.env.DEV || 'false'),
  },
  plugins: createWasmPlugins(),
  alias: {
    'is-in-ci': path.resolve(__dirname, 'packages/cli/src/patches/is-in-ci.ts'),
    '@imperio-pro/imperio-pro-devtools': path.resolve(
      __dirname,
      'packages/devtools/src/index.ts',
    ),
    ...commonAliases,
  },
  metafile: true,
};

const workerConfig = {
  ...baseConfig,
  banner: {
    js: `const require = (await import('node:module')).createRequire(import.meta.url); const __chunk_filename = (await import('node:url')).fileURLToPath(import.meta.url); const __chunk_dirname = (await import('node:path')).dirname(__chunk_filename);`,
  },
  entryPoints: {
    'worker/worker-entry': path.join(
      path.dirname(require.resolve('ink')),
      'worker/worker-entry.js',
    ),
  },
  outdir: path.resolve(__dirname, 'bundle'),
  define: {
    __filename: '__chunk_filename',
    __dirname: '__chunk_dirname',
    'process.env.NODE_ENV': JSON.stringify(
      process.env.NODE_ENV || 'production',
    ),
  },
  plugins: createWasmPlugins(),
  alias: commonAliases,
};

const a2aServerConfig = {
  ...baseConfig,
  banner: {
    js: `const require = (await import('node:module')).createRequire(import.meta.url); const __chunk_filename = (await import('node:url')).fileURLToPath(import.meta.url); const __chunk_dirname = (await import('node:path')).dirname(__chunk_filename);`,
  },
  entryPoints: [
    path.resolve(__dirname, 'packages/a2a-server/src/http/server.ts'),
  ],
  outfile: path.resolve(__dirname, 'packages/a2a-server/dist/a2a-server.mjs'),
  define: {
    __filename: '__chunk_filename',
    __dirname: '__chunk_dirname',
    'process.env.CLI_VERSION': JSON.stringify(pkg.version),
    'process.env.NODE_ENV': JSON.stringify(
      process.env.NODE_ENV || 'production',
    ),
    'process.env.DEV': JSON.stringify(process.env.DEV || 'false'),
  },
  plugins: createWasmPlugins(),
  alias: commonAliases,
};

// Stale outputs were already dropped above, before any dependency
// resolution; removeStaleOutputs is reused below so a failed or
// incomplete build never leaves a partial bundle looking runnable.

Promise.allSettled([
  esbuild.build(cliConfig).then(({ metafile }) => {
    if (process.env.DEV === 'true') {
      writeFileSync(
        path.resolve(__dirname, 'bundle/esbuild.json'),
        JSON.stringify(metafile, null, 2),
      );
    }
  }),
  esbuild.build(workerConfig),
  esbuild.build(a2aServerConfig),
]).then((results) => {
  const [cliResult, workerResult, a2aResult] = results;
  const failures = [
    ['imperio.js', cliResult],
    ['worker-entry.js', workerResult],
    ['a2a-server', a2aResult],
  ].filter(([, result]) => result.status === 'rejected');
  if (failures.length > 0) {
    for (const [name, result] of failures) {
      console.error(`${name} build failed:`, result.reason);
    }
    // A partial bundle (e.g. a fresh imperio.js next to a failed worker
    // or a2a-server) must not stay in place looking runnable/publishable
    // if the non-zero exit is ignored downstream.
    removeStaleOutputs();
    process.exit(1);
  }
  // A build promise resolving is not proof of output: an esbuild/plugin
  // regression emitting nothing (or an empty file) would otherwise exit
  // 0 and let copy_bundle_assets.js assemble a bundle with no CLI, no
  // worker or no a2a-server. Require the exact outputs, non-empty.
  const expectedOutputs = [
    path.resolve(__dirname, 'bundle/imperio.js'),
    path.resolve(__dirname, 'bundle/worker/worker-entry.js'),
    path.resolve(__dirname, 'packages/a2a-server/dist/a2a-server.mjs'),
  ];
  // Every emitted script, not only the three entries: an empty or
  // symlinked chunk next to a healthy imperio.js breaks the CLI at
  // import time while the build exits 0. Asset directories belong to
  // copy_bundle_assets.js and are validated there.
  const emittedScripts = [];
  const collectScripts = (dir, isBundleRoot) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const entryPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!(isBundleRoot && BUNDLE_ASSET_DIRS.includes(entry.name))) {
          collectScripts(entryPath, false);
        }
      } else {
        // Every emitted file, not only scripts: an empty .node asset,
        // a symlinked directory or a stray file created during the
        // build ships wholesale via "files": ["bundle/"] just the
        // same. Flat .sb profiles are validated too (regular,
        // non-empty) instead of being spared sight unseen.
        emittedScripts.push(entryPath);
      }
    }
  };
  collectScripts(path.resolve(__dirname, 'bundle'), true);
  const missing = [...expectedOutputs, ...emittedScripts].filter((output) => {
    try {
      const lst = lstatSync(output);
      return lst.isSymbolicLink() || !lst.isFile() || lst.size === 0;
    } catch {
      return true;
    }
  });
  if (missing.length > 0) {
    console.error(
      `Bundle build reported success but outputs are missing or empty: ${missing.join(', ')}`,
    );
    removeStaleOutputs();
    process.exit(1);
  }
});
