/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import stripAnsi from 'strip-ansi';

// C0 controls other than tab/newline, DEL, and C1 controls. Carriage
// returns are handled separately so they cannot overwrite text already
// shown on the terminal (a classic prompt-spoofing trick).
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g;

// A trailing escape sequence that may still be completed by the next
// streamed chunk: lone ESC, unfinished CSI/OSC/DCS/SOS/PM/APC, or an
// ESC followed only by intermediate bytes.
const PARTIAL_ESCAPE_AT_END =
  // eslint-disable-next-line no-control-regex
  /\u001b(?:\[[0-?]*[ -/]*|\][^\u0007\u001b]*|[PX^_][^\u001b]*|[ -/]*)?$/;

const MAX_BUFFERED_PARTIAL = 4096;

/**
 * Removes ANSI escape sequences and other terminal control characters
 * from model-influenced text before it reaches the terminal. Tabs and
 * newlines (legitimate formatting) are preserved; carriage returns
 * become newlines so they cannot overwrite earlier output.
 */
export function sanitizeModelOutput(text: string): string {
  return (
    stripAnsi(text)
      // Anything escape-like strip-ansi could not parse (unfinished or
      // malformed sequences) goes too, together with its payload.
      // eslint-disable-next-line no-control-regex
      .replace(/\u001b[^\u001b]*/g, '')
      .replace(/\r\n?/g, '\n')
      .replace(CONTROL_CHARS, '')
  );
}

export interface ModelOutputSanitizer {
  /** Sanitizes a streamed chunk, buffering a split escape sequence. */
  push(chunk: string): string;
  /** Flushes anything buffered; an unfinished escape is dropped. */
  flush(): string;
}

/**
 * Streaming variant: an escape sequence split across chunks must not
 * reach the terminal in pieces, where the terminal would reassemble it.
 */
export function createModelOutputSanitizer(): ModelOutputSanitizer {
  let buffered = '';
  return {
    push(chunk: string): string {
      let text = buffered + chunk;
      buffered = '';
      // A trailing CR may be half of a CRLF in the next chunk.
      if (text.endsWith('\r')) {
        buffered = '\r';
        text = text.slice(0, -1);
      }
      const partial = PARTIAL_ESCAPE_AT_END.exec(text);
      if (partial && partial[0].length > 0) {
        if (partial[0].length <= MAX_BUFFERED_PARTIAL) {
          buffered = partial[0] + buffered;
          text = text.slice(0, partial.index);
        }
        // An overlong unfinished sequence is dropped by the one-shot
        // sanitizer below instead of being buffered without bound.
      }
      return sanitizeModelOutput(text);
    },
    flush(): string {
      const rest = buffered;
      buffered = '';
      // Only a buffered CR is real content; a partial escape is dropped.
      return rest === '\r' ? '\n' : '';
    },
  };
}
