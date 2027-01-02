/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import GithubAnnotationsReporter from '../../scripts/vitest-github-annotations.mjs';
import { fileURLToPath } from 'node:url';
import * as path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Clear CI and NO_COLOR in the config process too. The first setup file
// reapplies this environment inside each worker before Ink and theme imports.
delete process.env.CI;
delete process.env.NO_COLOR;

export default defineConfig({
  resolve: {
    conditions: ['test'],
  },
  test: {
    include: ['**/*.{test,spec}.{js,ts,jsx,tsx}', 'config.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/cypress/**'],
    environment: 'node',
    // Keep the parent runner and test workers on the same terminal profile.
    // The first setup file applies it before Ink and theme modules load.
    env: {
      FORCE_COLOR: '3',
      COLORTERM: 'truecolor',
      TERM: 'xterm-256color',
    },
    globals: true,
    reporters: ['default', 'junit', new GithubAnnotationsReporter()],

    outputFile: {
      junit: 'junit.xml',
    },
    alias: {
      react: path.resolve(__dirname, '../../node_modules/react'),
    },
    setupFiles: ['./vitest-env-bootstrap.ts'],
    testTimeout: 60000,
    hookTimeout: 60000,
    // The cli shard intermittently fails on hosted runners with no single
    // test annotation (worker-level flake rotating across OS/Node shards,
    // while the same suite passes on the other shards). Retry a failed
    // test twice before failing the shard; a real failure still fails.
    retry: 2,
    pool: 'forks',
    coverage: {
      enabled: true,
      provider: 'v8',
      reportsDirectory: './coverage',
      include: ['src/**/*'],
      reporter: [
        ['text', { file: 'full-text-summary.txt' }],
        'html',
        'json',
        'lcov',
        'cobertura',
        ['json-summary', { outputFile: 'coverage-summary.json' }],
      ],
    },
    poolOptions: {
      threads: {
        minThreads: 1,
        maxThreads: 4,
      },
    },
    server: {
      deps: {
        inline: [/@imperio-pro\/imperio-pro-core/],
      },
    },
  },
});
