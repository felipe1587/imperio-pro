/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

// Keep this file free of imports. Vitest runs setup files before test modules,
// so clear NO_COLOR before test-setup imports Ink and theme modules.
if (process.env.NO_COLOR !== undefined) {
  delete process.env.NO_COLOR;
}
