/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  LEGACY_TELEMETRY_NAMESPACE,
  TELEMETRY_NAMESPACE,
  canonicalTelemetryName,
  matchesTelemetryName,
} from './constants.js';

describe('telemetry namespace', () => {
  it('uses imperio_cli as the canonical namespace', () => {
    expect(TELEMETRY_NAMESPACE).toBe('imperio_cli');
    expect(LEGACY_TELEMETRY_NAMESPACE).toBe('gemini_cli');
  });

  it('maps legacy names to canonical names', () => {
    expect(canonicalTelemetryName('gemini_cli.tool_call')).toBe(
      'imperio_cli.tool_call',
    );
    expect(canonicalTelemetryName('gemini_cli.token.usage')).toBe(
      'imperio_cli.token.usage',
    );
  });

  it('leaves canonical and unrelated names unchanged', () => {
    expect(canonicalTelemetryName('imperio_cli.tool_call')).toBe(
      'imperio_cli.tool_call',
    );
    expect(canonicalTelemetryName('gen_ai.client.token.usage')).toBe(
      'gen_ai.client.token.usage',
    );
  });

  it('dual-reads canonical and legacy names', () => {
    expect(matchesTelemetryName('imperio_cli.tool_call', 'tool_call')).toBe(
      true,
    );
    expect(matchesTelemetryName('gemini_cli.tool_call', 'tool_call')).toBe(
      true,
    );
    expect(
      matchesTelemetryName('gemini_cli.tool_call', 'imperio_cli.tool_call'),
    ).toBe(true);
    expect(
      matchesTelemetryName('imperio_cli.tool_call', 'gemini_cli.tool_call'),
    ).toBe(true);
    expect(matchesTelemetryName('imperio_cli.api_request', 'tool_call')).toBe(
      false,
    );
  });
});
