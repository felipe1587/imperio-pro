/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  buildManifestContent,
  generateManifestKey,
  verifyManifestContent,
  MANIFEST_MAC_PREFIX,
} from './windowsSandboxManifest.js';

describe('windowsSandboxManifest', () => {
  const key = generateManifestKey();

  it('generates a fresh 32-byte hex key per run', () => {
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(generateManifestKey()).not.toBe(key);
  });

  it('round-trips paths, including empty and non-ASCII manifests', () => {
    const paths = ['C:\\ws\\.env', 'C:\\ws\\segredo çã\\key.pem'];
    expect(
      verifyManifestContent(buildManifestContent(paths, key), key),
    ).toEqual(paths);
    expect(verifyManifestContent(buildManifestContent([], key), key)).toEqual(
      [],
    );
    expect(
      verifyManifestContent(buildManifestContent(['C:\\ws'], key), key),
    ).toEqual(['C:\\ws']);
  });

  it('ends with exactly one MAC line that is not a path', () => {
    const content = buildManifestContent(['C:\\ws\\.env'], key);
    const lines = content.split('\n').filter(Boolean);
    expect(lines).toHaveLength(2);
    expect(lines[1].startsWith(MANIFEST_MAC_PREFIX)).toBe(true);
    expect(verifyManifestContent(content, key)).not.toContain(lines[1]);
  });

  it('matches the fixed cross-language vector asserted in the C# tests', () => {
    const vecKey =
      '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';
    expect(buildManifestContent(['C:\\ws\\.env'], vecKey)).toBe(
      'C:\\ws\\.env\n' +
        '#imperio-manifest-hmac-sha256:' +
        'e3ac9776202066d1a2c06b2cf071b451cadad8ca6ce244f8dc931a8d890d7e1b\n',
    );
    expect(buildManifestContent([], vecKey)).toBe(
      '\n#imperio-manifest-hmac-sha256:' +
        'd38b42096d80f45f826b44a9d5607de72496a415d3f4a1a8c88e3bb9da8dc1cb\n',
    );
  });

  it('rejects a tampered payload (dropped forbidden / added allowed)', () => {
    const content = buildManifestContent(['C:\\ws\\.env'], key);
    // Attacker empties the forbidden list but keeps the MAC line.
    const emptied = content.replace('C:\\ws\\.env', '');
    expect(verifyManifestContent(emptied, key)).toBeNull();
    // Attacker adds an allowed root.
    const widened = content.replace(
      'C:\\ws\\.env',
      'C:\\ws\\.env\nC:\\Windows',
    );
    expect(verifyManifestContent(widened, key)).toBeNull();
  });

  it('rejects a tampered MAC, a wrong key and a missing MAC line', () => {
    const content = buildManifestContent(['C:\\ws\\.env'], key);
    const flipped = content.replace(/([0-9a-f])\n$/, (m, c: string) =>
      c === '0' ? '1\n' : '0\n',
    );
    expect(verifyManifestContent(flipped, key)).toBeNull();
    expect(verifyManifestContent(content, generateManifestKey())).toBeNull();
    expect(verifyManifestContent('C:\\ws\\.env\n', key)).toBeNull();
    expect(verifyManifestContent('C:\\ws\\.env', key)).toBeNull();
    expect(verifyManifestContent('', key)).toBeNull();
  });
});
