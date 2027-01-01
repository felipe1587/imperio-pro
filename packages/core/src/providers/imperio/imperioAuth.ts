/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Império auth contract (heart migration).
 *
 * One decision, made once: which provider family serves a request and
 * what credential it may touch.
 * - `imperio-local`: our provider. Credential is `none` — legacy Gemini/
 *   Google keys present in the environment are never read for it, so a
 *   leftover key cannot silently route local traffic to a cloud.
 * - `legacy-google`: the isolated legacy adapter. Credential is
 *   `explicit-legacy` — only the legacy adapter may consume legacy keys
 *   or OAuth, and only when the operator selected it explicitly
 *   (`IMPERIO_PROVIDER=legacy-google` or a persisted auth type).
 * - `unselected`: no explicit `IMPERIO_PROVIDER`. Safe default: no
 *   credential is consumed and no cloud provider is detected from
 *   ambient env keys — a leftover GEMINI_API_KEY must never silently
 *   route traffic to Google.
 * An unknown `IMPERIO_PROVIDER` throws (fail-closed, via
 * `resolveImperioProviderKind`) instead of falling back to Google.
 */
import { resolveImperioProviderKind } from './providerSelection.js';

export type ImperioAuth =
  | { kind: 'imperio-local'; credential: 'none' }
  | { kind: 'legacy-google'; credential: 'explicit-legacy' }
  | { kind: 'unselected'; credential: 'none' };

export function resolveImperioAuth(
  env: Record<string, string | undefined> = process.env,
): ImperioAuth {
  const kind = resolveImperioProviderKind(env);
  if (kind === 'imperio-local') {
    return { kind, credential: 'none' };
  }
  if (kind === 'legacy-google') {
    return { kind, credential: 'explicit-legacy' };
  }
  return { kind: 'unselected', credential: 'none' };
}

/**
 * True only when the operator explicitly selected the Império local
 * provider. Legacy keys in the environment never make this true.
 */
export function isImperioLocalSelected(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return resolveImperioAuth(env).kind === 'imperio-local';
}

/**
 * True only when the operator explicitly selected the legacy Google
 * provider. Ambient legacy keys never make this true.
 */
export function isLegacyGoogleSelected(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return resolveImperioAuth(env).kind === 'legacy-google';
}
