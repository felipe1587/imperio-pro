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
 * never spells the legacy contract itself. Behavior is byte-for-byte
 * the pre-extraction detection order and defaults; this is isolation,
 * not a contract change. The Império local provider reads none of this.
 */

export type LegacyGoogleAuthKind =
  | "oauth-personal"
  | "gemini-api-key"
  | "vertex-ai"
  | "gateway";

/**
 * The key-based subset handled by the legacy adapter itself (OAuth
 * personal goes through Code Assist, not this adapter). Single
 * definition: `legacyGoogleContentGenerator.ts` re-exports it under its
 * historical name instead of re-declaring the union.
 */
export type LegacyGoogleApiKeyAuthKind = Exclude<
  LegacyGoogleAuthKind,
  "oauth-personal"
>;

const LEGACY_API_KEY_AUTH_KINDS: ReadonlySet<string> = new Set([
  "gemini-api-key",
  "vertex-ai",
  "gateway",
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
    ? (authType as LegacyGoogleApiKeyAuthKind)
    : undefined;
}

export type VertexAiRequestType = "dedicated" | "shared";
export type VertexAiSharedRequestType = "priority" | "flex";

export interface VertexAiRoutingConfig {
  requestType?: VertexAiRequestType;
  sharedRequestType?: VertexAiSharedRequestType;
}

const VERTEX_AI_REQUEST_TYPE_HEADER = "X-Vertex-AI-LLM-Request-Type";
const VERTEX_AI_SHARED_REQUEST_TYPE_HEADER =
  "X-Vertex-AI-LLM-Shared-Request-Type";

/**
 * Vertex AI Representative Endpoints (REP) for US and EU multi-regions.
 * These are used as a workaround for the client dynamically
 * constructing default legacy hostnames instead of routing to the
 * official REP endpoints.
 */
const VERTEX_AI_US_REP_ENDPOINT = "https://aiplatform.us.rep.googleapis.com";
const VERTEX_AI_EU_REP_ENDPOINT = "https://aiplatform.eu.rep.googleapis.com";

type EnvLike = Record<string, string | undefined>;

/**
 * Legacy auth detection, in the original order:
 * GCA OAuth, then Vertex, then gateway base URL, then Gemini API key.
 * Returns undefined when no legacy signal is present.
 */
export function detectLegacyGoogleAuthKind(
  env: EnvLike = process.env,
): LegacyGoogleAuthKind | undefined {
  if (env["GOOGLE_GENAI_USE_GCA"] === "true") {
    return "oauth-personal";
  }
  if (env["GOOGLE_GENAI_USE_VERTEXAI"] === "true") {
    return "vertex-ai";
  }
  if (env["GOOGLE_GEMINI_BASE_URL"]) {
    return "gateway";
  }
  if (env["GEMINI_API_KEY"]) {
    return "gemini-api-key";
  }
  return undefined;
}

export interface LegacyApiKeyResolution {
  apiKey?: string;
  vertexai: boolean;
}

/**
 * Resolve apiKey/vertexai for the legacy key-based auth kinds, exactly
 * as the heart did before extraction (including when the keychain
 * loader runs). Returns undefined when the kind is not key-based or
 * its required legacy credential signal is absent.
 */
export async function resolveLegacyApiKeyConfig(options: {
  authKind: LegacyGoogleAuthKind | undefined;
  apiKey?: string;
  getEnv: (key: string) => string | undefined;
  loadApiKey: () => Promise<string | null | undefined>;
}): Promise<LegacyApiKeyResolution | undefined> {
  const { authKind, apiKey, getEnv, loadApiKey } = options;
  // Keychain is only probed for kinds that can consume the legacy key.
  // Vertex/undefined must not touch it: on Linux without a Secret
  // Service the probe can block indefinitely.
  const needsLegacyKey =
    authKind === "gemini-api-key" || authKind === "gateway";
  const geminiApiKey = needsLegacyKey
    ? apiKey || getEnv("GEMINI_API_KEY") || (await loadApiKey()) || undefined
    : undefined;
  const googleApiKey = getEnv("GOOGLE_API_KEY") || undefined;
  const googleCloudProject =
    getEnv("GOOGLE_CLOUD_PROJECT") ||
    getEnv("GOOGLE_CLOUD_PROJECT_ID") ||
    undefined;
  const googleCloudLocation = getEnv("GOOGLE_CLOUD_LOCATION") || undefined;

  if (authKind === "gemini-api-key" && geminiApiKey) {
    return { apiKey: geminiApiKey, vertexai: false };
  }
  if (
    authKind === "vertex-ai" &&
    (googleApiKey || (googleCloudProject && googleCloudLocation))
  ) {
    return { apiKey: googleApiKey, vertexai: true };
  }
  if (authKind === "gateway") {
    return {
      apiKey: apiKey || getEnv("GEMINI_API_KEY") || "",
      vertexai: false,
    };
  }
  return undefined;
}

/** Vertex routing headers, only the fields the operator set. */
export function legacyVertexRoutingHeaders(
  routing: VertexAiRoutingConfig,
): Record<string, string> {
  const { requestType, sharedRequestType } = routing;
  return {
    ...(requestType ? { [VERTEX_AI_REQUEST_TYPE_HEADER]: requestType } : {}),
    ...(sharedRequestType
      ? { [VERTEX_AI_SHARED_REQUEST_TYPE_HEADER]: sharedRequestType }
      : {}),
  };
}

function validateBaseUrl(baseUrl: string): void {
  try {
    new URL(baseUrl);
  } catch {
    throw new Error(`Invalid custom base URL: ${baseUrl}`);
  }
}

/**
 * Legacy base URL: explicit config wins, then the legacy env override
 * for the auth kind, then the Vertex REP endpoint for us/eu locations.
 * Any URL taken from config/env is validated (fail-closed on garbage).
 */
export function resolveLegacyBaseUrl(options: {
  authKind: LegacyGoogleAuthKind;
  baseUrl?: string;
  env?: EnvLike;
}): string | undefined {
  const env = options.env ?? process.env;
  if (options.baseUrl) {
    validateBaseUrl(options.baseUrl);
    return options.baseUrl;
  }
  const envBaseUrl =
    options.authKind === "vertex-ai"
      ? env["GOOGLE_VERTEX_BASE_URL"]
      : env["GOOGLE_GEMINI_BASE_URL"];
  if (envBaseUrl) {
    validateBaseUrl(envBaseUrl);
    return envBaseUrl;
  }
  if (options.authKind === "vertex-ai") {
    const location = env["GOOGLE_CLOUD_LOCATION"];
    if (location === "us") {
      return VERTEX_AI_US_REP_ENDPOINT;
    }
    if (location === "eu") {
      return VERTEX_AI_EU_REP_ENDPOINT;
    }
  }
  return undefined;
}

/** Legacy API-key auth mechanism header name, original default kept. */
export function legacyApiKeyAuthMechanism(env: EnvLike = process.env): string {
  return env["GEMINI_API_KEY_AUTH_MECHANISM"] || "x-goog-api-key";
}

/** Legacy API version override, if the operator set one. */
export function legacyApiVersion(
  env: EnvLike = process.env,
): string | undefined {
  return env["GOOGLE_GENAI_API_VERSION"];
}

/**
 * Bearer `Authorization` header for the legacy key-based kinds, only
 * when the operator selected the bearer mechanism and a key exists.
 * Spread after the base headers: it wins over a custom `Authorization`,
 * exactly as the heart's previous in-place assignment did.
 */
export function legacyBearerAuthorizationHeaders(options: {
  authKind: LegacyGoogleApiKeyAuthKind | undefined;
  apiKey?: string;
  authMechanism: string;
}): Record<string, string> {
  const { authKind, apiKey, authMechanism } = options;
  if (
    authMechanism === "bearer" &&
    (authKind === "gemini-api-key" || authKind === "vertex-ai") &&
    apiKey
  ) {
    return { Authorization: `Bearer ${apiKey}` };
  }
  return {};
}

/**
 * Headers for a legacy key-based request, in the original precedence
 * order: base headers, then operator custom headers, then Vertex
 * routing headers (Vertex only), then the privileged-user-id header
 * (only when the caller passes an id, i.e. usage statistics enabled),
 * then the empty gateway API-key header (explicit gateway + empty key:
 * the gateway injects auth). Later entries win, as before extraction.
 */
export function buildLegacyGoogleHeaders(options: {
  baseHeaders: Record<string, string>;
  customHeaders?: Record<string, string>;
  authKind: LegacyGoogleApiKeyAuthKind;
  vertexAiRouting?: VertexAiRoutingConfig;
  privilegedUserId?: string;
  apiKey?: string;
}): Record<string, string> {
  const {
    baseHeaders,
    customHeaders,
    authKind,
    vertexAiRouting,
    privilegedUserId,
    apiKey,
  } = options;
  let headers: Record<string, string> = { ...baseHeaders };
  if (customHeaders) {
    headers = { ...headers, ...customHeaders };
  }
  if (authKind === "vertex-ai" && vertexAiRouting) {
    headers = { ...headers, ...legacyVertexRoutingHeaders(vertexAiRouting) };
  }
  if (privilegedUserId !== undefined) {
    headers = {
      ...headers,
      "x-gemini-api-privileged-user-id": privilegedUserId,
    };
  }
  if (authKind === "gateway" && apiKey === "") {
    headers["x-goog-api-key"] = "";
  }
  return headers;
}

/**
 * `googleAuthOptions` plumbing for the legacy SDK client, as an object
 * to spread into the legacy config. Present only when a proxy agent
 * exists or Vertex has an explicit base URL (GDCH endpoint), exactly
 * the pre-extraction condition; otherwise `undefined` so the property
 * is absent, not empty.
 */
export function legacyGoogleAuthOptions(options: {
  proxyAgent?: unknown;
  useVertex: boolean;
  baseUrl?: string;
}): { googleAuthOptions: Record<string, unknown> } | undefined {
  const { proxyAgent, useVertex, baseUrl } = options;
  if (!(proxyAgent || (useVertex && baseUrl))) {
    return undefined;
  }
  return {
    googleAuthOptions: {
      clientOptions: {
        ...(proxyAgent ? { transporterOptions: { agent: proxyAgent } } : {}),
        ...(useVertex && baseUrl ? { apiEndpoint: baseUrl } : {}),
      },
    },
  };
}

/**
 * Legacy Cloud Shell env signal, exactly as the heart read it before
 * extraction (`CLOUD_SHELL=true` selects compute ADC when no other
 * legacy signal matched). IDE-surface detection (`isCloudShell`) is a
 * different, broader check and stays with its owner.
 */
export function hasLegacyCloudShellEnvSignal(
  env: EnvLike = process.env,
): boolean {
  return env["CLOUD_SHELL"] === "true";
}

/** Code Assist auth kinds (OAuth personal / compute ADC), by enum value. */
export function isLegacyCodeAssistAuthType(
  authType: string | undefined,
): boolean {
  return (
    authType === "oauth-personal" || authType === "compute-default-credentials"
  );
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
  const env = options.env ?? process.env;
  const osType =
    { darwin: "macOS", win32: "Windows", linux: "Linux" }[options.platform] ||
    options.platform;
  let hostPath = `VSCode/${env["TERM_PROGRAM_VERSION"] || "unknown"}`;
  if (options.cloudShell) {
    hostPath += ` > CloudShell/${env["CLOUD_SHELL_VERSION"] || "unknown"}`;
  }
  return `CloudCodeVSCode/${options.version} (aidev_client; os_type=${osType}; os_version=${options.release}; arch=${options.arch}; host_path=${hostPath}; proxy_client=geminicli)`;
}
