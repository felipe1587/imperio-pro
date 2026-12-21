/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  IMPERIO_IGNORE_FILENAME,
  LEGACY_IGNORE_FILENAME,
} from './imperioNaming.js';

export interface FileFilteringOptions {
  respectGitIgnore: boolean;
  respectImperioIgnore: boolean;
  /** @deprecated Use respectImperioIgnore. */
  respectGeminiIgnore?: boolean;
  enableFileWatcher?: boolean;
  maxFileCount?: number;
  searchTimeout?: number;
  customIgnoreFilePaths: string[];
}

// For memory files
export const DEFAULT_MEMORY_FILE_FILTERING_OPTIONS: FileFilteringOptions = {
  respectGitIgnore: false,
  respectImperioIgnore: true,
  respectGeminiIgnore: true,
  enableFileWatcher: false,
  maxFileCount: 20000,
  searchTimeout: 5000,
  customIgnoreFilePaths: [],
};

// For all other files
export const DEFAULT_FILE_FILTERING_OPTIONS: FileFilteringOptions = {
  respectGitIgnore: true,
  respectImperioIgnore: true,
  respectGeminiIgnore: true,
  enableFileWatcher: false,
  maxFileCount: 20000,
  searchTimeout: 5000,
  customIgnoreFilePaths: [],
};

// Canonical and legacy ignore filenames during the dual-read migration.
// Single source: imperioNaming.ts; do not hardcode either spelling here.
export const IMPERIO_PRO_IGNORE_FILE_NAME = IMPERIO_IGNORE_FILENAME;
export const LEGACY_GEMINI_IGNORE_FILE_NAME = LEGACY_IGNORE_FILENAME;
/**
 * @deprecated Legacy filename only. Use IMPERIO_PRO_IGNORE_FILE_NAME for the
 * canonical name, or both constants for dual-read; this alias no longer
 * names the canonical file.
 */
export const GEMINI_IGNORE_FILE_NAME = LEGACY_GEMINI_IGNORE_FILE_NAME;

// Extension integrity constants
export const INTEGRITY_FILENAME = 'extension_integrity.json';
export const INTEGRITY_KEY_FILENAME = 'integrity.key';
export const KEYCHAIN_SERVICE_NAME = 'imperio-pro-extension-integrity';
export const SECRET_KEY_ACCOUNT = 'secret-key';
