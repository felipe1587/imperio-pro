/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  CountTokensParameters,
  CountTokensResponse,
  EmbedContentParameters,
  EmbedContentResponse,
  GenerateContentParameters,
  GenerateContentResponse,
} from '@google/genai';
import type { ContentGenerator } from './contentGenerator.js';
import type { LlmRole } from '../telemetry/llmRole.js';
import { OpenAIProvider } from './openaiProvider.js';
import type {
  CanonicalGenerationRequest,
  CanonicalMessage,
  CanonicalToolDefinition,
  CanonicalContentPart,
  CanonicalStreamEvent,
} from './providerTypes.js';

type LooseRecord = Record<string, unknown>;

function record(value: unknown): LooseRecord {
  return value && typeof value === 'object' ? value as LooseRecord : {};
}

function toCanonicalRequest(request: GenerateContentParameters, defaultModel?: string): CanonicalGenerationRequest {
  const raw = record(request);
  const config = record(raw['config']);
  const requestedModel = typeof raw['model'] === 'string' ? raw['model'] : '';
  const model = !requestedModel || requestedModel === 'auto' || requestedModel.startsWith('gemini-')
    ? (defaultModel || process.env['OPENAI_MODEL'] || 'gpt-4.1')
    : requestedModel;

  const contents = Array.isArray(raw['contents']) ? raw['contents'] : raw['contents'] == null ? [] : [raw['contents']];
  const messages: CanonicalMessage[] = [];
  const toolCallIdsByName = new Map<string, string>();
  const systemInstruction = config['systemInstruction'];
  if (systemInstruction != null) {
    const systemText = typeof systemInstruction === 'string'
      ? systemInstruction
      : Array.isArray(record(systemInstruction)['parts'])
        ? (record(systemInstruction)['parts'] as unknown[]).map((part) => String(record(part)['text'] ?? '')).join('')
        : '';
    if (systemText) messages.push({ role: 'system', content: [{ type: 'text', text: systemText }] });
  }

  for (const item of contents) {
    const entry = record(item);
    const role = entry['role'] === 'model' || entry['role'] === 'assistant' ? 'assistant' : 'user';
    const rawParts = Array.isArray(entry['parts']) ? entry['parts'] : typeof item === 'string' ? [{ text: item }] : [];
    const parts: CanonicalContentPart[] = [];
    const toolCalls: NonNullable<CanonicalMessage['toolCalls']> = [];
    const functionResults: Array<{ name: string; response: unknown }> = [];
    for (const rawPart of rawParts) {
      const part = record(rawPart);
      const functionResponse = record(part['functionResponse'] ?? part['function_response']);
      if (typeof functionResponse['name'] === 'string') {
        functionResults.push({ name: functionResponse['name'], response: functionResponse['response'] ?? {} });
        continue;
      }
      if (typeof part['text'] === 'string') parts.push({ type: 'text', text: part['text'] });
      const inline = record(part['inlineData'] ?? part['inline_data']);
      if (typeof inline['data'] === 'string' && typeof inline['mimeType'] === 'string') {
        if (String(inline['mimeType']).startsWith('image/')) {
          parts.push({ type: 'image', source: `data:${inline['mimeType']};base64,${inline['data']}` });
        } else {
          throw new Error('OpenAI runtime file conversion currently supports image inline data only.');
        }
      }
      const functionCall = record(part['functionCall'] ?? part['function_call']);
      if (typeof functionCall['name'] === 'string') {
        const callId = typeof functionCall['id'] === 'string' ? functionCall['id'] : `call_${messages.length}_${toolCalls.length}`;
        toolCalls.push({
          id: callId,
          name: functionCall['name'],
          argumentsJson: typeof functionCall['args'] === 'string' ? functionCall['args'] : JSON.stringify(functionCall['args'] ?? {}),
        });
        toolCallIdsByName.set(functionCall['name'], callId);
      }
    }
    if (functionResults.length) {
      for (const result of functionResults) {
        const toolCallId = toolCallIdsByName.get(result.name);
        if (!toolCallId) {
          throw new Error(`OpenAI history contains a function response without a preceding call: ${result.name}`);
        }
        messages.push({
          role: 'tool',
          content: [],
          toolResult: { toolCallId, content: JSON.stringify(result.response) },
        });
      }
      continue;
    }
    const message: CanonicalMessage = { role, content: parts };
    if (toolCalls.length) message.toolCalls = toolCalls;
    messages.push(message);
  }

  const tools: CanonicalToolDefinition[] = [];
  const rawTools = Array.isArray(config['tools']) ? config['tools'] : [];
  for (const rawTool of rawTools) {
    const declarations = record(rawTool)['functionDeclarations'];
    if (!Array.isArray(declarations)) continue;
    for (const declaration of declarations) {
      const tool = record(declaration);
      if (typeof tool['name'] !== 'string') continue;
      tools.push({
        name: tool['name'],
        ...(typeof tool['description'] === 'string' ? { description: tool['description'] } : {}),
        parameters: record(tool['parameters']),
      });
    }
  }

  return {
    model,
    messages,
    ...(tools.length ? { tools } : {}),
    ...(typeof config['temperature'] === 'number' ? { temperature: config['temperature'] } : {}),
    ...(typeof config['topP'] === 'number' ? { topP: config['topP'] } : {}),
    ...(typeof config['maxOutputTokens'] === 'number' ? { maxOutputTokens: config['maxOutputTokens'] } : {}),
    ...(Array.isArray(config['stopSequences']) ? { stopSequences: config['stopSequences'].filter((x): x is string => typeof x === 'string') } : {}),
  };
}

function responseFromText(
  model: string,
  text: string,
  finishReason: string,
  usage?: { inputTokens?: number; outputTokens?: number; totalTokens?: number },
  toolCalls: Array<{ id: string; name: string; argumentsJson: string }> = [],
  refusal?: string,
): GenerateContentResponse {
  const parts: LooseRecord[] = [];
  if (text) parts.push({ text });
  if (refusal) parts.push({ text: refusal });
  for (const call of toolCalls) {
    let args: unknown = {};
    try {
      args = JSON.parse(call.argumentsJson || '{}') as unknown;
    } catch {
      // Preserve malformed provider arguments as a string so downstream validation can reject them.
      args = call.argumentsJson;
    }
    parts.push({ functionCall: { id: call.id, name: call.name, args } });
  }
  const result: LooseRecord = {
    candidates: [{
      content: { role: 'model', parts },
      ...(finishReason === 'unknown' ? {} : {
        finishReason: finishReason === 'length' ? 'MAX_TOKENS' : finishReason === 'content_filter' ? 'SAFETY' : 'STOP',
      }),
      index: 0,
    }],
    modelVersion: model,
  };
  if (usage) result['usageMetadata'] = {
    promptTokenCount: usage.inputTokens,
    candidatesTokenCount: usage.outputTokens,
    totalTokenCount: usage.totalTokens,
  };
  return result as GenerateContentResponse;
}

export class OpenAIContentGenerator implements ContentGenerator {
  constructor(
    private readonly provider: OpenAIProvider,
    private readonly defaultModel?: string,
    private readonly embeddingModel?: string,
  ) {}

  async generateContent(request: GenerateContentParameters, _userPromptId: string, _role: LlmRole): Promise<GenerateContentResponse> {
    const result = await this.provider.generate(toCanonicalRequest(request, this.defaultModel));
    const text = result.message.content.filter((part) => part.type === 'text').map((part) => part.text).join('');
    return responseFromText(
      result.model,
      text,
      result.finishReason,
      result.usage,
      result.message.toolCalls,
      result.message.refusal,
    );
  }

  async generateContentStream(request: GenerateContentParameters, _userPromptId: string, _role: LlmRole): Promise<AsyncGenerator<GenerateContentResponse>> {
    const canonical = toCanonicalRequest(request, this.defaultModel);
    const stream = this.provider.stream(canonical);
    return (async function* () {
      let text = '';
      let finishReason = 'unknown';
      let latestUsage: { inputTokens?: number; outputTokens?: number; totalTokens?: number } | undefined;
      const toolCalls = new Map<number, { id: string; name: string; argumentsJson: string }>();
      for await (const event of stream) {
        const item = event as CanonicalStreamEvent;
        if (item.type === 'text_delta') {
          text += item.text;
          yield responseFromText(canonical.model, item.text, 'unknown');
        } else if (item.type === 'completed') {
          finishReason = item.finishReason;
        } else if (item.type === 'usage') {
          latestUsage = item.usage;
        } else if (item.type === 'tool_call_start') {
          toolCalls.set(item.index, { id: item.id, name: item.name, argumentsJson: '' });
        } else if (item.type === 'tool_call_delta') {
          const call = toolCalls.get(item.index);
          if (call) call.argumentsJson += item.argumentsDelta;
        } else if (item.type === 'tool_call_complete') {
          toolCalls.set(item.index, { id: item.call.id, name: item.call.name, argumentsJson: item.call.argumentsJson });
        }
      }
      if (toolCalls.size) {
        const parts = [...toolCalls.values()].map((call) => ({
          functionCall: { id: call.id, name: call.name, args: (() => { try { return JSON.parse(call.argumentsJson || '{}') as unknown; } catch { return {}; } })() },
        }));
        yield ({
          candidates: [{ content: { role: 'model', parts }, finishReason: 'STOP', index: 0 }],
          modelVersion: canonical.model,
        }) as GenerateContentResponse;
      }
      // Always emit a terminal response so the Gemini-shaped stream consumer
      // receives the provider's final finish reason and usage metadata.
      yield responseFromText(canonical.model, '', finishReason, latestUsage);
    })();
  }

  async countTokens(request: CountTokensParameters): Promise<CountTokensResponse> {
    const raw = record(request);
    const content = JSON.stringify(raw['contents'] ?? '');
    return { totalTokens: Math.ceil(content.length / 4) } as CountTokensResponse;
  }

  async embedContent(request: EmbedContentParameters): Promise<EmbedContentResponse> {
    if (!this.provider.getCapabilities('').embeddings) {
      throw new Error('The configured inference engine does not advertise embedding support; set IMPERIO_PRO_ENGINE_EMBEDDINGS=true only when its /embeddings endpoint is available.');
    }
    const raw = record(request);
    const rawContents = raw['contents'];
    const items = Array.isArray(rawContents) ? rawContents : [rawContents];
    const texts = items.map((item) => {
      if (typeof item === 'string') return item;
      const entry = record(item);
      const parts = Array.isArray(entry['parts']) ? entry['parts'] : [];
      return parts.map((part) => String(record(part)['text'] ?? '')).join('');
    });
    if (texts.some((text) => !text.trim())) {
      throw new Error('OpenAI embeddings require non-empty text inputs.');
    }
    const requestedModel = typeof raw['model'] === 'string' && raw['model'] && !raw['model'].startsWith('gemini-')
      ? raw['model']
      : undefined;
    const isImperioEngine = this.provider.id === 'imperio-engine';
    const model = requestedModel || this.embeddingModel || (
      isImperioEngine
        ? ''
        : process.env['OPENAI_EMBEDDING_MODEL'] || 'text-embedding-3-small'
    );
    if (!model) {
      throw new Error('Set IMPERIO_PRO_ENGINE_EMBEDDING_MODEL to a model supported by the engine embeddings endpoint.');
    }
    const vectors = await this.provider.embed(texts, model);
    return {
      embeddings: vectors.map((values) => ({ values })),
    } as EmbedContentResponse;
  }
}
