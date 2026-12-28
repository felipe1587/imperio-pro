/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as path from 'node:path';
import { Storage } from '../config/storage.js';
import {
  contextFilenameCandidates,
  IMPERIO_CONTEXT_FILENAME,
} from '../config/imperioNaming.js';
import { resolveToRealPath } from '../utils/paths.js';

export const DEFAULT_CONTEXT_FILENAME = IMPERIO_CONTEXT_FILENAME;
export const PROJECT_MEMORY_INDEX_FILENAME = 'MEMORY.md';

// Currently configured context filenames, in read-precedence order.
// Defaults to the dual-read candidates (IMPERIO.md first, legacy
// GEMINI.md still read); discovery uses the first that exists per
// directory and never merges both. Can be extended by
// setImperioMdFilename.
let currentImperioMdFilename: string | string[] = [
  ...contextFilenameCandidates(),
];

/**
 * Adds one or more filenames to the current context filenames.
 * Ensures uniqueness and maintains order.
 */
export function setImperioMdFilename(newFilename: string | string[]): void {
  const filenames = Array.isArray(newFilename) ? newFilename : [newFilename];
  const current = getAllImperioMdFilenames();
  const next = new Set<string>();

  for (const filename of filenames) {
    const trimmed = filename.trim();
    if (trimmed !== '') {
      const normalized = path.normalize(trimmed);
      // Sanitize to prevent path traversal while allowing subdirectories
      const validatedPath = resolveToRealPath(normalized);
      if (validatedPath) {
        next.add(normalized);
      }
    }
  }

  for (const filename of current) {
    next.add(filename);
  }

  const result = Array.from(next);
  if (result.length > 1) {
    currentImperioMdFilename = result;
  } else if (result.length === 1) {
    currentImperioMdFilename = result[0];
  }
}

/**
 * Resets the context filenames to the provided value, or the default if none provided.
 * This replaces all current filenames.
 */
export function resetImperioMdFilename(filename?: string | string[]): void {
  const filenames =
    filename === undefined
      ? [...contextFilenameCandidates()]
      : Array.isArray(filename)
        ? filename
        : [filename];
  const cleaned = Array.from(
    new Set(
      filenames
        .map((f) => path.normalize(f.trim()))
        .filter((f) => !!resolveToRealPath(f)),
    ),
  );

  if (cleaned.length === 0) {
    currentImperioMdFilename = [...contextFilenameCandidates()];
  } else if (cleaned.length === 1) {
    currentImperioMdFilename = cleaned[0];
  } else {
    currentImperioMdFilename = cleaned;
  }
}

export function getCurrentImperioMdFilename(): string {
  if (Array.isArray(currentImperioMdFilename)) {
    return currentImperioMdFilename[0];
  }
  return currentImperioMdFilename;
}

export function getAllImperioMdFilenames(): string[] {
  if (Array.isArray(currentImperioMdFilename)) {
    return currentImperioMdFilename;
  }
  return [currentImperioMdFilename];
}

export function getGlobalMemoryFilePath(): string {
  return path.join(
    Storage.getGlobalImperioProDir(),
    getCurrentImperioMdFilename(),
  );
}

export function getProjectMemoryIndexFilePath(storage: Storage): string {
  return path.join(
    storage.getProjectMemoryDir(),
    PROJECT_MEMORY_INDEX_FILENAME,
  );
}

/** @deprecated Use setImperioMdFilename. */
export const setGeminiMdFilename = setImperioMdFilename;
/** @deprecated Use resetImperioMdFilename. */
export const resetGeminiMdFilename = resetImperioMdFilename;
/** @deprecated Use getCurrentImperioMdFilename. */
export const getCurrentGeminiMdFilename = getCurrentImperioMdFilename;
/** @deprecated Use getAllImperioMdFilenames. */
export const getAllGeminiMdFilenames = getAllImperioMdFilenames;
