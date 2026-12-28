/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it, vi } from 'vitest';
import {
  imperioPartsToContentParts,
  contentPartsToImperioParts,
  buildToolResponseData,
} from './content-utils.js';
import type {
  ImperioPart,
  ImperioPartLike,
} from '../providers/imperio/imperioTypes.js';
import type { ContentPart } from './types.js';
import { debugLogger } from '../utils/debugLogger.js';

// `utils/debugLogger` is not migrated into this tree yet; mock it at
// the module boundary (same pattern as localLiteRtLmClient.test.ts)
// so this suite collects on the partial tree.
vi.mock('../utils/debugLogger.js', () => ({
  debugLogger: { error: vi.fn(), log: vi.fn(), warn: vi.fn() },
}));

describe('imperioPartsToContentParts', () => {
  it('converts text parts', () => {
    const parts: ImperioPart[] = [{ text: 'hello' }];
    expect(imperioPartsToContentParts(parts)).toEqual([
      { type: 'text', text: 'hello' },
    ]);
  });

  it('converts thought parts', () => {
    const parts: ImperioPart[] = [
      { text: 'thinking...', thought: true, thoughtSignature: 'sig123' },
    ];
    expect(imperioPartsToContentParts(parts)).toEqual([
      {
        type: 'thought',
        thought: 'thinking...',
        thoughtSignature: 'sig123',
      },
    ]);
  });

  it('converts thought parts without signature', () => {
    const parts: ImperioPart[] = [{ text: 'thinking...', thought: true }];
    expect(imperioPartsToContentParts(parts)).toEqual([
      { type: 'thought', thought: 'thinking...' },
    ]);
  });

  it('converts inlineData parts to media', () => {
    const parts: ImperioPart[] = [
      { inlineData: { data: 'base64data', mimeType: 'image/png' } },
    ];
    expect(imperioPartsToContentParts(parts)).toEqual([
      { type: 'media', data: 'base64data', mimeType: 'image/png' },
    ]);
  });

  it('converts fileData parts to media', () => {
    const parts: ImperioPart[] = [
      {
        fileData: {
          fileUri: 'imperio://bucket/file.pdf',
          mimeType: 'application/pdf',
        },
      },
    ];
    expect(imperioPartsToContentParts(parts)).toEqual([
      {
        type: 'media',
        uri: 'imperio://bucket/file.pdf',
        mimeType: 'application/pdf',
      },
    ]);
  });

  it('skips functionCall parts', () => {
    const parts: ImperioPartLike[] = [
      { functionCall: { name: 'myFunc', args: { key: 'value' } } },
    ];
    const result = imperioPartsToContentParts(parts);
    expect(result).toEqual([]);
  });

  it('skips functionResponse parts', () => {
    const parts: ImperioPartLike[] = [
      {
        functionResponse: {
          name: 'myFunc',
          response: { output: 'result' },
        },
      } as ImperioPartLike,
    ];
    const result = imperioPartsToContentParts(parts);
    expect(result).toEqual([]);
  });

  it('serializes unknown part types to text with _meta', () => {
    const parts: ImperioPartLike[] = [
      { unknownField: 'data' } as ImperioPartLike,
    ];
    const result = imperioPartsToContentParts(parts);
    expect(result).toHaveLength(1);
    expect(result[0]?.type).toBe('text');
    expect(result[0]?._meta).toEqual({ partType: 'unknown' });
  });

  it('handles empty array', () => {
    expect(imperioPartsToContentParts([])).toEqual([]);
  });

  it('handles mixed parts', () => {
    const parts: ImperioPart[] = [
      { text: 'hello' },
      { inlineData: { data: 'img', mimeType: 'image/jpeg' } },
      { text: 'thought', thought: true },
    ];
    const result = imperioPartsToContentParts(parts);
    expect(result).toHaveLength(3);
    expect(result[0]?.type).toBe('text');
    expect(result[1]?.type).toBe('media');
    expect(result[2]?.type).toBe('thought');
  });
});

describe('contentPartsToImperioParts', () => {
  it('converts text ContentParts', () => {
    const content: ContentPart[] = [{ type: 'text', text: 'hello' }];
    expect(contentPartsToImperioParts(content)).toEqual([{ text: 'hello' }]);
  });

  it('converts thought ContentParts', () => {
    const content: ContentPart[] = [
      { type: 'thought', thought: 'thinking...', thoughtSignature: 'sig' },
    ];
    expect(contentPartsToImperioParts(content)).toEqual([
      { text: 'thinking...', thought: true, thoughtSignature: 'sig' },
    ]);
  });

  it('converts thought ContentParts without signature', () => {
    const content: ContentPart[] = [
      { type: 'thought', thought: 'thinking...' },
    ];
    expect(contentPartsToImperioParts(content)).toEqual([
      { text: 'thinking...', thought: true },
    ]);
  });

  it('converts media ContentParts with data to inlineData', () => {
    const content: ContentPart[] = [
      { type: 'media', data: 'base64', mimeType: 'image/png' },
    ];
    expect(contentPartsToImperioParts(content)).toEqual([
      { inlineData: { data: 'base64', mimeType: 'image/png' } },
    ]);
  });

  it('converts media ContentParts with uri to fileData', () => {
    const content: ContentPart[] = [
      {
        type: 'media',
        uri: 'imperio://bucket/file',
        mimeType: 'application/pdf',
      },
    ];
    expect(contentPartsToImperioParts(content)).toEqual([
      {
        fileData: {
          fileUri: 'imperio://bucket/file',
          mimeType: 'application/pdf',
        },
      },
    ]);
  });

  it('converts reference ContentParts to text', () => {
    const content: ContentPart[] = [{ type: 'reference', text: '@file.ts' }];
    expect(contentPartsToImperioParts(content)).toEqual([{ text: '@file.ts' }]);
  });

  it('handles empty array', () => {
    expect(contentPartsToImperioParts([])).toEqual([]);
  });

  it('skips media parts with no data or uri', () => {
    const content: ContentPart[] = [{ type: 'media', mimeType: 'image/png' }];
    expect(contentPartsToImperioParts(content)).toEqual([]);
  });

  it('defaults mimeType for media with data but no mimeType', () => {
    const content: ContentPart[] = [{ type: 'media', data: 'base64data' }];
    const result = contentPartsToImperioParts(content);
    expect(result).toEqual([
      {
        inlineData: {
          data: 'base64data',
          mimeType: 'application/octet-stream',
        },
      },
    ]);
  });

  it('serializes unknown ContentPart variants', () => {
    // Force an unknown variant past the type system
    const content = [
      { type: 'custom_widget', payload: 123 },
    ] as unknown as ContentPart[];

    const warnSpy = vi.spyOn(debugLogger, 'warn');
    const result = contentPartsToImperioParts(content);

    expect(warnSpy).toHaveBeenCalled();
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      text: JSON.stringify({ type: 'custom_widget', payload: 123 }),
    });

    warnSpy.mockRestore();
  });
});

describe('buildToolResponseData', () => {
  it('preserves outputFile and contentLength', () => {
    const result = buildToolResponseData({
      outputFile: '/tmp/result.txt',
      contentLength: 256,
    });
    expect(result).toEqual({
      outputFile: '/tmp/result.txt',
      contentLength: 256,
    });
  });

  it('returns undefined for empty response', () => {
    const result = buildToolResponseData({});
    expect(result).toBeUndefined();
  });

  it('includes errorType when present', () => {
    const result = buildToolResponseData({
      errorType: 'permission_denied',
    });
    expect(result).toEqual({ errorType: 'permission_denied' });
  });

  it('keeps a __proto__ data key as data, not as the prototype', () => {
    const data = JSON.parse('{"__proto__":{"polluted":true}}') as Record<
      string,
      unknown
    >;
    const result = buildToolResponseData({ data });
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(Object.prototype.hasOwnProperty.call(result, '__proto__')).toBe(
      true,
    );
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
  });

  it('omits an invalid contentLength instead of reporting it', () => {
    expect(buildToolResponseData({ contentLength: -1 })).toBeUndefined();
    expect(buildToolResponseData({ contentLength: 1.5 })).toBeUndefined();
    expect(
      buildToolResponseData({ contentLength: Number.NaN }),
    ).toBeUndefined();
  });

  it('merges data with other fields', () => {
    const result = buildToolResponseData({
      data: { custom: 'value' },
      outputFile: '/tmp/file.txt',
    });
    expect(result).toEqual({
      custom: 'value',
      outputFile: '/tmp/file.txt',
    });
  });
});

describe('content-utils malformed-part regressions', () => {
  it('serializes malformed parts instead of casting or crashing', () => {
    const circular: Record<string, unknown> = { note: 'x' };
    circular['self'] = circular;
    const parts = [
      null,
      { text: 42 },
      { inlineData: { mimeType: 'image/png' } },
      { fileData: { mimeType: 'application/pdf' } },
      circular,
    ] as unknown as ImperioPartLike[];
    const result = imperioPartsToContentParts(parts);
    expect(result).toHaveLength(5);
    for (const part of result) {
      expect(part.type).toBe('text');
      expect(part._meta).toEqual({ partType: 'unknown' });
      expect(typeof (part as { text?: unknown }).text).toBe('string');
    }
  });

  it('preserves both data and uri on a media ContentPart', () => {
    const content: ContentPart[] = [
      {
        type: 'media',
        data: 'base64',
        uri: 'imperio://bucket/file',
        mimeType: 'image/png',
      },
    ];
    expect(contentPartsToImperioParts(content)).toEqual([
      {
        inlineData: { data: 'base64', mimeType: 'image/png' },
        fileData: { fileUri: 'imperio://bucket/file', mimeType: 'image/png' },
      },
    ]);
  });

  it('serializes a circular unknown ContentPart without logging its payload', () => {
    const circular: Record<string, unknown> = { type: 'custom_widget' };
    circular['self'] = circular;
    const warnSpy = vi.spyOn(debugLogger, 'warn');
    const result = contentPartsToImperioParts([
      circular,
    ] as unknown as ContentPart[]);
    expect(result).toEqual([{ text: '[unserializable part]' }]);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('custom_widget'),
    );
    warnSpy.mockRestore();
  });
});

describe('content-utils facet regressions (frente C)', () => {
  it('keeps text and media facets of the same part', () => {
    const result = imperioPartsToContentParts([
      {
        text: 'see attached',
        inlineData: { data: 'base64', mimeType: 'image/png' },
        fileData: { fileUri: 'imperio://bucket/file', mimeType: 'image/png' },
      } as never,
    ]);
    expect(result).toEqual([
      { type: 'text', text: 'see attached' },
      { type: 'media', data: 'base64', mimeType: 'image/png' },
      { type: 'media', uri: 'imperio://bucket/file', mimeType: 'image/png' },
    ]);
  });

  it('serializes known ContentPart variants with malformed payloads', () => {
    const content = [
      { type: 'text', text: 42 },
      { type: 'thought', thought: null },
      { type: 'media', data: 123, mimeType: 'image/png' },
      { type: 'reference', text: { nested: true } },
    ] as unknown as ContentPart[];
    const result = contentPartsToImperioParts(content);
    expect(result).toHaveLength(4);
    for (const part of result) {
      expect(typeof part.text).toBe('string');
      expect(part.inlineData).toBeUndefined();
    }
  });

  it('omits malformed tool-response metadata instead of forwarding it', () => {
    expect(
      buildToolResponseData({
        data: ['not', 'a', 'record'] as never,
        errorType: 42 as never,
        outputFile: '' as never,
        contentLength: 10,
      }),
    ).toEqual({ contentLength: 10 });
    expect(
      buildToolResponseData({ errorType: '', outputFile: undefined }),
    ).toBeUndefined();
  });
});

describe('content-utils regressions (frente B)', () => {
  it('serializes null/non-object entries on the way back instead of crashing', () => {
    const result = contentPartsToImperioParts([
      null,
      undefined,
      'raw',
      { type: 'text', text: 'ok' },
    ] as never);
    expect(result).toHaveLength(4);
    expect(result[3]).toEqual({ text: 'ok' });
    for (const part of result.slice(0, 3)) {
      expect(typeof part.text).toBe('string');
    }
    expect(() => contentPartsToImperioParts(null as never)).toThrow(
      /fail-closed/,
    );
    expect(() => imperioPartsToContentParts(null as never)).toThrow(
      /fail-closed/,
    );
  });

  it('reserved metadata keys in tool data cannot bypass validation', () => {
    expect(
      buildToolResponseData({
        data: { errorType: 42, outputFile: 7, contentLength: -3, keep: 1 },
      } as never),
    ).toEqual({ keep: 1 });
    expect(
      buildToolResponseData({
        data: { errorType: 'from-data' },
        errorType: 'validated',
      }),
    ).toEqual({ errorType: 'validated' });
    expect(buildToolResponseData(null as never)).toBeUndefined();
  });

  it('empty mimeType/signature normalize instead of lying about the part', () => {
    expect(
      imperioPartsToContentParts([
        { inlineData: { data: 'base64', mimeType: '' } },
        { fileData: { fileUri: 'imperio://f', mimeType: '' } },
        { text: 't', thought: true, thoughtSignature: '' },
      ] as never),
    ).toEqual([
      { type: 'media', data: 'base64', mimeType: 'application/octet-stream' },
      { type: 'media', uri: 'imperio://f', mimeType: undefined },
      { type: 'thought', thought: 't' },
    ]);
    expect(
      contentPartsToImperioParts([
        { type: 'media', data: 'base64', uri: 'imperio://f', mimeType: '' },
      ]),
    ).toEqual([
      {
        inlineData: { data: 'base64', mimeType: 'application/octet-stream' },
        fileData: { fileUri: 'imperio://f', mimeType: undefined },
      },
    ]);
  });
});

describe('content-utils regressions (coração/legado)', () => {
  it('preserves a malformed media facet next to a valid text facet instead of dropping it', () => {
    const result = imperioPartsToContentParts([
      {
        text: 'see attached',
        inlineData: { data: 42, mimeType: 'image/png' },
        fileData: { mimeType: 'application/pdf' },
      },
    ] as never);
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ type: 'text', text: 'see attached' });
    for (const part of result.slice(1)) {
      expect(part.type).toBe('text');
      expect(part._meta).toEqual({ partType: 'unknown' });
    }
  });

  it('does not classify text by a non-boolean thought flag', () => {
    // The string "false" (JSON round-trip) is truthy: it used to
    // turn plain text into a thought part.
    const result = imperioPartsToContentParts([
      { text: 'hello', thought: 'false' },
    ] as never);
    expect(result).toHaveLength(1);
    expect(result[0]?.type).toBe('text');
    expect(result[0]?._meta).toEqual({ partType: 'unknown' });
  });
});

describe('content-utils regressions (frente B, ciclo atual)', () => {
  it('whitespace-only media fields are empty, not a lying media part', () => {
    // Inbound: blank data/URI facets are preserved as unknown,
    // blank mimeType normalizes like the empty string already did.
    const inbound = imperioPartsToContentParts([
      { inlineData: { data: '   ', mimeType: 'image/png' } },
      { fileData: { fileUri: '  ', mimeType: 'application/pdf' } },
      { inlineData: { data: 'base64', mimeType: '  ' } },
      { text: 't', thought: true, thoughtSignature: '  ' },
    ] as never);
    expect(inbound[0]?.type).toBe('text');
    expect(inbound[0]?._meta).toEqual({ partType: 'unknown' });
    expect(inbound[1]?.type).toBe('text');
    expect(inbound[1]?._meta).toEqual({ partType: 'unknown' });
    expect(inbound[2]).toEqual({
      type: 'media',
      data: 'base64',
      mimeType: 'application/octet-stream',
    });
    expect(inbound[3]).toEqual({ type: 'thought', thought: 't' });
    // Outbound: blank data/uri produce no inline/file part (the
    // existing no-data-or-uri skip), blank mimeType defaults.
    expect(
      contentPartsToImperioParts([
        { type: 'media', data: '  ', uri: ' ', mimeType: 'image/png' },
        { type: 'media', data: 'base64', mimeType: '  ' },
        { type: 'thought', thought: 't', thoughtSignature: '  ' },
      ]),
    ).toEqual([
      {
        inlineData: {
          data: 'base64',
          mimeType: 'application/octet-stream',
        },
      },
      { text: 't', thought: true },
    ]);
  });
});

describe('content-utils regressions (frente B, novo ciclo)', () => {
  it('malformed function facets are preserved as unknown, not skipped', () => {
    const result = imperioPartsToContentParts([
      { functionCall: 'not-an-object' },
      { functionResponse: ['not', 'an', 'object'] },
      { functionCall: { name: 'tool', args: {} } },
    ] as never);
    expect(result).toHaveLength(2);
    for (const part of result) {
      expect(part._meta).toEqual({ partType: 'unknown' });
    }
  });

  it('orphan thoughtSignature on plain text is preserved, not dropped', () => {
    const result = imperioPartsToContentParts([
      { text: 'hello', thoughtSignature: 'sig-1' },
    ] as never);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ type: 'text', text: 'hello' });
    expect(result[1]?._meta).toEqual({ partType: 'unknown' });
    expect(result[1]?.type === 'text' && result[1].text).toContain('sig-1');
  });

  it('whitespace-only tool metadata is omitted, padded values trimmed', () => {
    expect(
      buildToolResponseData({ errorType: '   ', outputFile: ' \t ' }),
    ).toBeUndefined();
    expect(
      buildToolResponseData({
        errorType: '  E_TOOL ',
        outputFile: ' out.txt ',
      }),
    ).toEqual({ errorType: 'E_TOOL', outputFile: 'out.txt' });
  });
});
