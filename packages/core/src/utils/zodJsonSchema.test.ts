/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { zodSchemaToJsonSchema } from './zodJsonSchema.js';

describe('zodSchemaToJsonSchema', () => {
  it('converts a zod schema to a JSON schema', () => {
    const schema = z.object({
      decision: z.enum(['allow', 'deny']),
      reason: z.string(),
    });
    expect(zodSchemaToJsonSchema(schema, { target: 'openApi3' })).toEqual({
      type: 'object',
      properties: {
        decision: { type: 'string', enum: ['allow', 'deny'] },
        reason: { type: 'string' },
      },
      required: ['decision', 'reason'],
      additionalProperties: false,
    });
  });
});
