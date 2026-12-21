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
 * '\n'. The MAC is computed over `imperio-manifest-v2:<kind>\n` +
 * payload, binding it to the manifest kind: without that domain
 * separation the forbidden and allowed files could be swapped in the
 * temp directory and both MACs would still verify, running the
 * command with the allowed list as its forbidden list and vice versa.
 * Keep the env name, prefix and format in sync with VerifyManifestMac
 * in ImperioSandbox.cs. A legacy helper that does not know the format
 * treats the MAC line as one extra manifest path that does not exist,
 * which is harmless.
 */
export type ManifestKind = 'forbidden' | 'allowed';
export const MANIFEST_KEY_ENV = 'IMPERIO_SANDBOX_MANIFEST_KEY';
export const MANIFEST_MAC_PREFIX = '#imperio-manifest-hmac-sha256:';

/** Fresh per-run manifest key: 32 random bytes, hex-encoded. */
export function generateManifestKey(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Strict key shape, mirroring VerifyManifestMac in ImperioSandbox.cs:
 * at least 32 bytes, even-length hex only. Buffer.from(key, 'hex')
 * silently truncates invalid/short input, so without this check the
 * TS side would build and verify manifests (even with an empty key)
 * that the helper then rejects -- or, worse, that an attacker could
 * forge under a known weak key.
 */
function isValidManifestKey(keyHex: string): boolean {
  return (
    typeof keyHex === 'string' &&
    keyHex.length >= 64 &&
    keyHex.length % 2 === 0 &&
    /^[0-9a-fA-F]+$/.test(keyHex)
  );
}

/**
 * True when a helper executable speaks the authenticated-manifest
 * protocol: the manifest key env name is a string literal in
 * ImperioSandbox.cs, so a helper compiled from it carries the name
 * as UTF-16LE in its metadata. A pre-HMAC helper (including a stale
 * legacy GeminiSandbox.exe with a fresh mtime) lacks the marker and
 * would treat the MAC line as a manifest path, silently dropping
 * manifest authentication; it must be recompiled, never run as-is.
 * Keep the marker in sync with ManifestKeyEnv in ImperioSandbox.cs
 * and with packages/core/scripts/compile-windows-sandbox.js.
 */
export function helperSupportsManifestAuth(
  helperBytes: Uint8Array,
): boolean {
  return Buffer.from(helperBytes).includes(
    Buffer.from(MANIFEST_KEY_ENV, 'utf16le'),
  );
}

function manifestMac(
  payload: string,
  keyHex: string,
  kind: ManifestKind,
): string {
  return createHmac('sha256', Buffer.from(keyHex, 'hex'))
    .update(`imperio-manifest-v2:${kind}\n${payload}`, 'utf8')
    .digest('hex');
}

/** Serializes manifest paths with their authentication line. */
export function buildManifestContent(
  paths: readonly string[],
  keyHex: string,
  kind: ManifestKind,
): string {
  if (!isValidManifestKey(keyHex)) {
    // Fail closed here instead of spawning a helper that must reject
    // the manifest (or, with a weak key, could be forged past).
    throw new Error('Invalid sandbox manifest key');
  }
  for (const manifestPath of paths) {
    // A path containing a line break would split into extra manifest
    // entries on the helper side; an empty path would be silently
    // dropped there. Both fail closed here instead.
    if (!manifestPath || /[\r\n]/.test(manifestPath)) {
      throw new Error(
        `Invalid sandbox manifest path: ${JSON.stringify(manifestPath)}`,
      );
    }
  }
  const payload = paths.join('\n');
  return `${payload}\n${MANIFEST_MAC_PREFIX}${manifestMac(payload, keyHex, kind)}\n`;
}

/**
 * Verifies manifest content and returns its paths, or null when the
 * MAC line is missing or does not match (tampered manifest, wrong
 * key). Mirrors VerifyManifestMac in ImperioSandbox.cs.
 */
export function verifyManifestContent(
  content: string,
  keyHex: string,
  kind: ManifestKind,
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
  if (!macLine.startsWith(MANIFEST_MAC_PREFIX) || !isValidManifestKey(keyHex)) {
    return null;
  }
  const macHex = macLine.slice(MANIFEST_MAC_PREFIX.length);
  // Exactly 32 bytes of hex, mirroring HexToBytes in the helper:
  // Buffer.from(hex) would silently ignore a non-hex suffix.
  if (!/^[0-9a-fA-F]{64}$/.test(macHex)) {
    return null;
  }
  const expected = Buffer.from(macHex, 'hex');
  const actual = Buffer.from(manifestMac(payload, keyHex, kind), 'hex');
  if (expected.length !== actual.length || !timingSafeEqual(actual, expected)) {
    return null;
  }
  return payload.length === 0 ? [] : payload.split('\n');
}
