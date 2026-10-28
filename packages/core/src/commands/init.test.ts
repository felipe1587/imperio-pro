/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { expect, describe, it } from 'vitest';
import { performInit } from './init.js';

describe('performInit', () => {
  it('returns info if IMPERIO.md or legacy GEMINI.md already exists', () => {
    const result = performInit(true);

    expect(result.type).toBe('message');
    if (result.type === 'message') {
      expect(result.messageType).toBe('info');
      expect(result.content).toContain('already exists');
    }
  });

  it('returns submit_prompt if neither context file exists', () => {
    const result = performInit(false);
    expect(result.type).toBe('submit_prompt');

    if (result.type === 'submit_prompt') {
      expect(result.content).toContain('You are Imperio Pro, an AI agent for software development.');
    }
  });
});
