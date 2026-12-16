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
 * Arguments and result are passed through unchanged from the
 * pre-extraction call in the heart.
 */
import { createCodeAssistContentGenerator } from '../../code_assist/codeAssist.js';
import type { Config } from '../../config/config.js';
import type {
  AuthType,
  ContentGenerator,
} from '../../core/contentGenerator.js';

export async function createLegacyCodeAssistContentGenerator(
  httpOptions: { headers: Record<string, string> },
  authType: AuthType | undefined,
  gcConfig: Config,
  sessionId?: string,
): Promise<ContentGenerator> {
  return createCodeAssistContentGenerator(
    httpOptions,
    authType,
    gcConfig,
    sessionId,
  );
}
