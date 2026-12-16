/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Config } from "../config/config.js";
import {
  readBoundedResponseText,
  validateImperioLocalBaseUrl,
} from "../providers/imperio/imperioLocalContentGenerator.js";
import {
  imperioTextFromParts,
  type ImperioPartLike,
} from "../providers/imperio/imperioTypes.js";
import { debugLogger } from "../utils/debugLogger.js";

/**
 * Structural content shape accepted by the local classifier client.
 * Deliberately not imported from the legacy provider SDK: callers
 * passing legacy `Content` objects still satisfy this shape, and the
 * heart keeps one less SDK dependency outside the legacy adapter.
 * The class/file name and the `getGemmaModelRouterSettings` Config
 * accessor below are retained public/settings names (declared alias);
 * they name the local classifier the operator configured, and no
 * legacy SDK type or credential flows through them.
 */
export interface LocalLiteRtContent {
  role?: string;
  parts?: ImperioPartLike[];
}

export interface LocalLiteRtLmClientDeps {
  /** Injectable for tests; defaults to global fetch. */
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_TIMEOUT_MS = 600_000;
const MAX_RESPONSE_BYTES = 1024 * 1024;
const ALLOWED_ROLES = new Set(["user", "model", "system", "function"]);

/**
 * A client for making single, non-streaming calls to the local
 * LiteRT-LM server and expecting a JSON response.
 *
 * Heart migration: this used to construct the legacy provider SDK
 * with a dummy API key just to talk to a local endpoint. It now
 * speaks the same local wire protocol directly over fetch — no SDK runtime, no
 * credential read or invented, no cloud fallback. The host comes from
 * the operator's own classifier settings, so remote hosts are allowed
 * exactly as configured, but embedded credentials and non-http(s)
 * schemes are refused (fail-closed, shared validator, not duplicated).
 */
export class LocalLiteRtLmClient {
  private readonly baseUrl: URL;
  private readonly model: string;
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;

  constructor(config: Config, deps: LocalLiteRtLmClientDeps = {}) {
    const classifier = config.getGemmaModelRouterSettings()?.classifier;
    const host = classifier?.host;
    const model = classifier?.model;
    // Non-null assertions here turned missing settings into a crash
    // deep inside URL parsing / generateJson; refuse at construction.
    if (typeof host !== "string" || !host.trim()) {
      throw new Error(
        "Local LiteRT-LM classifier host is not configured " + "(fail-closed).",
      );
    }
    if (typeof model !== "string" || !model.trim()) {
      throw new Error(
        "Local LiteRT-LM classifier model is not configured " +
          "(fail-closed).",
      );
    }
    this.model = model.trim().replace(/^models\//, "");
    if (/\s/.test(this.model)) {
      // A model name with embedded whitespace/control characters is a
      // bad paste; percent-encoding it into the path would silently
      // query a different model than the operator configured.
      throw new Error(
        "Local LiteRT-LM classifier model contains whitespace " +
          "(fail-closed).",
      );
    }
    if (!this.model) {
      throw new Error(
        "Local LiteRT-LM classifier model is not configured " +
          "(fail-closed).",
      );
    }
    this.baseUrl = validateImperioLocalBaseUrl(
      host.trim(),
      true,
      "local LiteRT-LM host",
    );
    this.fetchFn = deps.fetchFn ?? fetch;
    const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      throw new Error(
        `Invalid Local LiteRT-LM timeout: ${String(timeoutMs)} ` +
          "(fail-closed).",
      );
    }
    this.timeoutMs = Math.min(timeoutMs, MAX_TIMEOUT_MS);
  }

  /**
   * Sends a prompt to the local model and expects a JSON object in response.
   * @param contents The history and current prompt.
   * @param systemInstruction The system prompt.
   * @returns A promise that resolves to the parsed JSON object.
   */
  async generateJson(
    contents: LocalLiteRtContent[],
    systemInstruction: string,
    reminder?: string,
    abortSignal?: AbortSignal,
  ): Promise<object> {
    if (!Array.isArray(contents) || contents.length === 0) {
      throw new Error("Local LiteRT-LM received empty contents (fail-closed).");
    }
    if (
      typeof systemInstruction !== "string" ||
      (reminder !== undefined && typeof reminder !== "string")
    ) {
      throw new Error(
        "Local LiteRT-LM received a non-string system instruction or " +
          "reminder; refusing to coerce it (fail-closed).",
      );
    }
    const wireContents = contents.map((c) => {
      if (!c || typeof c !== "object") {
        throw new Error(
          "Local LiteRT-LM received a malformed content entry " +
            "(fail-closed).",
        );
      }
      const role = c.role ?? "user";
      if (!ALLOWED_ROLES.has(role)) {
        throw new Error(
          `Local LiteRT-LM received unknown content role "${role}"; ` +
            "refusing to forward it as-is (fail-closed).",
        );
      }
      // Previously every non-text part became `{}` on the wire:
      // inline/file data and tool calls were silently dropped while
      // the classifier answered about content it never saw. The
      // shared extractor refuses inline/file data and excludes
      // thought text; tool parts are refused explicitly here.
      for (const part of c.parts ?? []) {
        if (part?.functionCall || part?.functionResponse) {
          throw new Error(
            "Local LiteRT-LM classifier does not support tool " +
              "call/result parts; refusing to drop them silently " +
              "(fail-closed).",
          );
        }
      }
      const text = imperioTextFromParts(c.parts, role);
      if (!text) {
        throw new Error(
          "Local LiteRT-LM received a content with no text " + "(fail-closed).",
        );
      }
      return { role, parts: [{ text }] };
    });

    if (reminder) {
      const lastContent = wireContents.at(-1);
      if (lastContent?.role !== "user") {
        // Dropping the reminder silently changes the classification
        // contract the caller asked for.
        throw new Error(
          "Local LiteRT-LM reminder requires a trailing user " +
            "content; refusing to drop it silently (fail-closed).",
        );
      }
      lastContent.parts[0].text += `\n\n${reminder}`;
    }

    try {
      // Preserve a path prefix in the configured host, same rule as the
      // Império local provider: `new URL('/v1beta/...', base)` would
      // silently drop it.
      const prefix = this.baseUrl.pathname.replace(/\/+$/, "");
      const model = this.model;
      const url = new URL(
        `${prefix}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        this.baseUrl.origin,
      );
      const timeoutSignal = AbortSignal.timeout(this.timeoutMs);
      const response = await this.fetchFn(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: wireContents,
          ...(systemInstruction
            ? {
                systemInstruction: {
                  parts: [{ text: systemInstruction }],
                },
              }
            : {}),
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0,
            maxOutputTokens: 256,
          },
        }),
        redirect: "error",
        signal: abortSignal
          ? AbortSignal.any([timeoutSignal, abortSignal])
          : timeoutSignal,
      });
      if (!response.ok) {
        const detail = (
          await readBoundedResponseText(response, 4096, {
            truncate: true,
            label: "Local LiteRT-LM",
          }).catch(() => "")
        ).slice(0, 500);
        throw new Error(
          `Local LiteRT-LM error: HTTP ${response.status}` +
            `${detail ? `: ${detail}` : ""} (fail-closed).`,
        );
      }
      const raw = await readBoundedResponseText(response, MAX_RESPONSE_BYTES, {
        label: "Local LiteRT-LM",
      });
      let data: {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              text?: unknown;
              thought?: unknown;
              functionCall?: unknown;
              functionResponse?: unknown;
            }>;
          };
        }>;
      };
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        throw new Error("Local LiteRT-LM returned invalid JSON (fail-closed).");
      }
      // A malformed envelope (JSON null, non-array candidates/parts)
      // is a fail-closed protocol error, not a raw TypeError from
      // property access on a shape the server never promised.
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error(
          "Local LiteRT-LM returned a malformed response envelope " +
            "(fail-closed).",
        );
      }
      if (
        data.candidates !== undefined &&
        !Array.isArray(data.candidates)
      ) {
        throw new Error(
          "Local LiteRT-LM returned non-array candidates (fail-closed).",
        );
      }
      const rawParts = data.candidates?.[0]?.content?.parts;
      if (rawParts !== undefined && !Array.isArray(rawParts)) {
        throw new Error(
          "Local LiteRT-LM returned non-array response parts " +
            "(fail-closed).",
        );
      }
      const responseParts = rawParts ?? [];
      for (const part of responseParts) {
        if (!part || typeof part !== "object") {
          throw new Error(
            "Local LiteRT-LM returned a malformed response part " +
              "(fail-closed).",
          );
        }
        if (part.functionCall || part.functionResponse) {
          // The classifier contract is one JSON object; a tool part
          // must not be silently ignored next to the text.
          throw new Error(
            "Local LiteRT-LM returned a tool call/result part where a " +
              "JSON object was required (fail-closed).",
          );
        }
        if (part.text !== undefined && typeof part.text !== "string") {
          throw new Error(
            "Local LiteRT-LM returned a non-string text part " +
              "(fail-closed).",
          );
        }
      }
      // Thought parts are model reasoning, never the answer: joining
      // them into the text corrupted the JSON parse (and leaked the
      // reasoning into the classification result), the same rule the
      // shared prompt extractor applies on the way in.
      const text = responseParts
        .filter((part) => part.thought !== true)
        .map((part) => (typeof part.text === "string" ? part.text : ""))
        .join("");
      if (!text) {
        throw new Error("Invalid response from Local LLM API: No text found");
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error(
          "Local LiteRT-LM returned non-JSON text where a JSON " +
            "object was required (fail-closed).",
        );
      }
      const isRecord = (val: unknown): val is Record<string, unknown> =>
        typeof val === "object" && val !== null && !Array.isArray(val);
      if (isRecord(parsed)) {
        return parsed;
      }
      throw new Error("Invalid JSON response format from Local LLM");
    } catch (error) {
      debugLogger.error(
        `[LocalLiteRtLmClient] Failed to generate content:`,
        error,
      );
      throw error;
    }
  }
}
