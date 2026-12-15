/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Império local provider (migration Phase 1).
 *
 * Implements the existing `ContentGenerator` abstraction against a local,
 * Ollama-compatible HTTP server. Design rules:
 * - No credential is read, required, or invented. A local server needs none.
 * - Fail-closed: non-loopback base URLs are rejected unless the operator
 *   explicitly sets `IMPERIO_LOCAL_ALLOW_REMOTE=true`; an unreachable or
 *   erroring server throws a clear error instead of falling back to any
 *   cloud provider; unsupported request parts (inline/file data) throw
 *   instead of being silently dropped.
 * - Bounded: per-request timeout and a response-size cap.
 *
 * Configuration (all optional except the model, which may come from the
 * request): `IMPERIO_LOCAL_BASE_URL` (default `http://127.0.0.1:11434`),
 * `IMPERIO_LOCAL_MODEL`, `IMPERIO_LOCAL_EMBED_MODEL`,
 * `IMPERIO_LOCAL_TIMEOUT_MS`, `IMPERIO_LOCAL_ALLOW_REMOTE`.
 *
 * The request/response types are still the `@google/genai` shapes because
 * that is the current `ContentGenerator` contract; replacing them with
 * Império-owned types outside the legacy adapter is Phase 2. This file
 * imports those types only — no Google SDK runtime, no Google endpoint.
 */
import type {
  Content,
  CountTokensParameters,
  CountTokensResponse,
  EmbedContentParameters,
  EmbedContentResponse,
  GenerateContentParameters,
  GenerateContentResponse,
  Part,
} from "@google/genai";
import type { ContentGenerator } from "../../core/contentGenerator.js";
import {
  imperioMessagesFromContent,
  imperioTextFromParts,
} from "./imperioTypes.js";
import type { LlmRole } from "../../telemetry/llmRole.js";

export const IMPERIO_LOCAL_DEFAULT_BASE_URL = "http://127.0.0.1:11434";
const DEFAULT_TIMEOUT_MS = 120_000;
const MAX_TIMEOUT_MS = 600_000;
const MAX_RESPONSE_BYTES = 16 * 1024 * 1024;

export interface ImperioLocalConfig {
  baseUrl?: string;
  model?: string;
  embedModel?: string;
  timeoutMs?: number;
  allowRemote?: boolean;
  /** Injectable for tests; defaults to global fetch. */
  fetchFn?: typeof fetch;
  env?: Record<string, string | undefined>;
}

/** Wire shape of the local server protocol; internal messages use imperioTypes. */
interface LocalWireMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: Array<{
    function: { name: string; arguments: Record<string, unknown> };
  }>;
}

interface LocalWireChatResponse {
  model?: string;
  message?: {
    role?: string;
    content?: string;
    tool_calls?: Array<{
      function?: { name?: string; arguments?: Record<string, unknown> };
    }>;
  };
  done?: boolean;
  done_reason?: string;
  prompt_eval_count?: number;
  eval_count?: number;
  error?: string;
}

function isLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  // Strict dotted-quad check: a prefix match would accept a public DNS
  // name such as `127.evil.example` as loopback.
  if (host === "localhost" || host === "::1") {
    return true;
  }
  const octets = host.split(".");
  return (
    octets.length === 4 &&
    octets[0] === "127" &&
    octets.every((octet) => /^\d{1,3}$/.test(octet) && Number(octet) <= 255)
  );
}

export function validateImperioLocalBaseUrl(
  baseUrl: string,
  allowRemote: boolean,
  label = "IMPERIO_LOCAL_BASE_URL",
): URL {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error(`Invalid ${label}: ${baseUrl}`);
  }
  if (url.username || url.password) {
    throw new Error(
      `${label} must not embed credentials; the local ` +
        "provider uses no credential (fail-closed).",
    );
  }
  if (url.search || url.hash) {
    throw new Error(
      `${label} must not contain a query string or fragment; ` +
        "they would be silently dropped (fail-closed).",
    );
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(
      `${label} must be http(s), got ${url.protocol} (fail-closed).`,
    );
  }
  if (!allowRemote && !isLoopbackHost(url.hostname)) {
    throw new Error(
      `${label} host "${url.hostname}" is not loopback. ` +
        "The Império local provider refuses non-local endpoints unless " +
        "IMPERIO_LOCAL_ALLOW_REMOTE=true is set explicitly (fail-closed).",
    );
  }
  return url;
}

function partsToText(parts: Part[] | undefined, role: string): string {
  return imperioTextFromParts(parts, role);
}

function contentToMessages(content: Content): LocalWireMessage[] {
  // Single conversion in imperioTypes (role mapping, tool calls/results,
  // fail-closed parts); here we only spell the local wire shape.
  return imperioMessagesFromContent(content.role, content.parts).map(
    (message) => ({
      role: message.role,
      content: message.content,
      ...(message.toolCalls?.length
        ? {
            tool_calls: message.toolCalls.map((call) => ({
              function: { name: call.name, arguments: call.args },
            })),
          }
        : {}),
    }),
  );
}

function toMessages(request: GenerateContentParameters): LocalWireMessage[] {
  const messages: LocalWireMessage[] = [];
  const system = request.config?.systemInstruction;
  if (system) {
    const text =
      typeof system === "string"
        ? system
        : Array.isArray(system)
          ? system
              .map((c) =>
                typeof c === "string"
                  ? c
                  : partsToText((c as Content).parts, "system"),
              )
              .join("")
          : partsToText((system as Content).parts, "system");
    if (text) {
      messages.push({ role: "system", content: text });
    }
  }
  const contents = request.contents;
  if (typeof contents === "string") {
    messages.push({ role: "user", content: contents });
  } else if (Array.isArray(contents)) {
    for (const item of contents) {
      if (typeof item === "string") {
        messages.push({ role: "user", content: item });
      } else if ("parts" in item || "role" in item) {
        messages.push(...contentToMessages(item as Content));
      } else {
        // A bare Part.
        messages.push({
          role: "user",
          content: partsToText([item as Part], "user"),
        });
      }
    }
  } else if (contents && typeof contents === "object") {
    messages.push(...contentToMessages(contents as Content));
  }
  if (messages.length === 0) {
    throw new Error(
      "Império local provider received an empty request (fail-closed).",
    );
  }
  return messages;
}

function toLocalWireTools(
  request: GenerateContentParameters,
): Array<Record<string, unknown>> | undefined {
  const tools = request.config?.tools;
  if (!tools?.length) {
    return undefined;
  }
  const out: Array<Record<string, unknown>> = [];
  for (const tool of tools) {
    const declarations =
      (tool as { functionDeclarations?: Array<Record<string, unknown>> })
        .functionDeclarations ?? [];
    for (const decl of declarations) {
      out.push({
        type: "function",
        function: {
          name: decl["name"],
          description: decl["description"] ?? "",
          parameters: decl["parametersJsonSchema"] ??
            decl["parameters"] ?? { type: "object", properties: {} },
        },
      });
    }
  }
  return out.length > 0 ? out : undefined;
}

function toGenerateContentResponse(
  data: LocalWireChatResponse,
  fallbackModel: string,
): GenerateContentResponse {
  const parts: Part[] = [];
  const text = data.message?.content ?? "";
  if (text) {
    parts.push({ text });
  }
  for (const call of data.message?.tool_calls ?? []) {
    if (call.function?.name) {
      parts.push({
        functionCall: {
          name: call.function.name,
          args: call.function.arguments ?? {},
        },
      });
    }
  }
  const promptTokens = data.prompt_eval_count ?? 0;
  const outputTokens = data.eval_count ?? 0;
  return {
    candidates: [
      {
        content: { role: "model", parts },
        finishReason: data.done_reason === "length" ? "MAX_TOKENS" : "STOP",
        index: 0,
      },
    ],
    modelVersion: data.model ?? fallbackModel,
    usageMetadata: {
      promptTokenCount: promptTokens,
      candidatesTokenCount: outputTokens,
      totalTokenCount: promptTokens + outputTokens,
    },
    // Convenience accessor mirroring the SDK response shape used by callers.
    get text() {
      return text || undefined;
    },
    get functionCalls() {
      const calls = parts
        .filter((p) => p.functionCall)
        .map((p) => p.functionCall!);
      return calls.length > 0 ? calls : undefined;
    },
  } as unknown as GenerateContentResponse;
}

export class ImperioLocalContentGenerator implements ContentGenerator {
  private readonly baseUrl: URL;
  private readonly model?: string;
  private readonly embedModel?: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(config: ImperioLocalConfig = {}) {
    const env = config.env ?? process.env;
    const allowRemote =
      config.allowRemote ?? env["IMPERIO_LOCAL_ALLOW_REMOTE"] === "true";
    this.baseUrl = validateImperioLocalBaseUrl(
      config.baseUrl ??
        env["IMPERIO_LOCAL_BASE_URL"] ??
        IMPERIO_LOCAL_DEFAULT_BASE_URL,
      allowRemote,
    );
    this.model = config.model ?? env["IMPERIO_LOCAL_MODEL"] ?? undefined;
    this.embedModel =
      config.embedModel ?? env["IMPERIO_LOCAL_EMBED_MODEL"] ?? undefined;
    const timeoutRaw =
      config.timeoutMs ??
      (env["IMPERIO_LOCAL_TIMEOUT_MS"]
        ? Number(env["IMPERIO_LOCAL_TIMEOUT_MS"])
        : DEFAULT_TIMEOUT_MS);
    if (!Number.isFinite(timeoutRaw) || timeoutRaw <= 0) {
      throw new Error(
        `Invalid IMPERIO_LOCAL_TIMEOUT_MS: ${env["IMPERIO_LOCAL_TIMEOUT_MS"]} (fail-closed).`,
      );
    }
    this.timeoutMs = Math.min(timeoutRaw, MAX_TIMEOUT_MS);
    this.fetchFn = config.fetchFn ?? fetch;
  }

  private resolveModel(requestModel?: string): string {
    const model = this.model ?? requestModel;
    if (!model) {
      throw new Error(
        "Império local provider has no model: set IMPERIO_LOCAL_MODEL or " +
          "pass a model in the request (fail-closed, no default invented).",
      );
    }
    return model;
  }

  private async post(path: string, body: unknown): Promise<Response> {
    // Preserve a path prefix in the base URL (e.g. a local reverse proxy
    // at http://127.0.0.1:11434/ollama): `new URL('/api/chat', base)`
    // would silently drop it.
    const prefix = this.baseUrl.pathname.replace(/\/+$/, "");
    const url = new URL(`${prefix}${path}`, this.baseUrl.origin);
    let response: Response;
    try {
      response = await this.fetchFn(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        // A redirect could silently leave the validated loopback host.
        redirect: "error",
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new Error(
        `Império local provider unreachable at ${this.baseUrl.origin} ` +
          `(is the local model server running?): ${
            error instanceof Error ? error.message : String(error)
          }. No cloud fallback is attempted (fail-closed).`,
      );
    }
    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 500);
      throw new Error(
        `Império local provider error: HTTP ${response.status} from ` +
          `${url.pathname}${detail ? `: ${detail}` : ""} (fail-closed).`,
      );
    }
    return response;
  }

  private async readJson<T>(response: Response): Promise<T> {
    const text = await response.text();
    if (text.length > MAX_RESPONSE_BYTES) {
      throw new Error(
        "Império local provider response exceeds size limit (fail-closed).",
      );
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error(
        "Império local provider returned invalid JSON (fail-closed).",
      );
    }
  }

  private chatBody(request: GenerateContentParameters, stream: boolean) {
    const model = this.resolveModel(request.model);
    const cfg = request.config;
    const options: Record<string, unknown> = {};
    if (cfg?.temperature !== undefined)
      options["temperature"] = cfg.temperature;
    if (cfg?.topP !== undefined) options["top_p"] = cfg.topP;
    if (cfg?.topK !== undefined) options["top_k"] = cfg.topK;
    if (cfg?.maxOutputTokens !== undefined) {
      options["num_predict"] = cfg.maxOutputTokens;
    }
    const tools = toLocalWireTools(request);
    return {
      model,
      body: {
        model,
        messages: toMessages(request),
        stream,
        ...(tools ? { tools } : {}),
        ...(Object.keys(options).length > 0 ? { options } : {}),
        ...(cfg?.responseMimeType === "application/json"
          ? { format: "json" }
          : {}),
      },
    };
  }

  async generateContent(
    request: GenerateContentParameters,
    _userPromptId: string,
    _role: LlmRole,
  ): Promise<GenerateContentResponse> {
    const { model, body } = this.chatBody(request, false);
    const data = await this.readJson<LocalWireChatResponse>(
      await this.post("/api/chat", body),
    );
    if (data.error) {
      throw new Error(
        `Império local provider error: ${data.error} (fail-closed).`,
      );
    }
    return toGenerateContentResponse(data, model);
  }

  async generateContentStream(
    request: GenerateContentParameters,
    _userPromptId: string,
    _role: LlmRole,
  ): Promise<AsyncGenerator<GenerateContentResponse>> {
    const { model, body } = this.chatBody(request, true);
    const response = await this.post("/api/chat", body);
    if (!response.body) {
      throw new Error(
        "Império local provider returned no stream body (fail-closed).",
      );
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let bytes = 0;
    const parseLine = (line: string): GenerateContentResponse => {
      let chunk: LocalWireChatResponse;
      try {
        chunk = JSON.parse(line) as LocalWireChatResponse;
      } catch {
        throw new Error(
          "Império local provider returned invalid stream JSON (fail-closed).",
        );
      }
      if (chunk.error) {
        throw new Error(
          `Império local provider error: ${chunk.error} (fail-closed).`,
        );
      }
      return toGenerateContentResponse(chunk, model);
    };
    const generator =
      async function* (): AsyncGenerator<GenerateContentResponse> {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > MAX_RESPONSE_BYTES) {
            throw new Error(
              "Império local provider stream exceeds size limit (fail-closed).",
            );
          }
          buffer += decoder.decode(value, { stream: true });
          let newline: number;
          while ((newline = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, newline).trim();
            buffer = buffer.slice(newline + 1);
            if (!line) continue;
            yield parseLine(line);
          }
        }
        // Flush the decoder and a final NDJSON line that arrived without a
        // trailing newline; dropping it would lose the last chunk.
        buffer += decoder.decode();
        const tail = buffer.trim();
        if (tail) {
          yield parseLine(tail);
        }
      };
    return generator();
  }

  async countTokens(
    _request: CountTokensParameters,
  ): Promise<CountTokensResponse> {
    // The local server exposes no exact tokenizer count. Estimating would
    // silently corrupt context accounting, so this fails closed until a
    // real local tokenizer lands (Phase 2).
    throw new Error(
      "Império local provider does not support exact countTokens yet; " +
        "refusing to estimate (fail-closed).",
    );
  }

  async embedContent(
    request: EmbedContentParameters,
  ): Promise<EmbedContentResponse> {
    const model = this.embedModel ?? this.resolveModel(request.model);
    const contents = Array.isArray(request.contents)
      ? request.contents
      : [request.contents];
    const input = contents.map((c) =>
      typeof c === "string" ? c : partsToText((c as Content).parts, "user"),
    );
    const data = await this.readJson<{
      embeddings?: number[][];
      error?: string;
    }>(await this.post("/api/embed", { model, input }));
    if (data.error || !data.embeddings) {
      throw new Error(
        `Império local provider embed error: ${data.error ?? "no embeddings returned"} (fail-closed).`,
      );
    }
    return {
      embeddings: data.embeddings.map((values) => ({ values })),
    } as EmbedContentResponse;
  }
}

export function createImperioLocalContentGenerator(
  config: ImperioLocalConfig = {},
): ContentGenerator {
  return new ImperioLocalContentGenerator(config);
}
