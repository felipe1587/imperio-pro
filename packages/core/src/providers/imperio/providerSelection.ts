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
 * - unset: `undefined`, preserving the pre-existing auth detection so no
 *   existing contract changes by default.
 * - anything else: throws. An unknown provider must never silently fall
 *   back to a credentialed cloud provider (fail-closed).
 */
export type ImperioProviderKind = 'imperio-local' | 'legacy-google';

const LOCAL_ALIASES = new Set(['imperio-local', 'local', 'ollama']);
const LEGACY_ALIASES = new Set(['legacy-google', 'gemini', 'google', 'vertex']);

export function resolveImperioProviderKind(
  env: Record<string, string | undefined> = process.env,
): ImperioProviderKind | undefined {
  const raw = env['IMPERIO_PROVIDER']?.trim().toLowerCase();
  if (!raw) {
    return undefined;
  }
  if (LOCAL_ALIASES.has(raw)) {
    return 'imperio-local';
  }
  if (LEGACY_ALIASES.has(raw)) {
    return 'legacy-google';
  }
  throw new Error(
    `Unsupported IMPERIO_PROVIDER value: "${raw}". ` +
      'Expected "imperio-local" or "legacy-google". Refusing to fall back ' +
      'to a cloud provider (fail-closed).',
  );
}
