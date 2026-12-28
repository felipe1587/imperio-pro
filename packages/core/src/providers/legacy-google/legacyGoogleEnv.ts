/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Legacy Google/Gemini environment + endpoint resolution (heart
 * migration). Everything that reads a legacy Gemini/Google env name,
 * knows a Vertex header, or constructs a Google endpoint lives here,
 * inside the legacy adapter — the Império heart
 * (`core/contentGenerator.ts`) only asks this module for a decision and
 * never spells the legacy contract itself. Behavior is the
 * pre-extraction detection order and defaults; this is isolation, not
 * a contract change. The Império local provider reads none of this.
 *
 * Legacy aliases live ONLY in this adapter: the heart's `AuthType`
 * members are neutral (`LEGACY_API_KEY`, …) and are built from
 * `LegacyAuthValues` below, while the historical member names
 * (`USE_GEMINI`, `LOGIN_WITH_GOOGLE`, …) and the historical function
 * names (`detectLegacyGoogleAuthKind`, …) are exported here, and only
 * here, for importers still migrating. Nothing outside this folder
 * should import the alias spellings.
 */

/**
 * Single source for the persisted legacy auth values (settings
 * contract — the strings themselves do not change). The heart spreads
 * this into its neutral `AuthType`; do not re-declare the literals
 * anywhere else.
 */
export const LegacyAuthValues = Object.freeze({
  LEGACY_OAUTH_PERSONAL: 'oauth-personal',
  LEGACY_API_KEY: 'gemini-api-key',
  LEGACY_CLOUD_AI: 'vertex-ai',
  LEGACY_CLOUD_SHELL: 'cloud-shell',
  LEGACY_COMPUTE_ADC: 'compute-default-credentials',
  LEGACY_GATEWAY: 'gateway',
} as const);

/**
 * Historical `AuthType` member names, kept only in the adapter for
 * migrating importers. New code uses the heart's neutral members,
 * which carry exactly these values.
 */
export const LegacyAuthType = Object.freeze({
  LOGIN_WITH_GOOGLE: LegacyAuthValues.LEGACY_OAUTH_PERSONAL,
  USE_GEMINI: LegacyAuthValues.LEGACY_API_KEY,
  USE_VERTEX_AI: LegacyAuthValues.LEGACY_CLOUD_AI,
  LEGACY_CLOUD_SHELL: LegacyAuthValues.LEGACY_CLOUD_SHELL,
  COMPUTE_ADC: LegacyAuthValues.LEGACY_COMPUTE_ADC,
  GATEWAY: LegacyAuthValues.LEGACY_GATEWAY,
} as const);

export type LegacyGoogleAuthKind = (typeof LegacyAuthValues)[
  | 'LEGACY_OAUTH_PERSONAL'
  | 'LEGACY_API_KEY'
  | 'LEGACY_CLOUD_AI'
  | 'LEGACY_GATEWAY'];

/**
 * The key-based subset handled by the legacy adapter itself (OAuth
 * personal goes through Code Assist, not this adapter). Single
 * definition: `legacyGoogleContentGenerator.ts` re-exports it under its
 * historical name instead of re-declaring the union.
 */
export type LegacyGoogleApiKeyAuthKind = Exclude<
  LegacyGoogleAuthKind,
  typeof LegacyAuthValues.LEGACY_OAUTH_PERSONAL
>;

const LEGACY_API_KEY_AUTH_KINDS: ReadonlySet<string> = new Set([
  LegacyAuthValues.LEGACY_API_KEY,
  LegacyAuthValues.LEGACY_CLOUD_AI,
  LegacyAuthValues.LEGACY_GATEWAY,
]);

/**
 * Map a heart `AuthType` value to the legacy key-based kind, or
 * `undefined` for non-legacy auth types. The enum values are exactly
 * these strings (persisted settings contract), so this is the one
 * mapping the heart uses instead of repeating the ternary per call site.
 */
export function legacyApiKeyAuthKindForAuthType(
  authType: string | undefined,
): LegacyGoogleApiKeyAuthKind | undefined {
  return authType !== undefined && LEGACY_API_KEY_AUTH_KINDS.has(authType)
    ? // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      (authType as LegacyGoogleApiKeyAuthKind)
    : undefined;
}

export type LegacyRoutingRequestType = 'dedicated' | 'shared';
export type LegacyRoutingSharedRequestType = 'priority' | 'flex';

export interface LegacyRoutingConfig {
  requestType?: LegacyRoutingRequestType;
  sharedRequestType?: LegacyRoutingSharedRequestType;
}

/** Historical Vertex routing type names — adapter-only aliases. */
export type VertexAiRequestType = LegacyRoutingRequestType;
export type VertexAiSharedRequestType = LegacyRoutingSharedRequestType;
export type VertexAiRoutingConfig = LegacyRoutingConfig;

const VERTEX_AI_REQUEST_TYPE_HEADER = 'X-Vertex-AI-LLM-Request-Type';
const VERTEX_AI_SHARED_REQUEST_TYPE_HEADER =
  'X-Vertex-AI-LLM-Shared-Request-Type';

/**
 * Vertex AI Representative Endpoints (REP) for US and EU multi-regions.
 * These are used as a workaround for the client dynamically
 * constructing default legacy hostnames instead of routing to the
 * official REP endpoints.
 */
const VERTEX_AI_US_REP_ENDPOINT = 'https://aiplatform.us.rep.googleapis.com';
const VERTEX_AI_EU_REP_ENDPOINT = 'https://aiplatform.eu.rep.googleapis.com';

type EnvLike = Record<string, string | undefined>;

/**
 * A blank/whitespace-only env value is "not set", never a signal: a
 * leftover `GEMINI_API_KEY=" "` or `GOOGLE_GEMINI_BASE_URL=" "` in a
 * shell profile previously selected a legacy auth kind whose
 * credential/endpoint then failed (or was sent blank) downstream.
 */
function envValue(env: EnvLike, key: string): string | undefined {
  if (!env || typeof env !== 'object' || Array.isArray(env)) {
    // A non-object env (runtime caller) crashed on the index read
    // or silently detected nothing; refuse it (fail-closed).
    throw new Error('Legacy env must be an object (fail-closed).');
  }
  const raw = env[key];
  if (typeof raw !== 'string') {
    return undefined;
  }
  const trimmed = raw.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Boolean env signal: only `true` counts (the original contract —
 * `1`/`yes` never selected anything), but case/ surrounding space
 * are operator spelling, not a different decision. Before,
 * `GOOGLE_GENAI_USE_VERTEXAI=TRUE` with a Gemini key present
 * silently selected the API-key provider instead of Vertex.
 */
function envIsTrue(env: EnvLike, key: string): boolean {
  return envValue(env, key)?.toLowerCase() === 'true';
}

/**
 * Trim a credential candidate and refuse embedded whitespace or
 * control characters: a key with a space/control character inside
 * is a bad paste (or a header injection attempt downstream), never
 * a key to send verbatim. `\s` alone missed NUL/DEL and the other
 * C0 controls, which only failed later inside the SDK's header
 * construction. This mirrors the keychain storage rule so every
 * entry path agrees.
 */
function checkedCredential(
  candidate: string | undefined | null,
  label: string,
): string | undefined {
  if (candidate === undefined || candidate === null) {
    return undefined;
  }
  if (typeof candidate !== 'string') {
    // Runtime callers bypassing the type (settings JSON, a keychain
    // double) crashed on `.trim()` with a bare TypeError; refuse with
    // the same fail-closed contract as every other credential check.
    throw new Error(`Refusing to use a non-string ${label} (fail-closed).`);
  }
  const trimmed = candidate.trim();
  if (!trimmed) {
    return undefined;
  }
  // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
  if (/[\s\0-\x1f\x7f]/.test(trimmed)) {
    throw new Error(
      `Refusing to use a ${label} containing whitespace or control characters (fail-closed).`,
    );
  }
  return trimmed;
}

/**
 * Legacy auth detection, in the original order:
 * GCA OAuth, then Vertex, then gateway base URL, then Gemini API key.
 * Returns undefined when no legacy signal is present.
 */
export function detectLegacyAuthKind(
  env: EnvLike = process.env,
): LegacyGoogleAuthKind | undefined {
  if (envIsTrue(env, 'GOOGLE_GENAI_USE_GCA')) {
    return LegacyAuthValues.LEGACY_OAUTH_PERSONAL;
  }
  if (envIsTrue(env, 'GOOGLE_GENAI_USE_VERTEXAI')) {
    return LegacyAuthValues.LEGACY_CLOUD_AI;
  }
  if (envValue(env, 'GOOGLE_GEMINI_BASE_URL')) {
    return LegacyAuthValues.LEGACY_GATEWAY;
  }
  if (envValue(env, 'GEMINI_API_KEY')) {
    return LegacyAuthValues.LEGACY_API_KEY;
  }
  return undefined;
}

/** Historical name — adapter-only alias. */
export const detectLegacyGoogleAuthKind = detectLegacyAuthKind;

export interface LegacyApiKeyResolution {
  apiKey?: string;
  useCloudMode: boolean;
}

/**
 * Resolve apiKey/useCloudMode for the legacy key-based auth kinds, exactly
 * as the heart did before extraction. Returns undefined when the kind
 * is not key-based or its required legacy credential signal is absent.
 *
 * The keychain loader runs only for the Gemini API-key kind: Vertex
 * never consumed it, and the gateway branch discarded the loaded value
 * while still paying the probe — on Linux without a Secret Service
 * (WSL/SSH/Docker/CI) that probe can block indefinitely, so a gateway
 * setup with no key could hang on a keychain it never uses.
 */
export async function resolveLegacyApiKeyConfig(options: {
  authKind: LegacyGoogleAuthKind | undefined;
  apiKey?: string;
  getEnv: (key: string) => string | undefined;
  loadApiKey: () => Promise<string | null | undefined>;
}): Promise<LegacyApiKeyResolution | undefined> {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error(
      'Legacy API key resolution requires options (fail-closed).',
    );
  }
  const { authKind, apiKey, getEnv, loadApiKey } = options;
  if (typeof getEnv !== 'function' || typeof loadApiKey !== 'function') {
    throw new Error(
      'Legacy API key resolution requires getEnv/loadApiKey ' +
        'functions (fail-closed).',
    );
  }
  if (
    authKind !== undefined &&
    authKind !== LegacyAuthValues.LEGACY_OAUTH_PERSONAL &&
    !LEGACY_API_KEY_AUTH_KINDS.has(authKind)
  ) {
    // A runtime kind we do not know is a caller bug, not "no
    // credential signal": returning undefined here let it travel
    // into a config that only failed at generator creation.
    throw new Error(
      `Unsupported legacy auth kind: ${String(authKind)} (fail-closed).`,
    );
  }
  const env = (key: string): string | undefined => {
    const raw = getEnv(key);
    return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;
  };
  // Only a key-based kind consumes the explicit key; checking it for
  // OAuth/unknown kinds refused a credential nobody was going to use.
  const explicitKey =
    authKind !== undefined && LEGACY_API_KEY_AUTH_KINDS.has(authKind)
      ? checkedCredential(apiKey, 'legacy API key')
      : undefined;
  const geminiApiKey =
    authKind === LegacyAuthValues.LEGACY_API_KEY
      ? explicitKey ||
        checkedCredential(env('GEMINI_API_KEY'), 'legacy API key') ||
        checkedCredential(await loadApiKey(), 'legacy API key')
      : undefined;
  // GOOGLE_API_KEY is a Vertex-only signal: reading/checking it for
  // the other kinds let a malformed leftover value break Gemini
  // API-key and gateway setups that never consume it.
  const googleApiKey =
    authKind === LegacyAuthValues.LEGACY_CLOUD_AI
      ? checkedCredential(env('GOOGLE_API_KEY'), 'legacy API key')
      : undefined;
  const googleCloudProject =
    env('GOOGLE_CLOUD_PROJECT') || env('GOOGLE_CLOUD_PROJECT_ID');
  const googleCloudLocation = env('GOOGLE_CLOUD_LOCATION');

  if (authKind === LegacyAuthValues.LEGACY_API_KEY && geminiApiKey) {
    return { apiKey: geminiApiKey, useCloudMode: false };
  }
  if (
    authKind === LegacyAuthValues.LEGACY_CLOUD_AI &&
    (explicitKey || googleApiKey || (googleCloudProject && googleCloudLocation))
  ) {
    // An explicitly passed key wins for Vertex too: before, it was
    // silently dropped and the env key (or ADC) was used instead —
    // a different credential than the operator selected.
    return { apiKey: explicitKey || googleApiKey, useCloudMode: true };
  }
  if (authKind === LegacyAuthValues.LEGACY_GATEWAY) {
    return {
      apiKey:
        explicitKey ||
        checkedCredential(env('GEMINI_API_KEY'), 'legacy API key') ||
        '',
      useCloudMode: false,
    };
  }
  return undefined;
}

/**
 * The single Vertex-mode decision for a key-based kind. A requested
 * mode that contradicts the auth kind (Vertex routing/endpoint with a
 * non-Vertex SDK client, or vice versa) is a caller bug: refuse it
 * instead of silently mixing endpoint, headers and SDK mode.
 */
export function legacyCloudModeForAuthKind(
  authKind: LegacyGoogleApiKeyAuthKind,
  requested?: boolean,
): boolean {
  if (!LEGACY_API_KEY_AUTH_KINDS.has(authKind)) {
    throw new Error(
      `Unsupported legacy auth kind: ${String(authKind)} (fail-closed).`,
    );
  }
  const useCloudMode = authKind === LegacyAuthValues.LEGACY_CLOUD_AI;
  if (requested !== undefined && requested !== useCloudMode) {
    throw new Error(
      `Legacy auth kind "${authKind}" contradicts the requested ` +
        `Vertex mode (${String(requested)}); refusing to mix legacy ` +
        'endpoint, headers and SDK mode (fail-closed).',
    );
  }
  return useCloudMode;
}

/** Historical name — adapter-only alias. */
export const legacyUseVertexForAuthKind = legacyCloudModeForAuthKind;

/** Vertex routing headers, only the fields the operator set. */
export function legacyRoutingHeaders(
  routing: LegacyRoutingConfig,
): Record<string, string> {
  if (!routing || typeof routing !== 'object' || Array.isArray(routing)) {
    // A string/array routing value (settings JSON: `"dedicated"`
    // instead of `{ requestType: "dedicated" }`) destructured to
    // no fields and silently sent no routing headers — the
    // operator's routing selection dropped without a word. A null
    // routing crashed on the destructure instead.
    throw new Error(
      'Refusing to build routing headers from a non-object routing ' +
        'config (fail-closed).',
    );
  }
  const { requestType, sharedRequestType } = routing;
  // Runtime values bypass the union types (settings JSON): a bogus
  // routing value must fail here instead of being sent to Vertex as
  // a header the server then rejects or, worse, ignores.
  if (
    requestType !== undefined &&
    requestType !== 'dedicated' &&
    requestType !== 'shared'
  ) {
    throw new Error(
      `Unsupported legacy routing requestType: ${String(requestType)} ` +
        '(fail-closed).',
    );
  }
  if (
    sharedRequestType !== undefined &&
    sharedRequestType !== 'priority' &&
    sharedRequestType !== 'flex'
  ) {
    throw new Error(
      `Unsupported legacy routing sharedRequestType: ` +
        `${String(sharedRequestType)} (fail-closed).`,
    );
  }
  return {
    ...(requestType ? { [VERTEX_AI_REQUEST_TYPE_HEADER]: requestType } : {}),
    ...(sharedRequestType
      ? { [VERTEX_AI_SHARED_REQUEST_TYPE_HEADER]: sharedRequestType }
      : {}),
  };
}

/** Historical name — adapter-only alias. */
export const legacyVertexRoutingHeaders = legacyRoutingHeaders;

function validateBaseUrl(baseUrl: string): string {
  // Internal whitespace/control characters: `new URL` silently
  // percent-encodes some of them in the path, producing an endpoint
  // nobody configured.
  // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
  if (/[\s\0-\x1f\x7f\\]/.test(baseUrl)) {
    // Backslash too: WHATWG URL parsing treats it as a path
    // separator for http(s), so the validated endpoint and the
    // string handed to the SDK could spell different hosts/paths.
    throw new Error('Invalid custom base URL (fail-closed).');
  }
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    // Never echo the value: a malformed base URL can carry credentials
    // or a key in its query string, and errors get logged/reported.
    throw new Error('Invalid custom base URL (fail-closed).');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      `Invalid custom base URL scheme "${parsed.protocol}" (fail-closed).`,
    );
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    // A base URL is an endpoint prefix the SDK appends paths to:
    // embedded credentials would travel (and be logged) with every
    // request, and a query/fragment corrupts the appended path.
    // Credentials belong in the credential channel, not the URL.
    throw new Error(
      'Invalid custom base URL: credentials, query and fragment are ' +
        'not allowed in a base URL (fail-closed).',
    );
  }
  return baseUrl;
}

/**
 * Legacy base URL: explicit config wins, then the legacy env override
 * for the auth kind, then the Vertex REP endpoint for us/eu locations.
 * Any URL taken from config/env is validated (fail-closed on garbage);
 * blank values count as unset.
 */
export function resolveLegacyBaseUrl(options: {
  authKind: LegacyGoogleApiKeyAuthKind;
  baseUrl?: string;
  env?: EnvLike;
}): string | undefined {
  if (!LEGACY_API_KEY_AUTH_KINDS.has(options.authKind)) {
    // OAuth/unknown kinds have no key-based endpoint to resolve;
    // treating them as the Gemini branch picked the wrong env name.
    throw new Error(
      `Unsupported legacy auth kind: ${String(options.authKind)} ` +
        '(fail-closed).',
    );
  }
  const env = options.env ?? process.env;
  if (options.baseUrl !== undefined && typeof options.baseUrl !== 'string') {
    throw new Error('Invalid custom base URL (fail-closed).');
  }
  const explicit = options.baseUrl?.trim();
  if (explicit) {
    return validateBaseUrl(explicit);
  }
  const envBaseUrl =
    options.authKind === LegacyAuthValues.LEGACY_CLOUD_AI
      ? envValue(env, 'GOOGLE_VERTEX_BASE_URL')
      : envValue(env, 'GOOGLE_GEMINI_BASE_URL');
  if (envBaseUrl) {
    return validateBaseUrl(envBaseUrl);
  }
  if (options.authKind === LegacyAuthValues.LEGACY_CLOUD_AI) {
    const location = envValue(env, 'GOOGLE_CLOUD_LOCATION');
    if (location === 'us') {
      return VERTEX_AI_US_REP_ENDPOINT;
    }
    if (location === 'eu') {
      return VERTEX_AI_EU_REP_ENDPOINT;
    }
  }
  return undefined;
}

/**
 * Legacy API-key auth mechanism header name, original default kept.
 * The operator's spelling is normalized (`" Bearer "` works): before,
 * anything but the exact lowercase `bearer` silently fell back to the
 * default mechanism the operator did not select.
 */
export function legacyApiKeyAuthMechanism(env: EnvLike = process.env): string {
  const raw = envValue(env, 'GEMINI_API_KEY_AUTH_MECHANISM');
  if (!raw) {
    return 'x-goog-api-key';
  }
  const mechanism = raw.toLowerCase();
  if (mechanism !== 'bearer' && mechanism !== 'x-goog-api-key') {
    // Only these two mechanisms exist in this contract; anything
    // else (a typo like "bearrer") previously fell back silently to
    // the default the operator did not select.
    throw new Error(
      `Unsupported GEMINI_API_KEY_AUTH_MECHANISM: ${mechanism} ` +
        '(expected "bearer" or "x-goog-api-key") (fail-closed).',
    );
  }
  return mechanism;
}

/**
 * The one API-version shape check, shared by the env reader below
 * and direct adapter construction: the version becomes a path
 * segment in the SDK endpoint, so separators/traversal in it would
 * rewrite the endpoint. A non-string runtime value is refused too:
 * `RegExp.test` coerced `123` to a passing version and handed the
 * number itself to the SDK. Never echoes the value.
 */
export function assertLegacyApiVersion(apiVersion: string): string {
  if (
    typeof apiVersion !== 'string' ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(apiVersion)
  ) {
    throw new Error('Invalid legacy API version (fail-closed).');
  }
  return apiVersion;
}

/** Legacy API version override, if the operator set one. */
export function legacyApiVersion(
  env: EnvLike = process.env,
): string | undefined {
  const raw = envValue(env, 'GOOGLE_GENAI_API_VERSION');
  return raw ? assertLegacyApiVersion(raw) : undefined;
}

/**
 * Custom-headers env, dual-read: the canonical Império value the heart
 * resolved wins; the legacy spelling is read here, in the adapter, so
 * the heart never spells it and the fallback does not depend on the
 * paths module dual-reading a name it does not own.
 */
export function resolveLegacyCustomHeadersEnv(
  canonicalValue: string | undefined,
  env: EnvLike = process.env,
): string | undefined {
  if (canonicalValue !== undefined && typeof canonicalValue !== 'string') {
    throw new Error('Invalid custom headers value (fail-closed).');
  }
  const canonical = canonicalValue?.trim();
  if (canonical) {
    return canonical;
  }
  return envValue(env, 'GEMINI_CLI_CUSTOM_HEADERS');
}

/**
 * Bearer `Authorization` header for the legacy key-based kinds, only
 * when the operator selected the bearer mechanism and a key exists.
 */
export function legacyBearerAuthorizationHeaders(options: {
  authKind: LegacyGoogleApiKeyAuthKind | undefined;
  apiKey?: string;
  authMechanism: string;
}): Record<string, string> {
  const { authKind, apiKey, authMechanism } = options;
  if (
    typeof authMechanism !== 'string' ||
    (apiKey !== undefined &&
      // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
      (typeof apiKey !== 'string' || /[\s\0-\x1f\x7f]/.test(apiKey.trim())))
  ) {
    // A malformed mechanism/key crashed on `.trim()` or was
    // interpolated into the Authorization header verbatim.
    throw new Error(
      'Refusing to build a bearer header from a malformed legacy ' +
        'auth mechanism or API key (fail-closed).',
    );
  }
  const mechanism = authMechanism.trim().toLowerCase();
  if (mechanism !== 'bearer' && mechanism !== 'x-goog-api-key') {
    // Direct callers bypass legacyApiKeyAuthMechanism's env check:
    // a typo'd mechanism previously produced no credential header
    // at all instead of failing.
    throw new Error('Unsupported legacy API key auth mechanism (fail-closed).');
  }
  if (
    mechanism === 'bearer' &&
    (authKind === LegacyAuthValues.LEGACY_API_KEY ||
      authKind === LegacyAuthValues.LEGACY_CLOUD_AI) &&
    apiKey?.trim()
  ) {
    return { Authorization: `Bearer ${apiKey.trim()}` };
  }
  return {};
}

const HEADER_NAME = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

/**
 * Merge header records with HTTP semantics: names are
 * case-insensitive, so a later `user-agent` replaces an earlier
 * `User-Agent` instead of sending both and letting the downstream
 * pick one arbitrarily. Names/values are validated — a CR/LF in a
 * custom header (env/config) is header injection, refused here at
 * the last boundary before the SDK.
 */
export function mergeLegacyHeaders(
  ...records: Array<Record<string, string> | undefined>
): Record<string, string> {
  const merged: Record<string, string> = {};
  const seenByLowerName = new Map<string, string>();
  for (const record of records) {
    if (!record) {
      continue;
    }
    if (typeof record !== 'object' || Array.isArray(record)) {
      // A string/array custom-headers value (settings JSON) used to
      // become index headers (`0: a`, `1: b`) sent to the legacy
      // endpoint instead of being refused as malformed config.
      throw new Error(
        'Refusing to send headers from a non-object header record ' +
          '(fail-closed).',
      );
    }
    for (const [name, value] of Object.entries(record)) {
      if (!HEADER_NAME.test(name)) {
        throw new Error(
          `Refusing to send a header with an invalid name ` +
            `(${JSON.stringify(name)}) (fail-closed).`,
        );
      }
      if (
        typeof value !== 'string' ||
        // CR/LF is header injection; the other C0 controls and DEL
        // are equally unsendable and previously reached the SDK,
        // which failed later with a far less clear error. Tab is
        // the one control character HTTP allows in a field value.
        // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
        /[\0-\x08\x0a-\x1f\x7f]/.test(value)
      ) {
        throw new Error(
          `Refusing to send header "${name}" with a non-string or ` +
            'control-character-containing value (fail-closed).',
        );
      }
      const lower = name.toLowerCase();
      const previous = seenByLowerName.get(lower);
      if (previous !== undefined && previous !== name) {
        delete merged[previous];
      }
      seenByLowerName.set(lower, name);
      // defineProperty, not assignment: `__proto__` is a valid header
      // token, and `merged["__proto__"] = value` on a plain object
      // silently dropped the header instead of storing it.
      Object.defineProperty(merged, name, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
  }
  return merged;
}

/**
 * Headers for a legacy key-based request, in precedence order: base
 * headers, then operator custom headers, then Vertex routing headers
 * (Vertex only), then the privileged-user-id header (only when the
 * caller passes an id, i.e. usage statistics enabled), then the
 * credential headers last — the bearer `Authorization` and the empty
 * gateway API-key header (explicit gateway + empty key: the gateway
 * injects auth) win over any custom header of the same name. Before,
 * a config custom `Authorization` silently replaced the bearer
 * credential the operator selected.
 */
export function buildLegacyHeaders(options: {
  baseHeaders: Record<string, string>;
  customHeaders?: Record<string, string>;
  authKind: LegacyGoogleApiKeyAuthKind;
  routing?: LegacyRoutingConfig;
  privilegedUserId?: string;
  apiKey?: string;
  authMechanism?: string;
}): Record<string, string> {
  const {
    baseHeaders,
    customHeaders,
    authKind,
    routing,
    privilegedUserId,
    apiKey,
    authMechanism,
  } = options;
  if (!LEGACY_API_KEY_AUTH_KINDS.has(authKind)) {
    throw new Error(
      `Unsupported legacy auth kind: ${String(authKind)} (fail-closed).`,
    );
  }
  if (privilegedUserId !== undefined && typeof privilegedUserId !== 'string') {
    // A non-string id crashed on `.trim()` below with a bare
    // TypeError instead of the fail-closed contract.
    throw new Error(
      'Refusing to send a non-string privileged user id (fail-closed).',
    );
  }
  return mergeLegacyHeaders(
    baseHeaders,
    customHeaders,
    authKind === LegacyAuthValues.LEGACY_CLOUD_AI && routing
      ? legacyRoutingHeaders(routing)
      : undefined,
    // A blank installation id is "no id", not an empty header to send.
    privilegedUserId?.trim()
      ? { 'x-gemini-api-privileged-user-id': privilegedUserId.trim() }
      : undefined,
    authMechanism !== undefined
      ? legacyBearerAuthorizationHeaders({ authKind, apiKey, authMechanism })
      : undefined,
    authKind === LegacyAuthValues.LEGACY_GATEWAY && apiKey === ''
      ? { 'x-goog-api-key': '' }
      : undefined,
  );
}

/** Historical name — adapter-only alias. */
export const buildLegacyGoogleHeaders = buildLegacyHeaders;

/**
 * `googleAuthOptions` plumbing for the legacy SDK client, as an object
 * to spread into the legacy config. Present only when a proxy agent
 * exists or Vertex has an explicit base URL (GDCH endpoint), exactly
 * the pre-extraction condition; otherwise `undefined` so the property
 * is absent, not empty.
 */
export function legacyAuthOptions(options: {
  proxyAgent?: unknown;
  useCloudMode: boolean;
  baseUrl?: string;
}): { googleAuthOptions: Record<string, unknown> } | undefined {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Legacy auth options require an object (fail-closed).');
  }
  const { proxyAgent, useCloudMode, baseUrl } = options;
  if (typeof useCloudMode !== 'boolean') {
    throw new Error(
      'Legacy auth options useCloudMode must be a boolean (fail-closed).',
    );
  }
  if (
    proxyAgent !== undefined &&
    proxyAgent !== null &&
    typeof proxyAgent !== 'object' &&
    typeof proxyAgent !== 'function'
  ) {
    throw new Error(
      'Legacy auth options proxyAgent must be an agent object ' +
        '(fail-closed).',
    );
  }
  if (baseUrl !== undefined && typeof baseUrl !== 'string') {
    throw new Error('Invalid custom base URL (fail-closed).');
  }
  const trimmedBaseUrl = baseUrl?.trim();
  if (useCloudMode && trimmedBaseUrl) {
    // apiEndpoint is an endpoint the ADC client sends credentials
    // to: same validation as every other legacy base URL.
    validateBaseUrl(trimmedBaseUrl);
  }
  if (!(proxyAgent || (useCloudMode && trimmedBaseUrl))) {
    return undefined;
  }
  return {
    googleAuthOptions: {
      clientOptions: {
        ...(proxyAgent ? { transporterOptions: { agent: proxyAgent } } : {}),
        ...(useCloudMode && trimmedBaseUrl
          ? { apiEndpoint: trimmedBaseUrl }
          : {}),
      },
    },
  };
}

/** Historical name — adapter-only alias. */
export const legacyGoogleAuthOptions = legacyAuthOptions;

/**
 * Legacy Cloud Shell env signal, exactly as the heart read it before
 * extraction (`CLOUD_SHELL=true` selects compute ADC when no other
 * legacy signal matched). IDE-surface detection (`isCloudShell`) is a
 * different, broader check and stays with its owner.
 */
export function hasLegacyCloudShellEnvSignal(
  env: EnvLike = process.env,
): boolean {
  return envIsTrue(env, 'CLOUD_SHELL');
}

/**
 * True when constructing the legacy SDK for Vertex with no explicit
 * key would let the SDK itself pick up the Gemini API key from the
 * environment: the SDK reads `GOOGLE_API_KEY || GEMINI_API_KEY` when
 * `apiKey` is undefined, and only discards that env key when a
 * project/location env signal is present (ADC) or `GOOGLE_API_KEY`
 * wins over the Gemini key. In the remaining case — Gemini key set,
 * no Google key, no project/location — a Vertex/ADC setup silently
 * ran on the Gemini credential in Vertex express mode, a different
 * credential than the operator selected. The adapter refuses that
 * combination instead of handing `undefined` to the SDK.
 */
export function legacyVertexEnvKeyConflict(
  env: EnvLike = process.env,
): boolean {
  return Boolean(
    envValue(env, 'GEMINI_API_KEY') &&
      !envValue(env, 'GOOGLE_API_KEY') &&
      !envValue(env, 'GOOGLE_CLOUD_PROJECT') &&
      !envValue(env, 'GOOGLE_CLOUD_LOCATION'),
  );
}

/** Code Assist auth kinds (OAuth personal / compute ADC), by enum value. */
export function isLegacyCodeAssistAuthType(
  authType: string | undefined,
): authType is
  | (typeof LegacyAuthValues)['LEGACY_OAUTH_PERSONAL']
  | (typeof LegacyAuthValues)['LEGACY_COMPUTE_ADC'] {
  return (
    authType === LegacyAuthValues.LEGACY_OAUTH_PERSONAL ||
    authType === LegacyAuthValues.LEGACY_COMPUTE_ADC
  );
}

/**
 * Model-resolution flags the legacy contract still owns. The Config
 * accessors are spelled here, in the adapter, so the heart passes
 * plain booleans to model resolution and never names the legacy
 * model accessors. Call pattern preserved exactly: the launched flag
 * is only read when the auth kind does not already imply it, the
 * flash-access flag is always read.
 */
export async function resolveLegacyModelFlags(
  config: {
    getImperio31Launched?: () => Promise<boolean>;
    /** @deprecated Legacy spelling of getImperio31Launched; canonical wins. */
    getGemini31Launched?: () => Promise<boolean>;
    hasLatestFlashGAAccess?: () => boolean;
    /** @deprecated Legacy spelling of hasLatestFlashGAAccess; canonical wins. */
    hasGemini35FlashGAAccess?: () => boolean;
  },
  authType: string | undefined,
): Promise<{ legacyModelResolution: boolean; legacyFlashAccess: boolean }> {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('Legacy model flags require a config (fail-closed).');
  }
  const legacyModelResolution =
    authType === LegacyAuthValues.LEGACY_API_KEY ||
    authType === LegacyAuthValues.LEGACY_CLOUD_AI ||
    Boolean(
      await (config.getImperio31Launched?.() ?? config.getGemini31Launched?.()),
    );
  return {
    legacyModelResolution,
    // Coerced: a runtime accessor returning a truthy non-boolean
    // must not leak that value into model resolution as a "flag".
    legacyFlashAccess: Boolean(
      config.hasLatestFlashGAAccess?.() ?? config.hasGemini35FlashGAAccess?.(),
    ),
  };
}

/**
 * VS Code surface User-Agent for the legacy Code Assist endpoint. The
 * `proxy_client` spelling is the legacy server contract, so it lives
 * in the adapter; the heart only supplies platform facts.
 */
export function buildLegacyVsCodeUserAgent(options: {
  version: string;
  platform: string;
  arch: string;
  release: string;
  cloudShell?: boolean;
  env?: EnvLike;
}): string {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error(
      'Legacy VS Code user agent requires options (fail-closed).',
    );
  }
  const env = options.env ?? process.env;
  // Every interpolated field lands in a header value: control
  // characters (a poisoned TERM_PROGRAM_VERSION) are header
  // injection, refused here instead of at header merge time.
  for (const field of [
    options.version,
    options.platform,
    options.arch,
    options.release,
    envValue(env, 'TERM_PROGRAM_VERSION'),
    envValue(env, 'CLOUD_SHELL_VERSION'),
  ]) {
    if (
      field !== undefined &&
      // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
      (typeof field !== 'string' || /[\0-\x1f\x7f]/.test(field))
    ) {
      throw new Error(
        'Legacy VS Code user agent field is malformed (fail-closed).',
      );
    }
  }
  const osType =
    { darwin: 'macOS', win32: 'Windows', linux: 'Linux' }[options.platform] ||
    options.platform;
  let hostPath = `VSCode/${env['TERM_PROGRAM_VERSION'] || 'unknown'}`;
  if (options.cloudShell) {
    hostPath += ` > CloudShell/${env['CLOUD_SHELL_VERSION'] || 'unknown'}`;
  }
  return `CloudCodeVSCode/${options.version} (aidev_client; os_type=${osType}; os_version=${options.release}; arch=${options.arch}; host_path=${hostPath}; proxy_client=geminicli)`;
}
