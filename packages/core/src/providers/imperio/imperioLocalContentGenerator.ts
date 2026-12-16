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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Read a response body with a hard byte cap enforced *while* reading.
 * `response.text()` first and measuring afterwards would let a broken
 * or hostile local server exhaust memory before the cap is checked,
 * and `text.length` counts UTF-16 code units, not bytes. Shared with
 * the LiteRT-LM client so the bound exists once, not per caller.
 * With `truncate`, reading stops at the cap and returns what fits
 * (for error details, where the HTTP status is the real signal);
 * otherwise exceeding the cap throws and cancels the body.
 */
export async function readBoundedResponseText(
  response: Response,
  maxBytes: number,
  options: { truncate?: boolean; label?: string } = {},
): Promise<string> {
  const label = options.label ?? "Império local provider";
  if (!response.body) {
    const text = await response.text();
    const bytes = new TextEncoder().encode(text).byteLength;
    if (bytes > maxBytes) {
      if (!options.truncate) {
        throw new Error(`${label} response exceeds size limit (fail-closed).`);
      }
      return text.slice(0, maxBytes);
    }
    return text;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        if (!options.truncate) {
          throw new Error(
            `${label} response exceeds size limit (fail-closed).`,
          );
        }
        const keep = value.byteLength - (bytes - maxBytes);
        text += decoder.decode(value.subarray(0, Math.max(0, keep)));
        return text;
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  text += decoder.decode();
  return text;
}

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

function systemInstructionText(system: unknown): string {
  if (typeof system === "string") {
    return system;
  }
  if (Array.isArray(system)) {
    return system.map((item) => systemInstructionText(item)).join("");
  }
  if (isRecord(system)) {
    // A Content carries `parts`; a bare Part is itself one part. The
    // previous code cast both to Content, so a bare Part (or an array
    // of Parts) silently produced an empty system instruction.
    if (Array.isArray(system["parts"])) {
      return partsToText(system["parts"] as Part[], "system");
    }
    return partsToText([system as Part], "system");
  }
  throw new Error(
    "Império local provider received a malformed system instruction " +
      "(fail-closed).",
  );
}

function toMessages(request: GenerateContentParameters): LocalWireMessage[] {
  const messages: LocalWireMessage[] = [];
  const system = request.config?.systemInstruction;
  if (system) {
    const text = systemInstructionText(system);
    if (text) {
      messages.push({ role: "system", content: text });
    }
  }
  const contentMessages: LocalWireMessage[] = [];
  const contents = request.contents;
  if (typeof contents === "string") {
    if (contents) {
      contentMessages.push({ role: "user", content: contents });
    }
  } else if (Array.isArray(contents)) {
    for (const item of contents) {
      if (typeof item === "string") {
        if (item) {
          contentMessages.push({ role: "user", content: item });
        }
      } else if (isRecord(item) && ("parts" in item || "role" in item)) {
        contentMessages.push(...contentToMessages(item as Content));
      } else if (isRecord(item)) {
        // A bare Part.
        contentMessages.push({
          role: "user",
          content: partsToText([item as Part], "user"),
        });
      } else {
        throw new Error(
          "Império local provider received malformed request contents " +
            "(fail-closed).",
        );
      }
    }
  } else if (isRecord(contents)) {
    contentMessages.push(...contentToMessages(contents as Content));
  }
  // A system instruction alone is not a request: previously it masked
  // missing/empty contents and the server was called anyway.
  if (contentMessages.length === 0) {
    throw new Error(
      "Império local provider received an empty request (fail-closed).",
    );
  }
  messages.push(...contentMessages);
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
    const declarations = (
      tool as { functionDeclarations?: Array<Record<string, unknown>> }
    ).functionDeclarations;
    // A tool kind the local wire protocol cannot express (search,
    // code execution, ...) must not be silently dropped: the model
    // would answer as if the tool had never been offered.
    if (!Array.isArray(declarations) || declarations.length === 0) {
      throw new Error(
        "Império local provider only supports function-declaration " +
          "tools; refusing to silently drop another tool kind " +
          "(fail-closed).",
      );
    }
    for (const decl of declarations) {
      const name = decl["name"];
      if (typeof name !== "string" || !name.trim()) {
        throw new Error(
          "Império local provider received a tool declaration " +
            "without a name (fail-closed).",
        );
      }
      const parameters = decl["parametersJsonSchema"] ?? decl["parameters"];
      if (parameters !== undefined && !isRecord(parameters)) {
        throw new Error(
          `Império local provider received non-object parameters ` +
            `schema for tool "${name}" (fail-closed).`,
        );
      }
      out.push({
        type: "function",
        function: {
          name,
          description: decl["description"] ?? "",
          parameters: parameters ?? { type: "object", properties: {} },
        },
      });
    }
  }
  return out;
}

function tokenCount(value: unknown, field: string): number {
  if (value === undefined) {
    return 0;
  }
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(
      `Império local provider returned invalid ${field} ` +
        `(${String(value)}); refusing to invent usage (fail-closed).`,
    );
  }
  return value;
}

function toolCallArgs(value: unknown, name: string): Record<string, unknown> {
  if (value === undefined) {
    return {};
  }
  if (isRecord(value)) {
    return value;
  }
  // Some Ollama-compatible servers spell arguments as a JSON string;
  // accept only if it parses to an object, never coerce the rest.
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      if (isRecord(parsed)) {
        return parsed;
      }
    } catch {
      // fall through to the fail-closed error below
    }
  }
  throw new Error(
    `Império local provider returned non-object arguments for tool ` +
      `"${name}"; refusing to replace them with {} (fail-closed).`,
  );
}

function toGenerateContentResponse(
  data: unknown,
  fallbackModel: string,
  options: { streamChunk?: boolean } = {},
): GenerateContentResponse {
  if (!isRecord(data)) {
    throw new Error(
      "Império local provider returned a malformed response " +
        "(fail-closed).",
    );
  }
  if (data["error"]) {
    throw new Error(
      `Império local provider error: ${String(data["error"])} (fail-closed).`,
    );
  }
  const message = data["message"];
  if (!isRecord(message)) {
    throw new Error(
      "Império local provider response carries no message; refusing " +
        "to report an empty success (fail-closed).",
    );
  }
  if (
    message["content"] !== undefined &&
    typeof message["content"] !== "string"
  ) {
    throw new Error(
      "Império local provider returned non-string message content " +
        "(fail-closed).",
    );
  }
  const parts: Part[] = [];
  const text = (message["content"] as string | undefined) ?? "";
  if (text) {
    parts.push({ text });
  }
  const toolCalls = message["tool_calls"];
  if (toolCalls !== undefined && !Array.isArray(toolCalls)) {
    throw new Error(
      "Império local provider returned malformed tool_calls (fail-closed).",
    );
  }
  for (const call of toolCalls ?? []) {
    const fn = isRecord(call) ? call["function"] : undefined;
    const name = isRecord(fn) ? fn["name"] : undefined;
    // A nameless tool call must not be dropped: the caller would see
    // a plain text answer where the model asked to run a tool.
    if (typeof name !== "string" || !name.trim()) {
      throw new Error(
        "Império local provider returned a tool call without a name; " +
          "refusing to drop it silently (fail-closed).",
      );
    }
    parts.push({
      functionCall: {
        name,
        args: toolCallArgs((fn as Record<string, unknown>)["arguments"], name),
      },
    });
  }
  if (!options.streamChunk && parts.length === 0) {
    throw new Error(
      "Império local provider returned an empty message; refusing " +
        "to report an empty success (fail-closed).",
    );
  }
  if (data["model"] !== undefined && typeof data["model"] !== "string") {
    throw new Error(
      "Império local provider returned a non-string model (fail-closed).",
    );
  }
  const promptTokens = tokenCount(
    data["prompt_eval_count"],
    "prompt_eval_count",
  );
  const outputTokens = tokenCount(data["eval_count"], "eval_count");
  return {
    candidates: [
      {
        content: { role: "model", parts },
        finishReason: data["done_reason"] === "length" ? "MAX_TOKENS" : "STOP",
        index: 0,
      },
    ],
    modelVersion: (data["model"] as string | undefined) ?? fallbackModel,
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
        .filter((part) => part.functionCall)
        .map((part) => part.functionCall!);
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
    this.model = (config.model ?? env["IMPERIO_LOCAL_MODEL"])?.trim();
    this.embedModel = (
      config.embedModel ?? env["IMPERIO_LOCAL_EMBED_MODEL"]
    )?.trim();
    const timeoutRaw =
      config.timeoutMs ??
      (env["IMPERIO_LOCAL_TIMEOUT_MS"]
        ? Number(env["IMPERIO_LOCAL_TIMEOUT_MS"])
        : DEFAULT_TIMEOUT_MS);
    if (!Number.isFinite(timeoutRaw) || timeoutRaw <= 0) {
      throw new Error(
        `Invalid local provider timeout: ${String(timeoutRaw)} ` +
          "(IMPERIO_LOCAL_TIMEOUT_MS / timeoutMs, fail-closed).",
      );
    }
    this.timeoutMs = Math.min(timeoutRaw, MAX_TIMEOUT_MS);
    this.fetchFn = config.fetchFn ?? fetch;
  }

  private resolveModel(requestModel?: string): string {
    // An explicitly configured empty/whitespace model is a
    // misconfiguration, not a cue to fall back to the request model.
    const model = this.model ?? requestModel?.trim();
    if (!model) {
      throw new Error(
        "Império local provider has no model: set IMPERIO_LOCAL_MODEL or " +
          "pass a model in the request (fail-closed, no default invented).",
      );
    }
    return model;
  }

  private resolveEmbedModel(requestModel?: string): string {
    // Previously an empty embedModel bypassed resolveModel entirely
    // (`"" ?? ...` keeps "") and was sent to the server as-is.
    const model = this.embedModel ?? this.resolveModel(requestModel);
    if (!model) {
      throw new Error(
        "Império local provider has no embed model: set " +
          "IMPERIO_LOCAL_EMBED_MODEL or IMPERIO_LOCAL_MODEL " +
          "(fail-closed, no default invented).",
      );
    }
    return model;
  }

  private async post(
    path: string,
    body: unknown,
    abortSignal?: AbortSignal,
  ): Promise<Response> {
    // Preserve a path prefix in the base URL (e.g. a local reverse proxy
    // at http://127.0.0.1:11434/ollama): `new URL('/api/chat', base)`
    // would silently drop it.
    const prefix = this.baseUrl.pathname.replace(/\/+$/, "");
    const url = new URL(`${prefix}${path}`, this.baseUrl.origin);
    let response: Response;
    const timeoutSignal = AbortSignal.timeout(this.timeoutMs);
    try {
      response = await this.fetchFn(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        // A redirect could silently leave the validated loopback host.
        redirect: "error",
        // The caller's abortSignal was previously ignored entirely:
        // cancellation (and the BaseLlmClient abort contract) did
        // nothing while the local request ran to completion.
        signal: abortSignal
          ? AbortSignal.any([timeoutSignal, abortSignal])
          : timeoutSignal,
      });
    } catch (error) {
      // Cancellation is not "server unreachable": preserve it so
      // callers do not retry/report a user abort as an outage.
      if (abortSignal?.aborted) {
        throw error;
      }
      if (timeoutSignal.aborted) {
        throw new Error(
          `Império local provider timed out after ${this.timeoutMs}ms ` +
            `at ${this.baseUrl.origin}. No cloud fallback is ` +
            "attempted (fail-closed).",
        );
      }
      throw new Error(
        `Império local provider unreachable at ${this.baseUrl.origin} ` +
          `(is the local model server running?): ${
            error instanceof Error ? error.message : String(error)
          }. No cloud fallback is attempted (fail-closed).`,
      );
    }
    if (!response.ok) {
      const detail = (
        await readBoundedResponseText(response, 4096, {
          truncate: true,
        }).catch(() => "")
      ).slice(0, 500);
      throw new Error(
        `Império local provider error: HTTP ${response.status} from ` +
          `${url.pathname}${detail ? `: ${detail}` : ""} (fail-closed).`,
      );
    }
    return response;
  }

  private async readJson<T>(response: Response): Promise<T> {
    const text = await readBoundedResponseText(response, MAX_RESPONSE_BYTES);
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
    const numericOption = (
      wireName: string,
      value: number | undefined,
      configName: string,
    ) => {
      if (value === undefined) return;
      // NaN/Infinity would serialize to null and be silently
      // reinterpreted by the server instead of failing here.
      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new Error(
          `Império local provider received invalid ${configName}: ` +
            `${String(value)} (fail-closed).`,
        );
      }
      options[wireName] = value;
    };
    numericOption("temperature", cfg?.temperature, "temperature");
    numericOption("top_p", cfg?.topP, "topP");
    numericOption("top_k", cfg?.topK, "topK");
    numericOption("presence_penalty", cfg?.presencePenalty, "presencePenalty");
    numericOption(
      "frequency_penalty",
      cfg?.frequencyPenalty,
      "frequencyPenalty",
    );
    numericOption("seed", cfg?.seed, "seed");
    if (cfg?.maxOutputTokens !== undefined) {
      if (!Number.isInteger(cfg.maxOutputTokens) || cfg.maxOutputTokens <= 0) {
        throw new Error(
          `Império local provider received invalid maxOutputTokens: ` +
            `${String(cfg.maxOutputTokens)} (fail-closed).`,
        );
      }
      options["num_predict"] = cfg.maxOutputTokens;
    }
    if (cfg?.stopSequences?.length) {
      if (
        !cfg.stopSequences.every(
          (stop) => typeof stop === "string" && stop.length > 0,
        )
      ) {
        throw new Error(
          "Império local provider received invalid stopSequences " +
            "(fail-closed).",
        );
      }
      options["stop"] = cfg.stopSequences;
    }
    if (cfg?.candidateCount !== undefined && cfg.candidateCount !== 1) {
      throw new Error(
        "Império local provider cannot honor candidateCount " +
          `${cfg.candidateCount}; refusing to silently return one ` +
          "candidate (fail-closed).",
      );
    }
    if (cfg?.safetySettings?.length) {
      throw new Error(
        "Império local provider cannot honor safetySettings; " +
          "refusing to silently ignore them (fail-closed).",
      );
    }
    if (
      cfg?.responseMimeType !== undefined &&
      cfg.responseMimeType !== "application/json" &&
      cfg.responseMimeType !== "text/plain"
    ) {
      throw new Error(
        `Império local provider cannot honor responseMimeType ` +
          `"${cfg.responseMimeType}" (fail-closed).`,
      );
    }
    // A JSON schema must reach the server as the structured-output
    // format; previously only the mime type was forwarded and the
    // schema BaseLlmClient.generateJson relies on was dropped.
    const schema = cfg?.responseJsonSchema ?? cfg?.responseSchema;
    if (cfg?.responseJsonSchema && cfg?.responseSchema) {
      throw new Error(
        "Império local provider received both responseJsonSchema " +
          "and responseSchema; refusing to pick one silently " +
          "(fail-closed).",
      );
    }
    if (schema !== undefined && !isRecord(schema)) {
      throw new Error(
        "Império local provider received a non-object response " +
          "schema (fail-closed).",
      );
    }
    const format =
      schema !== undefined
        ? schema
        : cfg?.responseMimeType === "application/json"
          ? "json"
          : undefined;
    const tools = toLocalWireTools(request);
    return {
      model,
      abortSignal: cfg?.abortSignal,
      body: {
        model,
        messages: toMessages(request),
        stream,
        ...(tools ? { tools } : {}),
        ...(Object.keys(options).length > 0 ? { options } : {}),
        ...(format !== undefined ? { format } : {}),
      },
    };
  }

  async generateContent(
    request: GenerateContentParameters,
    _userPromptId: string,
    _role: LlmRole,
  ): Promise<GenerateContentResponse> {
    const { model, body, abortSignal } = this.chatBody(request, false);
    const data = await this.readJson<unknown>(
      await this.post("/api/chat", body, abortSignal),
    );
    if (isRecord(data) && data["done"] === false) {
      throw new Error(
        "Império local provider returned an incomplete (done=false) " +
          "non-streaming response; refusing to present it as final " +
          "(fail-closed).",
      );
    }
    return toGenerateContentResponse(data, model);
  }

  async generateContentStream(
    request: GenerateContentParameters,
    _userPromptId: string,
    _role: LlmRole,
  ): Promise<AsyncGenerator<GenerateContentResponse>> {
    const { model, body, abortSignal } = this.chatBody(request, true);
    const response = await this.post("/api/chat", body, abortSignal);
    if (!response.body) {
      throw new Error(
        "Império local provider returned no stream body (fail-closed).",
      );
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const generator =
      async function* (): AsyncGenerator<GenerateContentResponse> {
        let buffer = "";
        let bytes = 0;
        let sawChunk = false;
        let sawDone = false;
        const parseLine = (line: string): GenerateContentResponse => {
          let chunk: unknown;
          try {
            chunk = JSON.parse(line) as unknown;
          } catch {
            throw new Error(
              "Império local provider returned invalid stream JSON (fail-closed).",
            );
          }
          if (isRecord(chunk) && chunk["done"] === true) {
            sawDone = true;
          }
          sawChunk = true;
          return toGenerateContentResponse(chunk, model, {
            streamChunk: true,
          });
        };
        try {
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
          // An empty stream, or one that ends before done=true, is a
          // truncated answer, not a successful empty completion.
          if (!sawChunk || !sawDone) {
            throw new Error(
              "Império local provider stream ended before completion " +
                "(no done=true chunk); refusing to present a " +
                "truncated answer as final (fail-closed).",
            );
          }
        } finally {
          // Release the connection on error, size-cap, and early
          // consumer break alike; previously the reader was leaked.
          await reader.cancel().catch(() => undefined);
          reader.releaseLock();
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
    const model = this.resolveEmbedModel(request.model);
    const rawContents = Array.isArray(request.contents)
      ? request.contents
      : [request.contents];
    const input = rawContents.map((c) => {
      if (typeof c === "string") {
        return c;
      }
      if (isRecord(c) && ("parts" in c || "role" in c)) {
        return partsToText((c as Content).parts, "user");
      }
      if (isRecord(c)) {
        return partsToText([c as Part], "user");
      }
      throw new Error(
        "Império local provider received malformed embed contents " +
          "(fail-closed).",
      );
    });
    if (input.length === 0 || input.some((text) => !text.trim())) {
      throw new Error(
        "Império local provider received empty embed input; " +
          "refusing to embed nothing (fail-closed).",
      );
    }
    const outputDimensionality = request.config?.outputDimensionality;
    if (
      outputDimensionality !== undefined &&
      (!Number.isInteger(outputDimensionality) || outputDimensionality <= 0)
    ) {
      throw new Error(
        "Império local provider received invalid " +
          `outputDimensionality: ${String(outputDimensionality)} ` +
          "(fail-closed).",
      );
    }
    const data = await this.readJson<unknown>(
      await this.post(
        "/api/embed",
        { model, input },
        request.config?.abortSignal,
      ),
    );
    if (
      !isRecord(data) ||
      data["error"] ||
      !Array.isArray(data["embeddings"])
    ) {
      const detail =
        isRecord(data) && data["error"]
          ? String(data["error"])
          : "no embeddings returned";
      throw new Error(
        `Império local provider embed error: ${detail} (fail-closed).`,
      );
    }
    const embeddings = data["embeddings"] as unknown[];
    // Count and shape are part of the contract: a short or malformed
    // batch silently misaligns every downstream vector lookup.
    if (embeddings.length !== input.length) {
      throw new Error(
        `Império local provider embed error: expected ` +
          `${input.length} embeddings, got ${embeddings.length} ` +
          "(fail-closed).",
      );
    }
    const validated = embeddings.map((values, index) => {
      if (
        !Array.isArray(values) ||
        values.length === 0 ||
        !values.every(
          (value) => typeof value === "number" && Number.isFinite(value),
        )
      ) {
        throw new Error(
          `Império local provider embed error: embedding ${index} ` +
            "is empty or non-numeric (fail-closed).",
        );
      }
      if (
        outputDimensionality !== undefined &&
        values.length !== outputDimensionality
      ) {
        throw new Error(
          `Império local provider embed error: embedding ${index} ` +
            `has dimension ${values.length}, expected ` +
            `${outputDimensionality} (fail-closed).`,
        );
      }
      return values as number[];
    });
    return {
      embeddings: validated.map((values) => ({ values })),
    } as EmbedContentResponse;
  }
}

export function createImperioLocalContentGenerator(
  config: ImperioLocalConfig = {},
): ContentGenerator {
  return new ImperioLocalContentGenerator(config);
}
