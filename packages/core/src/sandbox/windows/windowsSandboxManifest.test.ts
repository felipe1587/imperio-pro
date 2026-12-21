/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  buildManifestContent,
  generateManifestKey,
  helperSupportsManifestAuth,
  verifyManifestContent,
  MANIFEST_KEY_ENV,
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
      verifyManifestContent(
        buildManifestContent(paths, key, 'forbidden'),
        key,
        'forbidden',
      ),
    ).toEqual(paths);
    expect(
      verifyManifestContent(
        buildManifestContent([], key, 'allowed'),
        key,
        'allowed',
      ),
    ).toEqual([]);
    expect(
      verifyManifestContent(
        buildManifestContent(['C:\\ws'], key, 'allowed'),
        key,
        'allowed',
      ),
    ).toEqual(['C:\\ws']);
  });

  it('ends with exactly one MAC line that is not a path', () => {
    const content = buildManifestContent(['C:\\ws\\.env'], key, 'forbidden');
    const lines = content.split('\n').filter(Boolean);
    expect(lines).toHaveLength(2);
    expect(lines[1].startsWith(MANIFEST_MAC_PREFIX)).toBe(true);
    expect(verifyManifestContent(content, key, 'forbidden')).not.toContain(
      lines[1],
    );
  });

  it('matches the fixed cross-language vector asserted in the C# tests', () => {
    const vecKey =
      '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';
    expect(buildManifestContent(['C:\\ws\\.env'], vecKey, 'forbidden')).toBe(
      'C:\\ws\\.env\n' +
        '#imperio-manifest-hmac-sha256:' +
        '1422a52285b2ba16c04d0e5e7a71a75d9cf8f90fd254117c606a579a9c899285\n',
    );
    expect(buildManifestContent([], vecKey, 'forbidden')).toBe(
      '\n#imperio-manifest-hmac-sha256:' +
        '66da51400af1fe75da451c9312dea1290223d00194657fc9dfd95f87bd804549\n',
    );
  });

  it('rejects a tampered payload (dropped forbidden / added allowed)', () => {
    const content = buildManifestContent(['C:\\ws\\.env'], key, 'forbidden');
    // Attacker empties the forbidden list but keeps the MAC line.
    const emptied = content.replace('C:\\ws\\.env', '');
    expect(verifyManifestContent(emptied, key, 'forbidden')).toBeNull();
    // Attacker adds an allowed root.
    const widened = content.replace(
      'C:\\ws\\.env',
      'C:\\ws\\.env\nC:\\Windows',
    );
    expect(verifyManifestContent(widened, key, 'forbidden')).toBeNull();
  });

  it('rejects swapped forbidden/allowed manifests (domain separation)', () => {
    const forbidden = buildManifestContent(['C:\\ws\\.env'], key, 'forbidden');
    const allowed = buildManifestContent(['C:\\ws'], key, 'allowed');
    // Same key, valid MACs -- but each file presented as the other kind.
    expect(verifyManifestContent(forbidden, key, 'allowed')).toBeNull();
    expect(verifyManifestContent(allowed, key, 'forbidden')).toBeNull();
    expect(verifyManifestContent(forbidden, key, 'forbidden')).toEqual([
      'C:\\ws\\.env',
    ]);
    expect(verifyManifestContent(allowed, key, 'allowed')).toEqual(['C:\\ws']);
  });

  it('refuses paths that would split into extra manifest entries', () => {
    expect(() =>
      buildManifestContent(['C:\\ws\\a\nC:\\evil'], key, 'allowed'),
    ).toThrow();
    expect(() => buildManifestContent([''], key, 'allowed')).toThrow();
  });

  it('rejects a tampered MAC, a wrong key and a missing MAC line', () => {
    const content = buildManifestContent(['C:\\ws\\.env'], key, 'forbidden');
    const flipped = content.replace(/([0-9a-f])\n$/, (m, c: string) =>
      c === '0' ? '1\n' : '0\n',
    );
    expect(verifyManifestContent(flipped, key, 'forbidden')).toBeNull();
    expect(
      verifyManifestContent(content, generateManifestKey(), 'forbidden'),
    ).toBeNull();
    expect(
      verifyManifestContent('C:\\ws\\.env\n', key, 'forbidden'),
    ).toBeNull();
    expect(verifyManifestContent('C:\\ws\\.env', key, 'forbidden')).toBeNull();
    expect(verifyManifestContent('', key, 'forbidden')).toBeNull();
  });

  it('rejects empty, short and non-hex keys, mirroring the helper', () => {
    // Buffer.from(key, 'hex') truncates silently; the helper requires
    // at least 32 bytes of hex, and the TS side must not build or
    // verify manifests under a weaker key than the helper accepts.
    for (const weakKey of ['', 'abcd', 'zz'.repeat(32), '0'.repeat(63)]) {
      expect(() =>
        buildManifestContent(['C:\\ws'], weakKey, 'allowed'),
      ).toThrow();
      const content = buildManifestContent(['C:\\ws'], key, 'allowed');
      expect(verifyManifestContent(content, weakKey, 'allowed')).toBeNull();
    }
  });

  it('rejects a MAC with a non-hex suffix or wrong length', () => {
    const content = buildManifestContent(['C:\\ws\\.env'], key, 'forbidden');
    expect(
      verifyManifestContent(content.replace(/\n$/, 'zz\n'), key, 'forbidden'),
    ).toBeNull();
    expect(
      verifyManifestContent(content.replace(/\n$/, 'ab\n'), key, 'forbidden'),
    ).toBeNull();
    // Uppercase hex is accepted by the helper's HexToBytes; mirror it.
    const upperMac = content.replace(
      /([0-9a-f]{64})\n$/,
      (m, mac: string) => `${mac.toUpperCase()}\n`,
    );
    expect(verifyManifestContent(upperMac, key, 'forbidden')).toEqual([
      'C:\\ws\\.env',
    ]);
  });

  it('detects the manifest-auth protocol marker in helper bytes', () => {
    const currentHelper = Buffer.concat([
      Buffer.from('MZ....', 'ascii'),
      Buffer.from(MANIFEST_KEY_ENV, 'utf16le'),
      Buffer.from('....', 'ascii'),
    ]);
    expect(helperSupportsManifestAuth(currentHelper)).toBe(true);
    // Pre-HMAC helper: no marker, even with a fresh mtime it must be
    // recompiled instead of run. ASCII spelling does not count: the
    // .NET string literal is stored UTF-16LE.
    expect(helperSupportsManifestAuth(Buffer.from('MZ....'))).toBe(false);
    expect(
      helperSupportsManifestAuth(Buffer.from(MANIFEST_KEY_ENV, 'ascii')),
    ).toBe(false);
    expect(helperSupportsManifestAuth(new Uint8Array(0))).toBe(false);
  });
});
