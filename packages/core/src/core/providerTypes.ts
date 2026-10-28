/**
 * Provider-neutral contracts for the Imperio Pro model runtime.
 *
 * Provider SDK types must not be imported into this module. Adapters are
 * responsible for translating these contracts to and from provider protocols.
 * This module is the first migration seam; existing Gemini-specific consumers
 * are migrated incrementally in subsequent changes.
 */

export type ModelProviderId = 'openai';

export type CanonicalRole = 'system' | 'developer' | 'user' | 'assistant' | 'tool';

export interface CanonicalTextPart {
  type: 'text';
  text: string;
}

export interface CanonicalImagePart {
  type: 'image';
  /** URL or data URL supported by the selected provider adapter. */
  source: string;
  detail?: 'auto' | 'low' | 'high';
}

export interface CanonicalFilePart {
  type: 'file';
  name?: string;
  mimeType: string;
  /** Opaque content is interpreted by the provider adapter. */
  data: string;
}

export type CanonicalContentPart =
  | CanonicalTextPart
  | CanonicalImagePart
  | CanonicalFilePart;

export interface CanonicalToolCall {
  id: string;
  name: string;
  /** JSON arguments are kept as text to preserve malformed-provider output for validation. */
  argumentsJson: string;
}

export interface CanonicalToolResult {
  toolCallId: string;
  content: string;
  isError?: boolean;
}

export interface CanonicalMessage {
  role: CanonicalRole;
  content: CanonicalContentPart[];
  toolCalls?: CanonicalToolCall[];
  toolResult?: CanonicalToolResult;
  /** Optional provider-neutral refusal marker. */
  refusal?: string;
}

export interface CanonicalToolDefinition {
  name: string;
  description?: string;
  parameters: Record<string, unknown>;
}

export interface CanonicalGenerationRequest {
  model: string;
  messages: CanonicalMessage[];
  tools?: CanonicalToolDefinition[];
  temperature?: number;
  topP?: number;
  maxOutputTokens?: number;
  stopSequences?: string[];
  metadata?: Record<string, string>;
}

export type CanonicalFinishReason =
  | 'stop'
  | 'length'
  | 'tool_calls'
  | 'content_filter'
  | 'cancelled'
  | 'unknown';

export interface CanonicalUsage {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
}

export interface CanonicalGenerationResponse {
  id?: string;
  model: string;
  message: CanonicalMessage;
  finishReason: CanonicalFinishReason;
  usage?: CanonicalUsage;
}

export type CanonicalStreamEvent =
  | { type: 'text_delta'; text: string }
  | { type: 'tool_call_start'; index: number; id: string; name: string }
  | { type: 'tool_call_delta'; index: number; argumentsDelta: string }
  | { type: 'tool_call_complete'; index: number; call: CanonicalToolCall }
  | { type: 'usage'; usage: CanonicalUsage }
  | { type: 'completed'; finishReason: CanonicalFinishReason }
  | { type: 'refusal'; text: string };

export interface ProviderCapabilities {
  streaming: boolean;
  toolCalling: boolean;
  parallelToolCalls: boolean;
  imageInput: boolean;
  fileInput: boolean;
  tokenCounting: boolean;
  embeddings: boolean;
}

export interface ModelProvider {
  readonly id: ModelProviderId;
  getCapabilities(model: string): ProviderCapabilities;
  generate(request: CanonicalGenerationRequest, signal?: AbortSignal): Promise<CanonicalGenerationResponse>;
  stream(
    request: CanonicalGenerationRequest,
    signal?: AbortSignal,
  ): AsyncGenerator<CanonicalStreamEvent>;
}
