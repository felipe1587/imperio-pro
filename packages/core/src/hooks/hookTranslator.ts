/**
 * @license
 * Copyright 2026 Imperio Pro
 * SPDX-License-Identifier: Apache-2.0
 *
 * Backward-compatible entry point. The implementation lives in the legacy
 * Google adapter; new provider-neutral code should depend on the hook
 * contracts and provider-neutral conversation types instead.
 */
export * from '../providers/legacy-google/legacyGoogleHookTranslator.js';
