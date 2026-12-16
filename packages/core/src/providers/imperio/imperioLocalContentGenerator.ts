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
  assertImperioJsonValue,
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
  options: {
    truncate?: boolean;
    label?: string;
    /**
     * Aborts the read even if the body stream is not bound to the
     * fetch signal (custom fetch/proxy): without this, a stalled
     * error body hung past caller cancellation and the timeout.
     */
    signal?: AbortSignal;
  } = {},
): Promise<string> {
  const label = options.label ?? "Império local provider";
  const signal = options.signal;
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) {
    // A NaN cap compared false against every byte count and
    // silently removed the bound this function exists to enforce.
    throw new Error(`${label} response size limit is invalid (fail-closed).`);
  }
  if (signal?.aborted) {
    throw signal.reason ?? new Error(`${label} request aborted.`);
  }
  if (!response.body) {
    // Race the abort signal here too: a body-less response from a
    // custom fetch can still stall in text(), past cancellation.
    const text = signal
      ? await Promise.race([
          response.text(),
          new Promise<never>((_resolve, reject) => {
            signal.addEventListener(
              "abort",
              () =>
                reject(signal.reason ?? new Error(`${label} request aborted.`)),
              { once: true },
            );
          }),
        ])
      : await response.text();
    const encoded = new TextEncoder().encode(text);
    if (encoded.byteLength > maxBytes) {
      if (!options.truncate) {
        throw new Error(`${label} response exceeds size limit (fail-closed).`);
      }
      // Slice bytes, not UTF-16 units, and hold back a split
      // multi-byte sequence instead of emitting a replacement char.
      return new TextDecoder().decode(encoded.subarray(0, maxBytes), {
        stream: true,
      });
    }
    return text;
  }
  const reader = response.body.getReader();
  // Fatal decoding: invalid UTF-8 used to be silently replaced
  // with U+FFFD, corrupting answer text inside otherwise-valid
  // JSON instead of failing closed.
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let bytes = 0;
  let onAbort: (() => void) | undefined;
  const aborted = signal
    ? new Promise<never>((_resolve, reject) => {
        onAbort = () => {
          // Reject before cancelling: cancel() resolves the
          // pending read with done=true, and the race would
          // adopt that as a clean end-of-body, masking abort.
          reject(signal.reason ?? new Error(`${label} request aborted.`));
          void reader.cancel().catch(() => undefined);
        };
        signal.addEventListener("abort", onAbort, { once: true });
      })
    : undefined;
  // The race below subscribes to `aborted` on every read; this
  // handler only prevents an unhandled rejection if the abort
  // lands after the final read has already resolved.
  aborted?.catch(() => undefined);
  try {
    for (;;) {
      const { done, value } = aborted
        ? await Promise.race([reader.read(), aborted])
        : await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array)) {
        // A custom fetch/proxy stream can enqueue strings: their
        // byteLength is undefined, bytes became NaN, and the cap
        // this function exists to enforce never fired.
        await reader.cancel().catch(() => undefined);
        throw new Error(
          `${label} response body yielded a non-byte chunk ` + "(fail-closed).",
        );
      }
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        if (!options.truncate) {
          throw new Error(
            `${label} response exceeds size limit (fail-closed).`,
          );
        }
        const keep = value.byteLength - (bytes - maxBytes);
        text += decoder.decode(value.subarray(0, Math.max(0, keep)), {
          stream: true,
        });
        return text;
      }
      text += decoder.decode(value, { stream: true });
    }
    // Inside the try: a truncated multi-byte sequence at end of
    // body must surface as the fail-closed error below, and the
    // lock must still be released.
    text += decoder.decode();
  } catch (error) {
    if (error instanceof TypeError && !signal?.aborted) {
      throw new Error(`${label} response is not valid UTF-8 (fail-closed).`);
    }
    throw error;
  } finally {
    if (signal && onAbort) {
      signal.removeEventListener("abort", onAbort);
    }
    reader.releaseLock();
  }
  return text;
}

/**
 * A malformed abortSignal (string/object from a JS caller) used to
 * crash raw inside AbortSignal.any, or worse, be ignored while
 * the caller believed cancellation was wired. Shared with the
 * LiteRT-LM client so the check exists once.
 */
export function assertImperioAbortSignal(
  signal: AbortSignal | undefined,
  label = "Império local provider",
): void {
  if (signal === undefined) {
    return;
  }
  if (
    !signal ||
    typeof signal !== "object" ||
    typeof signal.aborted !== "boolean" ||
    typeof signal.addEventListener !== "function" ||
    typeof signal.removeEventListener !== "function"
  ) {
    throw new Error(`${label} received a malformed abortSignal (fail-closed).`);
  }
}

/**
 * Validate what a fetch implementation handed back. Two escapes:
 * a malformed result (`{}` from a stub/proxy) crashed deep in
 * body handling or masqueraded as "HTTP undefined", and a final
 * URL on another origin means a redirect left the validated
 * host despite `redirect: "error"` (which only helps when the
 * implementation honors it). An empty `url` is how constructed
 * Response objects spell "unknown" and stays accepted.
 */
export function validateLocalFetchResponse(
  response: Response,
  baseUrl: URL,
  label = "Império local provider",
): Response {
  if (
    !response ||
    typeof response !== "object" ||
    typeof response.ok !== "boolean" ||
    typeof response.status !== "number" ||
    typeof response.text !== "function"
  ) {
    throw new Error(
      `${label} fetch returned a malformed response (fail-closed).`,
    );
  }
  if (response.url) {
    let finalUrl: URL;
    try {
      finalUrl = new URL(response.url);
    } catch {
      throw new Error(
        `${label} response carries a malformed final URL ` + "(fail-closed).",
      );
    }
    if (finalUrl.origin !== baseUrl.origin) {
      throw new Error(
        `${label} response landed on ${finalUrl.origin}, outside ` +
          `the validated origin ${baseUrl.origin}; refusing a ` +
          "redirect escape (fail-closed).",
      );
    }
  }
  return response;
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
  tool_name?: string;
  tool_call_id?: string;
  tool_calls?: Array<{
    id?: string;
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
    // Never echo the raw value: a malformed URL can still carry
    // embedded credentials, and this error reaches logs.
    throw new Error(
      `Invalid ${label}: not a valid URL (value redacted, fail-closed).`,
    );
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
  // Dot segments in the raw path are normalized away by URL
  // parsing before pathname is ever seen: "/proxy/../other" and
  // "/%2e%2e" silently became a different (or no) proxy prefix,
  // so requests went to a path the operator never configured.
  // No legitimate reverse-proxy prefix needs one.
  const rawPath =
    /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*(\/[^?#]*)?/i.exec(baseUrl)?.[1] ?? "";
  if (
    rawPath.split("/").some((segment) => {
      const decoded = segment.replace(/%2e/gi, ".");
      return decoded === "." || decoded === "..";
    })
  ) {
    throw new Error(
      `${label} path must not contain dot segments; URL parsing ` +
        "would silently rewrite the configured prefix (fail-closed).",
    );
  }
  if (url.pathname.startsWith("//")) {
    // "http://127.0.0.1:11434//evil.example" (or the backslash
    // spelling, which URL parsing normalizes the same way) has a
    // loopback host but a protocol-relative path prefix: joining
    // it with "/api/chat" as a relative reference resolves to
    // evil.example, escaping the validated host entirely. No
    // legitimate reverse-proxy prefix starts with "//".
    throw new Error(
      `${label} path must not start with "//"; it would escape ` +
        "the validated host when joined (fail-closed).",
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

const PART_FIELDS = [
  "text",
  "thought",
  "thoughtSignature",
  "functionCall",
  "functionResponse",
  "inlineData",
  "fileData",
  "executableCode",
  "codeExecutionResult",
  "mediaResolution",
  "videoMetadata",
] as const;

/**
 * An object carrying both Content fields (`role`/`parts`) and Part
 * fields (`text`, `functionCall`, ...) is ambiguous: the previous
 * shape test treated it as Content and silently discarded the
 * Part half — e.g. `{role:"user", text:"oi"}` became an empty
 * user message and the prompt never reached the server.
 */
function assertNotHybridContent(item: Record<string, unknown>): void {
  if (!("parts" in item || "role" in item)) {
    return;
  }
  const partField = PART_FIELDS.find((field) => item[field] !== undefined);
  if (partField !== undefined) {
    throw new Error(
      `Império local provider received content carrying both ` +
        `Content and Part fields ("${partField}"); refusing to ` +
        "discard one half silently (fail-closed).",
    );
  }
}

function contentToMessages(content: Content): LocalWireMessage[] {
  assertNotHybridContent(content as Record<string, unknown>);
  // Single conversion in imperioTypes (role mapping, tool calls/results,
  // fail-closed parts); here we only spell the local wire shape.
  return imperioMessagesFromContent(content.role, content.parts).map(
    (message) => ({
      role: message.role,
      content: message.content,
      ...(message.toolName ? { tool_name: message.toolName } : {}),
      ...(message.toolCallId ? { tool_call_id: message.toolCallId } : {}),
      ...(message.toolCalls?.length
        ? {
            tool_calls: message.toolCalls.map((call) => ({
              ...(call.id ? { id: call.id } : {}),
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
    assertNotHybridContent(system);
    // A Content carries `parts`; a bare Part is itself one part. The
    // previous code cast both to Content, so a bare Part (or an array
    // of Parts) silently produced an empty system instruction.
    if ("parts" in system) {
      if (!Array.isArray(system["parts"])) {
        // `{parts: "…"}` used to fall through to the bare-Part
        // branch and silently drop the whole instruction.
        throw new Error(
          "Império local provider received a system instruction " +
            "with non-array parts (fail-closed).",
        );
      }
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
  } else if (
    isRecord(contents) &&
    ("parts" in contents || "role" in contents)
  ) {
    contentMessages.push(...contentToMessages(contents as Content));
  } else if (isRecord(contents)) {
    // A single bare Part (`{text: "oi"}`) used to be cast to
    // Content and became an empty user message: the prompt was
    // silently discarded and the server answered nothing.
    contentMessages.push({
      role: "user",
      content: partsToText([contents as Part], "user"),
    });
  } else if (contents !== undefined && contents !== null) {
    throw new Error(
      "Império local provider received malformed request contents " +
        "(fail-closed).",
    );
  }
  // A system instruction alone is not a request: previously it masked
  // missing/empty contents and the server was called anyway. The
  // same applies to contents that are present but carry nothing
  // (whitespace-only text, empty parts): counting messages alone
  // let an empty prompt reach the server. Tool calls/results count
  // as substance; an empty assistant turn beside them stays legal.
  const hasSubstance = contentMessages.some(
    (message) => message.content.trim() !== "" || message.tool_calls?.length,
  );
  if (!hasSubstance) {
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
  if (tools !== undefined && !Array.isArray(tools)) {
    // A non-array tools value has no .length to iterate and was
    // silently treated as "no tools offered".
    throw new Error(
      "Império local provider received non-array tools " + "(fail-closed).",
    );
  }
  if (!tools?.length) {
    return undefined;
  }
  const out: Array<Record<string, unknown>> = [];
  const seenNames = new Set<string>();
  for (const tool of tools) {
    if (!isRecord(tool)) {
      throw new Error(
        "Império local provider received a malformed tool " + "(fail-closed).",
      );
    }
    // A hybrid tool ({functionDeclarations, googleSearch}) passed
    // the declarations check and the other kind was dropped.
    const extraKind = Object.keys(tool).find(
      (key) =>
        key !== "functionDeclarations" &&
        (tool as Record<string, unknown>)[key] !== undefined,
    );
    if (extraKind !== undefined) {
      throw new Error(
        `Império local provider cannot honor tool kind ` +
          `"${extraKind}" alongside function declarations; ` +
          "refusing to silently drop it (fail-closed).",
      );
    }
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
      if (!isRecord(decl)) {
        throw new Error(
          "Império local provider received a malformed tool " +
            "declaration (fail-closed).",
        );
      }
      const name = decl["name"];
      if (typeof name !== "string" || !name.trim() || name !== name.trim()) {
        // Padded names match no call the model returns, and
        // "ler" vs " ler " evaded the duplicate check below.
        throw new Error(
          "Império local provider received a tool declaration " +
            "without an exact name (fail-closed).",
        );
      }
      if (
        decl["response"] !== undefined ||
        decl["responseJsonSchema"] !== undefined
      ) {
        // The declared result schema cannot reach the local wire;
        // dropping it lets the model produce unvalidated results.
        throw new Error(
          `Império local provider cannot honor a response schema ` +
            `for tool "${name}"; refusing to silently drop it ` +
            "(fail-closed).",
        );
      }
      if (seenNames.has(name)) {
        throw new Error(
          `Império local provider received duplicate tool ` +
            `declaration "${name}"; refusing ambiguous routing ` +
            "(fail-closed).",
        );
      }
      seenNames.add(name);
      if (
        decl["description"] !== undefined &&
        typeof decl["description"] !== "string"
      ) {
        throw new Error(
          `Império local provider received a non-string ` +
            `description for tool "${name}" (fail-closed).`,
        );
      }
      if (
        decl["parametersJsonSchema"] !== undefined &&
        decl["parameters"] !== undefined
      ) {
        throw new Error(
          `Império local provider received both parameters and ` +
            `parametersJsonSchema for tool "${name}"; refusing to ` +
            "pick one silently (fail-closed).",
        );
      }
      if (decl["behavior"] !== undefined && decl["behavior"] !== "BLOCKING") {
        throw new Error(
          `Império local provider cannot honor behavior ` +
            `"${String(decl["behavior"])}" for tool "${name}" ` +
            "(fail-closed).",
        );
      }
      const parameters = decl["parametersJsonSchema"] ?? decl["parameters"];
      if (parameters !== undefined && !isRecord(parameters)) {
        throw new Error(
          `Império local provider received non-object parameters ` +
            `schema for tool "${name}" (fail-closed).`,
        );
      }
      if (parameters !== undefined) {
        // NaN/Infinity would serialize to null and functions
        // would vanish: the server would enforce a different
        // schema than the caller declared.
        assertImperioJsonValue(
          parameters,
          `parameters schema for tool "${name}"`,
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
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(
      `Império local provider returned invalid ${field} ` +
        `(${String(value)}); refusing to invent usage (fail-closed).`,
    );
  }
  return value;
}

/**
 * Human-readable server error detail, capped and stripped of
 * control characters. `String(errorObject)` used to mask the
 * real failure as "[object Object]"; an empty-string error was
 * treated as success. `null`/absent is the only "no error".
 */
function serverErrorDetail(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  let detail: string;
  if (typeof value === "string") {
    detail = value;
  } else if (isRecord(value)) {
    const inner = value["message"] ?? value["error"];
    detail = typeof inner === "string" ? inner : safeJsonForError(value);
  } else {
    detail = safeJsonForError(value);
  }
  detail = detail.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
  return (detail || "unspecified error").slice(0, 500);
}

function safeJsonForError(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return "unserializable error payload";
  }
}

const THINK_OPEN = "<think>";
const THINK_CLOSE = "</think>";

/**
 * Local thinking models that do not separate reasoning into
 * `message.thinking` emit a leading `<think>…</think>` block in
 * the content. That is model reasoning, not answer text: left
 * in place it leaks to the user and into replayed history, the
 * same leak the thought-part exclusion prevents on the request
 * side. Only a leading block is stripped (a `<think>` mention
 * later in a genuine answer is content), and an unterminated
 * leading block is all reasoning, i.e. no answer at all.
 */
export function stripLeadingThinkBlock(text: string): string {
  const leadingWhitespace = text.length - text.trimStart().length;
  const rest = text.slice(leadingWhitespace);
  if (!rest.startsWith(THINK_OPEN)) {
    return text;
  }
  const close = rest.indexOf(THINK_CLOSE, THINK_OPEN.length);
  if (close < 0) {
    return "";
  }
  return rest.slice(close + THINK_CLOSE.length).replace(/^\r?\n/, "");
}

/**
 * Streaming counterpart of `stripLeadingThinkBlock`: the tag or
 * its closing counterpart can be split across NDJSON chunks, so
 * undecided prefixes are held back instead of leaking a partial
 * reasoning block chunk by chunk.
 */
class LeadingThinkFilter {
  private state: "undecided" | "in-think" | "passthrough" = "undecided";
  private held = "";

  push(chunk: string): string {
    if (this.state === "passthrough") {
      return chunk;
    }
    this.held += chunk;
    if (this.state === "undecided") {
      const rest = this.held.trimStart();
      if (rest.length < THINK_OPEN.length) {
        if (THINK_OPEN.startsWith(rest)) {
          return ""; // could still become <think>; hold
        }
      } else if (!rest.startsWith(THINK_OPEN)) {
        this.state = "passthrough";
        const out = this.held;
        this.held = "";
        return out;
      }
      if (!rest.startsWith(THINK_OPEN)) {
        this.state = "passthrough";
        const out = this.held;
        this.held = "";
        return out;
      }
      this.state = "in-think";
      this.held = rest.slice(THINK_OPEN.length);
    }
    // in-think: discard through the closing tag, holding back a
    // possible partial closing tag at the buffer tail.
    const close = this.held.indexOf(THINK_CLOSE);
    if (close >= 0) {
      const out = this.held
        .slice(close + THINK_CLOSE.length)
        .replace(/^\r?\n/, "");
      this.held = "";
      this.state = "passthrough";
      return out;
    }
    const keep = Math.min(this.held.length, THINK_CLOSE.length - 1);
    this.held = keep > 0 ? this.held.slice(-keep) : "";
    return "";
  }

  /** Whatever remains at end of stream (undecided prefix only). */
  flush(): string {
    if (this.state === "undecided") {
      const out = this.held;
      this.held = "";
      this.state = "passthrough";
      return out;
    }
    // Unterminated think block: reasoning only, no answer text.
    this.held = "";
    return "";
  }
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
  const errorDetail = serverErrorDetail(data["error"]);
  if (errorDetail !== undefined) {
    throw new Error(
      `Império local provider error: ${errorDetail} (fail-closed).`,
    );
  }
  if (data["done"] !== undefined && typeof data["done"] !== "boolean") {
    throw new Error(
      "Império local provider returned a non-boolean done flag " +
        "(fail-closed).",
    );
  }
  const doneReason = data["done_reason"];
  if (
    doneReason !== undefined &&
    doneReason !== "stop" &&
    doneReason !== "length"
  ) {
    // "load"/"unload"/"error"/anything unknown is not a completed
    // generation; mapping it to STOP masked a non-answer as final.
    throw new Error(
      `Império local provider returned unknown done_reason ` +
        `"${String(doneReason).slice(0, 64)}"; refusing to ` +
        "report it as a completed answer (fail-closed).",
    );
  }
  const message = data["message"];
  if (!isRecord(message)) {
    throw new Error(
      "Império local provider response carries no message; refusing " +
        "to report an empty success (fail-closed).",
    );
  }
  if (message["role"] !== undefined && message["role"] !== "assistant") {
    throw new Error(
      `Império local provider returned a message with role ` +
        `"${String(message["role"]).slice(0, 64)}" instead of ` +
        '"assistant"; refusing to present it as the model answer ' +
        "(fail-closed).",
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
  if (
    message["thinking"] !== undefined &&
    typeof message["thinking"] !== "string"
  ) {
    throw new Error(
      "Império local provider returned non-string thinking " + "(fail-closed).",
    );
  }
  if (
    message["images"] !== undefined &&
    !(Array.isArray(message["images"]) && message["images"].length === 0)
  ) {
    // Image output has no spelling in the text parts built below;
    // dropping it presented a partial answer as complete.
    throw new Error(
      "Império local provider returned message images it cannot " +
        "represent; refusing to drop them silently (fail-closed).",
    );
  }
  // `message.thinking` is reasoning: deliberately never copied
  // into parts/text. A leading <think> block in content is the
  // same reasoning inlined; strip it on the non-streaming path
  // (the streaming path filters incrementally before conversion).
  const rawText = (message["content"] as string | undefined) ?? "";
  const text = options.streamChunk ? rawText : stripLeadingThinkBlock(rawText);
  const parts: Part[] = [];
  if (text) {
    parts.push({ text });
  }
  const toolCalls = message["tool_calls"];
  if (toolCalls !== undefined && !Array.isArray(toolCalls)) {
    throw new Error(
      "Império local provider returned malformed tool_calls (fail-closed).",
    );
  }
  const seenCallIds = new Set<string>();
  for (const call of toolCalls ?? []) {
    const fn = isRecord(call) ? call["function"] : undefined;
    const name = isRecord(fn) ? fn["name"] : undefined;
    // A nameless tool call must not be dropped: the caller would see
    // a plain text answer where the model asked to run a tool. A
    // padded name matches no declaration and fails routing later
    // with no signal here.
    if (typeof name !== "string" || !name.trim() || name !== name.trim()) {
      throw new Error(
        "Império local provider returned a tool call without an " +
          "exact name; refusing to drop or trim it silently " +
          "(fail-closed).",
      );
    }
    const callId = isRecord(call) ? call["id"] : undefined;
    if (
      callId !== undefined &&
      (typeof callId !== "string" || !callId.trim() || callId !== callId.trim())
    ) {
      throw new Error(
        `Império local provider returned a malformed id for tool ` +
          `"${name}"; refusing to drop it silently (fail-closed).`,
      );
    }
    if (callId !== undefined) {
      if (seenCallIds.has(callId)) {
        throw new Error(
          `Império local provider returned duplicate tool call ` +
            `id "${callId}"; refusing ambiguous result matching ` +
            "(fail-closed).",
        );
      }
      seenCallIds.add(callId);
    }
    parts.push({
      functionCall: {
        ...(callId ? { id: callId } : {}),
        name,
        args: toolCallArgs((fn as Record<string, unknown>)["arguments"], name),
      },
    });
  }
  if (
    !options.streamChunk &&
    text.trim() === "" &&
    !parts.some((part) => part.functionCall)
  ) {
    // Whitespace-only counted as an answer here while the
    // streaming path already refused it as no substance.
    throw new Error(
      "Império local provider returned an empty message; refusing " +
        "to report an empty success (fail-closed).",
    );
  }
  if (
    data["model"] !== undefined &&
    (typeof data["model"] !== "string" || !data["model"].trim())
  ) {
    // A blank modelVersion breaks accounting/routing downstream;
    // absent still falls back to the requested model.
    throw new Error(
      "Império local provider returned a blank model (fail-closed).",
    );
  }
  const promptTokens = tokenCount(
    data["prompt_eval_count"],
    "prompt_eval_count",
  );
  const outputTokens = tokenCount(data["eval_count"], "eval_count");
  const isFinal = !options.streamChunk || data["done"] === true;
  return {
    candidates: [
      {
        content: { role: "model", parts },
        // A partial stream chunk is not finished: stamping STOP
        // on every chunk told consumers the answer had ended.
        ...(isFinal
          ? {
              finishReason: doneReason === "length" ? "MAX_TOKENS" : "STOP",
            }
          : {}),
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
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error(
        "Império local provider config must be an object (fail-closed).",
      );
    }
    if (
      config.env !== undefined &&
      (!config.env ||
        typeof config.env !== "object" ||
        Array.isArray(config.env))
    ) {
      throw new Error(
        "Império local provider env must be an object (fail-closed).",
      );
    }
    if (config.fetchFn !== undefined && typeof config.fetchFn !== "function") {
      // Accepted here, it crashed later masquerading as
      // "server unreachable".
      throw new Error(
        "Império local provider fetchFn must be a function (fail-closed).",
      );
    }
    const env = config.env ?? process.env;
    let allowRemote = config.allowRemote;
    if (allowRemote === undefined) {
      const rawAllowRemote = env["IMPERIO_LOCAL_ALLOW_REMOTE"];
      if (
        rawAllowRemote !== undefined &&
        rawAllowRemote !== "true" &&
        rawAllowRemote !== "false"
      ) {
        // "yes"/"1"/"TRUE" used to read as false in silence: the
        // operator believed remote was allowed (or the reverse)
        // with no signal. Only the documented spellings count.
        throw new Error(
          'IMPERIO_LOCAL_ALLOW_REMOTE must be "true" or "false" ' +
            "(fail-closed).",
        );
      }
      allowRemote = rawAllowRemote === "true";
    } else if (typeof allowRemote !== "boolean") {
      // A truthy non-boolean ("false" from a JS caller) used to
      // allow remote endpoints: the exact opposite of its spelling.
      throw new Error("allowRemote must be a boolean (fail-closed).");
    }
    this.baseUrl = validateImperioLocalBaseUrl(
      config.baseUrl ??
        env["IMPERIO_LOCAL_BASE_URL"] ??
        IMPERIO_LOCAL_DEFAULT_BASE_URL,
      allowRemote,
    );
    for (const [field, value] of [
      ["model", config.model ?? env["IMPERIO_LOCAL_MODEL"]],
      ["embedModel", config.embedModel ?? env["IMPERIO_LOCAL_EMBED_MODEL"]],
    ] as const) {
      if (value !== undefined && typeof value !== "string") {
        throw new Error(
          `Império local provider ${field} must be a string ` +
            "(fail-closed).",
        );
      }
    }
    this.model = (config.model ?? env["IMPERIO_LOCAL_MODEL"])?.trim();
    this.embedModel = (
      config.embedModel ?? env["IMPERIO_LOCAL_EMBED_MODEL"]
    )?.trim();
    const envTimeout = env["IMPERIO_LOCAL_TIMEOUT_MS"];
    if (
      config.timeoutMs === undefined &&
      envTimeout !== undefined &&
      envTimeout !== "" &&
      !/^\d+$/.test(envTimeout)
    ) {
      // Number() also accepts "1e3", "0x10" and " 1000 ": spellings
      // no operator documentation promises, silently reinterpreted.
      throw new Error(
        "IMPERIO_LOCAL_TIMEOUT_MS must be a decimal integer " +
          "(fail-closed).",
      );
    }
    const timeoutRaw =
      config.timeoutMs ??
      (envTimeout ? Number(envTimeout) : DEFAULT_TIMEOUT_MS);
    if (
      !Number.isSafeInteger(timeoutRaw) ||
      timeoutRaw <= 0 ||
      timeoutRaw > MAX_TIMEOUT_MS
    ) {
      // Above the cap used to be silently clamped: the operator's
      // configured timeout was not the timeout in effect.
      throw new Error(
        `Invalid local provider timeout: ${String(timeoutRaw)} ` +
          `(must be 1..${MAX_TIMEOUT_MS}ms; ` +
          "IMPERIO_LOCAL_TIMEOUT_MS / timeoutMs, fail-closed).",
      );
    }
    this.timeoutMs = timeoutRaw;
    this.fetchFn = config.fetchFn ?? fetch;
  }

  private assertModelName(model: string): string {
    if (/[\u0000-\u001f\u007f]/.test(model)) {
      // Control characters in a model name are a bad paste;
      // forwarding them queries a model nobody configured.
      throw new Error(
        "Império local provider model contains control " +
          "characters (fail-closed).",
      );
    }
    return model;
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
    return this.assertModelName(model);
  }

  private resolveEmbedModel(requestModel?: string): string {
    // Previously an empty embedModel bypassed resolveModel entirely
    // (`"" ?? ...` keeps "") and was sent to the server as-is.
    const model = this.embedModel ?? this.resolveModel(requestModel);
    if (model) {
      this.assertModelName(model);
    }
    if (!model) {
      throw new Error(
        "Império local provider has no embed model: set " +
          "IMPERIO_LOCAL_EMBED_MODEL or IMPERIO_LOCAL_MODEL " +
          "(fail-closed, no default invented).",
      );
    }
    return model;
  }

  /**
   * Translate a body-read failure: caller cancellation stays
   * cancellation, our timeout becomes a clear timeout error
   * (previously both surfaced raw, or were swallowed into an
   * HTTP-error message, once headers had arrived).
   */
  private bodyReadError(
    error: unknown,
    abortSignal: AbortSignal | undefined,
    timeoutSignal: AbortSignal,
  ): unknown {
    if (abortSignal?.aborted) {
      return abortSignal.reason ?? error;
    }
    if (timeoutSignal.aborted) {
      return new Error(
        `Império local provider timed out after ${this.timeoutMs}ms ` +
          `at ${this.baseUrl.origin}. No cloud fallback is ` +
          "attempted (fail-closed).",
      );
    }
    return error;
  }

  private async post(
    path: string,
    body: unknown,
    abortSignal?: AbortSignal,
  ): Promise<{
    response: Response;
    signal: AbortSignal;
    timeoutSignal: AbortSignal;
  }> {
    assertImperioAbortSignal(abortSignal);
    // Preserve a path prefix in the base URL (e.g. a local reverse proxy
    // at http://127.0.0.1:11434/ollama): `new URL('/api/chat', base)`
    // would silently drop it. Join through the pathname setter,
    // never as a relative reference: a "//host" prefix would
    // otherwise resolve protocol-relative and leave the validated
    // origin (validateImperioLocalBaseUrl also rejects it).
    const prefix = this.baseUrl.pathname.replace(/\/+$/, "");
    const url = new URL(this.baseUrl);
    url.pathname = `${prefix}${path}`;
    let serialized: string;
    try {
      serialized = JSON.stringify(body);
    } catch {
      // Circular/BigInt tool arguments or schemas: refuse here
      // instead of leaking a raw serializer TypeError.
      throw new Error(
        "Império local provider request is not JSON-serializable " +
          "(fail-closed).",
      );
    }
    let response: Response;
    const timeoutSignal = AbortSignal.timeout(this.timeoutMs);
    const signal = abortSignal
      ? AbortSignal.any([timeoutSignal, abortSignal])
      : timeoutSignal;
    try {
      response = await this.fetchFn(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: serialized,
        // A redirect could silently leave the validated loopback host.
        redirect: "error",
        // The caller's abortSignal was previously ignored entirely:
        // cancellation (and the BaseLlmClient abort contract) did
        // nothing while the local request ran to completion.
        signal,
      });
    } catch (error) {
      // Cancellation is not "server unreachable": preserve it so
      // callers do not retry/report a user abort as an outage.
      if (abortSignal?.aborted) {
        throw abortSignal.reason ?? error;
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
    validateLocalFetchResponse(response, this.baseUrl);
    if (!response.ok) {
      let detail = "";
      try {
        detail = (
          await readBoundedResponseText(response, 4096, {
            truncate: true,
            signal,
          })
        )
          .replace(/[\u0000-\u001f\u007f]+/g, " ")
          .slice(0, 500);
      } catch (error) {
        // A stalled error body must not hang past cancellation,
        // and cancellation/timeout must not be masked as the
        // HTTP status. Any other detail-read failure is noise:
        // the status is the real signal.
        if (abortSignal?.aborted || timeoutSignal.aborted) {
          throw this.bodyReadError(error, abortSignal, timeoutSignal);
        }
        detail = "";
      }
      throw new Error(
        `Império local provider error: HTTP ${response.status} from ` +
          `${url.pathname}${detail ? `: ${detail}` : ""} (fail-closed).`,
      );
    }
    return { response, signal, timeoutSignal };
  }

  private async readJson<T>(
    posted: {
      response: Response;
      signal: AbortSignal;
      timeoutSignal: AbortSignal;
    },
    abortSignal?: AbortSignal,
  ): Promise<T> {
    let text: string;
    try {
      text = await readBoundedResponseText(
        posted.response,
        MAX_RESPONSE_BYTES,
        { signal: posted.signal },
      );
    } catch (error) {
      throw this.bodyReadError(error, abortSignal, posted.timeoutSignal);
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
    if (!request || typeof request !== "object" || Array.isArray(request)) {
      throw new Error(
        "Império local provider received a malformed request " +
          "(fail-closed).",
      );
    }
    if (
      request.config !== undefined &&
      (typeof request.config !== "object" ||
        request.config === null ||
        Array.isArray(request.config))
    ) {
      // A non-object config was silently treated as "no config":
      // every option the caller believed was set vanished.
      throw new Error(
        "Império local provider received non-object config " + "(fail-closed).",
      );
    }
    const model = this.resolveModel(request.model);
    const cfg = request.config;
    // Shape gates for the fields checked by truthiness/length
    // below: a string stopSequences/responseModalities crashed
    // raw on .every, a numeric safetySettings/labels/httpOptions
    // has no length/keys and was silently ignored, and a
    // non-object thinking/tool config read as "nothing set".
    for (const [field, value] of [
      ["stopSequences", cfg?.stopSequences],
      ["responseModalities", cfg?.responseModalities],
      ["safetySettings", cfg?.safetySettings],
    ] as const) {
      if (value !== undefined && !Array.isArray(value)) {
        throw new Error(
          `Império local provider received non-array ${field} ` +
            "(fail-closed).",
        );
      }
    }
    for (const [field, value] of [
      ["thinkingConfig", cfg?.thinkingConfig],
      ["toolConfig", cfg?.toolConfig],
      ["functionCallingConfig", cfg?.toolConfig?.functionCallingConfig],
      ["automaticFunctionCalling", cfg?.automaticFunctionCalling],
      ["httpOptions", cfg?.httpOptions],
      ["labels", cfg?.labels],
    ] as const) {
      if (value !== undefined && !isRecord(value)) {
        throw new Error(
          `Império local provider received non-object ${field} ` +
            "(fail-closed).",
        );
      }
    }
    assertImperioAbortSignal(cfg?.abortSignal);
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
    // Values the server would silently clamp/truncate instead of
    // honoring: a fractional topK/seed, a probability outside
    // [0,1], a negative temperature.
    if (
      (cfg?.temperature !== undefined && cfg.temperature < 0) ||
      (cfg?.topP !== undefined && (cfg.topP < 0 || cfg.topP > 1)) ||
      (cfg?.topK !== undefined &&
        (!Number.isSafeInteger(cfg.topK) || cfg.topK < 0)) ||
      (cfg?.seed !== undefined && !Number.isSafeInteger(cfg.seed))
    ) {
      throw new Error(
        "Império local provider received an out-of-range sampling " +
          "option (temperature/topP/topK/seed); refusing to let " +
          "the server clamp it silently (fail-closed).",
      );
    }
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
    // Config the local wire protocol cannot express must not be
    // silently dropped when dropping it changes semantics:
    // toolConfig NONE/ANY (the model could call a forbidden tool,
    // or not call a required one), non-text modalities, cached
    // content (context the caller believes is present), logprobs
    // (data the caller expects back). AUTO tool choice and TEXT
    // modality are the defaults this provider already implements.
    const functionCalling = cfg?.toolConfig?.functionCallingConfig;
    if (
      (functionCalling?.mode !== undefined &&
        functionCalling.mode !== "AUTO" &&
        functionCalling.mode !== "MODE_UNSPECIFIED") ||
      functionCalling?.allowedFunctionNames?.length
    ) {
      throw new Error(
        "Império local provider cannot honor toolConfig " +
          "function-calling restrictions; refusing to silently " +
          "ignore them (fail-closed).",
      );
    }
    if (
      cfg?.responseModalities?.length &&
      !cfg.responseModalities.every((modality) => modality === "TEXT")
    ) {
      throw new Error(
        "Império local provider cannot honor non-TEXT " +
          "responseModalities; refusing to silently return text " +
          "(fail-closed).",
      );
    }
    if (cfg?.cachedContent) {
      throw new Error(
        "Império local provider cannot honor cachedContent; " +
          "refusing to answer without that context (fail-closed).",
      );
    }
    if (cfg?.responseLogprobs || cfg?.logprobs !== undefined) {
      throw new Error(
        "Império local provider cannot honor logprobs; " +
          "refusing to silently omit them (fail-closed).",
      );
    }
    // Remaining GenerateContentConfig fields the local wire cannot
    // express were silently dropped: thinking budget/level and
    // includeThoughts (reasoning the caller asked to see or to
    // bound), automatic function calling (an SDK-side tool loop
    // the caller believes is running), httpOptions (headers /
    // baseUrl / timeout overrides), media/speech/image/routing/
    // model-selection config, audio timestamps, and labels
    // (attribution). Documented no-op spellings stay accepted:
    // includeThoughts:false is what this provider already does,
    // automaticFunctionCalling {disable:true} is its behavior,
    // empty httpOptions/labels carry nothing to drop.
    const thinking = cfg?.thinkingConfig;
    const automaticCalling = cfg?.automaticFunctionCalling;
    const unhonorable =
      (thinking !== undefined &&
        (thinking.includeThoughts === true ||
          thinking.thinkingBudget !== undefined ||
          thinking.thinkingLevel !== undefined)) ||
      (automaticCalling !== undefined && automaticCalling.disable !== true) ||
      (cfg?.httpOptions !== undefined &&
        Object.keys(cfg.httpOptions).length > 0) ||
      (cfg?.labels !== undefined && Object.keys(cfg.labels).length > 0) ||
      (cfg?.mediaResolution !== undefined &&
        cfg.mediaResolution !== "MEDIA_RESOLUTION_UNSPECIFIED") ||
      cfg?.speechConfig !== undefined ||
      cfg?.imageConfig !== undefined ||
      cfg?.routingConfig !== undefined ||
      cfg?.modelSelectionConfig !== undefined ||
      cfg?.audioTimestamp === true;
    if (unhonorable) {
      throw new Error(
        "Império local provider cannot honor thinkingConfig / " +
          "automaticFunctionCalling / httpOptions / labels / " +
          "media, speech, image, routing or model-selection " +
          "config; refusing to silently ignore it (fail-closed).",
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
    if (schema !== undefined) {
      // Same rule as tool parameters: serialization must not
      // silently rewrite the declared schema (NaN -> null,
      // functions dropped) before the server enforces it.
      assertImperioJsonValue(schema, "the response schema");
    }
    if (schema !== undefined && cfg?.responseMimeType === "text/plain") {
      // Contradictory config: the schema forces structured JSON
      // while the mime type promises plain text. Previously the
      // schema silently won.
      throw new Error(
        "Império local provider received a response schema with " +
          "responseMimeType text/plain; refusing to pick one " +
          "silently (fail-closed).",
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
      abortSignal,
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
    const posted = await this.post("/api/chat", body, abortSignal);
    const response = posted.response;
    if (!response.body) {
      throw new Error(
        "Império local provider returned no stream body (fail-closed).",
      );
    }
    const reader = response.body.getReader();
    // Fatal, same rule as readBoundedResponseText: invalid UTF-8
    // must not be silently replaced inside answer text.
    const decoder = new TextDecoder("utf-8", { fatal: true });
    const translateError = (error: unknown): unknown =>
      this.bodyReadError(error, abortSignal, posted.timeoutSignal);
    const decodeChunk = (value?: Uint8Array): string => {
      try {
        return value
          ? decoder.decode(value, { stream: true })
          : decoder.decode();
      } catch (error) {
        if (error instanceof TypeError && !posted.signal.aborted) {
          throw new Error(
            "Império local provider stream is not valid UTF-8 " +
              "(fail-closed).",
          );
        }
        throw error;
      }
    };
    const generator =
      async function* (): AsyncGenerator<GenerateContentResponse> {
        let buffer = "";
        let bytes = 0;
        let sawChunk = false;
        let sawDone = false;
        let sawSubstance = false;
        const seenStreamCallIds = new Set<string>();
        const thinkFilter = new LeadingThinkFilter();
        const parseLine = (line: string): GenerateContentResponse => {
          if (sawDone) {
            // done=true is terminal. Anything after it is a
            // protocol violation, not more answer text.
            throw new Error(
              "Império local provider stream sent data after " +
                "done=true; refusing to present it as answer " +
                "(fail-closed).",
            );
          }
          let chunk: unknown;
          try {
            chunk = JSON.parse(line) as unknown;
          } catch {
            throw new Error(
              "Império local provider returned invalid stream JSON (fail-closed).",
            );
          }
          let toConvert = chunk;
          if (isRecord(chunk) && isRecord(chunk["message"])) {
            const message = chunk["message"];
            if (typeof message["content"] === "string") {
              let filtered = thinkFilter.push(message["content"]);
              if (chunk["done"] === true) {
                filtered += thinkFilter.flush();
              }
              toConvert = {
                ...chunk,
                message: { ...message, content: filtered },
              };
            }
          }
          const converted = toGenerateContentResponse(toConvert, model, {
            streamChunk: true,
          });
          // Duplicate ids within one chunk are refused during
          // conversion; across chunks they would make consumers
          // execute/match the same call twice.
          for (const call of converted.functionCalls ?? []) {
            if (call.id === undefined) {
              continue;
            }
            if (seenStreamCallIds.has(call.id)) {
              throw new Error(
                `Império local provider stream returned duplicate ` +
                  `tool call id "${call.id}"; refusing ambiguous ` +
                  "result matching (fail-closed).",
              );
            }
            seenStreamCallIds.add(call.id);
          }
          if (isRecord(chunk) && chunk["done"] === true) {
            sawDone = true;
          }
          sawChunk = true;
          if (
            (converted.text && converted.text.trim() !== "") ||
            converted.functionCalls?.length
          ) {
            sawSubstance = true;
          }
          return converted;
        };
        let onAbort: (() => void) | undefined;
        const aborted = new Promise<never>((_resolve, reject) => {
          onAbort = () => {
            // Reject before cancelling (see readBoundedResponseText).
            reject(
              posted.signal.reason ??
                new Error("Império local provider stream aborted."),
            );
            void reader.cancel().catch(() => undefined);
          };
          posted.signal.addEventListener("abort", onAbort, {
            once: true,
          });
        });
        aborted.catch(() => undefined);
        try {
          if (posted.signal.aborted) {
            // Abort/timeout landed between post() and the first
            // next(): the listener above was registered on an
            // already-aborted signal and will never fire, so a
            // body not bound to the signal (custom fetch/proxy)
            // hung past cancellation instead of failing here.
            throw translateError(
              posted.signal.reason ??
                new Error("Império local provider stream aborted."),
            );
          }
          for (;;) {
            let result: ReadableStreamReadResult<Uint8Array>;
            try {
              result = await Promise.race([reader.read(), aborted]);
            } catch (error) {
              throw translateError(error);
            }
            const { done, value } = result;
            if (done) break;
            if (!(value instanceof Uint8Array)) {
              // Same cap bypass as readBoundedResponseText: a
              // string chunk made bytes NaN and the limit vanish.
              throw new Error(
                "Império local provider stream yielded a non-byte " +
                  "chunk (fail-closed).",
              );
            }
            bytes += value.byteLength;
            if (bytes > MAX_RESPONSE_BYTES) {
              throw new Error(
                "Império local provider stream exceeds size limit (fail-closed).",
              );
            }
            buffer += decodeChunk(value);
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
          buffer += decodeChunk();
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
          // A stream of empty/whitespace/thinking-only chunks is
          // the streaming spelling of the empty message the
          // non-streaming path already refuses.
          if (!sawSubstance) {
            throw new Error(
              "Império local provider stream carried no answer " +
                "content; refusing to report an empty success " +
                "(fail-closed).",
            );
          }
        } finally {
          if (onAbort) {
            posted.signal.removeEventListener("abort", onAbort);
          }
          // Release the connection on error, size-cap, and early
          // consumer break alike; previously the reader was leaked.
          await reader.cancel().catch(() => undefined);
          reader.releaseLock();
        }
      };
    const inner = generator();
    // An async generator that is returned/thrown before its first
    // next() never runs its finally block, so the connection
    // leaked until timeout. The wrapper owns that case.
    let started = false;
    let closedBeforeStart = false;
    const closeBeforeStart = async (): Promise<void> => {
      if (closedBeforeStart) return;
      closedBeforeStart = true;
      await reader.cancel().catch(() => undefined);
      reader.releaseLock();
    };
    const wrapped = {
      async next(
        ...args: [] | [unknown]
      ): Promise<IteratorResult<GenerateContentResponse>> {
        if (closedBeforeStart) {
          // return()/throw() before the first next() already
          // closed the connection; starting the inner generator
          // now would read from a released reader and throw
          // instead of reporting done, breaking the iterator
          // protocol.
          return {
            done: true,
            value: undefined,
          } as IteratorResult<GenerateContentResponse>;
        }
        started = true;
        return inner.next(...args);
      },
      async return(
        value?: unknown,
      ): Promise<IteratorResult<GenerateContentResponse>> {
        if (!started) {
          await closeBeforeStart();
          return {
            done: true,
            value,
          } as IteratorResult<GenerateContentResponse>;
        }
        return inner.return(value as GenerateContentResponse);
      },
      async throw(
        error: unknown,
      ): Promise<IteratorResult<GenerateContentResponse>> {
        if (!started) {
          await closeBeforeStart();
          throw error;
        }
        return inner.throw(error);
      },
      [Symbol.asyncIterator]() {
        return this;
      },
    };
    return wrapped as AsyncGenerator<GenerateContentResponse>;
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
    if (
      !request ||
      typeof request !== "object" ||
      Array.isArray(request) ||
      (request.config !== undefined &&
        (typeof request.config !== "object" ||
          request.config === null ||
          Array.isArray(request.config)))
    ) {
      throw new Error(
        "Império local provider received a malformed embed " +
          "request (fail-closed).",
      );
    }
    assertImperioAbortSignal(request.config?.abortSignal);
    const model = this.resolveEmbedModel(request.model);
    const rawContents = Array.isArray(request.contents)
      ? request.contents
      : [request.contents];
    const input = rawContents.map((c) => {
      if (typeof c === "string") {
        return c;
      }
      if (isRecord(c) && ("parts" in c || "role" in c)) {
        assertNotHybridContent(c);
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
    const embedConfig = request.config;
    if (
      (embedConfig?.taskType &&
        embedConfig.taskType !== "TASK_TYPE_UNSPECIFIED") ||
      embedConfig?.title ||
      embedConfig?.autoTruncate === true ||
      (embedConfig?.mimeType !== undefined &&
        embedConfig.mimeType !== "text/plain") ||
      (embedConfig?.httpOptions !== undefined &&
        Object.keys(embedConfig.httpOptions).length > 0)
    ) {
      // taskType/title change embedding semantics, autoTruncate
      // asks to silently shorten over-long input, a non-text
      // mimeType promises multimodal input, httpOptions carries
      // headers/baseUrl overrides: none reach the local wire.
      // TASK_TYPE_UNSPECIFIED / text/plain / autoTruncate:false
      // are the no-op spellings and stay accepted.
      throw new Error(
        "Império local provider cannot honor embed taskType/" +
          "title/autoTruncate/mimeType/httpOptions; refusing to " +
          "silently ignore them (fail-closed).",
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
        {
          model,
          input,
          // Actually ask for the dimension instead of only
          // rejecting the answer afterwards; the validation
          // below still catches a server that ignores it.
          ...(outputDimensionality !== undefined
            ? { dimensions: outputDimensionality }
            : {}),
        },
        request.config?.abortSignal,
      ),
      request.config?.abortSignal,
    );
    if (!isRecord(data) || !Array.isArray(data["embeddings"])) {
      const detail =
        (isRecord(data) && serverErrorDetail(data["error"])) ||
        "no embeddings returned";
      throw new Error(
        `Império local provider embed error: ${detail} (fail-closed).`,
      );
    }
    const embedError = serverErrorDetail(data["error"]);
    if (embedError !== undefined) {
      throw new Error(
        `Império local provider embed error: ${embedError} (fail-closed).`,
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
    // A batch whose vectors disagree on dimension misaligns
    // every downstream lookup even when no dimension was asked.
    const dimension = validated[0]?.length;
    if (validated.some((values) => values.length !== dimension)) {
      throw new Error(
        "Império local provider embed error: embeddings in one " +
          "batch have differing dimensions (fail-closed).",
      );
    }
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
