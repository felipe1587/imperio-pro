/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { AuthType, loadApiKey } from '@imperio-pro/imperio-pro-core';
import { loadEnvironment, loadSettings } from './settings.js';

export async function validateAuthMethod(
  authMethod: string,
): Promise<string | null> {
  loadEnvironment(loadSettings().merged, process.cwd());
  // The Império local provider requires no API key or Google OAuth.
  // Keep it separate from every legacy credential validation branch.
  if (authMethod === AuthType.USE_IMPERIO_LOCAL) {
    return null;
  }

  if (
    authMethod === AuthType.LEGACY_OAUTH_PERSONAL ||
    authMethod === AuthType.LEGACY_COMPUTE_ADC
  ) {
    return null;
  }

  if (authMethod === AuthType.LEGACY_API_KEY) {
    const key =
      process.env['IMPERIO_API_KEY'] ||
      process.env['GEMINI_API_KEY'] ||
      (await loadApiKey());
    if (!key) {
      return (
        'When using the legacy Gemini API, you must specify the IMPERIO_API_KEY environment variable (legacy alias: GEMINI_API_KEY).\n' +
        'Update your environment and try again (no reload needed if using .env)!'
      );
    }
    return null;
  }

  if (authMethod === AuthType.LEGACY_CLOUD_AI) {
    const hasVertexProjectLocationConfig =
      !!process.env['GOOGLE_CLOUD_PROJECT'] &&
      !!process.env['GOOGLE_CLOUD_LOCATION'];
    const hasGoogleApiKey = !!process.env['GOOGLE_API_KEY'];
    if (!hasVertexProjectLocationConfig && !hasGoogleApiKey) {
      return (
        'When using legacy Vertex AI, you must specify either:\n' +
        '• GOOGLE_CLOUD_PROJECT and GOOGLE_CLOUD_LOCATION environment variables.\n' +
        '• GOOGLE_API_KEY environment variable (if using express mode).\n' +
        'Update your environment and try again (no reload needed if using .env)!'
      );
    }
    return null;
  }

  return 'Invalid auth method selected.';
}
