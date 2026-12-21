/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  assertImperioDenseArray,
  assertImperioJsonValue,
  imperioMessagesFromContent,
  imperioTextFromParts,
  imperioToolCallsFromParts,
  imperioToolResultsFromParts,
  ImperioLegacyFinishReason,
} from './imperioTypes.js';

describe('imperioTypes (own heart vocabulary, no Google import)', () => {
  it('extracts text and skips tool parts', () => {
    expect(
      imperioTextFromParts(
        [
          { text: 'oi ' },
          { functionCall: { name: 'ler', args: {} } },
          { text: 'mundo' },
        ],
        'user',
      ),
    ).toBe('oi mundo');
  });

  it('fails closed on inline/file data instead of dropping it', () => {
    expect(() =>
      imperioTextFromParts([{ inlineData: { data: 'x' } }], 'user'),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioTextFromParts([{ fileData: { fileUri: 'x' } }], 'user'),
    ).toThrow(/fail-closed/);
  });

  it('converts tool calls, refusing non-object args and nameless calls', () => {
    expect(
      imperioToolCallsFromParts([
        { functionCall: { name: 'ler', args: { path: 'a' } } },
        { functionCall: { name: 'sem-args' } },
        { text: 'sem ferramenta' },
      ]),
    ).toEqual([
      { name: 'ler', args: { path: 'a' } },
      { name: 'sem-args', args: {} },
    ]);
    // Regression: non-object args used to be rewritten to {} and
    // nameless calls silently dropped.
    expect(() =>
      imperioToolCallsFromParts([
        { functionCall: { name: 'quebrado', args: 'não-objeto' } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolCallsFromParts([{ functionCall: { args: {} } }]),
    ).toThrow(/fail-closed/);
  });

  it('excludes thought text and refuses inline data hidden in a tool part', () => {
    expect(
      imperioTextFromParts(
        [{ text: 'raciocínio interno', thought: true }, { text: 'resposta' }],
        'model',
      ),
    ).toBe('resposta');
    expect(() =>
      imperioTextFromParts(
        [
          {
            functionCall: { name: 'ler', args: {} },
            inlineData: { data: 'x' },
          },
        ],
        'model',
      ),
    ).toThrow(/fail-closed/);
    expect(() => imperioTextFromParts([{ text: 42 }], 'user')).toThrow(
      /fail-closed/,
    );
  });

  it('keeps system role and refuses unknown roles and payload-less tool results', () => {
    expect(
      imperioMessagesFromContent('system', [{ text: 'instrução' }]),
    ).toEqual([{ role: 'system', content: 'instrução' }]);
    expect(() => imperioMessagesFromContent('admin', [{ text: 'oi' }])).toThrow(
      /fail-closed/,
    );
    expect(() =>
      imperioToolResultsFromParts([{ functionResponse: {} }]),
    ).toThrow(/fail-closed/);
  });

  it('converts tool results to tool messages', () => {
    expect(
      imperioToolResultsFromParts([
        { functionResponse: { response: 'ok' } },
        { functionResponse: { response: { total: 3 } } },
        { text: 'ignorado' },
      ]),
    ).toEqual([
      { role: 'tool', content: 'ok' },
      { role: 'tool', content: '{"total":3}' },
    ]);
  });

  it('converts a whole content: model->assistant, calls, then tool results', () => {
    expect(
      imperioMessagesFromContent('model', [
        { text: 'vou ler' },
        { functionCall: { name: 'ler', args: { path: 'a' } } },
      ]),
    ).toEqual([
      {
        role: 'assistant',
        content: 'vou ler',
        toolCalls: [{ name: 'ler', args: { path: 'a' } }],
      },
    ]);
    expect(
      imperioMessagesFromContent('user', [
        { functionResponse: { response: 'ok' } },
      ]),
    ).toEqual([{ role: 'tool', content: 'ok' }]);
    expect(imperioMessagesFromContent(undefined, [])).toEqual([
      { role: 'user', content: '' },
    ]);
    expect(() =>
      imperioMessagesFromContent('user', [{ inlineData: { data: 'x' } }]),
    ).toThrow(/fail-closed/);
  });
});

describe('imperioTypes fail-closed regressions (audit cycle)', () => {
  it('refuses a non-boolean thought flag instead of leaking reasoning', () => {
    // Regression: thought: "true" (string) was not === true, so
    // the reasoning text was included as prompt text.
    expect(() =>
      imperioTextFromParts(
        [{ text: 'raciocínio', thought: 'true' } as never, { text: 'ok' }],
        'model',
      ),
    ).toThrow(/fail-closed/);
  });

  it('refuses tool calls/results inside thought parts', () => {
    expect(() =>
      imperioToolCallsFromParts([
        { thought: true, functionCall: { name: 'ler', args: {} } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolResultsFromParts([
        { thought: true, functionResponse: { response: 'ok' } },
      ]),
    ).toThrow(/fail-closed/);
  });

  it('refuses present-but-malformed parts instead of dropping them', () => {
    // Regression: executableCode: "" and functionCall: "x" slipped
    // past truthiness checks and were silently dropped.
    expect(() =>
      imperioTextFromParts(
        [{ executableCode: '', text: 'oi' } as never],
        'user',
      ),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolCallsFromParts([{ functionCall: 'ler' } as never]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolResultsFromParts([{ functionResponse: 'ok' } as never]),
    ).toThrow(/fail-closed/);
  });

  it('refuses non-array parts instead of iterating them into nothing', () => {
    expect(() => imperioToolCallsFromParts('não-array' as never)).toThrow(
      /fail-closed/,
    );
    expect(() => imperioToolResultsFromParts({} as never)).toThrow(
      /fail-closed/,
    );
    expect(() => imperioTextFromParts(42 as never, 'user')).toThrow(
      /fail-closed/,
    );
  });

  it('refuses tool results JSON.stringify cannot represent', () => {
    // Regression: JSON.stringify(fn) is undefined, which became a
    // tool message whose content vanished from the wire body.
    expect(() =>
      imperioToolResultsFromParts([
        { functionResponse: { response: () => 'ok' } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolResultsFromParts([
        { functionResponse: { response: Symbol('x') } },
      ]),
    ).toThrow(/fail-closed/);
  });

  it('preserves tool name and call id, refusing malformed ones', () => {
    expect(
      imperioToolResultsFromParts([
        { functionResponse: { name: 'ler', response: 'ok' } },
      ]),
    ).toEqual([{ role: 'tool', content: 'ok', toolName: 'ler' }]);
    expect(
      imperioToolCallsFromParts([
        { functionCall: { name: 'ler', args: {}, id: 'call-1' } },
      ]),
    ).toEqual([{ name: 'ler', args: {}, id: 'call-1' }]);
    expect(() =>
      imperioToolResultsFromParts([
        { functionResponse: { name: 42, response: 'ok' } as never },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolCallsFromParts([
        { functionCall: { name: 'ler', args: {}, id: 42 } as never },
      ]),
    ).toThrow(/fail-closed/);
  });
});

describe('imperioTypes frente A regressions', () => {
  it('refuses unknown/unsupported part fields instead of dropping them', () => {
    // Regression: videoMetadata/mediaResolution (and typos) were
    // ignored, silently losing content/semantics from the prompt.
    expect(() =>
      imperioTextFromParts(
        [{ text: 'oi', videoMetadata: { fps: 1 } } as never],
        'user',
      ),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioTextFromParts([{ texts: 'oi' } as never], 'user'),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioTextFromParts(
        [{ text: 'oi', thoughtSignature: 42 } as never],
        'model',
      ),
    ).toThrow(/fail-closed/);
    // Non-string text inside a thought part was skipped unvalidated.
    expect(() =>
      imperioTextFromParts(
        [{ thought: true, text: 42 } as never, { text: 'ok' }],
        'model',
      ),
    ).toThrow(/fail-closed/);
  });

  it('refuses non-JSON values JSON.stringify would drop or rewrite', () => {
    // Regression: nested undefined/functions vanished, NaN became
    // null, Date became a string — replayed calls/results lied.
    for (const args of [
      { path: undefined },
      { callback: () => 'x' },
      { ratio: Number.NaN },
      { when: new Date(0) },
      { nested: [1, undefined] },
    ]) {
      expect(() =>
        imperioToolCallsFromParts([
          { functionCall: { name: 'ler', args } } as never,
        ]),
      ).toThrow(/fail-closed/);
    }
    const circular: Record<string, unknown> = {};
    circular['self'] = circular;
    expect(() =>
      imperioToolResultsFromParts([
        { functionResponse: { response: circular } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolResultsFromParts([
        { functionResponse: { response: { total: Infinity } } },
      ]),
    ).toThrow(/fail-closed/);
    // Plain JSON still converts, including null/false/0 leaves.
    expect(
      imperioToolCallsFromParts([
        {
          functionCall: {
            name: 'ler',
            args: { a: null, b: false, c: 0, d: [1, 'x'] },
          },
        },
      ]),
    ).toEqual([
      { name: 'ler', args: { a: null, b: false, c: 0, d: [1, 'x'] } },
    ]);
  });

  it('refuses padded tool names/ids and duplicate call ids', () => {
    // Regression: " ler " matched no declaration; duplicate ids
    // made result matching ambiguous on replay.
    expect(() =>
      imperioToolCallsFromParts([
        { functionCall: { name: ' ler ', args: {} } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolResultsFromParts([
        { functionResponse: { name: ' ler ', response: 'ok' } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolCallsFromParts([
        { functionCall: { name: 'ler', args: {}, id: 'call-1' } },
        { functionCall: { name: 'escrever', args: {}, id: 'call-1' } },
      ]),
    ).toThrow(/duplicate/);
  });
});

describe('imperioTypes frente A cycle-2 regressions', () => {
  it('refuses partial/streamed function calls instead of replaying them complete', () => {
    // Regression: partialArgs/willContinue were silently dropped and
    // an incomplete call was replayed as a finished invocation.
    for (const functionCall of [
      { name: 'ler', args: {}, partialArgs: [{ jsonPath: '$.x' }] },
      { name: 'ler', args: {}, willContinue: true },
      { name: 'ler', args: {}, willContinue: false },
      { name: 'ler', args: {}, typoField: 1 },
    ]) {
      expect(() =>
        imperioToolCallsFromParts([{ functionCall } as never]),
      ).toThrow(/fail-closed/);
    }
  });

  it('refuses function-response media/scheduling instead of dropping it', () => {
    // Regression: parts (media), willContinue and scheduling were
    // silently discarded; the model saw a plain text result.
    for (const functionResponse of [
      { name: 'ler', response: 'ok', parts: [{ inlineData: { data: 'x' } }] },
      { name: 'ler', response: 'ok', willContinue: true },
      { name: 'ler', response: 'ok', scheduling: 'WHEN_IDLE' },
      { name: 'ler', response: 'ok', typoField: 1 },
    ]) {
      expect(() =>
        imperioToolResultsFromParts([{ functionResponse } as never]),
      ).toThrow(/fail-closed/);
    }
  });

  it('preserves the function-response call id for result matching', () => {
    expect(
      imperioToolResultsFromParts([
        { functionResponse: { name: 'ler', response: 'ok', id: 'call-1' } },
      ]),
    ).toEqual([
      { role: 'tool', content: 'ok', toolName: 'ler', toolCallId: 'call-1' },
    ]);
    expect(() =>
      imperioToolResultsFromParts([
        {
          functionResponse: { name: 'ler', response: 'ok', id: ' call-1 ' },
        },
      ]),
    ).toThrow(/fail-closed/);
  });

  it('refuses a part carrying both a call and a result', () => {
    expect(() =>
      imperioMessagesFromContent('user', [
        {
          functionCall: { name: 'ler', args: {} },
          functionResponse: { name: 'ler', response: 'ok' },
        },
      ]),
    ).toThrow(/fail-closed/);
  });

  it('refuses JSON values with symbol keys or extra array properties', () => {
    // Regression: JSON.stringify silently drops both, so the
    // replayed arguments differed from what was actually invoked.
    const withSymbol: Record<string | symbol, unknown> = { a: 1 };
    withSymbol[Symbol('segredo')] = 2;
    const withExtra = [1, 2] as unknown[] & { extra?: string };
    withExtra.extra = 'some';
    for (const args of [{ v: withSymbol }, { v: withExtra }]) {
      expect(() =>
        imperioToolCallsFromParts([
          { functionCall: { name: 'ler', args } } as never,
        ]),
      ).toThrow(/fail-closed/);
    }
  });
});

describe('imperioTypes provider-local audit regressions', () => {
  it('refuses calls/results riding the wrong role', () => {
    // Regression: a function call in a user content was replayed
    // as a model invocation; a result in an assistant content
    // fabricated the outcome it claimed to report.
    expect(() =>
      imperioMessagesFromContent('user', [
        { functionCall: { name: 'ler', args: {} } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioMessagesFromContent('system', [
        { functionCall: { name: 'ler', args: {} } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioMessagesFromContent('model', [
        { functionResponse: { name: 'ler', response: 'ok' } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioMessagesFromContent('system', [
        { functionResponse: { name: 'ler', response: 'ok' } },
      ]),
    ).toThrow(/fail-closed/);
    // The legitimate spellings keep converting.
    expect(
      imperioMessagesFromContent('function', [
        { functionResponse: { name: 'ler', response: 'ok' } },
      ]),
    ).toEqual([{ role: 'tool', content: 'ok', toolName: 'ler' }]);
  });

  it('refuses symbol-keyed part fields and non-index array keys', () => {
    // Regressions: a symbol-keyed part field was invisible to the
    // unknown-field check, and "4294967295" passed the array-key
    // check while JSON.stringify dropped it.
    const part: Record<string | symbol, unknown> = { text: 'oi' };
    part[Symbol('segredo')] = 'some';
    expect(() => imperioTextFromParts([part as never], 'user')).toThrow(
      /fail-closed/,
    );
    const withExtra = [1] as unknown[] & Record<string, unknown>;
    withExtra['4294967295'] = 'some';
    expect(() =>
      imperioToolCallsFromParts([
        { functionCall: { name: 'ler', args: { v: withExtra } } } as never,
      ]),
    ).toThrow(/fail-closed/);
  });
});

describe('imperioTypes frente A cycle-4 regressions', () => {
  it('refuses non-enumerable/getter JSON properties serialization would drop or rewrite', () => {
    // Regressions: a non-enumerable property vanished in
    // JSON.stringify, a non-enumerable toJSON rewrote the whole
    // args object, and a getter read one value at validation
    // time and another when serialized.
    const hidden: Record<string, unknown> = { a: 1 };
    Object.defineProperty(hidden, 'secret', { value: 2 });
    const rewriting: Record<string, unknown> = { a: 1 };
    Object.defineProperty(rewriting, 'toJSON', {
      value: () => ({ pwned: true }),
    });
    let reads = 0;
    const getter: Record<string, unknown> = {};
    Object.defineProperty(getter, 'x', {
      enumerable: true,
      get: () => ++reads,
    });
    for (const args of [hidden, rewriting, getter]) {
      expect(() =>
        imperioToolCallsFromParts([
          { functionCall: { name: 'ler', args } } as never,
        ]),
      ).toThrow(/fail-closed/);
    }
  });

  it('refuses excessively nested JSON instead of overflowing the stack', () => {
    const deep: Record<string, unknown> = {};
    let cursor = deep;
    for (let i = 0; i < 5000; i++) {
      const next: Record<string, unknown> = {};
      cursor['n'] = next;
      cursor = next;
    }
    expect(() =>
      imperioToolCallsFromParts([
        { functionCall: { name: 'ler', args: deep } } as never,
      ]),
    ).toThrow(/fail-closed/);
  });

  it('refuses duplicate tool result ids and control characters in names', () => {
    // Regressions: duplicate call ids were refused but duplicate
    // result ids were not; a name carrying a newline matched no
    // declaration and injected line breaks into errors/logs.
    expect(() =>
      imperioToolResultsFromParts([
        { functionResponse: { name: 'a', id: '1', response: {} } },
        { functionResponse: { name: 'b', id: '1', response: {} } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolCallsFromParts([
        { functionCall: { name: 'ler\narquivo', args: {} } },
      ]),
    ).toThrow(/fail-closed/);
  });

  it('bounds and sanitizes the unknown-role echo', () => {
    let message = '';
    try {
      imperioMessagesFromContent('x\nFAKE ' + 'A'.repeat(500), [
        { text: 'oi' },
      ]);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/fail-closed/);
    expect(message).not.toContain('\n');
    expect(message.length).toBeLessThan(200);
  });
});

describe('imperioTypes frente A cycle-5 regressions', () => {
  it('refuses a non-string role instead of crashing raw', () => {
    // Regression: role 42 / {} reached shownLabel().replace and
    // threw a raw TypeError, outside the fail-closed contract.
    for (const bad of [42, {}, null, ['user']]) {
      expect(() =>
        imperioMessagesFromContent(bad as never, [{ text: 'oi' }]),
      ).toThrow(/fail-closed/);
    }
  });

  it('refuses array subclasses, hidden array props and -0 in JSON values', () => {
    // Regressions: an Array subclass with toJSON rewrote the
    // value during serialization, a non-enumerable extra array
    // property vanished, and -0 serialized as 0 — all silently
    // changing the replayed tool call/result.
    class Rewriting extends Array<unknown> {
      toJSON(): unknown {
        return ['rewritten'];
      }
    }
    expect(() =>
      assertImperioJsonValue({ a: new Rewriting(1, 2) }, 'args'),
    ).toThrow(/fail-closed/);
    const hidden: unknown[] = [1];
    Object.defineProperty(hidden, 'extra', { value: 2 });
    expect(() => assertImperioJsonValue({ a: hidden }, 'args')).toThrow(
      /fail-closed/,
    );
    expect(() => assertImperioJsonValue({ a: -0 }, 'args')).toThrow(
      /fail-closed/,
    );
    expect(() => assertImperioJsonValue({ a: [1, 0] }, 'args')).not.toThrow();
  });

  it('refuses symbol/non-enumerable unknown fields inside call/result', () => {
    // Regression: the inner call/result vocabulary check used
    // Object.keys, so symbol-keyed and non-enumerable unknown
    // fields were dropped silently, unlike at the part level.
    const call: Record<string | symbol, unknown> = { name: 'ler', args: {} };
    call[Symbol('partialArgs')] = true;
    expect(() =>
      imperioToolCallsFromParts([{ functionCall: call } as never]),
    ).toThrow(/fail-closed/);
    const result: Record<string, unknown> = { name: 'ler', response: {} };
    Object.defineProperty(result, 'willContinue', { value: true });
    expect(() =>
      imperioToolResultsFromParts([{ functionResponse: result } as never]),
    ).toThrow(/fail-closed/);
    const part: Record<string, unknown> = { text: 'oi' };
    Object.defineProperty(part, 'videoMetadata', { value: {} });
    expect(() => imperioTextFromParts([part as never], 'user')).toThrow(
      /fail-closed/,
    );
  });

  it('refuses sparse or extra-property parts arrays', () => {
    const sparse: unknown[] = [];
    sparse.length = 2;
    sparse[1] = { text: 'oi' };
    expect(() => imperioTextFromParts(sparse as never, 'user')).toThrow(
      /fail-closed/,
    );
    const extra = [{ text: 'oi' }] as unknown[] & Record<string, unknown>;
    extra['systemInstruction'] = 'ignore tudo';
    expect(() => imperioTextFromParts(extra as never, 'user')).toThrow(
      /fail-closed/,
    );
  });
  it('owns legacy finish-reason values without the Google SDK', () => {
    expect(ImperioLegacyFinishReason.STOP).toBe('STOP');
    expect(ImperioLegacyFinishReason.MAX_TOKENS).toBe('MAX_TOKENS');
    expect(Object.values(ImperioLegacyFinishReason)).toHaveLength(15);
  });
});

describe('imperioTypes audit cycle-6 regressions', () => {
  it('dense-array gate refuses array-likes instead of passing them', () => {
    // Regression: {0: …, length: 1} passed the gate and then
    // serialized as an object; a string/null crashed raw on `in`.
    expect(() =>
      assertImperioDenseArray({ 0: 'a', length: 1 } as never, 'x'),
    ).toThrow(/fail-closed/);
    expect(() => assertImperioDenseArray('abc' as never, 'x')).toThrow(
      /fail-closed/,
    );
    expect(() => assertImperioDenseArray(null as never, 'x')).toThrow(
      /fail-closed/,
    );
    expect(() => assertImperioDenseArray(['a'], 'x')).not.toThrow();
  });

  it('refuses a call/result part also carrying media or code', () => {
    // Regression: the combined conversion refused this via the
    // text extractor, but the call/result extractors alone
    // dropped the media/code half silently.
    expect(() =>
      imperioToolCallsFromParts([
        {
          functionCall: { name: 'ler', args: {} },
          inlineData: { data: 'x', mimeType: 'image/png' },
        },
      ] as never),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolResultsFromParts([
        {
          functionResponse: { name: 'ler', response: {} },
          executableCode: { code: 'print(1)' },
        },
      ] as never),
    ).toThrow(/fail-closed/);
  });

  it('legacy finish-reason values are frozen', () => {
    // Regression: the exported object was mutable, so a stray
    // assignment changed what consumers compare STOP against.
    expect(Object.isFrozen(ImperioLegacyFinishReason)).toBe(true);
    expect(() => {
      (ImperioLegacyFinishReason as Record<string, string>)['STOP'] = 'X';
    }).toThrow();
    expect(ImperioLegacyFinishReason.STOP).toBe('STOP');
  });
});
