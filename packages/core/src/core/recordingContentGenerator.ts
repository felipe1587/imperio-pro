/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  ImperioImperioCountTokensResponse,
  ImperioImperioGenerateContentParameters,
  ImperioImperioGenerateContentResponse,
  ImperioImperioCountTokensParameters,
  ImperioImperioEmbedContentResponse,
  ImperioImperioEmbedContentParameters,
  ImperioImperioUserTierId,
} from '../providers/imperio/imperioTypes.js';
import { appendFileSync } from 'node:fs';
import type { ContentGenerator } from './contentGenerator.js';
import type { FakeResponse } from './fakeContentGenerator.js';
import { safeJsonStringify } from '../utils/safeJsonStringify.js';
import type { LlmRole } from '../telemetry/types.js';

// A ContentGenerator that wraps another content generator and records all the
// responses, with the ability to write them out to a file. These files are
// intended to be consumed later on by a FakeContentGenerator, given the
// `--fake-responses` CLI argument.
//
// Note that only the "interesting" bits of the responses are actually kept.
export class RecordingContentGenerator implements ContentGenerator {
  constructor(
    private readonly realGenerator: ContentGenerator,
    private readonly filePath: string,
  ) {}

  get userTier(): ImperioUserTierId | undefined {
    return this.realGenerator.userTier;
  }

  get userTierName(): string | undefined {
    return this.realGenerator.userTierName;
  }

  async generateContent(
    request: ImperioGenerateContentParameters,
    userPromptId: string,
    role: LlmRole,
  ): Promise<ImperioGenerateContentResponse> {
    const response = await this.realGenerator.generateContent(
      request,
      userPromptId,
      role,
    );
    const recordedResponse: FakeResponse = {
      method: 'generateContent',
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      response: {
        candidates: response.candidates,
        usageMetadata: response.usageMetadata,
      } as ImperioGenerateContentResponse,
    };
    appendFileSync(this.filePath, `${safeJsonStringify(recordedResponse)}\n`);
    return response;
  }

  async generateContentStream(
    request: ImperioGenerateContentParameters,
    userPromptId: string,
    role: LlmRole,
  ): Promise<AsyncGenerator<ImperioGenerateContentResponse>> {
    const recordedResponse: FakeResponse = {
      method: 'generateContentStream',
      response: [],
    };

    const realResponses = await this.realGenerator.generateContentStream(
      request,
      userPromptId,
      role,
    );

    async function* stream(filePath: string) {
      for await (const response of realResponses) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        (recordedResponse.response as ImperioGenerateContentResponse[]).push({
          candidates: response.candidates,
          usageMetadata: response.usageMetadata,
        } as ImperioGenerateContentResponse);
        yield response;
      }
      appendFileSync(filePath, `${safeJsonStringify(recordedResponse)}\n`);
    }

    return Promise.resolve(stream(this.filePath));
  }

  async countTokens(
    request: ImperioCountTokensParameters,
  ): Promise<ImperioCountTokensResponse> {
    const response = await this.realGenerator.countTokens(request);
    const recordedResponse: FakeResponse = {
      method: 'countTokens',
      response: {
        totalTokens: response.totalTokens,
        cachedContentTokenCount: response.cachedContentTokenCount,
      },
    };
    appendFileSync(this.filePath, `${safeJsonStringify(recordedResponse)}\n`);
    return response;
  }

  async embedContent(
    request: ImperioEmbedContentParameters,
  ): Promise<ImperioEmbedContentResponse> {
    const response = await this.realGenerator.embedContent(request);

    const recordedResponse: FakeResponse = {
      method: 'embedContent',
      response: {
        embeddings: response.embeddings,
        metadata: response.metadata,
      },
    };
    appendFileSync(this.filePath, `${safeJsonStringify(recordedResponse)}\n`);
    return response;
  }
}
