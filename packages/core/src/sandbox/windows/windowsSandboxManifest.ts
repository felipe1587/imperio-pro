/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Authenticated sandbox manifests for the Windows helper.
 *
 * The manager writes the forbidden / allowed manifests into a per-run
 * %TEMP% directory and the native helper reads them back. Without
 * authentication, any concurrent process able to write that directory
 * could silently drop forbidden paths or add allowed ones between
 * the write and the read. Each manifest therefore ends with an
 * HMAC-SHA256 line over its payload, keyed by a fresh random key the
 * manager passes to the helper in this environment variable. The
 * helper removes the key from its own environment before spawning
 * the sandboxed command, so the key never reaches that process, and
 * deletes each manifest right after reading it.
 *
 * Wire format: the payload (paths joined with '\n', possibly empty),
 * then '\n', then `#imperio-manifest-hmac-sha256:<hex MAC>`, then
 * '\n'. Keep the env name, prefix and format in sync with
 * VerifyManifestMac in ImperioSandbox.cs. A legacy helper that does
 * not know the format treats the MAC line as one extra manifest path
 * that does not exist, which is harmless.
 */
export const MANIFEST_KEY_ENV = 'IMPERIO_SANDBOX_MANIFEST_KEY';
export const MANIFEST_MAC_PREFIX = '#imperio-manifest-hmac-sha256:';

/** Fresh per-run manifest key: 32 random bytes, hex-encoded. */
export function generateManifestKey(): string {
  return randomBytes(32).toString('hex');
}

function manifestMac(payload: string, keyHex: string): string {
  return createHmac('sha256', Buffer.from(keyHex, 'hex'))
    .update(payload, 'utf8')
    .digest('hex');
}

/** Serializes manifest paths with their authentication line. */
export function buildManifestContent(
  paths: readonly string[],
  keyHex: string,
): string {
  const payload = paths.join('\n');
  return `${payload}\n${MANIFEST_MAC_PREFIX}${manifestMac(payload, keyHex)}\n`;
}

/**
 * Verifies manifest content and returns its paths, or null when the
 * MAC line is missing or does not match (tampered manifest, wrong
 * key). Mirrors VerifyManifestMac in ImperioSandbox.cs.
 */
export function verifyManifestContent(
  content: string,
  keyHex: string,
): string[] | null {
  if (!content.endsWith('\n')) {
    return null;
  }
  const withoutFinalNewline = content.slice(0, -1);
  const separator = withoutFinalNewline.lastIndexOf('\n');
  if (separator < 0) {
    return null;
  }
  const payload = withoutFinalNewline.slice(0, separator);
  const macLine = withoutFinalNewline.slice(separator + 1);
  if (!macLine.startsWith(MANIFEST_MAC_PREFIX)) {
    return null;
  }
  const expected = Buffer.from(
    macLine.slice(MANIFEST_MAC_PREFIX.length),
    'hex',
  );
  const actual = Buffer.from(manifestMac(payload, keyHex), 'hex');
  if (expected.length !== actual.length || !timingSafeEqual(actual, expected)) {
    return null;
  }
  return payload.length === 0 ? [] : payload.split('\n');
}
