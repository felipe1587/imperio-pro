/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Império-owned chat types (heart migration, Phase 2 preparation).
 *
 * This is the single internal vocabulary for the Império provider: roles,
 * messages, tool calls and streamed chunks are named and shaped by us,
 * not by the legacy Google SDK. The legacy `ContentGenerator` contract
 * still carries `@google/genai` shapes at the boundary; conversion from
 * those shapes happens once, here, structurally — this file imports no
 * Google type, so the heart can drop the SDK import area by area without
 * inventing a second message model per provider.
 */

export type ImperioChatRole = "system" | "user" | "assistant" | "tool";

export interface ImperioToolCall {
  name: string;
  args: Record<string, unknown>;
}

export interface ImperioChatMessage {
  role: ImperioChatRole;
  content: string;
  toolCalls?: ImperioToolCall[];
}

export interface ImperioToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export type ImperioFinishReason = "stop" | "length" | "tool-calls" | "error";

export interface ImperioUsage {
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface ImperioChatChunk {
  model?: string;
  text: string;
  toolCalls: ImperioToolCall[];
  done: boolean;
  finishReason: ImperioFinishReason;
  usage: ImperioUsage;
}

/**
 * Structural view of a legacy contract part. Deliberately not imported
 * from the Google SDK: any object with these fields converts, and the
 * adapter boundary is the only place that knows the legacy spelling.
 */
export interface ImperioPartLike {
  text?: unknown;
  thought?: unknown;
  thoughtSignature?: unknown;
  functionCall?: { name?: unknown; args?: unknown } | null;
  functionResponse?: { response?: unknown } | null;
  inlineData?: { data?: unknown; mimeType?: unknown } | null;
  fileData?: { fileUri?: unknown; mimeType?: unknown } | null;
  executableCode?: unknown;
  codeExecutionResult?: unknown;
}

/** Império-owned part shape written by our converters (no legacy SDK type). */
export interface ImperioPart {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  inlineData?: { data: string; mimeType: string };
  fileData?: { fileUri: string; mimeType?: string };
}

/**
 * Império-owned content shape (role + parts): the heart's history and
 * conversion boundary use this instead of importing the legacy Google
 * SDK `Content` type. Legacy contents remain structurally assignable.
 */
export interface ImperioContent {
  role?: string;
  parts?: ImperioPartLike[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Extract prompt text from legacy parts. Tool call/response parts carry
 * no prompt text; thought parts are model reasoning, never prompt text,
 * so they are excluded instead of leaking into the next request;
 * inline/file data and code-execution parts are refused instead of
 * silently dropped (fail-closed), matching the local provider rule.
 * The unsupported-part check runs first: a part carrying both a tool
 * call and inline data must not slip the data past by being skipped
 * as a tool part.
 */
export function imperioTextFromParts(
  parts: readonly ImperioPartLike[] | undefined,
  role: string,
): string {
  const texts: string[] = [];
  for (const part of parts ?? []) {
    if (!isRecord(part)) {
      throw new Error(
        `Império provider received a malformed content part ` +
          `(role=${role}); refusing to guess (fail-closed).`,
      );
    }
    if (
      part.inlineData ||
      part.fileData ||
      part.executableCode ||
      part.codeExecutionResult
    ) {
      throw new Error(
        `Império provider does not support inline/file data parts ` +
          `(role=${role}); refusing to silently drop content (fail-closed).`,
      );
    }
    if (part.thought === true) {
      continue;
    }
    if (part.text !== undefined) {
      if (typeof part.text !== "string") {
        throw new Error(
          `Império provider received a non-string text part ` +
            `(role=${role}); refusing to coerce it (fail-closed).`,
        );
      }
      texts.push(part.text);
    }
    // Tool call/response and thought-signature parts carry no prompt text.
  }
  return texts.join("");
}

/**
 * Tool calls declared in legacy parts, in order. A function call with
 * no usable name, or with non-object arguments, is refused instead of
 * being dropped or rewritten to `{}`: replaying a call with invented
 * arguments would misrepresent what was actually invoked (fail-closed).
 * Absent arguments are a legitimate no-argument call and become `{}`.
 */
export function imperioToolCallsFromParts(
  parts: readonly ImperioPartLike[] | undefined,
): ImperioToolCall[] {
  const calls: ImperioToolCall[] = [];
  for (const part of parts ?? []) {
    if (!part || typeof part !== "object" || !part.functionCall) {
      continue;
    }
    const name = part.functionCall.name;
    if (typeof name !== "string" || !name.trim()) {
      throw new Error(
        "Império provider received a function call without a name; " +
          "refusing to drop it silently (fail-closed).",
      );
    }
    const args = part.functionCall.args;
    if (args !== undefined && !isRecord(args)) {
      throw new Error(
        `Império provider received non-object arguments for tool ` +
          `"${name}"; refusing to replace them with {} (fail-closed).`,
      );
    }
    calls.push({ name, args: args ?? {} });
  }
  return calls;
}

/**
 * Tool-result messages declared in legacy parts, in order. A result
 * with no `response` payload is refused instead of inventing `{}`.
 */
export function imperioToolResultsFromParts(
  parts: readonly ImperioPartLike[] | undefined,
): ImperioChatMessage[] {
  const messages: ImperioChatMessage[] = [];
  for (const part of parts ?? []) {
    if (!part || typeof part !== "object" || !part.functionResponse) {
      continue;
    }
    if (
      !isRecord(part.functionResponse) ||
      !("response" in part.functionResponse)
    ) {
      throw new Error(
        "Império provider received a tool result without a response " +
          "payload; refusing to invent one (fail-closed).",
      );
    }
    const response = part.functionResponse.response;
    if (response === undefined) {
      throw new Error(
        "Império provider received a tool result without a response " +
          "payload; refusing to invent one (fail-closed).",
      );
    }
    let content: string;
    if (typeof response === "string") {
      content = response;
    } else {
      try {
        content = JSON.stringify(response);
      } catch {
        throw new Error(
          "Império provider received a tool result that is not " +
            "JSON-serializable; refusing to drop it (fail-closed).",
        );
      }
    }
    messages.push({ role: "tool", content });
  }
  return messages;
}

/**
 * Convert one legacy-contract content (role + parts) into Império
 * messages, in order: the main message first (text and/or tool calls),
 * then one `tool` message per tool result. This is the single
 * conversion every Império provider uses; providers must not re-derive
 * role mapping or part handling locally (no duplicated message model).
 * Legacy role `model` becomes `assistant`, `system` stays `system`
 * (never demoted to `user`), `function`/`tool` become `tool`, and an
 * unknown role throws instead of being silently treated as `user`.
 * Inline/file data fails closed via `imperioTextFromParts`.
 */
export function imperioMessagesFromContent(
  role: string | undefined,
  parts: readonly ImperioPartLike[] | undefined,
): ImperioChatMessage[] {
  let imperioRole: ImperioChatRole;
  if (role === undefined || role === "user") {
    imperioRole = "user";
  } else if (role === "model" || role === "assistant") {
    imperioRole = "assistant";
  } else if (role === "system") {
    imperioRole = "system";
  } else if (role === "tool" || role === "function") {
    imperioRole = "tool";
  } else {
    throw new Error(
      `Império provider received unknown content role "${role}"; ` +
        "refusing to treat it as user (fail-closed).",
    );
  }
  const toolCalls = imperioToolCallsFromParts(parts);
  const toolResults = imperioToolResultsFromParts(parts);
  const text = imperioTextFromParts(parts, imperioRole);
  const messages: ImperioChatMessage[] = [];
  if (text || toolCalls.length > 0 || toolResults.length === 0) {
    messages.push({
      role: imperioRole,
      content: text,
      ...(toolCalls.length > 0 ? { toolCalls } : {}),
    });
  }
  messages.push(...toolResults);
  return messages;
}
