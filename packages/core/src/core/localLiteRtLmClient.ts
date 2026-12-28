/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Config } from '../config/config.js';
import {
  assertImperioAbortSignal,
  readBoundedResponseText,
  redactEchoedDetail,
  validateImperioLocalBaseUrl,
  validateLocalFetchResponse,
} from '../providers/imperio/imperioLocalContentGenerator.js';
import {
  assertImperioDenseArray,
  imperioTextFromParts,
  type ImperioPartLike,
} from '../providers/imperio/imperioTypes.js';
import { debugLogger } from '../utils/debugLogger.js';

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

/**
 * A blocked safety rating beside an otherwise complete answer
 * means the server flagged the prompt/answer; presenting the
 * surviving text as the classification hid that signal. The
 * envelope/part fields were already allowlisted; candidate,
 * content and promptFeedback fields were dropped silently.
 */
function assertNoBlockedSafetyRatings(value: unknown, label: string): void {
  if (value === undefined) {
    return;
  }
  if (!Array.isArray(value)) {
    throw new Error(
      `Local LiteRT-LM returned malformed ${label} safetyRatings ` +
        '(fail-closed).',
    );
  }
  for (const rating of value) {
    if (!rating || typeof rating !== 'object' || Array.isArray(rating)) {
      throw new Error(
        `Local LiteRT-LM returned malformed ${label} safetyRatings ` +
          '(fail-closed).',
      );
    }
    for (const field of ['category', 'probability']) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      const value = (rating as Record<string, unknown>)[field];
      if (value !== undefined && typeof value !== 'string') {
        throw new Error(
          `Local LiteRT-LM returned malformed ${label} safetyRatings ` +
            '(fail-closed).',
        );
      }
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    const blocked = (rating as Record<string, unknown>)['blocked'];
    if (blocked !== undefined && typeof blocked !== 'boolean') {
      throw new Error(
        `Local LiteRT-LM returned malformed ${label} safetyRatings ` +
          '(fail-closed).',
      );
    }
    if (blocked === true) {
      throw new Error(
        `Local LiteRT-LM returned a blocked ${label} safety ` +
          'rating (fail-closed).',
      );
    }
  }
}

const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_TIMEOUT_MS = 600_000;
const MAX_RESPONSE_BYTES = 1024 * 1024;
const ALLOWED_ROLES = new Set(['user', 'model', 'system', 'function']);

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
    if (
      !config ||
      typeof config !== 'object' ||
      typeof config.getGemmaModelRouterSettings !== 'function'
    ) {
      // A missing/malformed Config crashed raw on the accessor
      // instead of failing closed at construction.
      throw new Error('Local LiteRT-LM config is not available (fail-closed).');
    }
    if (!deps || typeof deps !== 'object' || Array.isArray(deps)) {
      throw new Error('Local LiteRT-LM deps must be an object (fail-closed).');
    }
    // Symbol-keyed and inherited fields are invisible to
    // Object.keys: a symbol option was silently dropped, and an
    // inherited fetchFn/timeoutMs (prototype chain) was honored
    // as if the caller had set it. Same own-property rule as
    // env/settings resolution in the Império provider.
    if (
      Object.getOwnPropertySymbols(deps).some(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
        (symbol) => (deps as Record<symbol, unknown>)[symbol] !== undefined,
      ) ||
      ('fetchFn' in deps && !Object.hasOwn(deps, 'fetchFn')) ||
      ('timeoutMs' in deps && !Object.hasOwn(deps, 'timeoutMs'))
    ) {
      throw new Error(
        'Local LiteRT-LM deps carry a symbol-keyed or inherited ' +
          'field; refusing to drop or honor it silently ' +
          '(fail-closed).',
      );
    }
    for (const key of Object.keys(deps)) {
      if (
        key !== 'fetchFn' &&
        key !== 'timeoutMs' &&
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
        (deps as Record<string, unknown>)[key] !== undefined
      ) {
        throw new Error(
          `Local LiteRT-LM cannot honor deps field "${key}"; ` +
            'refusing to silently drop it (fail-closed).',
        );
      }
    }
    const classifier = config.getGemmaModelRouterSettings()?.classifier;
    const host = classifier?.host;
    const model = classifier?.model;
    // Non-null assertions here turned missing settings into a crash
    // deep inside URL parsing / generateJson; refuse at construction.
    if (typeof host !== 'string' || !host.trim()) {
      throw new Error(
        'Local LiteRT-LM classifier host is not configured ' + '(fail-closed).',
      );
    }
    if (typeof model !== 'string' || !model.trim()) {
      throw new Error(
        'Local LiteRT-LM classifier model is not configured ' +
          '(fail-closed).',
      );
    }
    this.model = model.trim().replace(/^models\//, '');
    // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
    if (/[\s\u0000-\u001f\u007f]/.test(this.model)) {
      // A model name with embedded whitespace/control characters is a
      // bad paste; percent-encoding it into the path would silently
      // query a different model than the operator configured.
      throw new Error(
        'Local LiteRT-LM classifier model contains whitespace ' +
          '(fail-closed).',
      );
    }
    if (!this.model) {
      throw new Error(
        'Local LiteRT-LM classifier model is not configured ' +
          '(fail-closed).',
      );
    }
    this.baseUrl = validateImperioLocalBaseUrl(
      host.trim(),
      true,
      'local LiteRT-LM host',
    );
    if (deps.fetchFn !== undefined && typeof deps.fetchFn !== 'function') {
      throw new Error(
        'Local LiteRT-LM fetchFn must be a function (fail-closed).',
      );
    }
    this.fetchFn = deps.fetchFn ?? fetch;
    const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    if (
      !Number.isSafeInteger(timeoutMs) ||
      timeoutMs <= 0 ||
      timeoutMs > MAX_TIMEOUT_MS
    ) {
      // Above the cap used to be silently clamped, so the
      // configured timeout was not the timeout in effect (the
      // Império local provider already refuses this).
      throw new Error(
        `Invalid Local LiteRT-LM timeout: ${String(timeoutMs)} ` +
          `(must be 1..${MAX_TIMEOUT_MS}ms, fail-closed).`,
      );
    }
    this.timeoutMs = timeoutMs;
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
    assertImperioAbortSignal(abortSignal, 'Local LiteRT-LM');
    if (!Array.isArray(contents) || contents.length === 0) {
      throw new Error('Local LiteRT-LM received empty contents (fail-closed).');
    }
    // map() below skips holes: a sparse contents array reached
    // the wire as JSON null entries.
    assertImperioDenseArray(contents, 'Local LiteRT-LM contents');
    if (
      typeof systemInstruction !== 'string' ||
      (reminder !== undefined && typeof reminder !== 'string')
    ) {
      throw new Error(
        'Local LiteRT-LM received a non-string system instruction or ' +
          'reminder; refusing to coerce it (fail-closed).',
      );
    }
    const wireContents = contents.map((c) => {
      if (!c || typeof c !== 'object' || Array.isArray(c)) {
        throw new Error(
          'Local LiteRT-LM received a malformed content entry ' +
            '(fail-closed).',
        );
      }
      if (
        Object.getOwnPropertySymbols(c).some(
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
          (symbol) => (c as Record<symbol, unknown>)[symbol] !== undefined,
        ) ||
        ('role' in c && !Object.hasOwn(c, 'role')) ||
        ('parts' in c && !Object.hasOwn(c, 'parts'))
      ) {
        throw new Error(
          'Local LiteRT-LM received a symbol-keyed or inherited ' +
            'content field; refusing to drop or honor it ' +
            'silently (fail-closed).',
        );
      }
      for (const key of Object.keys(c)) {
        if (
          key !== 'role' &&
          key !== 'parts' &&
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
          (c as Record<string, unknown>)[key] !== undefined
        ) {
          throw new Error(
            `Local LiteRT-LM cannot honor content field "${key}"; ` +
              'refusing to silently drop it (fail-closed).',
          );
        }
      }
      const role = c.role ?? 'user';
      if (!ALLOWED_ROLES.has(role)) {
        throw new Error(
          `Local LiteRT-LM received unknown content role "${role}"; ` +
            'refusing to forward it as-is (fail-closed).',
        );
      }
      if (c.parts !== undefined && !Array.isArray(c.parts)) {
        // A non-iterable parts value crashed raw in the for-of
        // below, before the shared extractor could refuse it.
        throw new Error(
          'Local LiteRT-LM received non-array content parts ' +
            '(fail-closed).',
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
            'Local LiteRT-LM classifier does not support tool ' +
              'call/result parts; refusing to drop them silently ' +
              '(fail-closed).',
          );
        }
      }
      const text = imperioTextFromParts(c.parts, role);
      if (!text.trim()) {
        // Whitespace-only counted as content and the classifier
        // answered about nothing.
        throw new Error(
          'Local LiteRT-LM received a content with no text ' + '(fail-closed).',
        );
      }
      return { role, parts: [{ text }] };
    });

    if (reminder) {
      const lastContent = wireContents.at(-1);
      if (lastContent?.role !== 'user') {
        // Dropping the reminder silently changes the classification
        // contract the caller asked for.
        throw new Error(
          'Local LiteRT-LM reminder requires a trailing user ' +
            'content; refusing to drop it silently (fail-closed).',
        );
      }
      lastContent.parts[0].text += `\n\n${reminder}`;
    }

    try {
      // Preserve a path prefix in the configured host, same rule as the
      // Império local provider: `new URL('/v1beta/...', base)` would
      // silently drop it.
      const prefix = this.baseUrl.pathname.replace(/\/+$/, '');
      const model = this.model;
      const url = new URL(
        `${prefix}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        this.baseUrl.origin,
      );
      const timeoutSignal = AbortSignal.timeout(this.timeoutMs);
      const signal = abortSignal
        ? AbortSignal.any([timeoutSignal, abortSignal])
        : timeoutSignal;
      // Cancellation/timeout keep their identity through body
      // reads; only other detail-read failures are noise.
      const translateBodyError = (error: unknown): unknown => {
        if (abortSignal?.aborted) {
          return abortSignal.reason ?? error;
        }
        if (timeoutSignal.aborted) {
          return new Error(
            `Local LiteRT-LM timed out after ${this.timeoutMs}ms ` +
              '(fail-closed).',
          );
        }
        return error;
      };
      let response: Response;
      try {
        response = await this.fetchFn(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
              responseMimeType: 'application/json',
              temperature: 0,
              maxOutputTokens: 256,
            },
          }),
          redirect: 'error',
          signal,
        });
      } catch (error) {
        throw translateBodyError(error);
      }
      validateLocalFetchResponse(response, this.baseUrl, 'Local LiteRT-LM');
      if (!response.ok) {
        let detail = '';
        try {
          detail = (
            await readBoundedResponseText(response, 4096, {
              truncate: true,
              label: 'Local LiteRT-LM',
              // Bound to the signal: a stalled error body used
              // to hang past cancellation/timeout when the
              // fetch implementation did not bind it.
              signal,
            })
          )
            // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
            .replace(/[\u0000-\u001f\u007f]+/g, ' ')
            .slice(0, 500);
        } catch (error) {
          // Cancellation/timeout must not be masked as the HTTP
          // status; any other detail failure is noise.
          if (abortSignal?.aborted || timeoutSignal.aborted) {
            throw translateBodyError(error);
          }
          detail = '';
        }
        // Server-controlled detail headed for logs (and the
        // debug logger below): never let it echo the prompt.
        detail = redactEchoedDetail(detail, [
          systemInstruction,
          ...(reminder ? [reminder] : []),
          ...wireContents.map((c) => c.parts[0].text),
          this.model,
        ]);
        throw new Error(
          `Local LiteRT-LM error: HTTP ${response.status}` +
            `${detail ? `: ${detail}` : ''} (fail-closed).`,
        );
      }
      let raw: string;
      try {
        raw = await readBoundedResponseText(response, MAX_RESPONSE_BYTES, {
          label: 'Local LiteRT-LM',
          signal,
        });
      } catch (error) {
        throw translateBodyError(error);
      }
      let data: {
        error?: unknown;
        promptFeedback?: unknown;
        candidates?: Array<{
          finishReason?: unknown;
          content?: {
            role?: unknown;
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
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
        data = JSON.parse(raw) as typeof data;
      } catch {
        throw new Error('Local LiteRT-LM returned invalid JSON (fail-closed).');
      }
      // A malformed envelope (JSON null, non-array candidates/parts)
      // is a fail-closed protocol error, not a raw TypeError from
      // property access on a shape the server never promised.
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error(
          'Local LiteRT-LM returned a malformed response envelope ' +
            '(fail-closed).',
        );
      }
      if (data.error !== undefined && data.error !== null) {
        // An error envelope beside candidates was ignored and
        // the partial answer presented as the classification.
        throw new Error(
          'Local LiteRT-LM returned an error envelope (fail-closed).',
        );
      }
      for (const key of Object.keys(data)) {
        if (
          ![
            'candidates',
            'promptFeedback',
            'usageMetadata',
            'modelVersion',
            'responseId',
            'createTime',
            'sdkHttpResponse',
            'error',
          ].includes(key) &&
          (data as Record<string, unknown>)[key] !== undefined
        ) {
          throw new Error(
            `Local LiteRT-LM returned an unsupported envelope ` +
              `field "${key}"; refusing to drop it silently ` +
              '(fail-closed).',
          );
        }
      }
      // Allowlisted envelope metadata was never type-checked,
      // unlike the chat/embed envelopes: a numeric modelVersion
      // or a string usageMetadata beside the candidate was
      // dropped silently instead of failing as malformed.
      for (const field of ['modelVersion', 'responseId', 'createTime']) {
        const value = (data as Record<string, unknown>)[field];
        if (value !== undefined && typeof value !== 'string') {
          throw new Error(
            `Local LiteRT-LM returned non-string ${field} ` + '(fail-closed).',
          );
        }
      }
      for (const field of ['usageMetadata', 'sdkHttpResponse']) {
        const value = (data as Record<string, unknown>)[field];
        if (
          value !== undefined &&
          (!value || typeof value !== 'object' || Array.isArray(value))
        ) {
          throw new Error(
            `Local LiteRT-LM returned malformed ${field} ` + '(fail-closed).',
          );
        }
      }
      if (data.promptFeedback !== undefined) {
        if (
          !data.promptFeedback ||
          typeof data.promptFeedback !== 'object' ||
          Array.isArray(data.promptFeedback)
        ) {
          throw new Error(
            'Local LiteRT-LM returned malformed promptFeedback ' +
              '(fail-closed).',
          );
        }
        for (const key of Object.keys(data.promptFeedback)) {
          if (
            !['blockReason', 'blockReasonMessage', 'safetyRatings'].includes(
              key,
            ) &&
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
            (data.promptFeedback as Record<string, unknown>)[key] !== undefined
          ) {
            throw new Error(
              `Local LiteRT-LM returned an unsupported ` +
                `promptFeedback field "${key}"; refusing to drop ` +
                'it silently (fail-closed).',
            );
          }
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
        const blockReason = (data.promptFeedback as Record<string, unknown>)[
          'blockReason'
        ];
        const blockReasonMessage =
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
          (data.promptFeedback as Record<string, unknown>)[
            'blockReasonMessage'
          ];
        if (
          blockReasonMessage !== undefined &&
          blockReasonMessage !== null &&
          typeof blockReasonMessage !== 'string'
        ) {
          throw new Error(
            'Local LiteRT-LM returned malformed promptFeedback ' +
              '(fail-closed).',
          );
        }
        if (
          (blockReason !== undefined && blockReason !== null) ||
          // The message alone is the same blocked signal with
          // the reason spelling omitted; it was dropped while
          // the surviving text was presented as the answer.
          (typeof blockReasonMessage === 'string' &&
            blockReasonMessage.trim() !== '')
        ) {
          // A blocked prompt beside a candidate was ignored and
          // the surviving text presented as the classification.
          throw new Error(
            'Local LiteRT-LM returned a blocked promptFeedback ' +
              '(fail-closed).',
          );
        }
        assertNoBlockedSafetyRatings(
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
          (data.promptFeedback as Record<string, unknown>)['safetyRatings'],
          'promptFeedback',
        );
      }
      if (data.candidates !== undefined && !Array.isArray(data.candidates)) {
        throw new Error(
          'Local LiteRT-LM returned non-array candidates (fail-closed).',
        );
      }
      if (data.candidates !== undefined && data.candidates.length > 1) {
        // The contract is one JSON object; silently taking the
        // first of several candidates hides the ambiguity.
        throw new Error(
          'Local LiteRT-LM returned multiple candidates where one ' +
            'JSON object was required (fail-closed).',
        );
      }
      const candidate = data.candidates?.[0];
      if (
        candidate !== undefined &&
        (!candidate ||
          typeof candidate !== 'object' ||
          Array.isArray(candidate))
      ) {
        throw new Error(
          'Local LiteRT-LM returned a malformed candidate (fail-closed).',
        );
      }
      if (
        candidate?.content !== undefined &&
        (!candidate.content ||
          typeof candidate.content !== 'object' ||
          Array.isArray(candidate.content))
      ) {
        throw new Error(
          'Local LiteRT-LM returned malformed candidate content ' +
            '(fail-closed).',
        );
      }
      if (candidate !== undefined) {
        const candidateRecord = candidate as Record<string, unknown>;
        for (const key of Object.keys(candidateRecord)) {
          if (
            ![
              'content',
              'finishReason',
              'finishMessage',
              'index',
              'safetyRatings',
              'citationMetadata',
              'groundingMetadata',
              'urlContextMetadata',
              'avgLogprobs',
              'logprobsResult',
              'tokenCount',
            ].includes(key) &&
            candidateRecord[key] !== undefined
          ) {
            throw new Error(
              `Local LiteRT-LM returned an unsupported candidate ` +
                `field "${key}"; refusing to drop it silently ` +
                '(fail-closed).',
            );
          }
        }
        if (
          candidateRecord['index'] !== undefined &&
          candidateRecord['index'] !== 0
        ) {
          // One candidate was required; a lone candidate claiming
          // a later index is not the first/only answer.
          throw new Error(
            'Local LiteRT-LM returned a candidate with a non-zero ' +
              'index where one JSON object was required (fail-closed).',
          );
        }
        // Same metadata rule as the envelope: allowlisted
        // candidate fields with malformed types were dropped
        // silently beside an otherwise complete answer.
        if (
          candidateRecord['finishMessage'] !== undefined &&
          // eslint-disable-next-line no-restricted-syntax -- typeof check on untrusted external payload before any typed access (fail-closed validation)
          typeof candidateRecord['finishMessage'] !== 'string'
        ) {
          throw new Error(
            'Local LiteRT-LM returned non-string finishMessage ' +
              '(fail-closed).',
          );
        }
        if (
          candidateRecord['avgLogprobs'] !== undefined &&
          // eslint-disable-next-line no-restricted-syntax -- typeof check on untrusted external payload before any typed access (fail-closed validation)
          (typeof candidateRecord['avgLogprobs'] !== 'number' ||
            !Number.isFinite(candidateRecord['avgLogprobs']))
        ) {
          throw new Error(
            'Local LiteRT-LM returned malformed avgLogprobs ' +
              '(fail-closed).',
          );
        }
        if (
          candidateRecord['tokenCount'] !== undefined &&
          // eslint-disable-next-line no-restricted-syntax -- typeof check on untrusted external payload before any typed access (fail-closed validation)
          (typeof candidateRecord['tokenCount'] !== 'number' ||
            !Number.isSafeInteger(candidateRecord['tokenCount']) ||
            candidateRecord['tokenCount'] < 0)
        ) {
          throw new Error(
            'Local LiteRT-LM returned malformed tokenCount ' + '(fail-closed).',
          );
        }
        for (const field of [
          'citationMetadata',
          'groundingMetadata',
          'urlContextMetadata',
          'logprobsResult',
        ]) {
          const value = candidateRecord[field];
          if (
            value !== undefined &&
            (!value || typeof value !== 'object' || Array.isArray(value))
          ) {
            throw new Error(
              `Local LiteRT-LM returned malformed ${field} ` + '(fail-closed).',
            );
          }
        }
        assertNoBlockedSafetyRatings(
          candidateRecord['safetyRatings'],
          'candidate',
        );
        if (candidate.content !== undefined) {
          for (const key of Object.keys(candidate.content)) {
            if (
              key !== 'role' &&
              key !== 'parts' &&
              (candidate.content as Record<string, unknown>)[key] !== undefined
            ) {
              throw new Error(
                `Local LiteRT-LM returned an unsupported candidate ` +
                  `content field "${key}"; refusing to drop it ` +
                  'silently (fail-closed).',
              );
            }
          }
        }
      }
      if (
        candidate?.finishReason !== undefined &&
        candidate.finishReason !== 'STOP'
      ) {
        // MAX_TOKENS/SAFETY/... is a truncated or blocked
        // answer, even when the surviving text parses as JSON.
        throw new Error(
          `Local LiteRT-LM returned finishReason ` +
            `"${String(candidate.finishReason).slice(0, 64)}" ` +
            'instead of STOP (fail-closed).',
        );
      }
      if (
        candidate?.content?.role !== undefined &&
        candidate.content.role !== 'model'
      ) {
        throw new Error(
          'Local LiteRT-LM returned a non-model content role; ' +
            'refusing to present it as the classifier answer ' +
            '(fail-closed).',
        );
      }
      const rawParts = candidate?.content?.parts;
      if (rawParts !== undefined && !Array.isArray(rawParts)) {
        throw new Error(
          'Local LiteRT-LM returned non-array response parts ' +
            '(fail-closed).',
        );
      }
      const responseParts = rawParts ?? [];
      for (const part of responseParts) {
        if (!part || typeof part !== 'object') {
          throw new Error(
            'Local LiteRT-LM returned a malformed response part ' +
              '(fail-closed).',
          );
        }
        if (part.functionCall || part.functionResponse) {
          // The classifier contract is one JSON object; a tool part
          // must not be silently ignored next to the text.
          throw new Error(
            'Local LiteRT-LM returned a tool call/result part where a ' +
              'JSON object was required (fail-closed).',
          );
        }
        if (part.text !== undefined && typeof part.text !== 'string') {
          throw new Error(
            'Local LiteRT-LM returned a non-string text part ' +
              '(fail-closed).',
          );
        }
        if (part.thought !== undefined && typeof part.thought !== 'boolean') {
          // thought: "true" (string) slipped the !== true filter
          // below and reasoning was joined into the answer.
          throw new Error(
            'Local LiteRT-LM returned a non-boolean thought flag ' +
              '(fail-closed).',
          );
        }
        // Media/code/signature fields beside the text were
        // silently dropped; the classifier contract is text only.
        for (const field of Object.keys(part)) {
          if (
            field !== 'text' &&
            field !== 'thought' &&
            (part as Record<string, unknown>)[field] !== undefined
          ) {
            throw new Error(
              `Local LiteRT-LM returned an unsupported response ` +
                `part field "${field}"; refusing to drop it ` +
                'silently (fail-closed).',
            );
          }
        }
      }
      // Thought parts are model reasoning, never the answer: joining
      // them into the text corrupted the JSON parse (and leaked the
      // reasoning into the classification result), the same rule the
      // shared prompt extractor applies on the way in.
      const text = responseParts
        .filter((part) => part.thought !== true)
        .map((part) => (typeof part.text === 'string' ? part.text : ''))
        .join('');
      if (!text) {
        throw new Error('Invalid response from Local LLM API: No text found');
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error(
          'Local LiteRT-LM returned non-JSON text where a JSON ' +
            'object was required (fail-closed).',
        );
      }
      const isRecord = (val: unknown): val is Record<string, unknown> =>
        typeof val === 'object' && val !== null && !Array.isArray(val);
      if (isRecord(parsed)) {
        return parsed;
      }
      throw new Error('Invalid JSON response format from Local LLM');
    } catch (error) {
      debugLogger.error(
        `[LocalLiteRtLmClient] Failed to generate content:`,
        error,
      );
      throw error;
    }
  }
}
