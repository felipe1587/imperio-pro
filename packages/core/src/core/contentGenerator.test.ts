/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Heart tests: only the neutral surface — Império local selection,
 * fake/recording wrappers, unsupported-auth refusal, and delegation
 * to the legacy adapter (mocked at its barrel). Legacy auth kinds,
 * env names and SDK assertions live with their owner in the legacy
 * adapter's delegation test file.
 * Runtime dependencies absent from the partial tree are doubled by
 * the shared test support (`contentGenerator.test-support.ts`, the
 * same doubles the delegation suite uses — not a second copy here),
 * so the heart is imported dynamically after registering them.
 */
import {
  describe,
  it,
  expect,
  vi,
  beforeAll,
  beforeEach,
  afterEach,
} from 'vitest';
import type { Config } from '../config/config.js';
import {
  FakeContentGeneratorDouble as FakeContentGenerator,
  LoggingContentGeneratorDouble as LoggingContentGenerator,
  RecordingContentGeneratorDouble as RecordingContentGenerator,
  registerContentGeneratorTestDoubles,
} from './contentGenerator.test-support.js';
import {
  createLegacyContentGenerator,
  detectLegacyAuthKind,
  legacyApiKeyAuthKindForAuthType,
  resolveLegacyApiKeyConfig,
} from '../providers/legacy-google/index.js';

type Heart = typeof import('./contentGenerator.js');
// Type-only imports are erased: they do not load the heart before
// the doubles are registered.
import type {
  AuthType as AuthTypeValue,
  ContentGenerator,
} from './contentGenerator.js';

let AuthType: Heart['AuthType'];
let createContentGenerator: Heart['createContentGenerator'];
let createContentGeneratorConfig: Heart['createContentGeneratorConfig'];
let getAuthTypeFromEnv: Heart['getAuthTypeFromEnv'];

beforeAll(async () => {
  registerContentGeneratorTestDoubles();
  const heart = await import('./contentGenerator.js');
  AuthType = heart.AuthType;
  createContentGenerator = heart.createContentGenerator;
  createContentGeneratorConfig = heart.createContentGeneratorConfig;
  getAuthTypeFromEnv = heart.getAuthTypeFromEnv;
});

// Adapter double: auth values are neutral stand-ins — the real
// persisted values are asserted in the adapter's own tests.
vi.mock('../providers/legacy-google/index.js', () => ({
  LegacyAuthValues: {
    LEGACY_OAUTH_PERSONAL: 'legacy-oauth-kind',
    LEGACY_API_KEY: 'legacy-api-key-kind',
    LEGACY_CLOUD_AI: 'legacy-cloud-kind',
    LEGACY_CLOUD_SHELL: 'legacy-cloud-shell-kind',
    LEGACY_COMPUTE_ADC: 'legacy-compute-kind',
    LEGACY_GATEWAY: 'gateway',
  },
  buildLegacyHeaders: vi.fn(
    (options: { baseHeaders: Record<string, string> }) => ({
      ...options.baseHeaders,
    }),
  ),
  buildLegacyVsCodeUserAgent: vi.fn(() => 'legacy-vscode-ua'),
  createLegacyCodeAssistContentGenerator: vi.fn(async () => ({
    generateContent: vi.fn(),
  })),
  createLegacyContentGenerator: vi.fn(() => ({
    generateContent: vi.fn(),
  })),
  detectLegacyAuthKind: vi.fn(() => undefined),
  hasLegacyCloudShellEnvSignal: vi.fn(() => false),
  isLegacyCodeAssistAuthType: vi.fn(
    (authType: string | undefined) =>
      authType === 'legacy-oauth-kind' || authType === 'legacy-compute-kind',
  ),
  legacyApiKeyAuthKindForAuthType: vi.fn((authType: string | undefined) =>
    authType === 'legacy-api-key-kind' ||
    authType === 'legacy-cloud-kind' ||
    authType === 'gateway'
      ? authType
      : undefined,
  ),
  legacyApiKeyAuthMechanism: vi.fn(() => 'x-legacy-api-key'),
  legacyApiVersion: vi.fn(() => undefined),
  legacyAuthOptions: vi.fn(() => undefined),
  legacyCloudModeForAuthKind: vi.fn((authKind: string, requested?: boolean) => {
    const expected = authKind === 'legacy-cloud-kind';
    if (requested !== undefined && requested !== expected) {
      throw new Error('legacy mode contradicts auth kind (fail-closed)');
    }
    return expected;
  }),
  mergeLegacyHeaders: vi.fn(
    (base: Record<string, string>, custom?: Record<string, string>) => ({
      ...base,
      ...custom,
    }),
  ),
  resolveLegacyApiKeyConfig: vi.fn(async () => undefined),
  resolveLegacyBaseUrl: vi.fn(
    (options: { baseUrl?: string }) => options.baseUrl,
  ),
  resolveLegacyCustomHeadersEnv: vi.fn(
    (canonical: string | undefined) => canonical,
  ),
  resolveLegacyModelFlags: vi.fn(async () => ({
    legacyModelResolution: false,
    legacyFlashAccess: false,
  })),
}));

const mockConfig = {
  getModel: vi.fn().mockReturnValue('imperio-model'),
  getProxy: vi.fn().mockReturnValue(undefined),
  getUsageStatisticsEnabled: vi.fn().mockReturnValue(false),
  getClientName: vi.fn().mockReturnValue(undefined),
} as unknown as Config;

describe('contentGenerator heart (neutral surface)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('IMPERIO_PROVIDER', '');
    vi.mocked(detectLegacyAuthKind).mockReturnValue(undefined);
    vi.mocked(resolveLegacyApiKeyConfig).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('selects the Império local provider explicitly, with no legacy detection', () => {
    vi.stubEnv('IMPERIO_PROVIDER', 'imperio-local');
    expect(getAuthTypeFromEnv()).toBe(AuthType.USE_IMPERIO_LOCAL);
    expect(detectLegacyAuthKind).not.toHaveBeenCalled();
  });

  it('throws on an unknown IMPERIO_PROVIDER instead of falling back (fail-closed)', () => {
    vi.stubEnv('IMPERIO_PROVIDER', 'whatever');
    expect(() => getAuthTypeFromEnv()).toThrow(/fail-closed/);
  });

  it('returns undefined when nothing is selected or detected', () => {
    expect(getAuthTypeFromEnv()).toBeUndefined();
  });

  it('creates the Império local provider without touching the legacy adapter', async () => {
    const generator = await createContentGenerator(
      { authType: AuthType.USE_IMPERIO_LOCAL },
      mockConfig,
    );
    expect(generator).toBeInstanceOf(LoggingContentGenerator);
    expect(createLegacyContentGenerator).not.toHaveBeenCalled();
    expect(legacyApiKeyAuthKindForAuthType).not.toHaveBeenCalled();
  });

  it('creates a fake generator when fake responses are configured', async () => {
    const mockGenerator = {} as unknown as ContentGenerator;
    vi.mocked(FakeContentGenerator.fromFile).mockResolvedValue(
      mockGenerator as never,
    );
    const configWithFake = {
      fakeResponses: 'fake/responses.yaml',
      getClientName: vi.fn().mockReturnValue(undefined),
    } as unknown as Config;
    const generator = await createContentGenerator(
      { authType: AuthType.USE_IMPERIO_LOCAL },
      configWithFake,
    );
    expect(FakeContentGenerator.fromFile).toHaveBeenCalledWith(
      'fake/responses.yaml',
    );
    expect(generator).toEqual(
      new LoggingContentGenerator(mockGenerator, configWithFake),
    );
  });

  it('wraps the generator for recording when configured', async () => {
    const mockGenerator = {} as unknown as ContentGenerator;
    vi.mocked(FakeContentGenerator.fromFile).mockResolvedValue(
      mockGenerator as never,
    );
    const configWithRecording = {
      fakeResponses: 'fake/responses.yaml',
      recordResponses: 'record/responses.yaml',
      getClientName: vi.fn().mockReturnValue(undefined),
    } as unknown as Config;
    const generator = await createContentGenerator(
      { authType: AuthType.USE_IMPERIO_LOCAL },
      configWithRecording,
    );
    expect(generator).toBeInstanceOf(RecordingContentGenerator);
  });

  it('refuses an unsupported authType before model resolution', async () => {
    await expect(
      createContentGenerator(
        { authType: AuthType.LEGACY_CLOUD_SHELL },
        mockConfig,
      ),
    ).rejects.toThrow(/Unsupported authType: legacy-cloud-shell-kind/);
    expect(mockConfig.getModel).not.toHaveBeenCalled();
    await expect(createContentGenerator({}, mockConfig)).rejects.toThrow(
      /Unsupported authType: undefined/,
    );
  });

  it('refuses an unknown authType in createContentGeneratorConfig', async () => {
    await expect(
      createContentGeneratorConfig(mockConfig, 'bogus-auth' as AuthTypeValue),
    ).rejects.toThrow(/Unsupported authType: bogus-auth/);
  });

  it('local config never resolves a legacy credential', async () => {
    const config = await createContentGeneratorConfig(
      mockConfig,
      AuthType.USE_IMPERIO_LOCAL,
    );
    expect(config.apiKey).toBeUndefined();
    expect(resolveLegacyApiKeyConfig).not.toHaveBeenCalled();
  });

  it('delegates legacy config resolution and namespaces legacy options', async () => {
    vi.mocked(resolveLegacyApiKeyConfig).mockResolvedValue({
      apiKey: 'resolved-key',
      useCloudMode: true,
    });
    const routing = { requestType: 'shared' as const };
    const config = await createContentGeneratorConfig(
      mockConfig,
      AuthType.LEGACY_CLOUD_AI,
      undefined,
      undefined,
      undefined,
      routing,
    );
    expect(config.apiKey).toBe('resolved-key');
    expect(config.legacy).toEqual({ useCloudMode: true, routing });
  });

  it('delegates legacy construction to the adapter exactly once', async () => {
    await createContentGenerator(
      { apiKey: 'key', authType: AuthType.LEGACY_API_KEY },
      mockConfig,
    );
    expect(createLegacyContentGenerator).toHaveBeenCalledTimes(1);
    expect(createLegacyContentGenerator).toHaveBeenCalledWith(
      expect.objectContaining({
        authKind: AuthType.LEGACY_API_KEY,
        apiKey: 'key',
        useCloudMode: false,
      }),
    );
  });

  it('normalizes the compute-ADC env signal and freezes AuthType (frente B)', () => {
    vi.stubEnv('IMPERIO_PRO_USE_COMPUTE_ADC', ' TRUE ');
    vi.stubEnv('IMPERIO_PROVIDER', 'legacy-google');
    expect(getAuthTypeFromEnv()).toBe(AuthType.LEGACY_COMPUTE_ADC);
    expect(Object.isFrozen(AuthType)).toBe(true);
    expect(() => {
      (AuthType as Record<string, string>)['USE_IMPERIO_LOCAL'] = 'x';
    }).toThrow();
  });
});

describe('contentGenerator regressions (coração/legado)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('IMPERIO_PROVIDER', '');
  });

  it('refuses a malformed or non-http(s) proxy without echoing it', async () => {
    for (const proxy of [
      'not a url',
      'socks5://user:secret@proxy.example.com:1080',
      42,
    ]) {
      const failure = await createContentGenerator(
        {
          apiKey: 'key',
          authType: AuthType.LEGACY_API_KEY,
          proxy: proxy as never,
        },
        mockConfig,
      ).catch((error: unknown) => error);
      expect(failure).toBeInstanceOf(Error);
      expect((failure as Error).message).toMatch(/fail-closed/);
      expect((failure as Error).message).not.toContain('secret');
    }
    expect(createLegacyContentGenerator).not.toHaveBeenCalled();
  });

  it('the Império local double implements the whole generator surface', async () => {
    const generator = await createContentGenerator(
      { authType: AuthType.USE_IMPERIO_LOCAL },
      mockConfig,
    );
    // Stream/count/embed through the heart used to crash on the
    // double, which only implemented generateContent.
    expect(() => generator.countTokens({} as never)).not.toThrow();
    expect(() => generator.embedContent({} as never)).not.toThrow();
    expect(() =>
      generator.generateContentStream({} as never, 'p', 'utility' as never),
    ).not.toThrow();
  });
});

describe('contentGenerator regressions (frente B, novo ciclo)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('IMPERIO_PROVIDER', '');
  });

  it('refuses proxy URLs with query/fragment/whitespace without echoing them', async () => {
    for (const proxy of [
      'http://user:secret@proxy.example.com:8080?x=1',
      'http://user:secret@proxy.example.com:8080#frag',
      'http://proxy .example.com:8080',
    ]) {
      const failure = await createContentGenerator(
        {
          apiKey: 'key',
          authType: AuthType.LEGACY_API_KEY,
          proxy,
        },
        mockConfig,
      ).catch((error: unknown) => error);
      expect(failure).toBeInstanceOf(Error);
      expect((failure as Error).message).toMatch(/fail-closed/);
      expect((failure as Error).message).not.toContain('secret');
    }
    expect(createLegacyContentGenerator).not.toHaveBeenCalled();
  });

  it('normalizes blank baseUrl and copies customHeaders in config', async () => {
    const customHeaders = { 'X-Test': '1' };
    const config = await createContentGeneratorConfig(
      mockConfig,
      AuthType.USE_IMPERIO_LOCAL,
      undefined,
      '   ',
      customHeaders,
    );
    expect(config.baseUrl).toBeUndefined();
    customHeaders['X-Test'] = 'mutated';
    expect(config.customHeaders).toEqual({ 'X-Test': '1' });
    await expect(
      createContentGeneratorConfig(
        mockConfig,
        AuthType.USE_IMPERIO_LOCAL,
        undefined,
        42 as never,
      ),
    ).rejects.toThrow(/fail-closed/);
  });

  it('refuses null config/gcConfig instead of crashing', async () => {
    await expect(
      createContentGenerator(null as never, mockConfig),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      createContentGenerator(
        { authType: AuthType.USE_IMPERIO_LOCAL },
        null as never,
      ),
    ).rejects.toThrow(/fail-closed/);
  });
});
