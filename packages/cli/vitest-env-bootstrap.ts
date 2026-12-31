/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

// Clear CI and color flags before importing test-setup or any Ink/theme module.
delete process.env.CI;
delete process.env.NO_COLOR;
process.env.FORCE_COLOR = '3';
process.env.COLORTERM = 'truecolor';
process.env.TERM = 'xterm-256color';
process.env.TERM_PROGRAM = 'generic';
process.stdout.getColorDepth = () => 24;

// Import the existing hooks only after the environment is deterministic.
await import('./test-setup.ts');
