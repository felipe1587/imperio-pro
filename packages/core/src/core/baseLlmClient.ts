/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Config } from '../config/config.js';
import type { ContentGenerator, AuthType } from './contentGenerator.js';
import type {
  ImperioContent,
  ImperioPartLike,
  ImperioGenerateContentParameters as GenerateContentParameters,
  ImperioGenerateContentResponse as GenerateContentResponse,
  ImperioGenerateContentConfig as GenerateContentConfig,
  ImperioEmbedContentParameters as EmbedContentParameters,
  ImperioCountTokensParameters as CountTokensParameters,
} from '../providers/imperio/imperioTypes.js';
import { handleFallback } from '../fallback/handler.js';
import { getResponseText } from '../utils/partUtils.js';
import { reportError } from '../utils/errorReporting.js';
import { getErrorMessage } from '../utils/errors.js';
import {
  logMalformedJsonResponse,
  logNetworkRetryAttempt,
} from '../telemetry/loggers.js';
import {
  MalformedJsonResponseEvent,
  LlmRole,
  NetworkRetryAttemptEvent,
} from '../telemetry/types.js';
import { retryWithBackoff, getRetryErrorType } from '../utils/retry.js';
import { coreEvents } from '../utils/events.js';
import { getDisplayString } from '../config/models.js';
import type { ModelConfigKey } from '../services/modelConfigService.js';
import {
  applyModelSelection,
  createAvailabilityContextProvider,
} from '../availability/policyHelpers.js';

/**
 * Core request/response aliases point directly to the provider-neutral
 * Império contract. The legacy Google adapter is responsible for translating
 * these structural shapes at its boundary; the agent/client layer does not
 * import SDK declarations or define a parallel message model.
 */

/** System instruction in Império-owned shapes (legacy parts assignable). */
export type ImperioSystemInstruction =
  | string
  | ImperioPartLike
  | ImperioPartLike[]
  | ImperioContent;

const DEFAULT_MAX_ATTEMPTS = 5;

/**
 * A JSON schema is JSON: values JSON cannot represent (circular
 * references, BigInt, functions, `undefined`, NaN/Infinity, class
 * instances like Date) were previously handed to the provider,
 * where serialization silently dropped or rewrote them (`NaN` →
 * `null`, functions/`undefined` omitted) — the model then answered
 * against a different schema than the caller declared, or the call
 * crashed downstream with a serialization error far from the bug.
 */
function assertJsonSchema(schema: Record<string, unknown>): void {
  const seen = new Set<object>();
  const visit = (value: unknown): boolean => {
    if (
      value === null ||
      typeof value === 'string' ||
      typeof value === 'boolean'
    ) {
      return true;
    }
    if (typeof value === 'number') {
      return Number.isFinite(value);
    }
    if (typeof value !== 'object' || seen.has(value)) {
      return false;
    }
    seen.add(value);
    try {
      if (Array.isArray(value)) {
        // `every` skips holes: a sparse array serialized to JSON
        // rewrites each hole to `null`, a different schema than the
        // caller declared.
        for (let i = 0; i < value.length; i++) {
          if (!(i in value) || !visit(value[i])) {
            return false;
          }
        }
        return true;
      }
      const prototype: unknown = Object.getPrototypeOf(value);
      if (prototype !== Object.prototype && prototype !== null) {
        return false;
      }
      return Object.values(value).every(visit);
    } finally {
      seen.delete(value);
    }
  };
  if (!visit(schema)) {
    throw new Error(
      'generateJson received a JSON schema that is not JSON-safe ' +
        '(fail-closed).',
    );
  }
}

/**
 * One contents check for every entry point: a non-array (a bare
 * string has a length too) or a list carrying null/non-object
 * entries is a caller bug that previously travelled to the provider
 * and failed there, or was silently sent as-is.
 */
function assertContents(contents: ImperioContent[], caller: string): void {
  // Index loop, not `some`: `some` skips holes, so a sparse contents
  // list (`[, content]`) passed and the hole travelled to the
  // provider as a missing turn.
  let malformed = !Array.isArray(contents) || contents.length === 0;
  if (!malformed) {
    for (let i = 0; i < contents.length; i++) {
      const content: unknown = contents[i];
      if (
        !(i in contents) ||
        !content ||
        typeof content !== 'object' ||
        Array.isArray(content)
      ) {
        malformed = true;
        break;
      }
    }
  }
  if (malformed) {
    throw new Error(`${caller} received empty contents (fail-closed).`);
  }
}

/** Trim a configured/selected model name, refusing a blank one. */
function checkedModel(model: unknown, caller: string): string {
  if (typeof model !== 'string' || !model.trim()) {
    throw new Error(`${caller} has no model configured (fail-closed).`);
  }
  // A padded model name (" model ") is operator spelling, not a
  // different model; sending it verbatim only failed downstream.
  return model.trim();
}

/**
 * Options for the generateJson utility function.
 */
export interface GenerateJsonOptions {
  /** The desired model config. */
  modelConfigKey: ModelConfigKey;
  /** The input prompt or history. */
  contents: ImperioContent[];
  /** The required JSON schema for the output. */
  schema: Record<string, unknown>;
  /**
   * Task-specific system instructions.
   * If omitted, no system instruction is sent.
   */
  systemInstruction?: ImperioSystemInstruction;
  /** Signal for cancellation. */
  abortSignal: AbortSignal;
  /**
   * A unique ID for the prompt, used for logging/telemetry correlation.
   */
  promptId: string;
  /**
   * The role of the LLM call.
   */
  role: LlmRole;
  /**
   * The maximum number of attempts for the request.
   */
  maxAttempts?: number;
}

/**
 * Options for the generateContent utility function.
 */
export interface GenerateContentOptions {
  /** The desired model config. */
  modelConfigKey: ModelConfigKey;
  /** The input prompt or history. */
  contents: ImperioContent[];
  /**
   * Task-specific system instructions.
   * If omitted, no system instruction is sent.
   */
  systemInstruction?: ImperioSystemInstruction;
  /** Signal for cancellation. */
  abortSignal: AbortSignal;
  /**
   * A unique ID for the prompt, used for logging/telemetry correlation.
   */
  promptId: string;
  /**
   * The role of the LLM call.
   */
  role: LlmRole;
  /**
   * The maximum number of attempts for the request.
   */
  maxAttempts?: number;
}

interface _CommonGenerateOptions {
  modelConfigKey: ModelConfigKey;
  contents: ImperioContent[];
  systemInstruction?: ImperioSystemInstruction;
  abortSignal: AbortSignal;
  promptId: string;
  maxAttempts?: number;
  additionalProperties?: {
    responseJsonSchema: Record<string, unknown>;
    responseMimeType: string;
  };
}

export interface CountTokenOptions {
  modelConfigKey?: ModelConfigKey;
  contents: ImperioContent[];
  abortSignal?: AbortSignal;
}

/**
 * A client dedicated to stateless, utility-focused LLM calls.
 */
export class BaseLlmClient {
  constructor(
    private readonly contentGenerator: ContentGenerator,
    private readonly config: Config,
    private readonly authType?: AuthType,
  ) {}

  async generateJson(
    options: GenerateJsonOptions,
  ): Promise<Record<string, unknown>> {
    const {
      schema,
      modelConfigKey,
      contents,
      systemInstruction,
      abortSignal,
      promptId,
      role,
      maxAttempts,
    } = options;

    // Validate before resolving the model: a caller bug (or an
    // already-cancelled call) must not spend model resolution, and
    // a resolution failure must not mask the validation error.
    assertContents(contents, 'generateJson');
    if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
      throw new Error(
        'generateJson received a non-object JSON schema (fail-closed).',
      );
    }
    assertJsonSchema(schema);
    if (abortSignal?.aborted) {
      throw abortSignal.reason ?? new Error('Aborted');
    }
    const { model } =
      this.config.modelConfigService.getResolvedConfig(modelConfigKey);
    const shouldRetryOnContent = (response: GenerateContentResponse) => {
      const text = getResponseText(response)?.trim();
      if (!text) {
        return true; // Retry on empty response
      }
      try {
        const parsed: unknown = JSON.parse(this.cleanJsonResponse(text, model));
        // Parseable JSON that is not an object (array, string,
        // number) can never satisfy the return contract; retry it
        // like invalid JSON instead of failing after one attempt.
        return !(
          typeof parsed === 'object' &&
          parsed !== null &&
          !Array.isArray(parsed)
        );
      } catch {
        return true; // It's not valid, retry
      }
    };

    const result = await this._generateWithRetry(
      {
        modelConfigKey,
        contents,
        abortSignal,
        promptId,
        maxAttempts,
        systemInstruction,
        additionalProperties: {
          responseJsonSchema: schema,
          responseMimeType: 'application/json',
        },
      },
      shouldRetryOnContent,
      'generateJson',
      role,
    );

    // If we are here, the content is valid (not empty and parsable).
    const resultText = getResponseText(result)?.trim();
    if (!resultText) {
      throw new Error('Invalid JSON response format from LLM: empty text');
    }
    const parsed: unknown = JSON.parse(
      this.cleanJsonResponse(resultText, model),
    );
    const isRecord = (val: unknown): val is Record<string, unknown> =>
      typeof val === 'object' && val !== null && !Array.isArray(val);
    if (isRecord(parsed)) {
      return parsed;
    }
    throw new Error('Invalid JSON response format from LLM');
  }

  async generateEmbedding(texts: string[]): Promise<number[][]> {
    if (!Array.isArray(texts)) {
      throw new Error(
        'generateEmbedding received a non-array input (fail-closed).',
      );
    }
    if (texts.length === 0) {
      return [];
    }
    // Index loop: `some` skips holes in a sparse texts list.
    for (let i = 0; i < texts.length; i++) {
      if (!(i in texts) || typeof texts[i] !== 'string' || !texts[i].trim()) {
        throw new Error(
          'generateEmbedding received an empty or non-string input ' +
            '(fail-closed).',
        );
      }
    }
    const embeddingModel = checkedModel(
      this.config.getEmbeddingModel(),
      'generateEmbedding',
    );
    const embedModelParams: EmbedContentParameters = {
      model: embeddingModel,
      contents: texts,
    };

    const embedContentResponse =
      await this.contentGenerator.embedContent(embedModelParams);
    // A null response or a non-array `embeddings` (a string has a
    // length too) crashed on `.embeddings` / `.map` with a bare
    // TypeError instead of the fail-closed error below.
    const embeddings = embedContentResponse?.embeddings;
    if (!Array.isArray(embeddings) || embeddings.length === 0) {
      throw new Error('No embeddings found in API response.');
    }

    if (embeddings.length !== texts.length) {
      throw new Error(
        `API returned a mismatched number of embeddings. Expected ${texts.length}, got ${embeddings.length}.`,
      );
    }

    let dimension: number | undefined;
    // Index loop: `map` skips holes, returning a sparse result whose
    // holes read back as missing embeddings downstream.
    const result: number[][] = [];
    for (let index = 0; index < embeddings.length; index++) {
      const embedding = embeddings[index];
      const values = embedding?.values;
      // Do not echo the input text into the error: errors get
      // logged/reported, and the input may be private content.
      if (!Array.isArray(values) || values.length === 0) {
        throw new Error(
          `API returned an empty embedding for input text at index ${index}`,
        );
      }
      let nonNumeric = false;
      for (let i = 0; i < values.length; i++) {
        // `some` skips holes; spreading a sparse values array turns
        // each hole into `undefined` in the returned embedding.
        if (
          !(i in values) ||
          typeof values[i] !== 'number' ||
          !Number.isFinite(values[i])
        ) {
          nonNumeric = true;
          break;
        }
      }
      if (nonNumeric) {
        throw new Error(
          `API returned a non-numeric embedding for input text at index ${index}`,
        );
      }
      // One model, one dimension: a mixed-dimension batch would
      // corrupt any vector store it lands in.
      if (dimension === undefined) {
        dimension = values.length;
      } else if (values.length !== dimension) {
        throw new Error(
          `API returned an embedding with mismatched dimension for ` +
            `input text at index ${index}`,
        );
      }
      // Copy: the caller must not mutate the provider response's
      // array (or vice versa) through the returned reference.
      result.push([...values]);
    }
    return result;
  }

  private cleanJsonResponse(text: string, model: string): string {
    // Models fence JSON as ```json, ```JSON, or a bare ``` fence,
    // with optional trailing spaces/CRLF. The previous exact-prefix
    // check missed the bare fence (retrying a parseable answer until
    // exhaustion) and stripped ```jsonc into unparseable "c{...}".
    // The language tag, when present, must be exactly "json" followed
    // by whitespace or the payload itself.
    const fenced =
      /^```(?:json(?:[ \t]*\r?\n|[ \t]+|(?=[{[]))|\r?\n|[ \t]+(?=[{[])|(?=[{[]))([\s\S]*?)\r?\n?```$/i.exec(
        text.trim(),
      );
    if (fenced) {
      logMalformedJsonResponse(
        this.config,
        new MalformedJsonResponseEvent(model),
      );
      return fenced[1].trim();
    }
    return text;
  }

  async countTokens(
    options: CountTokenOptions,
  ): Promise<{ totalTokens: number }> {
    // Same rule as generateJson/generateContent: an empty request
    // is a caller bug, not a real zero-token count.
    assertContents(options.contents, 'countTokens');
    if (options.abortSignal?.aborted) {
      throw options.abortSignal.reason ?? new Error('Aborted');
    }
    const model = checkedModel(
      options.modelConfigKey
        ? this.config.modelConfigService.getResolvedConfig(
            options.modelConfigKey,
          ).model
        : this.config.getActiveModel(),
      'countTokens',
    );
    const result = await this.contentGenerator.countTokens({
      model,
      // Boundary cast: the ContentGenerator contract still expects the
      // legacy content shape; Império contents are passed through as-is.
      contents:
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
        options.contents as unknown as CountTokensParameters['contents'],
      config: options.abortSignal
        ? { abortSignal: options.abortSignal }
        : undefined,
    });
    // `|| 0` masked a missing/invalid count as a real zero and
    // silently corrupted context accounting (the local provider
    // refuses to estimate for the same reason).
    const totalTokens = result?.totalTokens;
    if (
      typeof totalTokens !== 'number' ||
      !Number.isInteger(totalTokens) ||
      totalTokens < 0
    ) {
      throw new Error(
        'countTokens response carries no valid totalTokens; ' +
          'refusing to report 0 (fail-closed).',
      );
    }
    return { totalTokens };
  }

  async generateContent(
    options: GenerateContentOptions,
  ): Promise<GenerateContentResponse> {
    const {
      modelConfigKey,
      contents,
      systemInstruction,
      abortSignal,
      promptId,
      role,
      maxAttempts,
    } = options;

    assertContents(contents, 'generateContent');
    const shouldRetryOnContent = (response: GenerateContentResponse) => {
      const text = getResponseText(response)?.trim();
      return !text; // Retry on empty response
    };

    return this._generateWithRetry(
      {
        modelConfigKey,
        contents,
        systemInstruction,
        abortSignal,
        promptId,
        maxAttempts,
      },
      shouldRetryOnContent,
      'generateContent',
      role,
    );
  }

  private async _generateWithRetry(
    options: _CommonGenerateOptions,
    shouldRetryOnContent: (response: GenerateContentResponse) => boolean,
    errorContext: 'generateJson' | 'generateContent',
    role: LlmRole = LlmRole.UTILITY_TOOL,
  ): Promise<GenerateContentResponse> {
    const {
      modelConfigKey,
      contents,
      systemInstruction,
      abortSignal,
      promptId,
      maxAttempts,
      additionalProperties,
    } = options;

    // A caller that already cancelled must not spend a provider
    // request or a sticky availability attempt.
    if (abortSignal?.aborted) {
      throw abortSignal.reason ?? new Error('Aborted');
    }
    // Validate the caller's budget before model selection consumes a
    // sticky availability attempt, and even when availability would
    // override it: an invalid budget is a caller bug, not a value to
    // silently ignore.
    if (
      maxAttempts !== undefined &&
      (!Number.isInteger(maxAttempts) || maxAttempts < 1)
    ) {
      throw new Error(
        `Invalid maxAttempts: ${String(maxAttempts)} (fail-closed).`,
      );
    }

    if (
      systemInstruction !== undefined &&
      typeof systemInstruction !== 'string'
    ) {
      // An empty array/object or an array carrying null/primitive
      // entries travelled to the provider as a system instruction
      // that says nothing (or crashes there); refuse it here, where
      // the caller bug is. A part/content object must carry at
      // least one field.
      const entries = Array.isArray(systemInstruction)
        ? systemInstruction
        : [systemInstruction];
      let malformedInstruction = entries.length === 0;
      for (let i = 0; !malformedInstruction && i < entries.length; i++) {
        const entry: unknown = entries[i];
        // Index loop: `some` skips holes in a sparse instruction list.
        if (
          !(i in entries) ||
          !entry ||
          typeof entry !== 'object' ||
          Array.isArray(entry) ||
          Object.keys(entry).length === 0
        ) {
          malformedInstruction = true;
        }
      }
      if (malformedInstruction) {
        throw new Error(
          'Received a malformed system instruction (fail-closed).',
        );
      }
    }

    const {
      model,
      config: generateContentConfig,
      maxAttempts: availabilityMaxAttempts,
    } = applyModelSelection(this.config, modelConfigKey);
    // Same rule as embedding/count models: a blank selected model
    // is a configuration bug, not a request to spend.
    let currentModel = checkedModel(model, 'generateContent');
    let currentGenerateContentConfig = generateContentConfig;

    // Define callback to fetch context dynamically since active model may get updated during retry loop
    const getAvailabilityContext = createAvailabilityContextProvider(
      this.config,
      () => currentModel,
    );

    let initialActiveModel = this.config.getActiveModel();

    const effectiveMaxAttempts =
      availabilityMaxAttempts ?? maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    if (!Number.isInteger(effectiveMaxAttempts) || effectiveMaxAttempts < 1) {
      throw new Error(
        `Invalid maxAttempts: ${String(effectiveMaxAttempts)} ` +
          '(fail-closed).',
      );
    }

    try {
      const apiCall = () => {
        // Ensure we use the current active model
        // in case a fallback occurred in a previous attempt.
        const activeModel = this.config.getActiveModel();
        if (activeModel !== initialActiveModel) {
          initialActiveModel = activeModel;
          // Re-resolve config if model changed during retry
          const { model: resolvedModel, generateContentConfig } =
            this.config.modelConfigService.getResolvedConfig({
              ...modelConfigKey,
              model: activeModel,
            });
          currentModel = checkedModel(resolvedModel, 'generateContent');
          currentGenerateContentConfig = generateContentConfig;
        }
        const finalConfig: GenerateContentConfig = {
          ...currentGenerateContentConfig,
          ...(systemInstruction && {
            // Boundary cast, as in countTokens: legacy contract shape.
            systemInstruction:
              // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
              systemInstruction as unknown as GenerateContentConfig['systemInstruction'],
          }),
          ...additionalProperties,
          abortSignal,
        };
        const requestParams: GenerateContentParameters = {
          model: currentModel,
          config: finalConfig,
          contents:
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
            contents as unknown as GenerateContentParameters['contents'],
        };
        return this.contentGenerator.generateContent(
          requestParams,
          promptId,
          role,
        );
      };

      return await retryWithBackoff(apiCall, {
        shouldRetryOnContent,
        maxAttempts: effectiveMaxAttempts,
        getAvailabilityContext,
        onPersistent429: this.config.isInteractive()
          ? (authType, error) =>
              handleFallback(this.config, currentModel, authType, error)
          : undefined,
        authType:
          this.authType ?? this.config.getContentGeneratorConfig()?.authType,
        retryFetchErrors: this.config.getRetryFetchErrors(),
        onRetry: (attempt, error, delayMs) => {
          const actualMaxAttempts =
            getAvailabilityContext()?.policy.maxAttempts ??
            effectiveMaxAttempts;
          const modelName = getDisplayString(currentModel);
          const errorType = getRetryErrorType(error);

          coreEvents.emitRetryAttempt({
            attempt,
            maxAttempts: actualMaxAttempts,
            delayMs,
            error: errorType,
            model: modelName,
          });

          logNetworkRetryAttempt(
            this.config,
            new NetworkRetryAttemptEvent(
              attempt,
              actualMaxAttempts,
              errorType,
              delayMs,
              modelName,
            ),
          );
        },
      });
    } catch (error) {
      if (abortSignal?.aborted) {
        throw error;
      }

      // Check if the error is from exhausting retries, and report accordingly.
      // Contents are passed through unchanged; the cast only bridges the
      // Império content shape to whatever reportError declares.
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      const reportContents = contents as unknown as Parameters<
        typeof reportError
      >[2];
      // Reporting must never mask the original failure: if
      // reportError itself throws, the caller still gets the
      // generation error below, not the reporting error.
      try {
        if (
          error instanceof Error &&
          error.message.includes('Retry attempts exhausted')
        ) {
          await reportError(
            error,
            `API returned invalid content after all retries.`,
            reportContents,
            `${errorContext}-invalid-content`,
          );
        } else {
          await reportError(
            error,
            `Error generating content via API.`,
            reportContents,
            `${errorContext}-api`,
          );
        }
      } catch {
        // Original error is rethrown below.
      }

      // Keep the original error as `cause`: wrapping by message
      // alone destroyed the stack/type callers need to diagnose.
      throw new Error(`Failed to generate content: ${getErrorMessage(error)}`, {
        cause: error,
      });
    }
  }
}
