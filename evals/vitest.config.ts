/**
 * @license
 * Império Pro CLI
 * SPDX-License-Identifier: Apache-2.0
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    /**
     * -------------------------------------------------------
     * EXECUTION SAFETY
     * -------------------------------------------------------
     */
    testTimeout: 300000, // 5 min max per eval

    isolate: true,

    threads: false, // 🔥 critical: avoids filesystem race conditions

    /**
     * -------------------------------------------------------
     * REPORTING
     * -------------------------------------------------------
     */
    reporters: ['default', 'json'],

    outputFile: {
      json: `evals/logs/report-${process.env.VITEST_POOL_ID ?? 'local'}.json`,
    },

    /**
     * -------------------------------------------------------
     * SEED CONTROL (determinism layer)
     * -------------------------------------------------------
     */
    sequence: {
      shuffle: false,
    },

    /**
     * -------------------------------------------------------
     * INCLUDE ONLY EVAL SYSTEM
     * -------------------------------------------------------
     */
    include: ['**/*.eval.ts'],

    /**
     * -------------------------------------------------------
     * RETRY STRATEGY (for flaky evals)
     * -------------------------------------------------------
     */
    retry: process.env.CI ? 2 : 0,
  },
});
