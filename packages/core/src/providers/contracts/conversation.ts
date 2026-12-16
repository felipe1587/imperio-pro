/**
 * @license
 * Copyright 2026 Imperio Pro
 * SPDX-License-Identifier: Apache-2.0
 */

/** Provider-neutral conversation and generation contracts. */
export type {
  ImperioContent,
  ImperioContentInput,
  ImperioCandidate,
  ImperioFunctionCall,
  ImperioFunctionDeclaration,
  ImperioGenerateContentConfig,
  ImperioGenerateContentParameters,
  ImperioGenerateContentResponse,
  ImperioLegacyFinishReason,
  ImperioPart,
  ImperioPartListUnion,
  ImperioPartUnion,
  ImperioToolDefinitionLike,
  ImperioUsageMetadata,
} from "../imperio/imperioTypes.js";

export { ImperioLegacyFinishReason } from "../imperio/imperioTypes.js";

import type {
  ImperioContent,
  ImperioPart,
  ImperioPartListUnion,
} from "../imperio/imperioTypes.js";

/**
 * Normalize a user input into the single role/parts representation used by
 * conversation history. It intentionally performs no provider-specific
 * conversion, SDK calls, validation, or mutation of supplied parts.
 */
export function createImperioUserContent(
  input: ImperioPartListUnion,
): ImperioContent {
  const values = Array.isArray(input) ? input : [input];
  const parts: ImperioPart[] = values.map((value) =>
    typeof value === "string" ? { text: value } : value,
  );
  return { role: "user", parts };
}
