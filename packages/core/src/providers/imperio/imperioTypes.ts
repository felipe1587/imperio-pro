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

export type ImperioChatRole = 'system' | 'user' | 'assistant' | 'tool';

export interface ImperioToolCall {
  name: string;
  args: Record<string, unknown>;
  /** Provider-issued call id, preserved so results can be matched. */
  id?: string;
}

export interface ImperioChatMessage {
  role: ImperioChatRole;
  content: string;
  toolCalls?: ImperioToolCall[];
  /** For `tool` messages: which tool produced this result. */
  toolName?: string;
  /** For `tool` messages: id of the call this result answers. */
  toolCallId?: string;
}

export interface ImperioToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export type ImperioFinishReason = 'stop' | 'length' | 'tool-calls' | 'error';

/**
 * Finish-reason string values carried at the legacy contract boundary.
 * Owned here so consumers (CLI) need no runtime import of the Google SDK
 * just to compare a reason; values are preserved exactly, renaming the
 * persisted/wire values is a separate migration.
 */
// Frozen: consumers compare against these values, so a stray
// mutation would silently change what counts as STOP.
export const ImperioLegacyFinishReason = Object.freeze({
  FINISH_REASON_UNSPECIFIED: 'FINISH_REASON_UNSPECIFIED',
  STOP: 'STOP',
  MAX_TOKENS: 'MAX_TOKENS',
  SAFETY: 'SAFETY',
  RECITATION: 'RECITATION',
  LANGUAGE: 'LANGUAGE',
  OTHER: 'OTHER',
  BLOCKLIST: 'BLOCKLIST',
  PROHIBITED_CONTENT: 'PROHIBITED_CONTENT',
  SPII: 'SPII',
  MALFORMED_FUNCTION_CALL: 'MALFORMED_FUNCTION_CALL',
  IMAGE_SAFETY: 'IMAGE_SAFETY',
  UNEXPECTED_TOOL_CALL: 'UNEXPECTED_TOOL_CALL',
  IMAGE_PROHIBITED_CONTENT: 'IMAGE_PROHIBITED_CONTENT',
  NO_IMAGE: 'NO_IMAGE',
} as const);
export type ImperioLegacyFinishReason =
  (typeof ImperioLegacyFinishReason)[keyof typeof ImperioLegacyFinishReason];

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
  functionCall?: { name?: unknown; args?: unknown; id?: unknown } | null;
  functionResponse?: {
    name?: unknown;
    response?: unknown;
    id?: unknown;
  } | null;
  inlineData?: { data?: unknown; mimeType?: unknown } | null;
  fileData?: { fileUri?: unknown; mimeType?: unknown } | null;
  executableCode?: unknown;
  codeExecutionResult?: unknown;
  [key: string]: unknown;
}

/** Império-owned part shape written by our converters (no legacy SDK type). */
/** Provider-neutral aliases replacing SDK-only union names in core APIs. */
export type ImperioPartUnion = ImperioPart | string;
export type ImperioPartListUnion = string | ImperioPart | ImperioPartUnion[];
export interface ImperioFunctionCall {
  name?: string;
  args?: Record<string, unknown>;
  id?: string;
  [key: string]: unknown;
}

export interface ImperioPart {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: ImperioFunctionCall;
  functionResponse?: {
    name?: string;
    response?: Record<string, unknown>;
    id?: string;
    [key: string]: unknown;
  };
  inlineData?: { data?: string; mimeType?: string; [key: string]: unknown };
  fileData?: { fileUri?: string; mimeType?: string; [key: string]: unknown };
  executableCode?: { language?: string; code?: string; [key: string]: unknown };
  codeExecutionResult?: {
    outcome?: string;
    output?: string;
    [key: string]: unknown;
  };
  videoMetadata?: Record<string, unknown>;
  [key: string]: unknown;
}

/**
 * Império-owned content shape (role + parts): the heart's history and
 * conversion boundary use this instead of importing the legacy Google
 * SDK `Content` type. Legacy contents remain structurally assignable.
 */
export interface ImperioContent {
  role?: string;
  parts?: ImperioPart[];
}

/**
 * Provider-neutral request/response contract for the model gateway.
 *
 * These are deliberately structural wire-domain types. The legacy Google
 * adapter accepts the same serialized request vocabulary at its boundary;
 * it owns any SDK-specific conversion/cast. Core services and providers
 * must depend on these types, never on @google/genai declarations.
 */
export type ImperioContentInput =
  | string
  | ImperioContent
  | ImperioContent[]
  | ImperioPart
  | ImperioPart[]
  | Array<ImperioPart | string>;

export interface ImperioFunctionDeclaration {
  name?: string;
  description?: string;
  parameters?: unknown;
  parametersJsonSchema?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ImperioToolDefinitionLike {
  functionDeclarations?: ImperioFunctionDeclaration[];
  [key: string]: unknown;
}

export interface ImperioGenerateContentConfig {
  httpOptions?: { abortSignal?: AbortSignal; [key: string]: unknown };
  abortSignal?: AbortSignal;
  systemInstruction?: string | ImperioContent | ImperioPart | ImperioPart[];
  temperature?: number;
  topP?: number;
  topK?: number;
  candidateCount?: number;
  maxOutputTokens?: number;
  stopSequences?: string[];
  responseLogprobs?: boolean;
  logprobs?: number;
  presencePenalty?: number;
  frequencyPenalty?: number;
  seed?: number;
  responseMimeType?: string;
  responseSchema?: Record<string, unknown>;
  responseJsonSchema?: Record<string, unknown>;
  routingConfig?: Record<string, unknown>;
  modelSelectionConfig?: Record<string, unknown>;
  safetySettings?: ReadonlyArray<Record<string, unknown>>;
  tools?: readonly ImperioToolDefinitionLike[];
  toolConfig?: {
    functionCallingConfig?: {
      mode?: string;
      allowedFunctionNames?: string[];
      streamFunctionCallArguments?: boolean;
      [key: string]: unknown;
    };
    retrievalConfig?: Record<string, unknown>;
    [key: string]: unknown;
  };
  labels?: Record<string, string>;
  cachedContent?: string;
  responseModalities?: string[];
  mediaResolution?: string;
  speechConfig?: Record<string, unknown>;
  audioTimestamp?: boolean;
  automaticFunctionCalling?: {
    disable?: boolean;
    maximumRemoteCalls?: number;
    ignoreCallHistory?: boolean;
    [key: string]: unknown;
  };
  automaticFunctionCallingHistory?: ImperioContent[];
  thinkingConfig?: {
    includeThoughts?: boolean;
    thinkingBudget?: number;
    thinkingLevel?: string;
    [key: string]: unknown;
  };
  imageConfig?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ImperioGenerateContentParameters {
  model: string;
  contents: ImperioContentInput;
  config?: ImperioGenerateContentConfig;
}

export interface ImperioCountTokensParameters {
  model: string;
  contents: ImperioContentInput;
  config?: Pick<
    ImperioGenerateContentConfig,
    | 'httpOptions'
    | 'abortSignal'
    | 'systemInstruction'
    | 'tools'
    | 'toolConfig'
    | 'cachedContent'
  >;
}

export interface ImperioEmbedContentParameters {
  model: string;
  contents: ImperioContentInput;
  config?: {
    httpOptions?: Record<string, unknown>;
    abortSignal?: AbortSignal;
    taskType?: string;
    title?: string;
    outputDimensionality?: number;
    mimeType?: string;
    autoTruncate?: boolean;
    [key: string]: unknown;
  };
}

export interface ImperioCandidate {
  content?: ImperioContent;
  finishReason?: ImperioLegacyFinishReason;
  index?: number;
  safetyRatings?: ReadonlyArray<Record<string, unknown>>;
  citationMetadata?: {
    citations?: Array<{ uri?: string; title?: string; [key: string]: unknown }>;
  };
  metadata?: Record<string, unknown>;
  groundingMetadata?: {
    groundingChunks?: Array<{
      web?: { uri?: string; title?: string; [key: string]: unknown };
      [key: string]: unknown;
    }>;
    groundingSupports?: Array<{
      segment?: { endIndex?: number; [key: string]: unknown };
      groundingChunkIndices?: number[];
      [key: string]: unknown;
    }>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface ImperioUsageMetadata {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  totalTokenCount?: number;
  cachedContentTokenCount?: number;
  thoughtsTokenCount?: number;
  toolUsePromptTokenCount?: number;
  [key: string]: unknown;
}

export interface ImperioGenerateContentResponse {
  candidates?: ImperioCandidate[];
  modelVersion?: string;
  responseId?: string;
  promptFeedback?: Record<string, unknown>;
  usageMetadata?: ImperioUsageMetadata;
  text?: string;
  functionCalls?: Array<{
    name: string;
    args?: Record<string, unknown>;
    id?: string;
  }>;
  [key: string]: unknown;
}

export type ImperioContentType = ImperioContent;
export type ImperioCandidateLike = ImperioCandidate;
export type ImperioUsageMetadataLike = ImperioUsageMetadata;
export type ImperioGenerateContentResponseUsageMetadata = ImperioUsageMetadata;
export interface ImperioContentEmbedding {
  values?: number[];
  [key: string]: unknown;
}

export interface ImperioCountTokensResponse {
  totalTokens: number;
  cachedContentTokenCount?: number;
  [key: string]: unknown;
}

export interface ImperioEmbedContentResponse {
  embeddings: Array<{ values?: number[]; [key: string]: unknown }>;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export type ImperioUserTierId = string;
export interface ImperioPaidTier {
  id?: ImperioUserTierId;
  name?: string;
  description?: string;
  userDefinedCloudaicompanionProject?: boolean | null;
  isDefault?: boolean;
  privacyNotice?: { showNotice?: boolean; noticeText?: string };
  hasAcceptedTos?: boolean;
  hasOnboardedPreviously?: boolean;
  availableCredits?: Array<{
    available?: number;
    currency?: string;
    creditAmount?: string;
    creditType?: string;
  }>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Shape gate for caller-supplied arrays. `map`/`every`/`some` skip
 * holes, so a sparse array reached the wire as JSON `null` entries
 * (embed/LiteRT contents, stop sequences) or passed a check it
 * never faced (response modalities); extra named/symbol properties
 * and getter/non-enumerable elements are dropped or read
 * differently by JSON serialization than by the validation that
 * preceded it. Only dense arrays of plain data elements pass.
 * Shared by the local provider and the LiteRT-LM client.
 */
export function assertImperioDenseArray(
  value: readonly unknown[],
  label: string,
): void {
  if (!Array.isArray(value) || typeof label !== 'string') {
    // An array-like object ({0: …, length: 1}) passed this gate
    // and then serialized as an object, not the array the
    // caller validated; a string/null crashed raw on `in`.
    throw new Error(
      'Império provider received a non-array value where a dense ' +
        'array was required (fail-closed).',
    );
  }
  if (
    Object.getOwnPropertySymbols(value).some(
      (symbol) =>
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
        (value as unknown as Record<symbol, unknown>)[symbol] !== undefined,
    )
  ) {
    throw new Error(
      `Império provider received a symbol-keyed property on ` +
        `${label}; refusing to silently drop it (fail-closed).`,
    );
  }
  for (const key of Object.getOwnPropertyNames(value)) {
    if (key === 'length') {
      continue;
    }
    const index = Number(key);
    if (
      !/^(0|[1-9]\d*)$/.test(key) ||
      index > 4294967294 ||
      index >= value.length
    ) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      if ((value as unknown as Record<string, unknown>)[key] !== undefined) {
        throw new Error(
          `Império provider received an extra property "${key}" on ` +
            `${label}; refusing to silently drop it (fail-closed).`,
        );
      }
      continue;
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !('value' in descriptor)) {
      throw new Error(
        `Império provider received a non-enumerable or getter ` +
          `element in ${label}; refusing to let serialization ` +
          'read a different value (fail-closed).',
      );
    }
  }
  for (let index = 0; index < value.length; index++) {
    if (!(index in value)) {
      throw new Error(
        `Império provider received a sparse array in ${label}; ` +
          'refusing to rewrite holes as null (fail-closed).',
      );
    }
  }
}

/**
 * Tool arguments and results cross a JSON wire. `JSON.stringify`
 * silently rewrites values it cannot represent — `undefined` and
 * functions vanish from objects, `NaN`/`Infinity` become `null`,
 * a `Date` becomes a string via `toJSON` — so replaying such a
 * call/result would misrepresent what actually happened. Only
 * plain JSON values pass, checked once here for both extractors.
 */
const MAX_JSON_DEPTH = 512;

export function assertImperioJsonValue(
  value: unknown,
  label: string,
  seen: Set<object> = new Set(),
  depth = 0,
): void {
  if (depth > MAX_JSON_DEPTH) {
    // Unbounded nesting overflowed the stack with a raw
    // RangeError instead of failing closed; no tool argument,
    // result or schema nests anywhere near this deep.
    throw new Error(
      `Império provider received excessively nested ${label}; ` +
        'refusing to serialize it (fail-closed).',
    );
  }
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean'
  ) {
    return;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (Object.is(value, -0)) {
      // JSON.stringify(-0) is "0": the replayed call/result
      // would carry a different number than the one invoked.
      throw new Error(
        `Império provider received -0 in ${label}; refusing to ` +
          'let JSON serialization rewrite it as 0 (fail-closed).',
      );
    }
    return;
  }
  if (Array.isArray(value)) {
    // An Array subclass can carry a toJSON that rewrites the
    // whole value during serialization (the plain-object branch
    // already refuses non-plain prototypes; arrays did not).
    if (Object.getPrototypeOf(value) !== Array.prototype) {
      throw new Error(
        `Império provider received a non-plain array in ${label}; ` +
          'refusing to let JSON serialization rewrite it ' +
          '(fail-closed).',
      );
    }
    // Symbol keys and extra named properties vanish in
    // JSON.stringify, so the replayed value would silently
    // differ from the one that was actually invoked.
    // getOwnPropertyNames, not keys: a non-enumerable extra
    // property is dropped just as silently.
    if (
      Object.getOwnPropertySymbols(value).length > 0 ||
      Object.getOwnPropertyNames(value).some(
        (key) =>
          key !== 'length' &&
          // "4294967295" spells a number but is not an array index
          // (max 2^32-2): JSON.stringify drops it like any extra
          // named property, so the replayed value silently differed.
          (!/^(0|[1-9]\d*)$/.test(key) || Number(key) > 4294967294),
      )
    ) {
      throw new Error(
        `Império provider received a non-JSON property in ${label}; ` +
          'refusing to let JSON serialization drop it (fail-closed).',
      );
    }
    if (seen.has(value)) {
      throw new Error(
        `Império provider received circular ${label}; it is not ` +
          'JSON-serializable (fail-closed).',
      );
    }
    seen.add(value);
    for (let index = 0; index < value.length; index++) {
      if (!(index in value)) {
        throw new Error(
          `Império provider received a sparse array in ${label}; ` +
            'refusing to rewrite holes as null (fail-closed).',
        );
      }
      // A getter element reads one value here and another at
      // serialization time, so the replayed call/result would
      // differ from the one that was validated.
      const descriptor = Object.getOwnPropertyDescriptor(value, index);
      if (!descriptor || !descriptor.enumerable || !('value' in descriptor)) {
        // Non-enumerable elements serialize as null, getter
        // elements read one value here and another later.
        throw new Error(
          `Império provider received a non-enumerable or getter ` +
            `element in ${label}; refusing to let serialization ` +
            'drop or rewrite it (fail-closed).',
        );
      }
      assertImperioJsonValue(descriptor.value, label, seen, depth + 1);
    }
    seen.delete(value);
    return;
  }
  if (isRecord(value)) {
    if (Object.getOwnPropertySymbols(value).length > 0) {
      throw new Error(
        `Império provider received a symbol-keyed property in ` +
          `${label}; refusing to let JSON serialization drop it ` +
          '(fail-closed).',
      );
    }
    const prototype: unknown = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error(
        `Império provider received a non-plain object in ${label}; ` +
          'refusing to let JSON serialization rewrite it ' +
          '(fail-closed).',
      );
    }
    if (seen.has(value)) {
      throw new Error(
        `Império provider received circular ${label}; it is not ` +
          'JSON-serializable (fail-closed).',
      );
    }
    // Non-enumerable properties vanish in JSON.stringify (and a
    // non-enumerable `toJSON` rewrites the whole value), while a
    // getter reads one value here and another when serialized.
    // Object.values/Object.keys see neither, so both slipped the
    // plain-JSON contract this function exists to enforce.
    for (const key of Object.getOwnPropertyNames(value)) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !descriptor.enumerable || !('value' in descriptor)) {
        throw new Error(
          `Império provider received a non-enumerable or getter ` +
            `property in ${label}; refusing to let JSON ` +
            'serialization drop or rewrite it (fail-closed).',
        );
      }
    }
    seen.add(value);
    for (const nested of Object.values(value)) {
      assertImperioJsonValue(nested, label, seen, depth + 1);
    }
    seen.delete(value);
    return;
  }
  throw new Error(
    `Império provider received a non-JSON value in ${label}; ` +
      'refusing to let JSON serialization drop or rewrite it ' +
      '(fail-closed).',
  );
}

/**
 * A padded name (" ler ") passes a non-blank check but then
 * matches no declared tool, so routing fails downstream with no
 * signal here. Names/ids are exact identifiers: refuse padding
 * instead of trimming silently or passing it through.
 */
export function isImperioExactName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim() !== '' &&
    value === value.trim() &&
    // Control characters match no declared tool and inject
    // line breaks into every error/log that echoes the name.
    // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

/** Bounded, control-free spelling for echoing an untrusted label. */
function shownLabel(value: string): string {
  // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
  return value.replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, 64);
}

/**
 * Shared shape gate for every part extractor. A non-array `parts`
 * (e.g. a string) must not be iterated element-by-element and
 * silently yield nothing, and a present-but-malformed field
 * (`thought: "true"`, `executableCode: ""`, `functionCall: "x"`)
 * must not slip past truthiness checks: a string `"true"` thought
 * flag previously leaked reasoning text into the next prompt, and
 * an empty-string code part was silently dropped. `null` stays
 * "absent" for serialized-history compatibility.
 */
const KNOWN_PART_FIELDS = new Set([
  'text',
  'thought',
  'thoughtSignature',
  'functionCall',
  'functionResponse',
  'inlineData',
  'fileData',
  'executableCode',
  'codeExecutionResult',
]);

function checkedParts(
  parts: readonly ImperioPartLike[] | undefined,
): readonly ImperioPartLike[] {
  if (parts === undefined) {
    return [];
  }
  if (!Array.isArray(parts)) {
    throw new Error(
      'Império provider received non-array content parts; ' +
        'refusing to guess (fail-closed).',
    );
  }
  assertImperioDenseArray(parts, 'content parts');
  for (const part of parts) {
    if (!isRecord(part)) {
      throw new Error(
        'Império provider received a malformed content part; ' +
          'refusing to guess (fail-closed).',
      );
    }
    // A symbol-keyed field is invisible to Object.keys and would
    // be dropped just as silently as an unknown string field.
    if (
      Object.getOwnPropertySymbols(part).some(
        (symbol) => (part as Record<symbol, unknown>)[symbol] !== undefined,
      )
    ) {
      throw new Error(
        'Império provider received a symbol-keyed content part ' +
          'field; refusing to silently drop it (fail-closed).',
      );
    }
    // A field outside the known vocabulary (legacy `videoMetadata`
    // / `mediaResolution`, or a typo like `texts`) carries content
    // or semantics this conversion cannot express; ignoring it
    // silently dropped that content from the prompt.
    // getOwnPropertyNames, not keys: a non-enumerable unknown
    // field is dropped just as silently.
    for (const field of Object.getOwnPropertyNames(part)) {
      if (!KNOWN_PART_FIELDS.has(field) && part[field] !== undefined) {
        throw new Error(
          `Império provider received an unsupported content part ` +
            `field "${shownLabel(field)}"; refusing to silently ` +
            'drop it (fail-closed).',
        );
      }
    }
    // eslint-disable-next-line no-restricted-syntax -- typeof check on untrusted external payload before any typed access (fail-closed validation)
    if (part['text'] !== undefined && typeof part['text'] !== 'string') {
      // Checked here, not only in the text extractor: a thought
      // part with non-string text was skipped before validation.
      throw new Error(
        'Império provider received a non-string text part; ' +
          'refusing to coerce it (fail-closed).',
      );
    }
    if (
      part['thoughtSignature'] !== undefined &&
      // eslint-disable-next-line no-restricted-syntax -- typeof check on untrusted external payload before any typed access (fail-closed validation)
      typeof part['thoughtSignature'] !== 'string'
    ) {
      throw new Error(
        'Império provider received a non-string thoughtSignature; ' +
          'refusing to drop it silently (fail-closed).',
      );
    }
    // eslint-disable-next-line no-restricted-syntax -- typeof check on untrusted external payload before any typed access (fail-closed validation)
    if (part['thought'] !== undefined && typeof part['thought'] !== 'boolean') {
      throw new Error(
        'Império provider received a non-boolean thought flag; ' +
          'refusing to risk leaking reasoning as prompt text ' +
          '(fail-closed).',
      );
    }
    for (const field of [
      'inlineData',
      'fileData',
      'executableCode',
      'codeExecutionResult',
      'functionCall',
      'functionResponse',
    ] as const) {
      const value = part[field];
      if (value !== undefined && value !== null && !isRecord(value)) {
        throw new Error(
          `Império provider received a malformed ${field} part; ` +
            'refusing to silently drop it (fail-closed).',
        );
      }
    }
    if (part['functionCall'] && part['functionResponse']) {
      // One part cannot be both an invocation and its result;
      // converting both would fabricate a call/result pair.
      throw new Error(
        'Império provider received a part carrying both a ' +
          'function call and a function response; refusing to ' +
          'guess (fail-closed).',
      );
    }
    if (
      (part['functionCall'] || part['functionResponse']) &&
      ((part['inlineData'] !== undefined && part['inlineData'] !== null) ||
        (part['fileData'] !== undefined && part['fileData'] !== null) ||
        (part['executableCode'] !== undefined &&
          part['executableCode'] !== null) ||
        (part['codeExecutionResult'] !== undefined &&
          part['codeExecutionResult'] !== null))
    ) {
      // A call/result part also carrying media or code: the
      // combined conversion refused it via the text extractor,
      // but the call/result extractors alone dropped the
      // media/code half silently. One part, one kind.
      throw new Error(
        'Império provider received a function call/result part ' +
          'also carrying inline/file data or code; refusing to ' +
          'drop one half silently (fail-closed).',
      );
    }
    // Fields inside a call/result that this conversion cannot
    // express were silently dropped: a partial/streamed call
    // (partialArgs/willContinue) replayed as a finished
    // invocation, and a result's media parts, continuation and
    // scheduling vanished. Only the convertible vocabulary
    // passes; anything else (including typos) fails closed.
    for (const [field, known] of [
      ['functionCall', new Set(['name', 'args', 'id'])],
      ['functionResponse', new Set(['name', 'response', 'id'])],
    ] as const) {
      const value = part[field];
      if (!isRecord(value)) {
        continue;
      }
      // Symbol-keyed and non-enumerable unknown fields are
      // invisible to Object.keys and were dropped silently,
      // unlike at the part level above.
      if (
        Object.getOwnPropertySymbols(value).some(
          (symbol) =>
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
            (value as unknown as Record<symbol, unknown>)[symbol] !== undefined,
        )
      ) {
        throw new Error(
          `Império provider received a symbol-keyed ${field} ` +
            'field; refusing to silently drop it (fail-closed).',
        );
      }
      for (const key of Object.getOwnPropertyNames(value)) {
        if (!known.has(key) && value[key] !== undefined) {
          throw new Error(
            `Império provider received an unsupported ${field} ` +
              `field "${shownLabel(key)}"; refusing to silently ` +
              'drop it (fail-closed).',
          );
        }
      }
    }
  }
  // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- value is produced by the typed helper above
  return parts;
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
  for (const part of checkedParts(parts)) {
    if (
      (part.inlineData !== undefined && part.inlineData !== null) ||
      (part.fileData !== undefined && part.fileData !== null) ||
      (part.executableCode !== undefined && part.executableCode !== null) ||
      (part.codeExecutionResult !== undefined &&
        part.codeExecutionResult !== null)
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
      // String-ness is enforced once in checkedParts.
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      texts.push(part.text as string);
    }
    // Tool call/response and thought-signature parts carry no prompt text.
  }
  return texts.join('');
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
  const seenIds = new Set<string>();
  for (const part of checkedParts(parts)) {
    if (!part.functionCall) {
      continue;
    }
    // Reasoning must never execute: a thought part carrying a call
    // is refused instead of being replayed as a real invocation.
    if (part.thought === true) {
      throw new Error(
        'Império provider received a function call inside a ' +
          'thought part; refusing to execute reasoning ' +
          '(fail-closed).',
      );
    }
    const name = part.functionCall.name;
    if (!isImperioExactName(name)) {
      throw new Error(
        'Império provider received a function call without an ' +
          'exact name; refusing to drop or trim it silently ' +
          '(fail-closed).',
      );
    }
    const args = part.functionCall.args;
    if (args !== undefined && !isRecord(args)) {
      throw new Error(
        `Império provider received non-object arguments for tool ` +
          `"${name}"; refusing to replace them with {} (fail-closed).`,
      );
    }
    if (args !== undefined) {
      assertImperioJsonValue(args, `arguments for tool "${name}"`);
    }
    const id = part.functionCall.id;
    if (id !== undefined && !isImperioExactName(id)) {
      throw new Error(
        `Império provider received a malformed id for tool ` +
          `"${name}"; refusing to drop it silently (fail-closed).`,
      );
    }
    if (id !== undefined) {
      // Duplicate ids make result matching ambiguous: two calls
      // would claim the same result slot on replay.
      if (seenIds.has(id)) {
        throw new Error(
          `Império provider received duplicate tool call id ` +
            `"${shownLabel(id)}"; refusing ambiguous result ` +
            'matching (fail-closed).',
        );
      }
      seenIds.add(id);
    }
    calls.push({ name, args: args ?? {}, ...(id ? { id } : {}) });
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
  const seenResultIds = new Set<string>();
  for (const part of checkedParts(parts)) {
    if (!part.functionResponse) {
      continue;
    }
    if (part.thought === true) {
      throw new Error(
        'Império provider received a tool result inside a ' +
          'thought part; refusing to replay reasoning as a ' +
          'result (fail-closed).',
      );
    }
    if (!('response' in part.functionResponse)) {
      throw new Error(
        'Império provider received a tool result without a response ' +
          'payload; refusing to invent one (fail-closed).',
      );
    }
    const response = part.functionResponse.response;
    if (response === undefined) {
      throw new Error(
        'Império provider received a tool result without a response ' +
          'payload; refusing to invent one (fail-closed).',
      );
    }
    let content: string;
    if (typeof response === 'string') {
      content = response;
    } else {
      // Reject anything JSON.stringify would drop or rewrite
      // (nested undefined/functions, NaN, Date/toJSON, cycles)
      // instead of replaying a corrupted result. This also
      // covers the top-level function/symbol case, where
      // stringify returns undefined and the content vanished.
      assertImperioJsonValue(response, 'a tool result');
      content = JSON.stringify(response);
    }
    const toolName = part.functionResponse.name;
    if (toolName !== undefined && !isImperioExactName(toolName)) {
      throw new Error(
        'Império provider received a tool result with a ' +
          'malformed tool name; refusing to drop it silently ' +
          '(fail-closed).',
      );
    }
    const toolCallId = part.functionResponse.id;
    if (toolCallId !== undefined && !isImperioExactName(toolCallId)) {
      throw new Error(
        'Império provider received a tool result with a ' +
          'malformed call id; refusing to drop it silently ' +
          '(fail-closed).',
      );
    }
    if (toolCallId !== undefined) {
      // Same rule as duplicate call ids: two results claiming
      // one id make result matching ambiguous on replay. This
      // extractor allowed what the call extractor refused.
      if (seenResultIds.has(toolCallId)) {
        throw new Error(
          `Império provider received duplicate tool result id ` +
            `"${shownLabel(toolCallId)}"; refusing ambiguous ` +
            'result matching (fail-closed).',
        );
      }
      seenResultIds.add(toolCallId);
    }
    messages.push({
      role: 'tool',
      content,
      ...(toolName ? { toolName } : {}),
      ...(toolCallId ? { toolCallId } : {}),
    });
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
  if (role !== undefined && typeof role !== 'string') {
    // A non-string role (42, {} from serialized history) crashed
    // raw inside the unknown-role echo instead of failing closed.
    throw new Error(
      'Império provider received a non-string content role; ' +
        'refusing to treat it as user (fail-closed).',
    );
  }
  let imperioRole: ImperioChatRole;
  if (role === undefined || role === 'user') {
    imperioRole = 'user';
  } else if (role === 'model' || role === 'assistant') {
    imperioRole = 'assistant';
  } else if (role === 'system') {
    imperioRole = 'system';
  } else if (role === 'tool' || role === 'function') {
    imperioRole = 'tool';
  } else {
    throw new Error(
      `Império provider received unknown content role ` +
        `"${shownLabel(role)}"; refusing to treat it as user ` +
        '(fail-closed).',
    );
  }
  const toolCalls = imperioToolCallsFromParts(parts);
  const toolResults = imperioToolResultsFromParts(parts);
  // Role is part of the semantics, not decoration: a function
  // call riding a user/system/tool content was replayed as an
  // invocation the model never made, and a result riding an
  // assistant/system content fabricated the outcome it claimed
  // to report. Calls belong to the assistant; results arrive
  // from the user/tool side (legacy `function` included).
  if (toolCalls.length > 0 && imperioRole !== 'assistant') {
    throw new Error(
      `Império provider received a function call in a ` +
        `"${imperioRole}" content; refusing to replay it as a ` +
        'model invocation (fail-closed).',
    );
  }
  if (
    toolResults.length > 0 &&
    imperioRole !== 'user' &&
    imperioRole !== 'tool'
  ) {
    throw new Error(
      `Império provider received a tool result in a ` +
        `"${imperioRole}" content; refusing to replay it as a ` +
        'reported outcome (fail-closed).',
    );
  }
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
