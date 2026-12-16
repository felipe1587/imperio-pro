/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * LEGACY Google/Gemini adapter (migration Phase 1).
 *
 * This is the ONLY place in the provider layer that constructs the Google
 * GenAI SDK client. It exists so existing Gemini/Vertex/Gateway setups keep
 * working unchanged while the Império local provider
 * (`../imperio/imperioLocalContentGenerator.js`) becomes the own provider.
 * New code must not import `@google/genai` runtime values outside this
 * adapter; removing this folder is the final migration phase and is the
 * operator's explicit decision.
 *
 * Fail-closed: the Gemini API-key path requires an explicit non-empty key;
 * Vertex requires an explicit key or explicit ADC/project configuration
 * (signalled by the caller having resolved `authType`); Gateway is the one
 * path where an empty key is meaningful (the gateway injects auth), and it
 * must be selected explicitly. Nothing here reads or invents credentials.
 */
import { GoogleGenAI } from '@google/genai';
import type {
  CountTokensParameters,
  CountTokensResponse,
  EmbedContentParameters,
  EmbedContentResponse,
  GenerateContentParameters,
  GenerateContentResponse,
} from '@google/genai';
import type { GeminiUserTier, UserTierId } from '../../code_assist/types.js';
import type { ContentGenerator } from '../../core/contentGenerator.js';
import type { LegacyGoogleApiKeyAuthKind } from './legacyGoogleEnv.js';

/**
 * Império-named aliases for the request/response contract the heart
 * (`core/contentGenerator.ts`) still carries. They are exact aliases of
 * the legacy SDK shapes — no second request/response model — defined
 * here so the heart imports no `@google/genai` or Code Assist type
 * directly. When Phase 2 gives the contract Império-owned structural
 * shapes, only these aliases change; callers keep the Império names.
 * Original legacy names are deliberately not re-exported (the package
 * index already exports them from their owning modules).
 */
export type ImperioGenerateContentParameters = GenerateContentParameters;
export type ImperioGenerateContentResponse = GenerateContentResponse;
export type ImperioCountTokensParameters = CountTokensParameters;
export type ImperioCountTokensResponse = CountTokensResponse;
export type ImperioEmbedContentParameters = EmbedContentParameters;
export type ImperioEmbedContentResponse = EmbedContentResponse;
export type ImperioUserTierId = UserTierId;
export type ImperioPaidTier = GeminiUserTier;

/**
 * Historical export name, kept for existing importers. The union itself
 * is defined once in `legacyGoogleEnv.ts` (key-based subset); do not
 * re-declare it here.
 */
export type LegacyGoogleAuthKind = LegacyGoogleApiKeyAuthKind;

export interface LegacyGoogleConfig {
  authKind: LegacyGoogleAuthKind;
  apiKey?: string;
  vertexai?: boolean;
  apiVersion?: string;
  httpOptions: {
    baseUrl?: string;
    headers: Record<string, string>;
  };
  /** Proxy agent / GDCH endpoint plumbing, passed through untouched. */
  googleAuthOptions?: Record<string, unknown>;
}

export function createLegacyGoogleContentGenerator(
  config: LegacyGoogleConfig,
): ContentGenerator {
  if (config.authKind === 'gemini-api-key' && !config.apiKey) {
    throw new Error(
      'Legacy Google provider (Gemini API key) requires an explicit ' +
        'GEMINI_API_KEY; none was provided. Refusing to start without a ' +
        'credential (fail-closed). Set IMPERIO_PROVIDER=imperio-local to ' +
        'use the local provider instead.',
    );
  }
  const googleGenAI = new GoogleGenAI({
    apiKey:
      config.authKind === 'gateway'
        ? config.apiKey
        : config.apiKey === ''
          ? undefined
          : config.apiKey,
    vertexai: config.vertexai ?? config.authKind === 'vertex-ai',
    httpOptions: config.httpOptions,
    ...(config.apiVersion && { apiVersion: config.apiVersion }),
    ...(config.googleAuthOptions && {
      googleAuthOptions: config.googleAuthOptions,
    }),
  } as ConstructorParameters<typeof GoogleGenAI>[0]);
  // `models` already satisfies the ContentGenerator surface (generateContent,
  // generateContentStream, countTokens, embedContent) — same object the
  // pre-Phase-1 code used inline in contentGenerator.ts.
  return googleGenAI.models as unknown as ContentGenerator;
}

