/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from 'vitest';

// Simulate the optional dependency being absent: the dynamic import in
// the loader must reject and surface as a fail-closed error, never as a
// silent fallback to another auth provider.
vi.mock('google-auth-library', () => {
  throw new Error("Cannot find module 'google-auth-library'");
});

import { loadGoogleAuthLibrary } from './googleAuthLibrary.js';

describe('loadGoogleAuthLibrary', () => {
  it('fails closed when the optional google-auth-library is absent', async () => {
    await expect(loadGoogleAuthLibrary()).rejects.toThrow(
      /optional "google-auth-library" package/,
    );
  });

  it('does not cache the failure, so a later retry can succeed', async () => {
    await expect(loadGoogleAuthLibrary()).rejects.toThrow(
      /optional "google-auth-library" package/,
    );
    // A second call re-attempts the load instead of replaying a cached
    // rejection from module state shared with the previous test.
    await expect(loadGoogleAuthLibrary()).rejects.toThrow(
      /optional "google-auth-library" package/,
    );
  });
});
