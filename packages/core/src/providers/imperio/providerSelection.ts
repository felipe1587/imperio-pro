/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Provider selection for Império Pro (migration Phase 1).
 *
 * `IMPERIO_PROVIDER` is the single, explicit switch:
 * - `imperio-local` (aliases: `local`, `ollama`): the Império local provider
 *   in `./imperioLocalContentGenerator.js`. No credential, loopback only
 *   unless explicitly overridden, fail-closed when the server is absent.
 * - `legacy-google` (aliases: `gemini`, `google`, `vertex`): the legacy
 *   Google/Gemini adapter in `../legacy-google/`. Only active with an
 *   explicit legacy credential/auth type, exactly as before this phase.
 * - unset: `undefined` — safe default. No provider is detected from
 *   ambient credentials; the caller must not fall back to Google.
 * - anything else: throws. An unknown provider must never silently fall
 *   back to a credentialed cloud provider (fail-closed).
 */
export type ImperioProviderKind = 'imperio-local' | 'legacy-google';

const LOCAL_ALIASES = new Set(['imperio-local', 'local', 'ollama']);
const LEGACY_ALIASES = new Set(['legacy-google', 'gemini', 'google', 'vertex']);

export function resolveImperioProviderKind(
  env: Record<string, string | undefined> = process.env,
): ImperioProviderKind | undefined {
  if (!env || typeof env !== 'object' || Array.isArray(env)) {
    throw new Error(
      'IMPERIO_PROVIDER cannot be resolved from a non-object env ' +
        '(redacted). Refusing to fall back to a cloud provider ' +
        '(fail-closed).',
    );
  }
  // Own-property only, same rule as getImperioEnv/settings: an
  // inherited IMPERIO_PROVIDER (prototype chain / polluted
  // prototype) is not a selection the operator made, and must
  // not route to the legacy cloud provider.
  const rawValue = Object.hasOwn(env, 'IMPERIO_PROVIDER')
    ? env['IMPERIO_PROVIDER']
    : undefined;
  if (rawValue !== undefined && typeof rawValue !== 'string') {
    // An injected env object (not process.env) can carry a
    // non-string; that used to crash with a raw TypeError from
    // .trim() instead of the fail-closed contract. The value is
    // never echoed: it could be a credential in the wrong slot.
    throw new Error(
      'IMPERIO_PROVIDER is set to a non-string value (redacted). ' +
        'Expected "imperio-local" or "legacy-google". Refusing to ' +
        'fall back to a cloud provider (fail-closed).',
    );
  }
  const raw = rawValue?.trim().toLowerCase();
  if (!raw) {
    // Unset/empty preserves legacy detection; a whitespace-only
    // value is an explicit misconfiguration, not "unset", and
    // must not silently route to the legacy cloud detection.
    if (rawValue) {
      throw new Error(
        'IMPERIO_PROVIDER is set but blank. Expected ' +
          '"imperio-local" or "legacy-google". Refusing to fall back ' +
          'to a cloud provider (fail-closed).',
      );
    }
    return undefined;
  }
  if (LOCAL_ALIASES.has(raw)) {
    return 'imperio-local';
  }
  if (LEGACY_ALIASES.has(raw)) {
    return 'legacy-google';
  }
  // Echo only values shaped like a provider name. Anything else
  // (e.g. an API key pasted into the wrong variable) must not be
  // copied into logs via this error.
  const shown = /^[a-z][a-z-]{1,19}$/.test(raw) ? `"${raw}"` : '(redacted)';
  throw new Error(
    `Unsupported IMPERIO_PROVIDER value: ${shown}. ` +
      'Expected "imperio-local" or "legacy-google". Refusing to fall back ' +
      'to a cloud provider (fail-closed).',
  );
}
