/**

* @license
* Copyright 2026 Imperio-Pro
* SPDX-License-Identifier: Apache-2.0
  */

/// <reference types="vitest" />

import { defineConfig } from 'vitest/config';

export default defineConfig({
test: {
globals: true,

include: [
  '**/*.{test,spec}.?(c|m)[jt]s?(x)',
],

exclude: [
  '**/node_modules/**',
  '**/dist/**',
  '**/coverage/**',
  '**/.git/**',
  '**/tmp/**',
  '**/.cache/**',
],

reporters: [
  'default',
  'junit',
],

outputFile: {
  junit: './reports/junit.xml',
},

silent: true,

testTimeout: 30000,
hookTimeout: 30000,

isolate: true,

pool: 'threads',

poolOptions: {
  threads: {
    minThreads: 4,
    maxThreads: 16,
  },
},

server: {
  deps: {
    inline: [
      /@google\/imperio-pro-core/,
    ],
  },
},

coverage: {
  enabled: true,

  provider: 'v8',

  reportsDirectory: './coverage',

  include: [
    'src/**/*',
  ],

  exclude: [
    '**/*.test.*',
    '**/*.spec.*',
    '**/dist/**',
    '**/coverage/**',
    '**/node_modules/**',
  ],

  reporter: [
    ['text', { file: 'full-text-summary.txt' }],
    'html',
    'json',
    'json-summary',
    'lcov',
    'cobertura',
  ],

  thresholds: {
    lines: 80,
    functions: 80,
    branches: 75,
    statements: 80,
  },
},

env: {
  NODE_ENV: 'test',
},

},
});
