/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const production = process.argv.includes('--production');
const watch = process.argv.includes('--watch');

// Resolve everything from this file's directory, not the caller's
// cwd: running `node packages/vscode-ide-companion/esbuild.js` from
// the repo root must not write a stray dist/ there or fail to find
// the entries.
const packageRoot = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(packageRoot, 'dist');

/**
 * @type {import('esbuild').Plugin}
 */
const esbuildProblemMatcherPlugin = {
  name: 'esbuild-problem-matcher',

  setup(build) {
    build.onStart(() => {
      console.log('[watch] build started');
    });
    build.onEnd((result) => {
      result.errors.forEach(({ text, location }) => {
        console.error(`✘ [ERROR] ${text}`);
        console.error(
          `    ${location.file}:${location.line}:${location.column}:`,
        );
      });
      console.log('[watch] build finished');
    });
  },
};

async function main() {
  // Start from an empty dist/: a stale bundle, .node or .wasm from a
  // previous build would otherwise be packaged into the .vsix
  // (.vscodeignore ships dist assets) even though no current entry
  // produces it. Only the dist directory inside this package is
  // removed; a symlink in its place is unlinked, never followed.
  const distStat = fs.lstatSync(distDir, { throwIfNoEntry: false });
  if (distStat?.isSymbolicLink()) {
    fs.unlinkSync(distDir);
  } else if (distStat) {
    fs.rmSync(distDir, { recursive: true, force: true });
  }

  const ctx = await esbuild.context({
    absWorkingDir: packageRoot,
    entryPoints: [
      { in: 'src/extension.ts', out: 'extension' },
      {
        in: 'src/integration-tests/run-test.ts',
        out: 'integration-tests/run-test',
      },
      {
        in: 'src/integration-tests/focus.test.ts',
        out: 'integration-tests/focus.test',
      },
    ],
    bundle: true,
    format: 'cjs',
    minify: production,
    sourcemap: !production,
    sourcesContent: false,
    platform: 'node',
    outdir: distDir,
    outExtension: { '.js': '.cjs' },
    external: ['vscode', 'vitest'],
    logLevel: 'silent',
    banner: {
      js: `const import_meta = { url: require('url').pathToFileURL(__filename).href };`,
    },
    define: {
      'import.meta.url': 'import_meta.url',
      'process.env.NODE_ENV': JSON.stringify(
        production ? 'production' : 'development',
      ),
    },
    alias: {
      punycode: 'punycode/',
    },
    plugins: [
      /* add to the end of plugins array */
      esbuildProblemMatcherPlugin,
    ],
    loader: { '.node': 'file', '.wasm': 'binary' },
  });
  if (watch) {
    await ctx.watch();
  } else {
    await ctx.rebuild();
    await ctx.dispose();
    // A resolved rebuild is not proof of output: an entry renamed in
    // the config (or an esbuild/plugin regression emitting nothing)
    // would exit 0 and vsce would package a .vsix whose main
    // (dist/extension.cjs) is missing or empty. Require every entry
    // output as a regular non-empty file.
    for (const output of [
      'extension.cjs',
      'integration-tests/run-test.cjs',
      'integration-tests/focus.test.cjs',
    ]) {
      const outputPath = path.join(distDir, output);
      let ok = false;
      try {
        const lst = fs.lstatSync(outputPath);
        ok = lst.isFile() && !lst.isSymbolicLink() && lst.size > 0;
      } catch {
        ok = false;
      }
      if (!ok) {
        throw new Error(
          `Build output missing or empty: ${outputPath}. ` +
            'Refusing to package an incomplete VS Code companion.',
        );
      }
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
