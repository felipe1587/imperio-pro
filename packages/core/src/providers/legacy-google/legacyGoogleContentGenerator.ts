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
 * operator's explicit decision. The SDK runtime is loaded lazily, only
 * when a legacy generator is actually constructed, so selecting the
 * Império local provider never loads (or requires) the legacy SDK.
 * `@google/genai` is therefore an optionalDependency of the core
 * package, not a runtime dependency: installs that omit optional
 * dependencies carry no Google SDK, and selecting this legacy
 * provider without it refuses clearly (fail-closed below) instead
 * of falling back to another provider. Request/response contracts
 * are Império-owned structural types (`../imperio/imperioTypes.js`);
 * this dynamic import is the sole runtime use of the SDK.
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
import type {
  ImperioContent,
  ImperioPart,
  ImperioPartListUnion,
  ImperioFunctionCall,
  ImperioCountTokensParameters,
  ImperioCountTokensResponse,
  ImperioEmbedContentParameters,
  ImperioEmbedContentResponse,
  ImperioGenerateContentParameters,
  ImperioGenerateContentResponse,
  ImperioPaidTier,
  ImperioUserTierId,
} from '../imperio/imperioTypes.js';
import type { ContentGenerator } from '../contracts/contentGenerator.js';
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
 * Império-owned structural request/response contracts used by the
 * legacy Google adapter. SDK-specific values are loaded only by the
 * dynamic import in this adapter; no SDK declaration leaks into the
 * shared core or the public historical type aliases.
 */
export type { ImperioGenerateContentParameters };
export type { ImperioGenerateContentResponse };
export type { ImperioCountTokensParameters };
export type { ImperioCountTokensResponse };
export type { ImperioEmbedContentParameters };
export type { ImperioEmbedContentResponse };
export type { ImperioUserTierId };
export type { ImperioPaidTier };

/**
 * Historical public type names, re-exported only from this adapter
 * so the package index never imports the legacy SDK directly.
 */
/** Historical public names now resolve to Império-owned structural contracts. */
export type Content = ImperioContent;
export type Part = ImperioPart;
export type PartListUnion = ImperioPartListUnion;
export type FunctionCall = ImperioFunctionCall;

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

const KNOWN_CONFIG_KEYS: ReadonlySet<string> = new Set([
  'authKind',
  'apiKey',
  'useCloudMode',
  'useVertex',
  'vertexai',
  'apiVersion',
  'httpOptions',
  'googleAuthOptions',
]);
const KNOWN_HTTP_OPTION_KEYS: ReadonlySet<string> = new Set([
  'baseUrl',
  'headers',
]);

export function createLegacyContentGenerator(
  config: LegacyGoogleConfig,
): Promise<ContentGenerator> {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error(
      'Legacy content generator requires a config object (fail-closed).',
    );
  }
  // Unknown keys were silently dropped on the way to the SDK: a
  // caller passing SDK-shaped `project`/`location` (or httpOptions
  // `timeout`/`extraBody`) believed it had selected that project /
  // endpoint behavior while ADC/env defaults were used instead.
  for (const key of Object.keys(config)) {
    if (!KNOWN_CONFIG_KEYS.has(key)) {
      throw new Error(`Unsupported legacy config key "${key}" (fail-closed).`);
    }
  }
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
  // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
  if (typeof trimmedKey === 'string' && /[\s\0-\x1f\x7f]/.test(trimmedKey)) {
    // Control characters are the same bad paste as embedded
    // whitespace: `\s` alone let a NUL/DEL-bearing key through to
    // the SDK, which only failed when building the auth header.
    throw new Error(
      'Refusing to use a legacy API key containing whitespace or ' +
        'control characters (fail-closed).',
    );
  }
  if (
    config.googleAuthOptions !== undefined &&
    (!config.googleAuthOptions ||
      typeof config.googleAuthOptions !== 'object' ||
      Array.isArray(config.googleAuthOptions))
  ) {
    throw new Error(
      'Legacy googleAuthOptions must be an object (fail-closed).',
    );
  }
  // Every google-auth-library field that selects a credential, not
  // only `credentials`: `keyFile`/`keyFilename`/`authClient`/nested
  // `apiKey` (also under `clientOptions`) were silently ignored
  // whenever a top-level API key was present (the SDK's NodeAuth
  // returns early on apiKey), so the credential the caller selected
  // was dropped without a word.
  const authOptions = config.googleAuthOptions as
    | {
        credentials?: unknown;
        keyFile?: unknown;
        keyFilename?: unknown;
        authClient?: unknown;
        apiKey?: unknown;
        clientOptions?: { credentials?: unknown; apiKey?: unknown };
      }
    | undefined;
  const hasExplicitCredential = Boolean(
    authOptions?.credentials ||
      authOptions?.keyFile ||
      authOptions?.keyFilename ||
      authOptions?.authClient ||
      authOptions?.apiKey ||
      authOptions?.clientOptions?.credentials ||
      authOptions?.clientOptions?.apiKey,
  );
  if (
    hasExplicitCredential &&
    (config.authKind !== LegacyAuthValues.LEGACY_CLOUD_AI || trimmedKey)
  ) {
    // Contradictory credential selection: with Vertex the SDK
    // silently discards an explicit API key when explicit
    // credentials are present, and on the non-Vertex kinds it
    // silently ignores the credentials and uses the key. Either
    // way a credential the caller selected is dropped without a
    // word; refuse the combination instead of guessing which wins.
    throw new Error(
      'Legacy config carries both an API key / non-Vertex auth kind ' +
        'and explicit googleAuthOptions credentials; refusing to ' +
        'guess which credential wins (fail-closed).',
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
    // Explicit `credentials` make the SDK discard any env key (ADC
    // wins) — that exemption is credentials-only in the SDK:
    // keyFile/authClient/nested apiKey do NOT discard an env Gemini
    // key, which then wins over them silently. Without credentials,
    // a Gemini key in the environment would be picked up by the SDK
    // itself for Vertex — see legacyVertexEnvKeyConflict. Passing
    // an empty key instead would break ADC, so the ambiguous
    // combination is refused.
    !authOptions?.credentials &&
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
  for (const key of Object.keys(config.httpOptions)) {
    if (!KNOWN_HTTP_OPTION_KEYS.has(key)) {
      throw new Error(
        `Unsupported legacy httpOptions key "${key}" (fail-closed).`,
      );
    }
  }
  // Last boundary before the SDK, for direct adapter callers who
  // bypass the heart: headers are validated/de-duplicated and the
  // base URL is resolved by the same single resolver the heart
  // path uses, against the real environment. Emptying the env
  // here did not stop an env fallback: the SDK itself reads
  // GOOGLE_GEMINI_BASE_URL / GOOGLE_VERTEX_BASE_URL when
  // httpOptions.baseUrl is absent, so a direct caller with no
  // explicit endpoint silently sent the explicit key to an
  // unvalidated env endpoint (embedded credentials/query and
  // all). Resolving here validates that endpoint and passes it
  // explicitly; an explicit base URL still wins over the env,
  // exactly as on the heart path, and a blank one is omitted,
  // not passed to the SDK as an empty endpoint.
  const validatedBaseUrl = resolveLegacyBaseUrl({
    authKind: config.authKind,
    baseUrl: config.httpOptions.baseUrl,
  });
  const httpOptions = {
    headers: mergeLegacyHeaders(config.httpOptions.headers),
    ...(validatedBaseUrl ? { baseUrl: validatedBaseUrl } : {}),
  };
  // `!== undefined`, not truthiness: an empty apiVersion was
  // silently dropped instead of refused by the shape check. Checked
  // here so every validation failure stays synchronous.
  const apiVersion =
    config.apiVersion !== undefined
      ? assertLegacyApiVersion(config.apiVersion)
      : undefined;
  // Lazy SDK load (see header): validation above stays synchronous
  // and fail-closed; only construction is async. A missing optional
  // SDK is a clear refusal, never a fallback to another provider.
  return import('@google/genai').then(
    ({ GoogleGenAI }) => {
      const googleGenAI = new GoogleGenAI({
        apiKey:
          config.authKind === LegacyAuthValues.LEGACY_GATEWAY
            ? (trimmedKey ?? '')
            : trimmedKey === ''
              ? undefined
              : trimmedKey,
        vertexai: useVertex,
        httpOptions,
        ...(apiVersion !== undefined && { apiVersion }),
        ...(config.googleAuthOptions && {
          // Copy: the SDK/auth library mutates this object in place
          // (it writes `scopes` onto it), which must not rewrite the
          // caller's config.
          googleAuthOptions: { ...config.googleAuthOptions },
        }),
      } as ConstructorParameters<typeof GoogleGenAI>[0]);
      // `models` already satisfies the ContentGenerator surface (generateContent,
      // generateContentStream, countTokens, embedContent) — same object the
      // pre-Phase-1 code used inline in contentGenerator.ts.
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      return googleGenAI.models as unknown as ContentGenerator;
    },
    (error: unknown) => {
      throw new Error(
        'Legacy Google provider is selected but its optional SDK ' +
          '(@google/genai, an optionalDependency of the core ' +
          'package) could not be loaded; install the optional ' +
          'dependency or select the Império local provider. ' +
          'Refusing to fall back to another provider (fail-closed).',
        { cause: error },
      );
    },
  );
}

/** Historical name — adapter-only alias. */
export const createLegacyGoogleContentGenerator = createLegacyContentGenerator;
