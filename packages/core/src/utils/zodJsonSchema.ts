/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { z } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';

// The library's generic signature triggers TS2589 (excessively deep type
// instantiation) with the installed zod/zod-to-json-schema combination and
// blows up tsc memory. Routing through `unknown` to this narrow signature
// keeps the exact runtime behavior without instantiating the generic.
// eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
const convert = zodToJsonSchema as unknown as (
  schema: z.ZodTypeAny,
  options?: { target: 'openApi3' },
) => Record<string, unknown>;

export function zodSchemaToJsonSchema(
  schema: z.ZodTypeAny,
  options?: { target: 'openApi3' },
): Record<string, unknown> {
  return convert(schema, options);
}
