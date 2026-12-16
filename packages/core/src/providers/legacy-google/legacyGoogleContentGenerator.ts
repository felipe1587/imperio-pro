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
 * must be selected explicitly — an omitted gateway key is passed to the
 * SDK as an explicit empty string, never `undefined`, so the SDK cannot
 * fall back to a legacy key from the environment and send it to the
 * gateway. Vertex with no explicit key likewise refuses the one
 * environment combination where the SDK would silently substitute
 * the Gemini key for ADC. Nothing here reads or invents credentials.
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
import {
  LegacyAuthValues,
  assertLegacyApiVersion,
  legacyCloudModeForAuthKind,
  legacyVertexEnvKeyConflict,
  mergeLegacyHeaders,
  resolveLegacyBaseUrl,
  type LegacyGoogleApiKeyAuthKind,
} from './legacyGoogleEnv.js';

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
 * Historical public type names, re-exported only from this adapter
 * so the package index never imports the legacy SDK directly.
 */
export type { Content, Part, FunctionCall } from '@google/genai';

/**
 * Historical export name, kept for existing importers. The union itself
 * is defined once in `legacyGoogleEnv.ts` (key-based subset); do not
 * re-declare it here.
 */
export type LegacyGoogleAuthKind = LegacyGoogleApiKeyAuthKind;

export interface LegacyContentGeneratorConfig {
  authKind: LegacyGoogleApiKeyAuthKind;
  apiKey?: string;
  useCloudMode?: boolean;
  apiVersion?: string;
  httpOptions: {
    baseUrl?: string;
    headers: Record<string, string>;
  };
  /** Proxy agent / GDCH endpoint plumbing, passed through untouched. */
  googleAuthOptions?: Record<string, unknown>;
}

/**
 * Historical config shape (`vertexai` spelling), adapter-only alias.
 * Normalized in `createLegacyContentGenerator`; new code passes
 * `useCloudMode`.
 */
export type LegacyGoogleConfig = Omit<
  LegacyContentGeneratorConfig,
  'useCloudMode'
> & {
  useCloudMode?: boolean;
  /** Historical spellings, normalized below. */
  useVertex?: boolean;
  vertexai?: boolean;
};

const KNOWN_AUTH_KINDS: ReadonlySet<string> = new Set([
  LegacyAuthValues.LEGACY_API_KEY,
  LegacyAuthValues.LEGACY_CLOUD_AI,
  LegacyAuthValues.LEGACY_GATEWAY,
]);

export function createLegacyContentGenerator(
  config: LegacyGoogleConfig,
): ContentGenerator {
  if (!KNOWN_AUTH_KINDS.has(config.authKind)) {
    // A runtime auth kind we do not know must not be treated as the
    // gateway/Vertex path by elimination.
    throw new Error(
      `Unsupported legacy auth kind: ${String(config.authKind)} ` +
        '(fail-closed).',
    );
  }
  const requestedModes = [
    config.useCloudMode,
    config.useVertex,
    config.vertexai,
  ].filter((mode) => mode !== undefined);
  if (new Set(requestedModes).size > 1) {
    throw new Error(
      'Legacy config carries contradictory cloud-mode values ' +
        '(fail-closed).',
    );
  }
  const useVertex = legacyCloudModeForAuthKind(
    config.authKind,
    requestedModes[0],
  );
  if (config.apiKey !== undefined && typeof config.apiKey !== 'string') {
    throw new Error(
      'Refusing to use a non-string legacy API key (fail-closed).',
    );
  }
  const trimmedKey = config.apiKey?.trim();
  if (typeof trimmedKey === 'string' && /\s/.test(trimmedKey)) {
    throw new Error(
      'Refusing to use a legacy API key containing whitespace ' +
        '(fail-closed).',
    );
  }
  if (config.authKind === LegacyAuthValues.LEGACY_API_KEY && !trimmedKey) {
    throw new Error(
      'Legacy Google provider (Gemini API key) requires an explicit ' +
        'GEMINI_API_KEY; none was provided. Refusing to start without a ' +
        'credential (fail-closed). Set IMPERIO_PROVIDER=imperio-local to ' +
        'use the local provider instead.',
    );
  }
  if (
    config.authKind === LegacyAuthValues.LEGACY_CLOUD_AI &&
    !trimmedKey &&
    // Explicit credentials make the SDK discard any env key (ADC
    // wins); without them, a Gemini key in the environment would be
    // picked up by the SDK itself for Vertex — see
    // legacyVertexEnvKeyConflict. Passing an empty key instead
    // would break ADC, so the ambiguous combination is refused.
    !(config.googleAuthOptions as { credentials?: unknown } | undefined)
      ?.credentials &&
    legacyVertexEnvKeyConflict()
  ) {
    throw new Error(
      'Legacy Vertex provider has no explicit key, but GEMINI_API_KEY ' +
        'is set without GOOGLE_API_KEY or a cloud project/location: ' +
        'the SDK would silently use the Gemini key for Vertex. ' +
        'Refusing to start on an unselected credential (fail-closed).',
    );
  }
  if (
    !config.httpOptions ||
    typeof config.httpOptions !== 'object' ||
    !config.httpOptions.headers ||
    typeof config.httpOptions.headers !== 'object'
  ) {
    throw new Error(
      'Legacy content generator requires httpOptions with headers ' +
        '(fail-closed).',
    );
  }
  // Last boundary before the SDK, for direct adapter callers who
  // bypass the heart: headers are validated/de-duplicated and the
  // base URL is checked by the same single validators the heart
  // path uses (env is emptied so no env fallback sneaks in here —
  // resolution already happened upstream). A blank base URL is
  // omitted, not passed to the SDK as an empty endpoint.
  const validatedBaseUrl = resolveLegacyBaseUrl({
    authKind: config.authKind,
    baseUrl: config.httpOptions.baseUrl,
    env: {},
  });
  const httpOptions = {
    headers: mergeLegacyHeaders(config.httpOptions.headers),
    ...(validatedBaseUrl ? { baseUrl: validatedBaseUrl } : {}),
  };
  const googleGenAI = new GoogleGenAI({
    apiKey:
      config.authKind === LegacyAuthValues.LEGACY_GATEWAY
        ? (trimmedKey ?? '')
        : trimmedKey === ''
          ? undefined
          : trimmedKey,
    vertexai: useVertex,
    httpOptions,
    ...(config.apiVersion && {
      apiVersion: assertLegacyApiVersion(config.apiVersion),
    }),
    ...(config.googleAuthOptions && {
      googleAuthOptions: config.googleAuthOptions,
    }),
  } as ConstructorParameters<typeof GoogleGenAI>[0]);
  // `models` already satisfies the ContentGenerator surface (generateContent,
  // generateContentStream, countTokens, embedContent) — same object the
  // pre-Phase-1 code used inline in contentGenerator.ts.
  return googleGenAI.models as unknown as ContentGenerator;
}

/** Historical name — adapter-only alias. */
export const createLegacyGoogleContentGenerator =
  createLegacyContentGenerator;
