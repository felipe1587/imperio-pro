/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { HttpProxyAgent } from "http-proxy-agent";
import { HttpsProxyAgent } from "https-proxy-agent";
import * as os from "node:os";
import { isCloudShell } from "../ide/detect-ide.js";
import type { Config } from "../config/config.js";
import { loadApiKey } from "./apiKeyCredentialStorage.js";

import { LoggingContentGenerator } from "./loggingContentGenerator.js";
import { InstallationManager } from "../utils/installationManager.js";
import { FakeContentGenerator } from "./fakeContentGenerator.js";
import { parseCustomHeaders } from "../utils/customHeaderUtils.js";
import { determineSurface } from "../utils/surface.js";
import { RecordingContentGenerator } from "./recordingContentGenerator.js";
import { getVersion, resolveModel } from "../../index.js";
import type { LlmRole } from "../telemetry/llmRole.js";
import { ModelMappingContentGenerator } from "./modelMappingContentGenerator.js";
import { getBackendModelMappings } from "../config/models.js";
import { getImperioProEnv } from "../utils/paths.js";
import { createImperioLocalContentGenerator } from "../providers/imperio/imperioLocalContentGenerator.js";
import { isImperioLocalSelected } from "../providers/imperio/imperioAuth.js";
import { createLegacyCodeAssistContentGenerator } from "../providers/legacy-google/legacyGoogleCodeAssist.js";
import {
  createLegacyGoogleContentGenerator,
  type ImperioCountTokensParameters,
  type ImperioCountTokensResponse,
  type ImperioEmbedContentParameters,
  type ImperioEmbedContentResponse,
  type ImperioGenerateContentParameters,
  type ImperioGenerateContentResponse,
  type ImperioPaidTier,
  type ImperioUserTierId,
} from "../providers/legacy-google/legacyGoogleContentGenerator.js";
import {
  buildLegacyGoogleHeaders,
  buildLegacyVsCodeUserAgent,
  detectLegacyGoogleAuthKind,
  hasLegacyCloudShellEnvSignal,
  isLegacyCodeAssistAuthType,
  legacyApiKeyAuthKindForAuthType,
  legacyApiKeyAuthMechanism,
  legacyApiVersion,
  legacyBearerAuthorizationHeaders,
  legacyGoogleAuthOptions,
  resolveLegacyApiKeyConfig,
  resolveLegacyBaseUrl,
  type VertexAiRoutingConfig,
} from "../providers/legacy-google/legacyGoogleEnv.js";

// Declared legacy aliases (the only legacy product names left in this
// file, kept deliberately): the Vertex routing types below, the
// AuthType member names/values, the `vertexai`/`vertexAiRouting`
// config fields, and the two `getGemini*`/`hasGemini*` Config
// accessors read at model resolution. They are persisted-settings and
// public-API spellings owned by the legacy adapter
// (`providers/legacy-google/`, imported above only to delegate to it);
// renaming them here would break stored settings and existing imports
// without removing the legacy contract. New code uses
// `AuthType.USE_IMPERIO_LOCAL`; every legacy name is consumed only on
// the legacy path, never by the Império local provider.
// Public API compatibility: Vertex routing types moved into the legacy
// adapter with the rest of the legacy contract; re-exported here so
// existing imports keep working unchanged.
export type {
  VertexAiRequestType,
  VertexAiSharedRequestType,
  VertexAiRoutingConfig,
} from "../providers/legacy-google/legacyGoogleEnv.js";

/**
 * Interface abstracting the core functionalities for generating content and counting tokens.
 */
export interface ContentGenerator {
  generateContent(
    request: ImperioGenerateContentParameters,
    userPromptId: string,
    role: LlmRole,
  ): Promise<ImperioGenerateContentResponse>;

  generateContentStream(
    request: ImperioGenerateContentParameters,
    userPromptId: string,
    role: LlmRole,
  ): Promise<AsyncGenerator<ImperioGenerateContentResponse>>;

  countTokens(
    request: ImperioCountTokensParameters,
  ): Promise<ImperioCountTokensResponse>;

  embedContent(
    request: ImperioEmbedContentParameters,
  ): Promise<ImperioEmbedContentResponse>;

  userTier?: ImperioUserTierId;

  userTierName?: string;

  paidTier?: ImperioPaidTier;
}

export enum AuthType {
  LOGIN_WITH_GOOGLE = "oauth-personal",
  USE_GEMINI = "gemini-api-key",
  USE_VERTEX_AI = "vertex-ai",
  LEGACY_CLOUD_SHELL = "cloud-shell",
  COMPUTE_ADC = "compute-default-credentials",
  GATEWAY = "gateway",
  /** Império local provider: no credential, loopback model server. */
  USE_IMPERIO_LOCAL = "imperio-local",
}

/**
 * Detects the best authentication type based on environment variables.
 *
 * Explicit Império provider selection wins; otherwise the legacy
 * adapter's detection order applies (see legacyGoogleEnv.ts).
 */
export function getAuthTypeFromEnv(): AuthType | undefined {
  // Explicit provider selection wins over legacy env detection. An invalid
  // IMPERIO_PROVIDER throws (fail-closed) instead of silently using
  // the legacy provider.
  if (isImperioLocalSelected()) {
    return AuthType.USE_IMPERIO_LOCAL;
  }
  const legacyKind = detectLegacyGoogleAuthKind();
  if (legacyKind) {
    return legacyKind as AuthType;
  }
  if (
    hasLegacyCloudShellEnvSignal() ||
    getImperioProEnv("IMPERIO_PRO_USE_COMPUTE_ADC") === "true"
  ) {
    return AuthType.COMPUTE_ADC;
  }
  return undefined;
}

export type ContentGeneratorConfig = {
  apiKey?: string;
  vertexai?: boolean;
  authType?: AuthType;
  proxy?: string;
  baseUrl?: string;
  customHeaders?: Record<string, string>;
  vertexAiRouting?: VertexAiRoutingConfig;
};

export async function createContentGeneratorConfig(
  config: Config,
  authType: AuthType | undefined,
  apiKey?: string,
  baseUrl?: string,
  customHeaders?: Record<string, string>,
  vertexAiRouting?: VertexAiRoutingConfig,
): Promise<ContentGeneratorConfig> {
  if (
    authType !== undefined &&
    !Object.values(AuthType).includes(authType)
  ) {
    // A persisted/runtime auth type we do not know must fail here,
    // not be carried into a config that only fails at generator
    // creation (or, worse, be treated as "no credential needed").
    throw new Error(
      `Error creating contentGeneratorConfig: Unsupported authType: ${authType}`,
    );
  }
  const contentGeneratorConfig: ContentGeneratorConfig = {
    authType,
    proxy: config?.getProxy(),
    baseUrl,
    customHeaders,
    vertexAiRouting,
  };

  const getEnv = (key: string) => {
    if (config?.env && config.env[key] !== undefined) {
      return config.env[key];
    }
    return process.env[key];
  };

  // If we are using legacy Code Assist auth, there is nothing else to validate for now.
  // Return before touching the API-key keychain: on Linux without a Secret Service
  // (WSL/SSH/Docker/CI) keytar can block indefinitely on its functional probe.
  if (
    isLegacyCodeAssistAuthType(authType) ||
    // Local provider needs no credential; never touch the keychain for it.
    authType === AuthType.USE_IMPERIO_LOCAL
  ) {
    return contentGeneratorConfig;
  }

  const legacyAuthKind = legacyApiKeyAuthKindForAuthType(authType);
  const resolved = await resolveLegacyApiKeyConfig({
    authKind: legacyAuthKind,
    apiKey,
    getEnv,
    loadApiKey,
  });
  if (resolved) {
    contentGeneratorConfig.apiKey = resolved.apiKey;
    contentGeneratorConfig.vertexai = resolved.vertexai;
  }

  return contentGeneratorConfig;
}

export async function createContentGenerator(
  config: ContentGeneratorConfig,
  gcConfig: Config,
  sessionId?: string,
): Promise<ContentGenerator> {
  const generator = await (async () => {
    if (gcConfig.fakeResponsesNonStrict) {
      const fakeGenerator = await FakeContentGenerator.fromFile(
        gcConfig.fakeResponsesNonStrict,
        { nonStrict: true },
      );
      return new LoggingContentGenerator(fakeGenerator, gcConfig);
    }
    if (gcConfig.fakeResponses) {
      const fakeGenerator = await FakeContentGenerator.fromFile(
        gcConfig.fakeResponses,
      );
      return new LoggingContentGenerator(fakeGenerator, gcConfig);
    }
    if (config.authType === AuthType.USE_IMPERIO_LOCAL) {
      // Own provider: no model-name mapping (that rewrites to legacy
      // backend names) and no credential. Fail-closed inside the provider.
      return new LoggingContentGenerator(
        createImperioLocalContentGenerator(),
        gcConfig,
      );
    }
    if (
      !isLegacyCodeAssistAuthType(config.authType) &&
      !legacyApiKeyAuthKindForAuthType(config.authType)
    ) {
      // Unsupported (including undefined and the legacy cloud-shell
      // alias, which env detection maps to compute ADC): fail before
      // version/model resolution instead of after it, with the same
      // message this function has always thrown for it.
      throw new Error(
        `Error creating contentGenerator: Unsupported authType: ${config.authType}`,
      );
    }
    const version = await getVersion();
    const model = resolveModel(
      gcConfig.getModel(),
      config.authType === AuthType.USE_GEMINI ||
        config.authType === AuthType.USE_VERTEX_AI ||
        ((await gcConfig.getGemini31Launched?.()) ?? false),
      false,
      gcConfig.getHasAccessToPreviewModel?.() ?? true,
      gcConfig,
      gcConfig.hasGemini35FlashGAAccess?.() ?? false,
    );
    const customHeadersEnv =
      getImperioProEnv("IMPERIO_PRO_CUSTOM_HEADERS") || undefined;
    const clientName = gcConfig.getClientName();
    const surface = determineSurface();

    let userAgent: string;
    // Use unified format for VS Code traffic.
    // Note: We don't automatically assume a2a-server is VS Code,
    // as it could be used by other clients unless the surface explicitly says 'vscode'.
    if (clientName === "acp-vscode" || surface === "vscode") {
      userAgent = buildLegacyVsCodeUserAgent({
        version,
        platform: process.platform,
        arch: process.arch,
        release: os.release(),
        cloudShell: isCloudShell(),
      });
    } else {
      const userAgentPrefix = clientName
        ? `ImperioPro-${clientName}`
        : "ImperioPro";
      userAgent = `${userAgentPrefix}/${version}/${model} (${process.platform}; ${process.arch}; ${surface})`;
    }

    const customHeadersMap = parseCustomHeaders(customHeadersEnv);
    const apiKeyAuthMechanism = legacyApiKeyAuthMechanism();
    const apiVersionEnv = legacyApiVersion();

    const baseHeaders: Record<string, string> = {
      "User-Agent": userAgent,
      ...customHeadersMap,
      // Legacy bearer mechanism only; empty for every other auth type.
      ...legacyBearerAuthorizationHeaders({
        authKind: legacyApiKeyAuthKindForAuthType(config.authType),
        apiKey: config.apiKey,
        authMechanism: apiKeyAuthMechanism,
      }),
    };
    if (isLegacyCodeAssistAuthType(config.authType)) {
      // Operator custom headers from config apply here too, with the
      // same precedence as the key-based legacy path (config wins
      // over env); previously they were silently dropped on this path.
      const httpOptions = {
        headers: { ...baseHeaders, ...config.customHeaders },
      };
      return new LoggingContentGenerator(
        new ModelMappingContentGenerator(
          await createLegacyCodeAssistContentGenerator(
            httpOptions,
            config.authType,
            gcConfig,
            sessionId,
          ),
          () => getBackendModelMappings(gcConfig, true),
        ),
        gcConfig,
      );
    }

    const legacyAuthKind = legacyApiKeyAuthKindForAuthType(config.authType);
    if (legacyAuthKind) {
      // Header spelling/precedence lives in the legacy adapter; the
      // installation id is only read when usage statistics are enabled,
      // exactly as before.
      const headers = buildLegacyGoogleHeaders({
        baseHeaders,
        customHeaders: config.customHeaders,
        authKind: legacyAuthKind,
        vertexAiRouting: config.vertexAiRouting,
        privilegedUserId: gcConfig?.getUsageStatisticsEnabled()
          ? `${new InstallationManager().getInstallationId()}`
          : undefined,
        apiKey: config.apiKey,
      });
      const baseUrl = resolveLegacyBaseUrl({
        authKind: legacyAuthKind,
        baseUrl: config.baseUrl,
      });

      const httpOptions: {
        baseUrl?: string;
        headers: Record<string, string>;
      } = { headers };

      if (baseUrl) {
        httpOptions.baseUrl = baseUrl;
      }

      const proxyUrl = config.proxy?.trim();
      const proxyAgent = proxyUrl
        ? // URL schemes are case-insensitive; "HTTP://…" is still a
          // plain-http destination and needs the http proxy agent.
          baseUrl?.toLowerCase().startsWith("http://")
          ? new HttpProxyAgent(proxyUrl)
          : new HttpsProxyAgent(proxyUrl)
        : undefined;
      const useVertex =
        config.vertexai ?? config.authType === AuthType.USE_VERTEX_AI;
      // Legacy provider construction is isolated in the legacy
      // adapter; see that file for the
      // fail-closed credential rules. Arguments are unchanged.
      const legacyGenerator = createLegacyGoogleContentGenerator({
        authKind: legacyAuthKind,
        apiKey: config.apiKey,
        vertexai: config.vertexai,
        httpOptions,
        apiVersion: apiVersionEnv,
        ...legacyGoogleAuthOptions({ proxyAgent, useVertex, baseUrl }),
      });
      return new LoggingContentGenerator(
        new ModelMappingContentGenerator(legacyGenerator, () =>
          getBackendModelMappings(gcConfig, false),
        ),
        gcConfig,
      );
    }
    throw new Error(
      `Error creating contentGenerator: Unsupported authType: ${config.authType}`,
    );
  })();

  if (gcConfig.recordResponses) {
    return new RecordingContentGenerator(generator, gcConfig.recordResponses);
  }

  return generator;
}
