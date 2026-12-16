/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Legacy adapter barrel. The heart imports the legacy contract from
 * this single entry point, so the legacy spelling appears once in the
 * heart's import list instead of once per adapter module. Historical
 * alias names are re-exported here only because this folder is their
 * sole owner; new code outside the adapter uses the neutral names.
 */
export * from './legacyGoogleEnv.js';
export * from './legacyGoogleContentGenerator.js';
export * from './legacyGoogleCodeAssist.js';
/**
 * `LegacyGoogleAuthKind` is spelled by two adapter modules with
 * different unions (env: every legacy kind incl. OAuth;
 * content-generator: the key-based subset, kept there as a
 * historical module-local alias). The barrel resolves the name to
 * the env union — the broader, original one — instead of leaving
 * an ambiguous re-export (TS2308) for importers to trip on.
 */
export type { LegacyGoogleAuthKind } from './legacyGoogleEnv.js';
export * from './legacyGoogleCodeAssistConverter.js';
