/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/** @deprecated Import the Code Assist converter from the legacy Google adapter. */
export * from '../providers/legacy-google/legacyGoogleCodeAssistConverter.js';

import {
  toContents as legacyToContents,
  toParts as legacyToParts,
} from '../providers/legacy-google/legacyGoogleCodeAssistConverter.js';
import type {
  ImperioContent,
  ImperioContentInput,
  ImperioPart,
  ImperioPartUnion,
} from '../providers/imperio/imperioTypes.js';

// Payload subtrees whose contents are caller data, not content parts:
// a numeric `text` inside function-call args must stay numeric.
const OPAQUE_PART_KEYS = new Set([
  'functionCall',
  'functionResponse',
  'inlineData',
  'fileData',
]);

/**
 * Parts arriving from untyped callers can carry a non-string `text`
 * (e.g. a number). The legacy converter drops such text when folding a
 * thought into the part, silently losing content; stringify it here so
 * the converted part stays valid without losing the value.
 */
function normalizePartText<T>(value: T): T {
  if (Array.isArray(value)) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-type-assertion -- structural walk over untyped content
    return value.map((item) => normalizePartText(item)) as T;
  }
  if (value !== null && typeof value === 'object') {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- structural walk over untyped content
    const record = value as Record<string, unknown>;
    const normalized: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(record)) {
      if (OPAQUE_PART_KEYS.has(key)) {
        normalized[key] = entry;
      } else if (
        key === 'text' &&
        entry !== undefined &&
        entry !== null &&
        typeof entry !== 'string'
      ) {
        normalized[key] = String(entry);
      } else {
        normalized[key] = normalizePartText(entry);
      }
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- structural walk over untyped content
    return normalized as T;
  }
  return value;
}

export function toContents(contents: ImperioContentInput): ImperioContent[] {
  return legacyToContents(normalizePartText(contents));
}

export function toParts(parts: ImperioPartUnion[]): ImperioPart[] {
  return legacyToParts(normalizePartText(parts));
}
