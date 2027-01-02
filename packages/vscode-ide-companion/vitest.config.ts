/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { defineConfig } from 'vitest/config';
import GithubAnnotationsReporter from '../../scripts/vitest-github-annotations.mjs';

export default defineConfig({
  test: {
    reporters: ['default', new GithubAnnotationsReporter()],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/src/integration-tests/**',
    ],
  },
});
