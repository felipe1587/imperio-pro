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
