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
 * no prompt text; inline/file data is refused instead of silently
 * dropped (fail-closed), matching the local provider rule.
 */
export function imperioTextFromParts(
  parts: readonly ImperioPartLike[] | undefined,
  role: string,
): string {
  const texts: string[] = [];
  for (const part of parts ?? []) {
    if (typeof part.text === "string") {
      texts.push(part.text);
    } else if (part.functionCall || part.functionResponse) {
      continue;
    } else if (part.inlineData || part.fileData) {
      throw new Error(
        `Império provider does not support inline/file data parts ` +
          `(role=${role}); refusing to silently drop content (fail-closed).`,
      );
    }
    // Other part kinds (e.g. thought signatures) carry no prompt text.
  }
  return texts.join("");
}

/** Tool calls declared in legacy parts, in order, nameless ones skipped. */
export function imperioToolCallsFromParts(
  parts: readonly ImperioPartLike[] | undefined,
): ImperioToolCall[] {
  const calls: ImperioToolCall[] = [];
  for (const part of parts ?? []) {
    const name = part.functionCall?.name;
    if (typeof name === "string" && name) {
      const args = part.functionCall?.args;
      calls.push({ name, args: isRecord(args) ? args : {} });
    }
  }
  return calls;
}

/** Tool-result messages declared in legacy parts, in order. */
export function imperioToolResultsFromParts(
  parts: readonly ImperioPartLike[] | undefined,
): ImperioChatMessage[] {
  const messages: ImperioChatMessage[] = [];
  for (const part of parts ?? []) {
    if (part.functionResponse) {
      const response = part.functionResponse.response;
      messages.push({
        role: "tool",
        content:
          typeof response === "string"
            ? response
            : JSON.stringify(response ?? {}),
      });
    }
  }
  return messages;
}

/**
 * Convert one legacy-contract content (role + parts) into Império
 * messages, in order: the main message first (text and/or tool calls),
 * then one `tool` message per tool result. This is the single
 * conversion every Império provider uses; providers must not re-derive
 * role mapping or part handling locally (no duplicated message model).
 * Legacy role `model` becomes `assistant`; anything else is `user`.
 * Inline/file data fails closed via `imperioTextFromParts`.
 */
export function imperioMessagesFromContent(
  role: string | undefined,
  parts: readonly ImperioPartLike[] | undefined,
): ImperioChatMessage[] {
  const imperioRole: ImperioChatRole = role === "model" ? "assistant" : "user";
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
