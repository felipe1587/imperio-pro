/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { type ImperioPartListUnion } from '../providers/contracts/conversation.js';
import { partToString } from '../utils/partUtils.js';

/**
 * Represents a request to be sent to the model provider.
 * For now, it's an alias to ImperioPartListUnion as the primary content.
 * This can be expanded later to include other request parameters.
 */
export type ImperioCodeRequest = ImperioPartListUnion;

/** @deprecated Use ImperioCodeRequest. Kept for existing package consumers. */
export type GeminiCodeRequest = ImperioCodeRequest;

export function partListUnionToString(value: ImperioPartListUnion): string {
  return partToString(value, { verbose: true });
}
