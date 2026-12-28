/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  ImperioContent,
  ImperioContentInput,
  ImperioPart,
  ImperioPartUnion,
  ImperioGenerateContentConfig,
  ImperioGenerateContentParameters,
  ImperioGenerateContentResponse,
  ImperioCountTokensParameters,
  ImperioCountTokensResponse,
  ImperioCandidate,
  ImperioUsageMetadata,
  ImperioToolDefinitionLike,
} from '../imperio/imperioTypes.js';
import { debugLogger } from '../../utils/debugLogger.js';
import type { Credits } from '../../code_assist/types.js';

export interface CAGenerateContentRequest {
  model: string;
  project?: string;
  user_prompt_id?: string;
  request: VertexGenerateContentRequest;
  enabled_credit_types?: string[];
}

interface VertexGenerateContentRequest {
  contents: ImperioContent[];
  systemInstruction?: ImperioContent;
  cachedContent?: string;
  tools?: ImperioToolDefinitionLike[];
  toolConfig?: ImperioGenerateContentConfig['toolConfig'];
  labels?: Record<string, string>;
  safetySettings?: ReadonlyArray<Record<string, unknown>>;
  generationConfig?: VertexGenerationConfig;
  session_id?: string;
}

interface VertexGenerationConfig {
  temperature?: number;
  topP?: number;
  topK?: number;
  candidateCount?: number;
  maxOutputTokens?: number;
  stopSequences?: string[];
  responseLogprobs?: boolean;
  logprobs?: number;
  presencePenalty?: number;
  frequencyPenalty?: number;
  seed?: number;
  responseMimeType?: string;
  responseJsonSchema?: unknown;
  responseSchema?: unknown;
  routingConfig?: Record<string, unknown>;
  modelSelectionConfig?: Record<string, unknown>;
  responseModalities?: string[];
  mediaResolution?: string;
  speechConfig?: Record<string, unknown>;
  audioTimestamp?: boolean;
  thinkingConfig?: ImperioGenerateContentConfig['thinkingConfig'];
}

export interface CaGenerateContentResponse {
  response?: VertexGenerateContentResponse;
  traceId?: string;
  consumedCredits?: Credits[];
  remainingCredits?: Credits[];
}

interface VertexGenerateContentResponse {
  candidates?: ImperioCandidate[];
  automaticFunctionCallingHistory?: ImperioContent[];
  promptFeedback?: Record<string, unknown>;
  usageMetadata?: ImperioUsageMetadata;
  modelVersion?: string;
}

export interface CaCountTokenRequest {
  request: VertexCountTokenRequest;
}

interface VertexCountTokenRequest {
  model: string;
  contents: ImperioContent[];
}

export interface CaCountTokenResponse {
  totalTokens?: number;
}

export function toCountTokenRequest(
  req: ImperioCountTokensParameters,
): CaCountTokenRequest {
  return {
    request: {
      model: 'models/' + req.model,
      contents: toContents(req.contents),
    },
  };
}

export function fromCountTokenResponse(
  res: CaCountTokenResponse,
): ImperioCountTokensResponse {
  if (res.totalTokens === undefined) {
    debugLogger.warn(
      'Warning: Code Assist API did not return totalTokens. Defaulting to 0.',
    );
  }
  return {
    totalTokens: res.totalTokens ?? 0,
  };
}

export function toGenerateContentRequest(
  req: ImperioGenerateContentParameters,
  userPromptId: string,
  project?: string,
  sessionId?: string,
  enabledCreditTypes?: string[],
): CAGenerateContentRequest {
  return {
    model: req.model,
    project,
    user_prompt_id: userPromptId,
    request: toVertexGenerateContentRequest(req, sessionId),
    enabled_credit_types: enabledCreditTypes,
  };
}

export function fromGenerateContentResponse(
  res: CaGenerateContentResponse,
): ImperioGenerateContentResponse {
  const inres = res.response;
  if (!inres) {
    return { responseId: res.traceId, candidates: [] };
  }
  return {
    responseId: res.traceId,
    candidates: inres.candidates ?? [],
    automaticFunctionCallingHistory: inres.automaticFunctionCallingHistory,
    promptFeedback: inres.promptFeedback,
    usageMetadata: inres.usageMetadata,
    modelVersion: inres.modelVersion,
  };
}

function toVertexGenerateContentRequest(
  req: ImperioGenerateContentParameters,
  sessionId?: string,
): VertexGenerateContentRequest {
  return {
    contents: toContents(req.contents),
    systemInstruction: maybeToContent(req.config?.systemInstruction),
    cachedContent: req.config?.cachedContent,
    tools: req.config?.tools?.map((tool) => ({
      ...tool,
      functionDeclarations: tool.functionDeclarations
        ? [...tool.functionDeclarations]
        : undefined,
    })),
    toolConfig: req.config?.toolConfig,
    labels: req.config?.labels,
    safetySettings: req.config?.safetySettings,
    generationConfig: toVertexGenerationConfig(req.config),
    session_id: sessionId,
  };
}

export function toContents(contents: ImperioContentInput): ImperioContent[] {
  if (Array.isArray(contents)) {
    return contents.map((content) => toContent(content));
  }
  return [toContent(contents)];
}

function maybeToContent(
  content?: ImperioGenerateContentConfig['systemInstruction'],
): ImperioContent | undefined {
  if (!content) {
    return undefined;
  }
  return toContent(content);
}

type ContentInput = string | ImperioContent | ImperioPart | ImperioPart[];

function isPart(content: ContentInput): content is ImperioPart {
  return (
    typeof content === 'object' &&
    content !== null &&
    !Array.isArray(content) &&
    !('parts' in content) &&
    !('role' in content)
  );
}

function toContent(content: ContentInput): ImperioContent {
  if (Array.isArray(content)) {
    return {
      role: 'user',
      parts: toParts(content),
    };
  }
  if (typeof content === 'string') {
    return {
      role: 'user',
      parts: [{ text: content }],
    };
  }
  if (!isPart(content)) {
    return {
      ...content,
      parts: content.parts
        ? toParts(
            content.parts.filter((part): part is ImperioPart => part != null),
          )
        : [],
    };
  }
  return {
    role: 'user',
    parts: [toPart(content)],
  };
}

export function toParts(parts: ImperioPartUnion[]): ImperioPart[] {
  return parts.map(toPart);
}

function toPart(part: ImperioPartUnion): ImperioPart {
  if (typeof part === 'string') {
    return { text: part };
  }

  // Code Assist CountToken expects API oneof fields. Thought-only fields
  // are folded into text while preserving any real API payload.
  if (part.thought) {
    const thoughtText = `[Thought: ${String(part.thought)}]`;
    const { thought: _thought, ...withoutThought } = part;
    const hasApiContent =
      'functionCall' in withoutThought ||
      'functionResponse' in withoutThought ||
      'inlineData' in withoutThought ||
      'fileData' in withoutThought;

    if (hasApiContent) {
      return withoutThought;
    }

    const existingText =
      typeof withoutThought.text === 'string' ? withoutThought.text : '';
    return {
      ...withoutThought,
      text: existingText ? `${existingText}\n${thoughtText}` : thoughtText,
    };
  }

  return part;
}

function toVertexGenerationConfig(
  config?: ImperioGenerateContentConfig,
): VertexGenerationConfig | undefined {
  if (!config) {
    return undefined;
  }
  return {
    temperature: config.temperature,
    topP: config.topP,
    topK: config.topK,
    candidateCount: config.candidateCount,
    maxOutputTokens: config.maxOutputTokens,
    stopSequences: config.stopSequences,
    responseLogprobs: config.responseLogprobs,
    logprobs: config.logprobs,
    presencePenalty: config.presencePenalty,
    frequencyPenalty: config.frequencyPenalty,
    seed: config.seed,
    responseMimeType: config.responseMimeType,
    responseSchema: config.responseSchema,
    responseJsonSchema: config.responseJsonSchema,
    routingConfig: config.routingConfig,
    modelSelectionConfig: config.modelSelectionConfig,
    responseModalities: config.responseModalities,
    mediaResolution: config.mediaResolution,
    speechConfig: config.speechConfig,
    audioTimestamp: config.audioTimestamp,
    thinkingConfig: config.thinkingConfig,
  };
}

export function fromGenerateContentResponseUsage(
  metadata?: ImperioUsageMetadata,
): ImperioUsageMetadata | undefined {
  if (!metadata) {
    return undefined;
  }
  const promptTokenCount = metadata.promptTokenCount;
  const candidatesTokenCount = metadata.candidatesTokenCount;
  const thoughtsTokenCount = metadata.thoughtsTokenCount;
  const toolUsePromptTokenCount = metadata.toolUsePromptTokenCount;
  const cachedContentTokenCount = metadata.cachedContentTokenCount;

  const hasComponentCounts =
    promptTokenCount !== undefined ||
    candidatesTokenCount !== undefined ||
    thoughtsTokenCount !== undefined ||
    toolUsePromptTokenCount !== undefined;
  const computedTotal = hasComponentCounts
    ? (promptTokenCount ?? 0) +
      (candidatesTokenCount ?? 0) +
      (toolUsePromptTokenCount ?? 0) +
      (thoughtsTokenCount ?? 0)
    : undefined;
  const totalTokenCount =
    computedTotal !== undefined
      ? Math.max(computedTotal, metadata.totalTokenCount ?? 0)
      : metadata.totalTokenCount;

  return {
    promptTokenCount,
    candidatesTokenCount,
    totalTokenCount,
    ...(thoughtsTokenCount !== undefined && { thoughtsTokenCount }),
    ...(toolUsePromptTokenCount !== undefined && { toolUsePromptTokenCount }),
    ...(cachedContentTokenCount !== undefined && { cachedContentTokenCount }),
  };
}
