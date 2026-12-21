/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as path from 'node:path';
import * as fs from 'node:fs';
import { type VariableSchema, VARIABLE_SCHEMA } from './variableSchema.js';
import {
  IMPERIO_EXTENSION_MANIFEST,
  IMPERIO_PRO_DIR,
  LEGACY_EXTENSION_MANIFEST,
} from '@imperio-pro/imperio-pro-core';

// Single source for context filenames: imperioNaming.ts in core.
export {
  IMPERIO_CONTEXT_FILENAME,
  LEGACY_CONTEXT_FILENAME,
} from '@imperio-pro/imperio-pro-core';

/**
 * Represents a set of keys that will be considered invalid while unmarshalling
 * JSON in recursivelyHydrateStrings.
 */
const UNMARSHALL_KEY_IGNORE_LIST: Set<string> = new Set<string>([
  '__proto__',
  'constructor',
  'prototype',
]);

export const EXTENSIONS_DIRECTORY_NAME = path.join(IMPERIO_PRO_DIR, 'extensions');
/** Canonical manifest is preferred when present; legacy filename remains readable. */
export const IMPERIO_EXTENSIONS_CONFIG_FILENAME = IMPERIO_EXTENSION_MANIFEST;
export const LEGACY_EXTENSIONS_CONFIG_FILENAME = LEGACY_EXTENSION_MANIFEST;
/** @deprecated Use LEGACY_EXTENSIONS_CONFIG_FILENAME for legacy ecosystem writes. */
export const EXTENSIONS_CONFIG_FILENAME = LEGACY_EXTENSIONS_CONFIG_FILENAME;

export function resolveExtensionConfigPath(extensionDir: string): string {
  const canonicalPath = path.join(
    extensionDir,
    IMPERIO_EXTENSIONS_CONFIG_FILENAME,
  );
  const legacyPath = path.join(extensionDir, LEGACY_EXTENSIONS_CONFIG_FILENAME);
  return fs.existsSync(canonicalPath) ? canonicalPath : legacyPath;
}
export const INSTALL_METADATA_FILENAME = '.imperio-extension-install.json';
/** Legacy install-metadata name; read-only fallback for existing installs. */
export const LEGACY_INSTALL_METADATA_FILENAME =
  '.gemini-extension-install.json';

export function resolveInstallMetadataPath(extensionDir: string): string {
  const canonicalPath = path.join(extensionDir, INSTALL_METADATA_FILENAME);
  const legacyPath = path.join(
    extensionDir,
    LEGACY_INSTALL_METADATA_FILENAME,
  );
  return fs.existsSync(canonicalPath) ? canonicalPath : legacyPath;
}
export const EXTENSION_SETTINGS_FILENAME = '.env';

export type JsonObject = { [key: string]: JsonValue };
export type JsonArray = JsonValue[];
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonObject
  | JsonArray;

export type VariableContext = {
  [key: string]: string | undefined;
};

export function validateVariables(
  variables: VariableContext,
  schema: VariableSchema,
) {
  for (const key in schema) {
    const definition = schema[key];
    if (definition.required && !variables[key]) {
      throw new Error(`Missing required variable: ${key}`);
    }
  }
}

export function hydrateString(str: string, context: VariableContext): string {
  validateVariables(context, VARIABLE_SCHEMA);
  const regex = /\${(.*?)}/g;
  return str.replace(regex, (match, key) => {
    const val = context[key];
    return val == null ? match : String(val);
  });
}

export function recursivelyHydrateStrings<T>(
  obj: T,
  values: VariableContext,
): T {
  if (typeof obj === 'string') {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    return hydrateString(obj, values) as unknown as T;
  }
  if (Array.isArray(obj)) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    return (obj as unknown[]).map((item) =>
      recursivelyHydrateStrings(item, values),
    ) as unknown as T;
  }
  if (typeof obj === 'object' && obj !== null) {
    const newObj: Record<string, unknown> = {};
    for (const key in obj) {
      if (
        !UNMARSHALL_KEY_IGNORE_LIST.has(key) &&
        Object.prototype.hasOwnProperty.call(obj, key)
      ) {
        newObj[key] = recursivelyHydrateStrings(
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
          (obj as Record<string, unknown>)[key],
          values,
        );
      }
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    return newObj as T;
  }
  return obj;
}
