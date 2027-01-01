/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { HttpProxyAgent } from 'http-proxy-agent';
import { HttpsProxyAgent } from 'https-proxy-agent';
import * as os from 'node:os';
import { isCloudShell } from '../ide/detect-ide.js';
import type { Config } from '../config/config.js';
import { loadApiKey } from './apiKeyCredentialStorage.js';

import { LoggingContentGenerator } from './loggingContentGenerator.js';
import { InstallationManager } from '../utils/installationManager.js';
import { FakeContentGenerator } from './fakeContentGenerator.js';
import { parseCustomHeaders } from '../utils/customHeaderUtils.js';
import { determineSurface } from '../utils/surface.js';
import { RecordingContentGenerator } from './recordingContentGenerator.js';
import { getVersion, resolveModel } from '../../index.js';

import { ModelMappingContentGenerator } from './modelMappingContentGenerator.js';
import { getBackendModelMappings } from '../config/models.js';
import { getImperioProEnv } from '../utils/paths.js';
import { createImperioLocalContentGenerator } from '../providers/imperio/imperioLocalContentGenerator.js';
import { ProviderRegistry } from '../providers/contracts/providerRegistry.js';
import {
  isImperioLocalSelected,
  isLegacyGoogleSelected,
} from '../providers/imperio/imperioAuth.js';
import {
  LegacyAuthValues,
  buildLegacyHeaders,
  buildLegacyVsCodeUserAgent,
  createLegacyCodeAssistContentGenerator,
  createLegacyContentGenerator,
  detectLegacyAuthKind,
  hasLegacyCloudShellEnvSignal,
  isLegacyCodeAssistAuthType,
  legacyApiKeyAuthKindForAuthType,
  legacyApiKeyAuthMechanism,
  legacyApiVersion,
  legacyAuthOptions,
  legacyCloudModeForAuthKind,
  mergeLegacyHeaders,
  resolveLegacyApiKeyConfig,
  resolveLegacyBaseUrl,
  resolveLegacyCustomHeadersEnv,
  resolveLegacyModelFlags,
  type LegacyRoutingConfig,
} from '../providers/legacy-google/index.js';

/**
 * Heart migration: this file spells no legacy product name. The legacy
 * contract (persisted auth values, env names, endpoint/header rules,
 * historical aliases) is owned solely by the legacy adapter imported
 * above; the heart only asks it for decisions and delegates
 * construction to it. Historical alias names are exported only from
 * that adapter, never re-exported here.
 */

/**
 * Interface abstracting the core functionalities for generating content and counting tokens.
 */
export type { ContentGenerator } from '../providers/contracts/contentGenerator.js';
import type { ContentGenerator } from '../providers/contracts/contentGenerator.js';

/** Typed provider registry for provider construction owned by the core. */
import type { LegacyContentGeneratorConfig } from '../providers/legacy-google/legacyGoogleContentGenerator.js';

const providerRegistry = new ProviderRegistry<
  LegacyContentGeneratorConfig | undefined,
  ContentGenerator | Promise<ContentGenerator>
>()
  .register({
    id: 'imperio-local',
    create: () => createImperioLocalContentGenerator(),
  })
  .register({
    id: 'legacy-google',
    create: (context) => {
      if (!context) {
        throw new Error(
          'Legacy Google provider requires an explicit configuration.',
        );
      }
      return createLegacyContentGenerator(context);
    },
  });

/**
 * Auth selection. Legacy members carry neutral names; their persisted
 * string values are the legacy adapter's contract (`LegacyAuthValues`,
 * the single source — not re-declared here). New code uses
 * `AuthType.USE_IMPERIO_LOCAL`; every legacy value is consumed only on
 * the legacy path, never by the Império local provider.
 */
export const AuthType = Object.freeze({
  ...LegacyAuthValues,
  /** Império local provider: no credential, loopback model server. */
  USE_IMPERIO_LOCAL: 'imperio-local',
} as const);
export type AuthType = (typeof AuthType)[keyof typeof AuthType];

/**
 * Detects the best authentication type based on environment variables.
 *
 * Only explicit selection counts: `imperio-local` selects the local
 * provider, `legacy-google` enables the legacy adapter's detection.
 * Unset returns undefined — ambient legacy keys (GEMINI_API_KEY etc.)
 * never silently select Google. A persisted auth type in settings is
 * handled by the caller, not by env detection.
 */
export function getAuthTypeFromEnv(): AuthType | undefined {
  // Explicit provider selection wins over legacy env detection. An invalid
  // IMPERIO_PROVIDER throws (fail-closed) instead of silently using
  // the legacy provider.
  if (isImperioLocalSelected()) {
    return AuthType.USE_IMPERIO_LOCAL;
  }
  if (!isLegacyGoogleSelected()) {
    return undefined;
  }
  const legacyKind = detectLegacyAuthKind();
  if (legacyKind) {
    return legacyKind as AuthType;
  }
  if (
    hasLegacyCloudShellEnvSignal() ||
    getImperioProEnv('IMPERIO_PRO_USE_COMPUTE_ADC')?.trim().toLowerCase() ===
      'true'
  ) {
    return AuthType.LEGACY_COMPUTE_ADC;
  }
  return undefined;
}

/** Legacy-only options, namespaced so the heart config stays neutral. */
export interface LegacyContentGeneratorOptions {
  useCloudMode?: boolean;
  routing?: LegacyRoutingConfig;
}

export type ContentGeneratorConfig = {
  apiKey?: string;
  authType?: AuthType;
  proxy?: string;
  baseUrl?: string;
  customHeaders?: Record<string, string>;
  legacy?: LegacyContentGeneratorOptions;
};

export async function createContentGeneratorConfig(
  config: Config,
  authType: AuthType | undefined,
  apiKey?: string,
  baseUrl?: string,
  customHeaders?: Record<string, string>,
  legacyRouting?: LegacyRoutingConfig,
): Promise<ContentGeneratorConfig> {
  if (authType !== undefined && !Object.values(AuthType).includes(authType)) {
    // A persisted/runtime auth type we do not know must fail here,
    // not be carried into a config that only fails at generator
    // creation (or, worse, be treated as "no credential needed").
    throw new Error(
      `Error creating contentGeneratorConfig: Unsupported authType: ${authType}`,
    );
  }
  if (baseUrl !== undefined && typeof baseUrl !== 'string') {
    throw new Error(
      'Error creating contentGeneratorConfig: baseUrl must be a ' +
        'string (fail-closed).',
    );
  }
  const contentGeneratorConfig: ContentGeneratorConfig = {
    authType,
    proxy: config?.getProxy(),
    // Blank is unset (the legacy resolver already treats it so);
    // storing it verbatim left a config that looked endpoint-pinned
    // while resolving to the default endpoint.
    baseUrl: baseUrl?.trim() ? baseUrl.trim() : undefined,
    // Validated copy: a malformed custom-headers value (settings
    // JSON array/string) was carried into the config and only
    // refused on some paths — the local path never looked at it —
    // and later caller mutation rewrote the stored config.
    customHeaders:
      customHeaders !== undefined
        ? mergeLegacyHeaders(customHeaders)
        : undefined,
    ...(legacyRouting ? { legacy: { routing: legacyRouting } } : {}),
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
    contentGeneratorConfig.legacy = {
      ...contentGeneratorConfig.legacy,
      useCloudMode: resolved.useCloudMode,
    };
  }

  return contentGeneratorConfig;
}

export async function createContentGenerator(
  config: ContentGeneratorConfig,
  gcConfig: Config,
  sessionId?: string,
): Promise<ContentGenerator> {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error(
      'Error creating contentGenerator: config must be an object ' +
        '(fail-closed).',
    );
  }
  if (!gcConfig || typeof gcConfig !== 'object' || Array.isArray(gcConfig)) {
    throw new Error(
      'Error creating contentGenerator: gcConfig must be an object ' +
        '(fail-closed).',
    );
  }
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
        await providerRegistry.create('imperio-local', undefined),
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
    const legacyAuthKind = legacyApiKeyAuthKindForAuthType(config.authType);
    // A legacy mode contradicting the auth kind fails here, before
    // version/model resolution, not inside the SDK constructor.
    const useCloudMode = legacyAuthKind
      ? legacyCloudModeForAuthKind(legacyAuthKind, config.legacy?.useCloudMode)
      : false;
    const version = await getVersion();
    const modelFlags = await resolveLegacyModelFlags(gcConfig, config.authType);
    const model = resolveModel(
      gcConfig.getModel(),
      modelFlags.legacyModelResolution,
      false,
      gcConfig.getHasAccessToPreviewModel?.() ?? true,
      gcConfig,
      modelFlags.legacyFlashAccess,
    );
    const customHeadersEnv = resolveLegacyCustomHeadersEnv(
      getImperioProEnv('IMPERIO_PRO_CUSTOM_HEADERS') || undefined,
    );
    const clientName = gcConfig.getClientName();
    const surface = determineSurface();

    let userAgent: string;
    // Use unified format for VS Code traffic.
    // Note: We don't automatically assume a2a-server is VS Code,
    // as it could be used by other clients unless the surface explicitly says 'vscode'.
    if (clientName === 'acp-vscode' || surface === 'vscode') {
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
        : 'ImperioPro';
      userAgent = `${userAgentPrefix}/${version}/${model} (${process.platform}; ${process.arch}; ${surface})`;
    }

    const customHeadersMap = parseCustomHeaders(customHeadersEnv);
    const baseHeaders: Record<string, string> = {
      'User-Agent': userAgent,
      ...customHeadersMap,
    };
    if (isLegacyCodeAssistAuthType(config.authType)) {
      // Operator custom headers from config apply here too, with the
      // same precedence as the key-based legacy path (config wins
      // over env); previously they were silently dropped on this path.
      const httpOptions = {
        headers: mergeLegacyHeaders(baseHeaders, config.customHeaders),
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

    if (legacyAuthKind) {
      // Header spelling/precedence lives in the legacy adapter; the
      // installation id is only read when usage statistics are enabled,
      // exactly as before. Credential headers are applied last inside
      // the adapter, so a custom header cannot replace them.
      const headers = buildLegacyHeaders({
        baseHeaders,
        customHeaders: config.customHeaders,
        authKind: legacyAuthKind,
        routing: config.legacy?.routing,
        privilegedUserId: gcConfig?.getUsageStatisticsEnabled()
          ? `${new InstallationManager().getInstallationId()}`
          : undefined,
        apiKey: config.apiKey,
        authMechanism: legacyApiKeyAuthMechanism(),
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

      if (config.proxy !== undefined && typeof config.proxy !== 'string') {
        throw new Error(
          'Error creating contentGenerator: proxy must be a string ' +
            '(fail-closed).',
        );
      }
      const proxyUrl = config.proxy?.trim();
      if (proxyUrl) {
        // Validate before handing it to a proxy agent: a malformed
        // or non-http(s) proxy previously failed inside the agent
        // with an error that could echo the proxy URL — which may
        // carry credentials. Never echo the value here.
        let parsedProxy: URL;
        try {
          parsedProxy = new URL(proxyUrl);
        } catch {
          throw new Error(
            'Error creating contentGenerator: invalid proxy URL ' +
              '(fail-closed).',
          );
        }
        if (
          parsedProxy.protocol !== 'http:' &&
          parsedProxy.protocol !== 'https:'
        ) {
          throw new Error(
            'Error creating contentGenerator: proxy URL scheme must ' +
              'be http or https (fail-closed).',
          );
        }
        if (
          // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
          /[\s\0-\x1f\x7f\\]/.test(proxyUrl) ||
          parsedProxy.search ||
          parsedProxy.hash
        ) {
          // A proxy URL is scheme://[credentials@]host[:port]: a
          // query/fragment/backslash is silently reinterpreted by
          // URL parsing, so the proxy actually used may not be the
          // one configured. Never echo the value (credentials).
          throw new Error(
            'Error creating contentGenerator: invalid proxy URL ' +
              '(fail-closed).',
          );
        }
      }
      const proxyAgent = proxyUrl
        ? // URL schemes are case-insensitive; "HTTP://…" is still a
          // plain-http destination and needs the http proxy agent.
          baseUrl?.toLowerCase().startsWith('http://')
          ? new HttpProxyAgent(proxyUrl)
          : new HttpsProxyAgent(proxyUrl)
        : undefined;
      // Legacy provider construction is isolated in the legacy
      // adapter; see that file for the fail-closed credential rules.
      const legacyGenerator = await providerRegistry.create('legacy-google', {
        authKind: legacyAuthKind,
        apiKey: config.apiKey,
        useCloudMode,
        httpOptions,
        apiVersion: legacyApiVersion(),
        ...legacyAuthOptions({ proxyAgent, useCloudMode, baseUrl }),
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
