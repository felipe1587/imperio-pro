/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  ImperioImperioGenerateContentParameters,
  ImperioImperioGenerateContentResponse,
  ImperioImperioCountTokensParameters,
  ImperioImperioCountTokensResponse,
  ImperioImperioEmbedContentParameters,
  ImperioImperioEmbedContentResponse,
  ImperioImperioUserTierId,
  ImperioPaidTier,
} from '../providers/imperio/imperioTypes.js';
import { promises } from 'node:fs';
import type { ContentGenerator } from './contentGenerator.js';
import { safeJsonStringify } from '../utils/safeJsonStringify.js';
import type { LlmRole } from '../telemetry/types.js';

export type FakeResponse =
  | {
      method: 'generateContent';
      response: ImperioGenerateContentResponse;
    }
  | {
      method: 'generateContentStream';
      response: ImperioGenerateContentResponse[];
    }
  | {
      method: 'countTokens';
      response: ImperioCountTokensResponse;
    }
  | {
      method: 'embedContent';
      response: ImperioEmbedContentResponse;
    };

/**
 * Options for the FakeContentGenerator.
 */
export interface FakeContentGeneratorOptions {
  /**
   * If true, the generator will find the first available response that matches
   * the requested method, rather than strictly following the input order.
   * Useful for non-deterministic background tasks.
   */
  nonStrict?: boolean;
}

// A ContentGenerator that responds with canned responses.
//
// Typically these would come from a file, provided by the `--fake-responses`
// CLI argument.
export class FakeContentGenerator implements ContentGenerator {
  private callCounter = 0;
  userTier?: ImperioUserTierId;
  userTierName?: string;
  paidTier?: ImperioPaidTier;

  private readonly responses: FakeResponse[];

  constructor(
    responses: FakeResponse[],
    private readonly options: FakeContentGeneratorOptions = {},
  ) {
    this.responses = structuredClone(responses);
  }

  static async fromFile(
    filePath: string,
    options: FakeContentGeneratorOptions = {},
  ): Promise<FakeContentGenerator> {
    const fileContent = await promises.readFile(filePath, 'utf-8');
    const responses = fileContent
      .split('\n')
      .filter((line) => line.trim() !== '')
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      .map((line) => JSON.parse(line) as FakeResponse);
    return new FakeContentGenerator(responses, options);
  }

  private getNextResponse<
    M extends FakeResponse['method'],
    R = Extract<FakeResponse, { method: M }>['response'],
  >(method: M, request: unknown): R {
    if (this.options.nonStrict) {
      const index = this.responses.findIndex((r) => r.method === method);
      if (index === -1) {
        throw new Error(
          `No more mock responses for ${method}, got request:\n` +
            safeJsonStringify(request),
        );
      }
      const response = this.responses.splice(index, 1)[0];
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      return response.response as R;
    }

    const response = this.responses[this.callCounter++];
    if (!response) {
      throw new Error(
        `No more mock responses for ${method}, got request:\n` +
          safeJsonStringify(request),
      );
    }
    if (response.method !== method) {
      throw new Error(
        `Unexpected response type, next response was for ${response.method} but expected ${method}`,
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    return response.response as R;
  }

  async generateContent(
    request: ImperioGenerateContentParameters,
    _userPromptId: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    role: LlmRole,
  ): Promise<ImperioGenerateContentResponse> {
    const response = this.getNextResponse('generateContent', request);
    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw new Error('Malformed fake generateContent response');
    }
    return response;
  }

  async generateContentStream(
    request: ImperioGenerateContentParameters,
    _userPromptId: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    role: LlmRole,
  ): Promise<AsyncGenerator<ImperioGenerateContentResponse>> {
    const responses = this.getNextResponse('generateContentStream', request);
    async function* stream() {
      for (const response of responses) {
        if (!response || typeof response !== 'object' || Array.isArray(response)) {
          throw new Error('Malformed fake generateContentStream response');
        }
        yield response;
      }
    }
    return stream();
  }

  async countTokens(
    request: ImperioCountTokensParameters,
  ): Promise<ImperioCountTokensResponse> {
    return this.getNextResponse('countTokens', request);
  }

  async embedContent(
    request: ImperioEmbedContentParameters,
  ): Promise<ImperioEmbedContentResponse> {
    const response = this.getNextResponse('embedContent', request);
    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw new Error('Malformed fake embedContent response');
    }
    return response;
  }
}
