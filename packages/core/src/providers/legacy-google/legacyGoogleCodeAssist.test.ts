/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createCodeAssistContentGenerator } from '../../code_assist/codeAssist.js';
import { createLegacyCodeAssistContentGenerator } from './legacyGoogleCodeAssist.js';
import type { Config } from '../../config/config.js';

vi.mock('../../code_assist/codeAssist.js', () => ({
  createCodeAssistContentGenerator: vi.fn(),
}));

const config = {} as unknown as Config;

describe('createLegacyCodeAssistContentGenerator (legacy adapter)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('delegates OAuth/ADC auth kinds unchanged', async () => {
    const generator = { generateContent: vi.fn() };
    vi.mocked(createCodeAssistContentGenerator).mockResolvedValue(
      generator as never,
    );
    await expect(
      createLegacyCodeAssistContentGenerator(
        { headers: { 'User-Agent': 'ua' } },
        'oauth-personal' as never,
        config,
        'session-1',
      ),
    ).resolves.toBe(generator);
    expect(createCodeAssistContentGenerator).toHaveBeenCalledWith(
      { headers: { 'User-Agent': 'ua' } },
      'oauth-personal',
      config,
      'session-1',
    );
  });

  it('refuses key-based, local, and unknown auth kinds (fail-closed)', async () => {
    for (const authType of [
      'gemini-api-key',
      'vertex-ai',
      'gateway',
      'imperio-local',
      undefined,
    ]) {
      await expect(
        createLegacyCodeAssistContentGenerator(
          { headers: {} },
          authType as never,
          config,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    expect(createCodeAssistContentGenerator).not.toHaveBeenCalled();
  });
});

describe('createLegacyCodeAssistContentGenerator regressions (frente B)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('refuses CR/LF headers and missing config/headers before delegating', async () => {
    await expect(
      createLegacyCodeAssistContentGenerator(
        { headers: { 'X-Test': 'ok\r\nInjected: yes' } },
        'oauth-personal' as never,
        config,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      createLegacyCodeAssistContentGenerator(
        { headers: {} },
        'oauth-personal' as never,
        undefined as never,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      createLegacyCodeAssistContentGenerator(
        {} as never,
        'oauth-personal' as never,
        config,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(createCodeAssistContentGenerator).not.toHaveBeenCalled();
  });
});

describe('createLegacyCodeAssistContentGenerator regressions (coração/legado)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('refuses a non-string session ID and array config/headers before delegating', async () => {
    await expect(
      createLegacyCodeAssistContentGenerator(
        { headers: {} },
        'oauth-personal' as never,
        config,
        42 as never,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      createLegacyCodeAssistContentGenerator(
        { headers: {} },
        'oauth-personal' as never,
        [] as never,
      ),
    ).rejects.toThrow(/fail-closed/);
    // Array headers used to become index headers via Object.entries.
    await expect(
      createLegacyCodeAssistContentGenerator(
        { headers: ['a'] as never },
        'oauth-personal' as never,
        config,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(createCodeAssistContentGenerator).not.toHaveBeenCalled();
  });
});

describe('createLegacyCodeAssistContentGenerator regressions (frente B, novo ciclo)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('refuses blank/control session IDs and unknown httpOptions keys', async () => {
    for (const sessionId of ['', '   ', 'sess\nion']) {
      await expect(
        createLegacyCodeAssistContentGenerator(
          { headers: {} },
          'oauth-personal' as never,
          config,
          sessionId,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    await expect(
      createLegacyCodeAssistContentGenerator(
        { headers: {}, baseUrl: 'https://example.com' } as never,
        'oauth-personal' as never,
        config,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(createCodeAssistContentGenerator).not.toHaveBeenCalled();
  });
});
