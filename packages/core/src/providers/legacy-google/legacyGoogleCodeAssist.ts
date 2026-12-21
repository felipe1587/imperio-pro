/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Legacy Code Assist construction (OAuth personal / compute ADC),
 * isolated in the legacy adapter so the heart
 * (`core/contentGenerator.ts`) never imports Code Assist directly.
 * Kept in its own module so importing the key-based legacy adapter
 * (`legacyGoogleContentGenerator.ts`) does not pull Code Assist in.
 * The Code Assist module (and its Google auth dependency) is loaded
 * lazily, only when an OAuth/ADC legacy generator is constructed, so
 * the Império local path never loads it.
 * Arguments and result are passed through unchanged from the
 * pre-extraction call in the heart.
 */
import type { Config } from '../../config/config.js';
import type {
  AuthType,
  ContentGenerator,
} from '../../core/contentGenerator.js';
import {
  isLegacyCodeAssistAuthType,
  mergeLegacyHeaders,
} from './legacyGoogleEnv.js';

export async function createLegacyCodeAssistContentGenerator(
  httpOptions: { headers: Record<string, string> },
  authType: AuthType | undefined,
  gcConfig: Config,
  sessionId?: string,
): Promise<ContentGenerator> {
  if (!isLegacyCodeAssistAuthType(authType)) {
    // The heart gates this path, but the adapter must not start an
    // OAuth/ADC flow for a key-based, local, or unknown auth type if
    // a future caller forgets the gate (fail-closed).
    throw new Error(
      `Legacy Code Assist requires an OAuth/ADC auth type, got ` +
        `${String(authType)} (fail-closed).`,
    );
  }
  if (!gcConfig || typeof gcConfig !== 'object' || Array.isArray(gcConfig)) {
    throw new Error('Legacy Code Assist requires a config (fail-closed).');
  }
  if (
    sessionId !== undefined &&
    (typeof sessionId !== 'string' ||
      !sessionId.trim() ||
      // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
      /[\0-\x1f\x7f]/.test(sessionId))
  ) {
    // A blank/control-bearing session ID is not an identity to
    // correlate OAuth traffic under.
    throw new Error(
      'Legacy Code Assist requires a string session ID (fail-closed).',
    );
  }
  if (
    !httpOptions ||
    typeof httpOptions !== 'object' ||
    !httpOptions.headers ||
    typeof httpOptions.headers !== 'object'
  ) {
    throw new Error(
      'Legacy Code Assist requires httpOptions with headers ' +
        '(fail-closed).',
    );
  }
  for (const key of Object.keys(httpOptions)) {
    if (key !== 'headers') {
      // e.g. a baseUrl the caller believed selected the endpoint:
      // Code Assist owns its endpoint, so dropping it silently
      // would send OAuth traffic somewhere unselected.
      throw new Error(
        `Unsupported legacy Code Assist httpOptions key "${key}" ` +
          '(fail-closed).',
      );
    }
  }
  // Same last-boundary header validation as the key-based adapter:
  // a direct caller must not smuggle CR/LF custom headers into the
  // OAuth/ADC request by bypassing the heart's merge.
  const headers = mergeLegacyHeaders(httpOptions.headers);
  let createCodeAssistContentGenerator: (
    httpOptions: { headers: Record<string, string> },
    authType: AuthType,
    gcConfig: Config,
    sessionId?: string,
  ) => Promise<ContentGenerator>;
  try {
    ({ createCodeAssistContentGenerator } = await import(
      '../../code_assist/codeAssist.js'
    ));
  } catch (error) {
    throw new Error(
      'Legacy Code Assist is selected but its module could not be ' +
        'loaded; refusing to fall back to another provider ' +
        '(fail-closed).',
      { cause: error },
    );
  }
  return createCodeAssistContentGenerator(
    { headers },
    authType,
    gcConfig,
    sessionId,
  );
}
