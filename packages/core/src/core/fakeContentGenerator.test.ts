/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  FakeContentGenerator,
  type FakeResponse,
} from './fakeContentGenerator.js';
import { promises } from 'node:fs';
import type {
  ImperioImperioGenerateContentResponse,
  ImperioImperioCountTokensResponse,
  ImperioImperioEmbedContentResponse,
  ImperioImperioGenerateContentParameters,
  ImperioImperioCountTokensParameters,
  ImperioImperioEmbedContentParameters,
} from '../providers/imperio/imperioTypes.js';
import { LlmRole } from '../telemetry/types.js';

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>();
  return {
    ...actual,
    promises: {
      ...actual.promises,
      readFile: vi.fn(),
    },
  };
});

const mockReadFile = vi.mocked(promises.readFile);

describe('FakeContentGenerator', () => {
  const fakeImperioGenerateContentResponse: FakeResponse = {
    method: 'generateContent',
    response: {
      candidates: [
        { content: { parts: [{ text: 'response1' }], role: 'model' } },
      ],
    } as ImperioGenerateContentResponse,
  };

  const fakeGenerateContentStreamResponse: FakeResponse = {
    method: 'generateContentStream',
    response: [
      {
        candidates: [
          { content: { parts: [{ text: 'chunk1' }], role: 'model' } },
        ],
      },
      {
        candidates: [
          { content: { parts: [{ text: 'chunk2' }], role: 'model' } },
        ],
      },
    ] as ImperioGenerateContentResponse[],
  };

  const fakeImperioCountTokensResponse: FakeResponse = {
    method: 'countTokens',
    response: { totalTokens: 10 } as ImperioCountTokensResponse,
  };

  const fakeImperioEmbedContentResponse: FakeResponse = {
    method: 'embedContent',
    response: {
      embeddings: [{ values: [1, 2, 3] }],
    } as ImperioEmbedContentResponse,
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('should return responses for generateContent', async () => {
    const generator = new FakeContentGenerator([fakeImperioGenerateContentResponse]);
    const response = await generator.generateContent(
      {} as ImperioGenerateContentParameters,
      'id',
      LlmRole.MAIN,
    );
    expect(response).toEqual(fakeImperioGenerateContentResponse.response);
  });

  it('should return responses for generateContentStream', async () => {
    const generator = new FakeContentGenerator([
      fakeGenerateContentStreamResponse,
    ]);
    const stream = await generator.generateContentStream(
      {} as ImperioGenerateContentParameters,
      'id',
      LlmRole.MAIN,
    );
    const responses = [];
    for await (const response of stream) {
      responses.push(response);
    }
    expect(responses).toEqual(fakeGenerateContentStreamResponse.response);
  });

  it('should return responses for countTokens', async () => {
    const generator = new FakeContentGenerator([fakeImperioCountTokensResponse]);
    const response = await generator.countTokens({} as ImperioCountTokensParameters);
    expect(response).toEqual(fakeImperioCountTokensResponse.response);
  });

  it('should return responses for embedContent', async () => {
    const generator = new FakeContentGenerator([fakeImperioEmbedContentResponse]);
    const response = await generator.embedContent({} as ImperioEmbedContentParameters);
    expect(response).toEqual(fakeImperioEmbedContentResponse.response);
  });

  it('should handle a mixture of calls', async () => {
    const fakeResponses = [
      fakeImperioGenerateContentResponse,
      fakeGenerateContentStreamResponse,
      fakeImperioCountTokensResponse,
      fakeImperioEmbedContentResponse,
    ];
    const generator = new FakeContentGenerator(fakeResponses);
    for (const fakeResponse of fakeResponses) {
      const response = await generator[fakeResponse.method](
        {} as never,
        '',
        LlmRole.MAIN,
      );
      if (fakeResponse.method === 'generateContentStream') {
        const responses = [];
        for await (const item of response as AsyncGenerator<ImperioGenerateContentResponse>) {
          responses.push(item);
        }
        expect(responses).toEqual(fakeResponse.response);
      } else {
        expect(response).toEqual(fakeResponse.response);
      }
    }
  });

  it('should throw error when no more responses', async () => {
    const generator = new FakeContentGenerator([fakeImperioGenerateContentResponse]);
    await generator.generateContent(
      {} as ImperioGenerateContentParameters,
      'id',
      LlmRole.MAIN,
    );
    await expect(
      generator.embedContent({} as ImperioEmbedContentParameters),
    ).rejects.toThrowError('No more mock responses for embedContent');
    await expect(
      generator.countTokens({} as ImperioCountTokensParameters),
    ).rejects.toThrowError('No more mock responses for countTokens');
    await expect(
      generator.generateContentStream(
        {} as ImperioGenerateContentParameters,
        'id',
        LlmRole.MAIN,
      ),
    ).rejects.toThrow('No more mock responses for generateContentStream');
    await expect(
      generator.generateContent(
        {} as ImperioGenerateContentParameters,
        'id',
        LlmRole.MAIN,
      ),
    ).rejects.toThrowError('No more mock responses for generateContent');
  });

  describe('fromFile', () => {
    it('should create a generator from a file', async () => {
      const fileContent = JSON.stringify(fakeImperioGenerateContentResponse) + '\n';
      mockReadFile.mockResolvedValue(fileContent);

      const generator = await FakeContentGenerator.fromFile('fake-path.json');
      const response = await generator.generateContent(
        {} as ImperioGenerateContentParameters,
        'id',
        LlmRole.MAIN,
      );
      expect(response).toEqual(fakeImperioGenerateContentResponse.response);
    });
  });
});
