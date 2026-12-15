/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Config } from "../config/config.js";
import { validateImperioLocalBaseUrl } from "../providers/imperio/imperioLocalContentGenerator.js";
import type { ImperioPartLike } from "../providers/imperio/imperioTypes.js";
import { debugLogger } from "../utils/debugLogger.js";

/**
 * Structural content shape accepted by the local classifier client.
 * Deliberately not imported from the legacy Google SDK: callers passing
 * legacy `Content` objects still satisfy this shape, and the heart
 * keeps one less SDK dependency outside the legacy adapter.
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
const MAX_RESPONSE_BYTES = 1024 * 1024;

/**
 * A client for making single, non-streaming calls to the local
 * LiteRT-LM server and expecting a JSON response.
 *
 * Heart migration: this used to construct the legacy Google SDK with a
 * dummy API key just to talk to a local endpoint. It now speaks the
 * same local wire protocol directly over fetch — no SDK runtime, no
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
    const gemmaModelRouterSettings = config.getGemmaModelRouterSettings();
    const host = gemmaModelRouterSettings.classifier!.host!;
    this.model = gemmaModelRouterSettings.classifier!.model!;
    this.baseUrl = validateImperioLocalBaseUrl(
      host,
      true,
      "local LiteRT-LM host",
    );
    this.fetchFn = deps.fetchFn ?? fetch;
    this.timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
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
    const wireContents = contents.map((c) => ({
      role: c.role,
      parts: c.parts
        ? c.parts.map((p) => ({
            text: typeof p.text === "string" ? p.text : undefined,
          }))
        : [],
    }));

    if (reminder) {
      const lastContent = wireContents.at(-1);
      if (lastContent?.role === "user" && lastContent.parts?.[0]?.text) {
        lastContent.parts[0].text += `\n\n${reminder}`;
      }
    }

    try {
      // Preserve a path prefix in the configured host, same rule as the
      // Império local provider: `new URL('/v1beta/...', base)` would
      // silently drop it.
      const prefix = this.baseUrl.pathname.replace(/\/+$/, "");
      const model = this.model.replace(/^models\//, "");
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
        const detail = (await response.text().catch(() => "")).slice(0, 500);
        throw new Error(
          `Local LiteRT-LM error: HTTP ${response.status}` +
            `${detail ? `: ${detail}` : ""} (fail-closed).`,
        );
      }
      const raw = await response.text();
      if (raw.length > MAX_RESPONSE_BYTES) {
        throw new Error(
          "Local LiteRT-LM response exceeds size limit (fail-closed).",
        );
      }
      let data: {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: unknown }> };
        }>;
      };
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        throw new Error("Local LiteRT-LM returned invalid JSON (fail-closed).");
      }
      const text = (data.candidates?.[0]?.content?.parts ?? [])
        .map((part) => (typeof part.text === "string" ? part.text : ""))
        .join("");
      if (!text) {
        throw new Error("Invalid response from Local LLM API: No text found");
      }

      const parsed: unknown = JSON.parse(text);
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
