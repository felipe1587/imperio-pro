/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  sanitizeModelOutput,
  createModelOutputSanitizer,
} from './sanitizeModelOutput.js';

describe('sanitizeModelOutput', () => {
  it('removes ANSI color and OSC hyperlink sequences', () => {
    expect(
      sanitizeModelOutput(
        '\u001b[31mred\u001b[0m \u001b]8;;https://example.com\u0007link\u001b]8;;\u0007',
      ),
    ).toBe('red link');
  });

  it('removes control characters that can spoof the terminal', () => {
    // CR overwrite, BEL, backspace, NUL, DEL and C1 CSI.
    expect(
      sanitizeModelOutput('safe\rFAKE PROMPT\u0007\u0008\u0000\u007f\u009b31m'),
    ).toBe('safe\nFAKE PROMPT');
  });

  it('preserves tabs, newlines and unicode text', () => {
    expect(sanitizeModelOutput('a\tb\r\nc\nd — olá')).toBe('a\tb\nc\nd — olá');
  });

  it('drops an unfinished escape sequence', () => {
    expect(sanitizeModelOutput('hello \u001b[31')).toBe('hello ');
    expect(sanitizeModelOutput('hello \u001b')).toBe('hello ');
  });
});

describe('createModelOutputSanitizer', () => {
  it('does not let an escape sequence split across chunks through', () => {
    const sanitizer = createModelOutputSanitizer();
    const out =
      sanitizer.push('hello \u001b]8;;https://evil.example') +
      sanitizer.push('\u0007click\u001b]8;;\u0007 world') +
      sanitizer.flush();
    expect(out).toBe('hello click world');
  });

  it('does not let a split CSI sequence through', () => {
    const sanitizer = createModelOutputSanitizer();
    const out =
      sanitizer.push('\u001b[3') + sanitizer.push('1mred') + sanitizer.flush();
    expect(out).toBe('red');
  });

  it('keeps a CRLF split across chunks as one newline', () => {
    const sanitizer = createModelOutputSanitizer();
    const out =
      sanitizer.push('a\r') + sanitizer.push('\nb') + sanitizer.flush();
    expect(out).toBe('a\nb');
  });

  it('drops a partial escape left at flush', () => {
    const sanitizer = createModelOutputSanitizer();
    expect(sanitizer.push('hello \u001b[31')).toBe('hello ');
    expect(sanitizer.flush()).toBe('');
  });
});
