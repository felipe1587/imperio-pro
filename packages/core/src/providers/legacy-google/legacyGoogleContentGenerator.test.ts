/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GoogleGenAI } from '@google/genai';
import { createLegacyGoogleContentGenerator } from './legacyGoogleContentGenerator.js';

// Factory mock: the SDK is an optionalDependency and must not need
// to be installed (or loaded) for the adapter tests to run.
vi.mock('@google/genai', () => ({ GoogleGenAI: vi.fn() }));

describe('createLegacyGoogleContentGenerator (legacy adapter)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fails closed for Gemini API-key path without an explicit key', async () => {
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'gemini-api-key',
        httpOptions: { headers: {} },
      }),
    ).toThrow(/fail-closed/);
    expect(GoogleGenAI).not.toHaveBeenCalled();
  });

  it('constructs the SDK exactly as the pre-Phase-1 inline code did', async () => {
    const models = { generateContent: vi.fn() };
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models }) as never,
    );
    const gen = await createLegacyGoogleContentGenerator({
      authKind: 'gemini-api-key',
      apiKey: 'test-api-key',
      httpOptions: { headers: { 'User-Agent': 'ImperioPro/test' } },
    });
    expect(GoogleGenAI).toHaveBeenCalledWith({
      apiKey: 'test-api-key',
      vertexai: false,
      httpOptions: { headers: { 'User-Agent': 'ImperioPro/test' } },
    });
    expect(gen).toBe(models);
  });

  it('allows explicitly-selected gateway with empty key (gateway injects auth)', async () => {
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    await createLegacyGoogleContentGenerator({
      authKind: 'gateway',
      apiKey: '',
      httpOptions: { headers: {}, baseUrl: 'https://gateway.example.com' },
    });
    expect(GoogleGenAI).toHaveBeenCalledWith(
      expect.objectContaining({ apiKey: '', vertexai: false }),
    );
  });
});

describe('createLegacyGoogleContentGenerator regressions (frente C)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('passes an explicit empty gateway key so the SDK cannot fall back to an env key', async () => {
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    await createLegacyGoogleContentGenerator({
      authKind: 'gateway',
      httpOptions: { headers: {}, baseUrl: 'https://gateway.example.com' },
    });
    expect(GoogleGenAI).toHaveBeenCalledWith(
      expect.objectContaining({ apiKey: '', vertexai: false }),
    );
  });

  it('refuses blank or whitespace-bearing Gemini keys', async () => {
    for (const apiKey of ['', '   ', 'bad key']) {
      expect(() =>
        createLegacyGoogleContentGenerator({
          authKind: 'gemini-api-key',
          apiKey,
          httpOptions: { headers: {} },
        }),
      ).toThrow(/fail-closed/);
    }
    expect(GoogleGenAI).not.toHaveBeenCalled();
  });

  it('refuses an unknown auth kind and contradictory cloud modes', async () => {
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'bogus' as never,
        httpOptions: { headers: {} },
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'gemini-api-key',
        apiKey: 'k',
        useCloudMode: true,
        httpOptions: { headers: {} },
      }),
    ).toThrow(/contradicts/);
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'vertex-ai',
        useCloudMode: true,
        vertexai: false,
        httpOptions: { headers: {} },
      }),
    ).toThrow(/contradictory/);
    expect(GoogleGenAI).not.toHaveBeenCalled();
  });

  it('still accepts the historical vertexai spelling in the adapter', async () => {
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    await createLegacyGoogleContentGenerator({
      authKind: 'vertex-ai',
      vertexai: true,
      httpOptions: { headers: {} },
    });
    expect(GoogleGenAI).toHaveBeenCalledWith(
      expect.objectContaining({ vertexai: true }),
    );
  });
});

describe('createLegacyGoogleContentGenerator regressions (frente B)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('validates headers, base URL, key type and API version at the adapter boundary', async () => {
    const base = {
      authKind: 'gemini-api-key' as const,
      apiKey: 'k',
      httpOptions: { headers: {} },
    };
    expect(() =>
      createLegacyGoogleContentGenerator({
        ...base,
        httpOptions: { headers: { 'X-Test': 'ok\r\nInjected: yes' } },
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      createLegacyGoogleContentGenerator({
        ...base,
        httpOptions: {
          headers: {},
          baseUrl: 'https://user:secret@gw.example.com',
        },
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      createLegacyGoogleContentGenerator({
        ...base,
        apiKey: 42 as never,
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      createLegacyGoogleContentGenerator({
        ...base,
        apiVersion: '../v1',
      }),
    ).toThrow(/fail-closed/);
    expect(GoogleGenAI).not.toHaveBeenCalled();
  });

  it('omits a blank base URL instead of passing an empty endpoint', async () => {
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    await createLegacyGoogleContentGenerator({
      authKind: 'gateway',
      apiKey: '',
      httpOptions: { headers: {}, baseUrl: '   ' },
    });
    expect(GoogleGenAI).toHaveBeenCalledWith(
      expect.objectContaining({ httpOptions: { headers: {} } }),
    );
  });
});

describe('createLegacyContentGenerator regressions (coração/legado)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllEnvs());

  it('refuses Vertex with no key when the SDK would substitute the Gemini env key for ADC', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'gemini-key');
    vi.stubEnv('GOOGLE_API_KEY', '');
    vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
    vi.stubEnv('GOOGLE_CLOUD_LOCATION', '');
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'vertex-ai',
        httpOptions: { headers: {} },
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'vertex-ai',
        apiKey: '',
        httpOptions: { headers: {} },
      }),
    ).toThrow(/fail-closed/);
    expect(GoogleGenAI).not.toHaveBeenCalled();
  });

  it('still constructs Vertex ADC when project/location or explicit credentials make the SDK discard the env key', async () => {
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    vi.stubEnv('GEMINI_API_KEY', 'gemini-key');
    vi.stubEnv('GOOGLE_API_KEY', '');
    vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'proj');
    vi.stubEnv('GOOGLE_CLOUD_LOCATION', 'us');
    await createLegacyGoogleContentGenerator({
      authKind: 'vertex-ai',
      httpOptions: { headers: {} },
    });
    vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
    vi.stubEnv('GOOGLE_CLOUD_LOCATION', '');
    await createLegacyGoogleContentGenerator({
      authKind: 'vertex-ai',
      httpOptions: { headers: {} },
      googleAuthOptions: { credentials: { client_email: 'a@b' } },
    });
    expect(GoogleGenAI).toHaveBeenCalledTimes(2);
  });
});

describe('createLegacyContentGenerator regressions (frente B, ciclo atual)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllEnvs());

  it('validates the env endpoint the SDK would otherwise pick up unvalidated', async () => {
    // Direct adapter caller, no explicit baseUrl: the SDK itself
    // reads GOOGLE_GEMINI_BASE_URL when httpOptions.baseUrl is
    // absent, so emptying the env in the adapter's own resolution
    // sent the explicit key to an unvalidated env endpoint.
    vi.stubEnv(
      'GOOGLE_GEMINI_BASE_URL',
      'https://user:secret@gateway.example.com/?token=secret',
    );
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'gemini-api-key',
        apiKey: 'explicit-key',
        httpOptions: { headers: {} },
      }),
    ).toThrow(/fail-closed/);
    expect(GoogleGenAI).not.toHaveBeenCalled();

    // A valid env endpoint is resolved and passed explicitly, the
    // same endpoint the SDK would have used, now validated.
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    vi.stubEnv('GOOGLE_GEMINI_BASE_URL', 'https://gateway.example.com');
    await createLegacyGoogleContentGenerator({
      authKind: 'gemini-api-key',
      apiKey: 'explicit-key',
      httpOptions: { headers: {} },
    });
    expect(GoogleGenAI).toHaveBeenCalledWith(
      expect.objectContaining({
        httpOptions: {
          headers: {},
          baseUrl: 'https://gateway.example.com',
        },
      }),
    );
  });

  it('refuses control characters in the key and contradictory credentials', async () => {
    vi.stubEnv('GOOGLE_GEMINI_BASE_URL', '');
    vi.stubEnv('GOOGLE_VERTEX_BASE_URL', '');
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'gemini-api-key',
        apiKey: 'bad\u0000key',
        httpOptions: { headers: {} },
      }),
    ).toThrow(/fail-closed/);
    // Explicit credentials + explicit key: the SDK silently
    // discards the key on Vertex and ignores the credentials off
    // Vertex; neither silent drop is acceptable.
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'vertex-ai',
        apiKey: 'explicit-key',
        httpOptions: { headers: {} },
        googleAuthOptions: { credentials: { client_email: 'a@b' } },
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'gemini-api-key',
        apiKey: 'explicit-key',
        httpOptions: { headers: {} },
        googleAuthOptions: { credentials: { client_email: 'a@b' } },
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'vertex-ai',
        httpOptions: { headers: {} },
        googleAuthOptions: 'not-an-object' as never,
      }),
    ).toThrow(/fail-closed/);
    expect(GoogleGenAI).not.toHaveBeenCalled();
  });
});

describe('createLegacyContentGenerator regressions (frente B, novo ciclo)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllEnvs());

  it('refuses every credential-selecting googleAuthOptions field next to a key', async () => {
    for (const googleAuthOptions of [
      { keyFile: '/path/to/key.json' },
      { keyFilename: '/path/to/key.json' },
      { authClient: {} },
      { apiKey: 'nested-key' },
      { clientOptions: { credentials: { client_email: 'a@b' } } },
      { clientOptions: { apiKey: 'nested-key' } },
    ]) {
      expect(() =>
        createLegacyGoogleContentGenerator({
          authKind: 'vertex-ai',
          apiKey: 'explicit-key',
          httpOptions: { headers: {} },
          googleAuthOptions,
        }),
      ).toThrow(/fail-closed/);
      expect(() =>
        createLegacyGoogleContentGenerator({
          authKind: 'gemini-api-key',
          apiKey: 'explicit-key',
          httpOptions: { headers: {} },
          googleAuthOptions,
        }),
      ).toThrow(/fail-closed/);
    }
    expect(GoogleGenAI).not.toHaveBeenCalled();
  });

  it('keyFile does not exempt Vertex from the env Gemini key conflict', async () => {
    // Only `credentials` makes the SDK discard an env key; with
    // keyFile the env Gemini key would win silently.
    vi.stubEnv('GEMINI_API_KEY', 'gemini-key');
    vi.stubEnv('GOOGLE_API_KEY', '');
    vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
    vi.stubEnv('GOOGLE_CLOUD_LOCATION', '');
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'vertex-ai',
        httpOptions: { headers: {} },
        googleAuthOptions: { keyFile: '/path/to/key.json' },
      }),
    ).toThrow(/fail-closed/);
    expect(GoogleGenAI).not.toHaveBeenCalled();
  });

  it('refuses unknown config/httpOptions keys instead of dropping them', async () => {
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'vertex-ai',
        httpOptions: { headers: {} },
        project: 'my-project',
      } as never),
    ).toThrow(/fail-closed/);
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'gemini-api-key',
        apiKey: 'key',
        httpOptions: { headers: {}, timeout: 1000 },
      } as never),
    ).toThrow(/fail-closed/);
    expect(() =>
      createLegacyGoogleContentGenerator(null as never),
    ).toThrow(/fail-closed/);
    expect(GoogleGenAI).not.toHaveBeenCalled();
  });

  it('refuses an empty apiVersion and copies googleAuthOptions', async () => {
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'gemini-api-key',
        apiKey: 'key',
        apiVersion: '',
        httpOptions: { headers: {} },
      }),
    ).toThrow(/fail-closed/);
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    const googleAuthOptions = { clientOptions: { apiEndpoint: 'x' } };
    await createLegacyGoogleContentGenerator({
      authKind: 'vertex-ai',
      httpOptions: { headers: {} },
      googleAuthOptions,
    });
    const passed = vi.mocked(GoogleGenAI).mock.calls[0]?.[0] as {
      googleAuthOptions?: unknown;
    };
    expect(passed.googleAuthOptions).toEqual(googleAuthOptions);
    expect(passed.googleAuthOptions).not.toBe(googleAuthOptions);
  });
});
