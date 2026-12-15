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
  const geminiApiKey =
    apiKey || getEnv("GEMINI_API_KEY") || (await loadApiKey()) || undefined;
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
