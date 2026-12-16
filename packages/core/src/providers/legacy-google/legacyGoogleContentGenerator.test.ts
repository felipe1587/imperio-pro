/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GoogleGenAI } from '@google/genai';
import { createLegacyGoogleContentGenerator } from './legacyGoogleContentGenerator.js';

vi.mock('@google/genai');

describe('createLegacyGoogleContentGenerator (legacy adapter)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fails closed for Gemini API-key path without an explicit key', () => {
    expect(() =>
      createLegacyGoogleContentGenerator({
        authKind: 'gemini-api-key',
        httpOptions: { headers: {} },
      }),
    ).toThrow(/fail-closed/);
    expect(GoogleGenAI).not.toHaveBeenCalled();
  });

  it('constructs the SDK exactly as the pre-Phase-1 inline code did', () => {
    const models = { generateContent: vi.fn() };
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models }) as never,
    );
    const gen = createLegacyGoogleContentGenerator({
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

  it('allows explicitly-selected gateway with empty key (gateway injects auth)', () => {
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    createLegacyGoogleContentGenerator({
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

  it('passes an explicit empty gateway key so the SDK cannot fall back to an env key', () => {
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    createLegacyGoogleContentGenerator({
      authKind: 'gateway',
      httpOptions: { headers: {}, baseUrl: 'https://gateway.example.com' },
    });
    expect(GoogleGenAI).toHaveBeenCalledWith(
      expect.objectContaining({ apiKey: '', vertexai: false }),
    );
  });

  it('refuses blank or whitespace-bearing Gemini keys', () => {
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

  it('refuses an unknown auth kind and contradictory cloud modes', () => {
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

  it('still accepts the historical vertexai spelling in the adapter', () => {
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    createLegacyGoogleContentGenerator({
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

  it('validates headers, base URL, key type and API version at the adapter boundary', () => {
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

  it('omits a blank base URL instead of passing an empty endpoint', () => {
    vi.mocked(GoogleGenAI).mockImplementation(
      () => ({ models: {} }) as never,
    );
    createLegacyGoogleContentGenerator({
      authKind: 'gateway',
      apiKey: '',
      httpOptions: { headers: {}, baseUrl: '   ' },
    });
    expect(GoogleGenAI).toHaveBeenCalledWith(
      expect.objectContaining({ httpOptions: { headers: {} } }),
    );
  });
});
