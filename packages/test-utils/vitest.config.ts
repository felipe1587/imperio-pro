/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { defineConfig } from 'vitest/config';
import GithubAnnotationsReporter from '../../scripts/vitest-github-annotations.mjs';

export default defineConfig({
  test: {
    reporters: ['default', 'junit', new GithubAnnotationsReporter()],
    silent: true,
    outputFile: {
      junit: 'junit.xml',
    },
    poolOptions: {
      threads: {
        minThreads: 8,
        maxThreads: 16,
      },
    },
  },
});
