/**
 * OpenAI Chat Completions adapter for the provider-neutral model contracts.
 *
 * Uses the platform fetch implementation so the provider boundary does not
 * require a vendor SDK in the core package. File parts are intentionally
 * rejected until a provider-neutral file-upload lifecycle is implemented.
 */

import type {
  CanonicalFinishReason,
  CanonicalGenerationRequest,
  CanonicalGenerationResponse,
  CanonicalMessage,
  CanonicalStreamEvent,
  CanonicalToolCall,
  CanonicalUsage,
  ModelProvider,
  ProviderCapabilities,
} from './providerTypes.js';

type OpenAIMessage = Record<string, unknown>;

type OpenAIResponse = {
  id?: string;
  model?: string;
  choices?: Array<{
    finish_reason?: string | null;
    message?: {
      role?: string;
      content?: string | null;
      refusal?: string | null;
      tool_calls?: Array<{
        id?: string;
        type?: string;
        function?: { name?: string; arguments?: string };
      }>;
    };
  }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  error?: { message?: string; type?: string; code?: string };
};

type OpenAIEmbeddingResponse = {
  data?: Array<{ embedding?: number[]; index?: number }>;
  error?: { message?: string };
};

type OpenAIStreamChunk = {
  id?: string;
  model?: string;
  choices?: Array<{
    finish_reason?: string | null;
    delta?: {
      content?: string | null;
      refusal?: string | null;
      tool_calls?: Array<{
        index?: number;
        id?: string;
        type?: string;
        function?: { name?: string; arguments?: string };
      }>;
    };
  }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
};

export interface OpenAIProviderOptions {
  apiKey?: string;
  providerId?: string;
  embeddings?: boolean;
  baseUrl?: string;
  organization?: string;
  project?: string;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
}

function mapFinishReason(reason: string | null | undefined): CanonicalFinishReason {
  switch (reason) {
    case 'stop':
      return 'stop';
    case 'length':
      return 'length';
    case 'tool_calls':
    case 'function_call':
      return 'tool_calls';
    case 'content_filter':
      return 'content_filter';
    default:
      return 'unknown';
  }
}

function mapUsage(usage: OpenAIResponse['usage']): CanonicalUsage | undefined {
  if (!usage) return undefined;
  return {
    inputTokens: usage.prompt_tokens,
    outputTokens: usage.completion_tokens,
    totalTokens: usage.total_tokens,
  };
}

function toOpenAIMessages(messages: CanonicalMessage[]): OpenAIMessage[] {
  const output: OpenAIMessage[] = [];

  for (const message of messages) {
    if (message.role === 'tool' && !message.toolResult) {
      throw new Error('Canonical tool messages must include a tool result and tool-call id.');
    }
    if (message.toolResult) {
      output.push({
        role: 'tool',
        tool_call_id: message.toolResult.toolCallId,
        content: message.toolResult.content,
      });
      continue;
    }

    const content: Array<Record<string, unknown>> = [];
    for (const part of message.content) {
      if (part.type === 'text') {
        content.push({ type: 'text', text: part.text });
      } else if (part.type === 'image') {
        content.push({
          type: 'image_url',
          image_url: { url: part.source, detail: part.detail ?? 'auto' },
        });
      } else {
        throw new Error(
          'OpenAI provider does not yet support canonical file parts; provide text or an image URL/data URL.',
        );
      }
    }

    const role = message.role === 'assistant' ? 'assistant' : message.role;
    const hasImages = content.some((part) => part['type'] === 'image_url');
    const textOnly = content.every((part) => part['type'] === 'text');
    const body =
      content.length === 0
        ? ''
        : hasImages
          ? content
          : textOnly
            ? content.map((part) => String(part['text'] ?? '')).join('')
            : content;

    const item: OpenAIMessage = { role, content: body };
    if (message.refusal) item['refusal'] = message.refusal;
    if (message.toolCalls?.length) {
      item['tool_calls'] = message.toolCalls.map((call) => ({
        id: call.id,
        type: 'function',
        function: { name: call.name, arguments: call.argumentsJson },
      }));
    }
    output.push(item);
  }

  return output;
}

function toRequestBody(request: CanonicalGenerationRequest, stream: boolean) {
  const body: Record<string, unknown> = {
    model: request.model,
    messages: toOpenAIMessages(request.messages),
    stream,
  };
  if (request.temperature !== undefined) body['temperature'] = request.temperature;
  if (request.topP !== undefined) body['top_p'] = request.topP;
  if (request.maxOutputTokens !== undefined) body['max_completion_tokens'] = request.maxOutputTokens;
  if (request.stopSequences?.length) body['stop'] = request.stopSequences;
  if (request.tools?.length) {
    body['tools'] = request.tools.map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        ...(tool.description ? { description: tool.description } : {}),
        parameters: tool.parameters,
      },
    }));
    body['tool_choice'] = 'auto';
  }
  if (stream) body['stream_options'] = { include_usage: true };
  return body;
}

function parseToolCalls(
  calls: NonNullable<NonNullable<OpenAIResponse['choices']>[number]['message']>['tool_calls'],
): CanonicalToolCall[] {
  return (calls ?? []).map((call) => {
    const name = call.function?.name;
    if (!call.id || !name) {
      throw new Error('Inference provider returned a tool call without an id or function name.');
    }
    return {
      id: call.id,
      name,
      argumentsJson: call.function?.arguments ?? '{}',
    };
  });
}

export class OpenAIProvider implements ModelProvider {
  readonly id: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: OpenAIProviderOptions) {
    if (!options.apiKey?.trim() && !options.baseUrl) {
      throw new Error('An API key is required when no compatible engine URL is configured.');
    }
    this.id = options.providerId ?? 'openai';
    this.baseUrl = (options.baseUrl ?? 'https://api.openai.com/v1').replace(/\/+$/, '');
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  getCapabilities(_model: string): ProviderCapabilities {
    return {
      streaming: true,
      toolCalling: true,
      parallelToolCalls: true,
      imageInput: true,
      fileInput: false,
      tokenCounting: false,
      embeddings: this.options.embeddings ?? true,
    };
  }

  async generate(
    request: CanonicalGenerationRequest,
    signal?: AbortSignal,
  ): Promise<CanonicalGenerationResponse> {
    const response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(toRequestBody(request, false)),
      signal,
    });
    const payload = (await response.json()) as OpenAIResponse;
    if (!response.ok) {
      throw new Error(
        `Inference provider request failed (${response.status}): ${payload.error?.message ?? response.statusText}`,
      );
    }

    const choice = payload.choices?.[0];
    if (!choice?.message) {
      throw new Error('Inference provider returned no message choice.');
    }

    const message: CanonicalMessage = {
      role: 'assistant',
      content: choice.message.content
        ? [{ type: 'text', text: choice.message.content }]
        : [],
    };
    const calls = parseToolCalls(choice.message.tool_calls);
    if (calls.length) message.toolCalls = calls;
    if (choice.message.refusal) message.refusal = choice.message.refusal;

    return {
      id: payload.id,
      model: payload.model ?? request.model,
      message,
      finishReason: mapFinishReason(choice.finish_reason),
      usage: mapUsage(payload.usage),
    };
  }

  async embed(
    input: string[],
    model = 'text-embedding-3-small',
    signal?: AbortSignal,
  ): Promise<number[][]> {
    const response = await this.fetchImpl(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ model, input }),
      signal,
    });
    const payload = (await response.json()) as OpenAIEmbeddingResponse;
    if (!response.ok) {
      throw new Error(
        `Inference provider embeddings request failed (${response.status}): ${payload.error?.message ?? response.statusText}`,
      );
    }
    const data = payload.data ?? [];
    if (data.length !== input.length || data.some((item) => !Array.isArray(item.embedding))) {
      throw new Error('Inference provider embeddings response did not contain one vector per input.');
    }
    return data
      .slice()
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .map((item) => item.embedding ?? []);
  }

  async *stream(
    request: CanonicalGenerationRequest,
    signal?: AbortSignal,
  ): AsyncGenerator<CanonicalStreamEvent> {
    const response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { ...this.headers(), Accept: 'text/event-stream' },
      body: JSON.stringify(toRequestBody(request, true)),
      signal,
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Inference provider stream request failed (${response.status}): ${body || response.statusText}`);
    }
    if (!response.body) throw new Error('Inference provider stream response has no body.');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finishReason: CanonicalFinishReason = 'unknown';
    const toolCalls = new Map<number, { id: string; name: string; argumentsJson: string; started: boolean }>();

    const processLine = (line: string): CanonicalStreamEvent[] => {
      if (!line.startsWith('data:')) return [];
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') return [];
      let chunk: OpenAIStreamChunk;
      try {
        chunk = JSON.parse(data) as OpenAIStreamChunk;
      } catch {
        throw new Error('Inference provider stream returned malformed JSON.');
      }

      const events: CanonicalStreamEvent[] = [];
      const choice = chunk.choices?.[0];
      const delta = choice?.delta;
      if (delta?.content) events.push({ type: 'text_delta', text: delta.content });
      if (delta?.refusal) events.push({ type: 'refusal', text: delta.refusal });

      for (const part of delta?.tool_calls ?? []) {
        const index = part.index ?? 0;
        const current = toolCalls.get(index) ?? {
          id: '',
          name: '',
          argumentsJson: '',
          started: false,
        };
        if (part.id) current.id = part.id;
        if (part.function?.name) current.name += part.function.name;
        const argumentDelta = part.function?.arguments ?? '';
        if (argumentDelta) current.argumentsJson += argumentDelta;

        const startedNow = !current.started && Boolean(current.id && current.name);
        if (startedNow) {
          current.started = true;
          events.push({ type: 'tool_call_start', index, id: current.id, name: current.name });
        }
        if (current.started && argumentDelta) {
          events.push({
            type: 'tool_call_delta',
            index,
            argumentsDelta: startedNow ? current.argumentsJson : argumentDelta,
          });
        }
        toolCalls.set(index, current);
      }

      if (choice?.finish_reason) finishReason = mapFinishReason(choice.finish_reason);
      if (chunk.usage) events.push({ type: 'usage', usage: mapUsage(chunk.usage)! });
      return events;
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          for (const event of processLine(line)) yield event;
        }
        if (done) break;
      }
      if (buffer.trim()) {
        for (const event of processLine(buffer)) yield event;
      }
      for (const [index, call] of [...toolCalls.entries()].sort((a, b) => a[0] - b[0])) {
        if (!call.id || !call.name) {
          throw new Error(`Inference provider stream returned an incomplete tool call at index ${index}.`);
        }
        yield {
          type: 'tool_call_complete',
          index,
          call: { id: call.id, name: call.name, argumentsJson: call.argumentsJson || '{}' },
        };
      }
      yield { type: 'completed', finishReason };
    } finally {
      reader.releaseLock();
    }
  }

  private headers(): Record<string, string> {
    return {
      ...this.options.headers,
      ...(this.options.apiKey ? { Authorization: `Bearer ${this.options.apiKey}` } : {}),
      'Content-Type': 'application/json',
      ...(this.options.organization ? { 'OpenAI-Organization': this.options.organization } : {}),
      ...(this.options.project ? { 'OpenAI-Project': this.options.project } : {}),
    };
  }
}
