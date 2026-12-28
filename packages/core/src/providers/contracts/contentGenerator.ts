/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 *
 * @license
 */

/**
 * Provider-neutral content generation contract.
 *
 * This module is the dependency boundary shared by the Imperio provider,
 * the legacy Google adapter, and core orchestration. It must never import
 * provider SDKs, provider implementations, credentials, or transport code.
 * SDK-specific request/response conversion belongs in the owning adapter.
 */
import type { LlmRole } from '../../telemetry/llmRole.js';
import type {
  ImperioCountTokensParameters,
  ImperioCountTokensResponse,
  ImperioEmbedContentParameters,
  ImperioEmbedContentResponse,
  ImperioGenerateContentParameters,
  ImperioGenerateContentResponse,
  ImperioPaidTier,
  ImperioUserTierId,
} from '../imperio/imperioTypes.js';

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
