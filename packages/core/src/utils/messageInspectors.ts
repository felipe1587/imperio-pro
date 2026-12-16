/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ImperioContent } from '../providers/imperio/imperioTypes.js';

export function isFunctionResponse(content: ImperioContent): boolean {
  return (
    content.role === 'user' &&
    !!content.parts &&
    content.parts.some((part) => !!part.functionResponse)
  );
}

export function isFunctionCall(content: ImperioContent): boolean {
  return (
    content.role === 'model' &&
    !!content.parts &&
    content.parts.length > 0 &&
    content.parts.every((part) => !!part.functionCall)
  );
}
