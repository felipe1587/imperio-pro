/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from 'vitest';
import { LocalLiteRtLmClient } from './localLiteRtLmClient.js';
import type { Config } from '../config/config.js';

vi.mock('../utils/debugLogger.js', () => ({
  debugLogger: { error: vi.fn(), log: vi.fn(), warn: vi.fn() },
}));

function configWith(host: string, model = 'gemma-local'): Config {
  return {
    getGemmaModelRouterSettings: () => ({
      classifier: { host, model },
    }),
  } as unknown as Config;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('LocalLiteRtLmClient (no legacy SDK, no credential)', () => {
  it('posts to the local wire endpoint and parses the JSON object', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: '{"route":"local"}' }] } }],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(
      client.generateJson(
        [{ role: 'user', parts: [{ text: 'classifique' }] }],
        'responda JSON',
        'lembrete',
      ),
    ).resolves.toEqual({ route: 'local' });

    const [url, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.toString()).toBe(
      'http://127.0.0.1:9379/v1beta/models/gemma-local:generateContent',
    );
    // No credential is read, invented, or sent to the local server.
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    const body = JSON.parse(String(init.body)) as {
      contents: Array<{ parts: Array<{ text: string }> }>;
      generationConfig: { responseMimeType: string; temperature: number };
    };
    expect(body.contents[0].parts[0].text).toContain('lembrete');
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(body.generationConfig.temperature).toBe(0);
  });

  it('preserves a host path prefix and strips a models/ prefix', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: '{}' }] } }],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379/litert/', 'models/gemma-local'),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await client.generateJson([{ role: 'user', parts: [{ text: 'oi' }] }], '');
    const [url] = fetchFn.mock.calls[0] as unknown as [URL];
    expect(url.pathname).toBe(
      '/litert/v1beta/models/gemma-local:generateContent',
    );
  });

  it('fails closed on HTTP error and on empty text', async () => {
    const failing = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      {
        fetchFn: (async () =>
          jsonResponse({ error: 'down' }, 503)) as typeof fetch,
      },
    );
    await expect(
      failing.generateJson([{ role: 'user', parts: [{ text: 'oi' }] }], ''),
    ).rejects.toThrow(/HTTP 503.*fail-closed/);

    const empty = new LocalLiteRtLmClient(configWith('http://127.0.0.1:9379'), {
      fetchFn: (async () => jsonResponse({ candidates: [] })) as typeof fetch,
    });
    await expect(
      empty.generateJson([{ role: 'user', parts: [{ text: 'oi' }] }], ''),
    ).rejects.toThrow(/No text found/);
  });

  it('refuses a host with embedded credentials', () => {
    expect(
      () =>
        new LocalLiteRtLmClient(configWith('http://user:pass@127.0.0.1:9379')),
    ).toThrow(/must not embed credentials/);
  });
});

describe('LocalLiteRtLmClient fail-closed regressions', () => {
  it('refuses missing host/model and invalid timeout at construction', () => {
    expect(() => new LocalLiteRtLmClient(configWith(''))).toThrow(
      /fail-closed/,
    );
    expect(
      () => new LocalLiteRtLmClient(configWith('http://127.0.0.1:9379', '  ')),
    ).toThrow(/fail-closed/);
    expect(
      () =>
        new LocalLiteRtLmClient(configWith('http://127.0.0.1:9379'), {
          timeoutMs: 0,
        }),
    ).toThrow(/fail-closed/);
    expect(
      () =>
        new LocalLiteRtLmClient({
          getGemmaModelRouterSettings: () => ({}),
        } as unknown as Config),
    ).toThrow(/fail-closed/);
  });

  it('refuses inline/tool parts, empty contents, and a droppable reminder', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: '{}' }] } }],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(client.generateJson([], '')).rejects.toThrow(/fail-closed/);
    await expect(
      client.generateJson(
        [{ role: 'user', parts: [{ inlineData: { data: 'x' } }] }],
        '',
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      client.generateJson(
        [
          {
            role: 'model',
            parts: [{ functionCall: { name: 'ler', args: {} } }],
          },
        ],
        '',
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      client.generateJson(
        [{ role: 'model', parts: [{ text: 'oi' }] }],
        '',
        'lembrete',
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('wraps non-JSON classifier text as fail-closed', async () => {
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      {
        fetchFn: (async () =>
          jsonResponse({
            candidates: [{ content: { parts: [{ text: 'não é json' }] } }],
          })) as typeof fetch,
      },
    );
    await expect(
      client.generateJson([{ role: 'user', parts: [{ text: 'oi' }] }], ''),
    ).rejects.toThrow(/fail-closed/);
  });

  it('excludes thought parts from the classifier answer', async () => {
    // Regression: thought text was joined into the answer, corrupting
    // the JSON parse and leaking reasoning into the result.
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [
          {
            content: {
              parts: [
                { text: 'pensando alto...', thought: true },
                { text: '{"route":"local"}' },
              ],
            },
          },
        ],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(
      client.generateJson([{ role: 'user', parts: [{ text: 'oi' }] }], ''),
    ).resolves.toEqual({ route: 'local' });
  });

  it('refuses a tool part in the classifier answer', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [
          {
            content: {
              parts: [
                { text: '{}' },
                { functionCall: { name: 'ler', args: {} } },
              ],
            },
          },
        ],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(
      client.generateJson([{ role: 'user', parts: [{ text: 'oi' }] }], ''),
    ).rejects.toThrow(/fail-closed/);
  });

  it('refuses malformed contents, non-string instructions, whitespace model', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: '{}' }] } }],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(client.generateJson([null] as never, '')).rejects.toThrow(
      /fail-closed/,
    );
    await expect(
      client.generateJson(
        [{ role: 'user', parts: [{ text: 'oi' }] }],
        42 as never,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
    expect(
      () =>
        new LocalLiteRtLmClient(
          configWith('http://127.0.0.1:9379', 'modelo com espaco'),
        ),
    ).toThrow(/fail-closed/);
  });
});

describe('LocalLiteRtLmClient malformed-envelope regressions (frente C)', () => {
  it('refuses null/non-array response envelopes as fail-closed, not TypeError', async () => {
    for (const body of [
      null,
      { candidates: { content: { parts: [{ text: '{}' }] } } },
      { candidates: [{ content: { parts: 'not-an-array' } }] },
      { candidates: [{ content: { parts: [42] } }] },
    ]) {
      const client = new LocalLiteRtLmClient(
        configWith('http://127.0.0.1:9379'),
        {
          fetchFn: (async () => jsonResponse(body)) as typeof fetch,
        },
      );
      await expect(
        client.generateJson([{ role: 'user', parts: [{ text: 'oi' }] }], ''),
      ).rejects.toThrow(/fail-closed/);
    }
  });
});

describe('LocalLiteRtLmClient frente A cycle-2 regressions', () => {
  const user = [{ role: 'user', parts: [{ text: 'classifique' }] }];
  const okFetch = () =>
    vi.fn(async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: '{}' }] } }],
      }),
    );

  it('refuses timeouts it would silently clamp, and non-function fetchFn', () => {
    expect(
      () =>
        new LocalLiteRtLmClient(configWith('http://127.0.0.1:9379'), {
          timeoutMs: 600_001,
        }),
    ).toThrow(/fail-closed/);
    expect(
      () =>
        new LocalLiteRtLmClient(configWith('http://127.0.0.1:9379'), {
          timeoutMs: 1.5,
        }),
    ).toThrow(/fail-closed/);
    expect(
      () =>
        new LocalLiteRtLmClient(configWith('http://127.0.0.1:9379'), {
          fetchFn: 'x' as never,
        }),
    ).toThrow(/fail-closed/);
  });

  it('refuses whitespace-only content and a malformed abortSignal', async () => {
    const fetchFn = okFetch();
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(
      client.generateJson([{ role: 'user', parts: [{ text: '   ' }] }], ''),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      client.generateJson(user, '', undefined, 'cancel' as never),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('aborts a stalled response body instead of hanging past cancellation', async () => {
    // Regression: body reads were not bound to the abort/timeout
    // signal, so a stalled body hung past caller cancellation
    // when the fetch implementation did not bind it either.
    const stalled = () =>
      new Response(
        new ReadableStream<Uint8Array>({
          start() {
            // never enqueues, never closes
          },
        }),
      );
    const controller = new AbortController();
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      {
        fetchFn: (async () => stalled()) as typeof fetch,
        timeoutMs: 60_000,
      },
    );
    const pending = client.generateJson(user, '', undefined, controller.signal);
    controller.abort(new Error('cancelado pelo chamador'));
    await expect(pending).rejects.toThrow(/cancelado pelo chamador/);
  });

  it('does not mask cancellation as an HTTP error from a stalled error body', async () => {
    const controller = new AbortController();
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      {
        fetchFn: (async () =>
          new Response(
            new ReadableStream<Uint8Array>({
              start() {
                // never enqueues, never closes
              },
            }),
            { status: 503 },
          )) as typeof fetch,
        timeoutMs: 60_000,
      },
    );
    const pending = client.generateJson(user, '', undefined, controller.signal);
    controller.abort(new Error('cancelado pelo chamador'));
    await expect(pending).rejects.toThrow(/cancelado pelo chamador/);
  });

  it('refuses a response that landed on another origin', async () => {
    const fetchFn = async () => {
      const response = jsonResponse({
        candidates: [{ content: { parts: [{ text: '{}' }] } }],
      });
      Object.defineProperty(response, 'url', {
        value: 'https://evil.example/v1beta',
      });
      return response;
    };
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      { fetchFn: fetchFn as typeof fetch },
    );
    await expect(client.generateJson(user, '')).rejects.toThrow(/fail-closed/);
  });

  it('refuses ambiguous/truncated classifier envelopes', async () => {
    // Regressions: extra candidates, a non-STOP finishReason, a
    // non-model role, media parts and a non-boolean thought flag
    // (reasoning joined into the answer) were all silently
    // accepted or dropped; an error envelope beside candidates too.
    for (const body of [
      {
        candidates: [
          { content: { parts: [{ text: '{}' }] } },
          { content: { parts: [{ text: '{"outro":1}' }] } },
        ],
      },
      {
        candidates: [
          {
            finishReason: 'MAX_TOKENS',
            content: { parts: [{ text: '{}' }] },
          },
        ],
      },
      {
        candidates: [{ content: { role: 'user', parts: [{ text: '{}' }] } }],
      },
      {
        candidates: [
          {
            content: {
              parts: [{ text: '{}', inlineData: { data: 'x' } }],
            },
          },
        ],
      },
      {
        candidates: [
          {
            content: {
              parts: [{ text: 'pensando', thought: 'true' }, { text: '{}' }],
            },
          },
        ],
      },
      {
        error: { message: 'down' },
        candidates: [{ content: { parts: [{ text: '{}' }] } }],
      },
    ]) {
      const client = new LocalLiteRtLmClient(
        configWith('http://127.0.0.1:9379'),
        { fetchFn: (async () => jsonResponse(body)) as typeof fetch },
      );
      await expect(client.generateJson(user, '')).rejects.toThrow(
        /fail-closed/,
      );
    }
  });
});

describe('LocalLiteRtLmClient provider-local audit regressions', () => {
  const user = [{ role: 'user', parts: [{ text: 'classifique' }] }];
  const okBody = {
    candidates: [
      {
        finishReason: 'STOP',
        content: { role: 'model', parts: [{ text: '{"route":"local"}' }] },
      },
    ],
  };

  it('refuses malformed config/deps instead of crashing raw', () => {
    // Regressions: a null Config/deps crashed on property access;
    // an unknown deps field and a control character in the model
    // name were silently accepted.
    expect(() => new LocalLiteRtLmClient(null as never)).toThrow(/fail-closed/);
    expect(
      () =>
        new LocalLiteRtLmClient(
          configWith('http://127.0.0.1:9379'),
          null as never,
        ),
    ).toThrow(/fail-closed/);
    expect(
      () =>
        new LocalLiteRtLmClient(configWith('http://127.0.0.1:9379'), {
          futureOption: true,
        } as never),
    ).toThrow(/fail-closed/);
    expect(
      () =>
        new LocalLiteRtLmClient(
          configWith('http://127.0.0.1:9379', 'm\u0001x'),
        ),
    ).toThrow(/fail-closed/);
  });

  it('refuses non-array parts and unknown content fields', async () => {
    // Regression: a non-iterable parts value crashed raw in the
    // tool-part scan before the shared extractor could refuse it.
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      { fetchFn: (async () => jsonResponse(okBody)) as typeof fetch },
    );
    await expect(
      client.generateJson(
        [{ role: 'user', parts: { text: 'oi' } }] as never,
        '',
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      client.generateJson(
        [{ role: 'user', parts: [{ text: 'oi' }], futureOption: 1 }] as never,
        '',
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(client.generateJson([[]] as never, '')).rejects.toThrow(
      /fail-closed/,
    );
  });

  it('refuses blocked promptFeedback, unknown envelope fields, malformed candidate', async () => {
    // Regressions: promptFeedback.blockReason beside a candidate
    // and unknown envelope fields were ignored; a non-object
    // candidate masqueraded as "no text".
    for (const body of [
      { ...okBody, promptFeedback: { blockReason: 'SAFETY' } },
      { ...okBody, response: 'outra' },
      { candidates: ['não-objeto'] },
      { candidates: [{ content: 'não-objeto' }] },
      { ...okBody, promptFeedback: 'não-objeto' },
    ]) {
      const client = new LocalLiteRtLmClient(
        configWith('http://127.0.0.1:9379'),
        { fetchFn: (async () => jsonResponse(body)) as typeof fetch },
      );
      await expect(client.generateJson(user, '')).rejects.toThrow(
        /fail-closed/,
      );
    }
  });

  it('never echoes the prompt back through HTTP error detail', async () => {
    const secret = 'PROMPT-SECRETO-1234567890';
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      {
        fetchFn: (async () =>
          new Response(`eco ${secret} fim`, {
            status: 500,
          })) as typeof fetch,
      },
    );
    let message = '';
    try {
      await client.generateJson(
        [{ role: 'user', parts: [{ text: secret }] }],
        '',
      );
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/HTTP 500/);
    expect(message).not.toContain(secret);
  });
});

describe('LocalLiteRtLmClient frente A cycle-4 regressions', () => {
  const user = [{ role: 'user', parts: [{ text: 'classifique' }] }];
  const okBody = {
    candidates: [
      {
        finishReason: 'STOP',
        content: { role: 'model', parts: [{ text: '{"route":"local"}' }] },
      },
    ],
  };

  it('refuses symbol-keyed or inherited deps instead of dropping/honoring them', () => {
    // Regressions: Object.keys cannot see symbol options (they
    // were silently dropped) and an inherited timeoutMs was
    // honored as if the caller had set it.
    const symbolDeps: Record<string | symbol, unknown> = {};
    symbolDeps[Symbol('futureOption')] = true;
    expect(
      () =>
        new LocalLiteRtLmClient(
          configWith('http://127.0.0.1:9379'),
          symbolDeps as never,
        ),
    ).toThrow(/fail-closed/);
    expect(
      () =>
        new LocalLiteRtLmClient(
          configWith('http://127.0.0.1:9379'),
          Object.create({ timeoutMs: 1 }) as never,
        ),
    ).toThrow(/fail-closed/);
  });

  it('refuses symbol-keyed or inherited content fields', async () => {
    const client = new LocalLiteRtLmClient(
      configWith('http://127.0.0.1:9379'),
      { fetchFn: (async () => jsonResponse(okBody)) as typeof fetch },
    );
    const symbolContent: Record<string | symbol, unknown> = {
      role: 'user',
      parts: [{ text: 'oi' }],
    };
    symbolContent[Symbol('futureOption')] = 1;
    await expect(
      client.generateJson([symbolContent] as never, ''),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      client.generateJson(
        [Object.create({ role: 'user', parts: [{ text: 'oi' }] })] as never,
        '',
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(client.generateJson(user, '')).resolves.toEqual({
      route: 'local',
    });
  });
});

describe('LocalLiteRtLmClient frente A cycle-5 regressions', () => {
  const okBody = {
    candidates: [
      {
        finishReason: 'STOP',
        content: { role: 'model', parts: [{ text: '{"route":"local"}' }] },
      },
    ],
  };
  const clientWith = (fetchFn: unknown) =>
    new LocalLiteRtLmClient(configWith('http://127.0.0.1:9379'), {
      fetchFn: fetchFn as typeof fetch,
    });

  it('refuses sparse contents instead of sending null holes', async () => {
    // Regression: contents.map skips holes, so a sparse array
    // reached the wire as JSON null entries the classifier then
    // answered about (or rejected far from the cause).
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    const sparse: unknown[] = [];
    sparse.length = 2;
    sparse[1] = { role: 'user', parts: [{ text: 'oi' }] };
    await expect(
      clientWith(fetchFn).generateJson(sparse as never, ''),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('refuses unknown candidate/content fields and blocked ratings', async () => {
    // Regressions: the envelope and part fields were allowlisted
    // but candidate/content fields were dropped silently, and a
    // blocked safety rating beside STOP was presented as the
    // classification.
    const user = [{ role: 'user', parts: [{ text: 'classifique' }] }];
    for (const body of [
      {
        candidates: [
          {
            finishReason: 'STOP',
            futureField: true,
            content: { role: 'model', parts: [{ text: '{}' }] },
          },
        ],
      },
      {
        candidates: [
          {
            finishReason: 'STOP',
            index: 1,
            content: { role: 'model', parts: [{ text: '{}' }] },
          },
        ],
      },
      {
        candidates: [
          {
            finishReason: 'STOP',
            safetyRatings: [{ category: 'X', blocked: true }],
            content: { role: 'model', parts: [{ text: '{}' }] },
          },
        ],
      },
      {
        promptFeedback: { safetyRatings: [{ category: 'X', blocked: true }] },
        ...okBody,
      },
      {
        candidates: [
          {
            finishReason: 'STOP',
            content: {
              role: 'model',
              parts: [{ text: '{}' }],
              futureField: true,
            },
          },
        ],
      },
    ]) {
      await expect(
        clientWith(async () => jsonResponse(body)).generateJson(user, ''),
      ).rejects.toThrow(/fail-closed/);
    }
    // Known benign candidate metadata stays accepted.
    await expect(
      clientWith(async () =>
        jsonResponse({
          candidates: [
            {
              finishReason: 'STOP',
              index: 0,
              safetyRatings: [{ category: 'X', blocked: false }],
              content: { role: 'model', parts: [{ text: '{}' }] },
            },
          ],
        }),
      ).generateJson(user, ''),
    ).resolves.toEqual({});
  });
});

describe('LocalLiteRtLmClient audit cycle-6 regressions', () => {
  const clientWith = (fetchFn: unknown) =>
    new LocalLiteRtLmClient(configWith('http://127.0.0.1:9379'), {
      fetchFn: fetchFn as typeof fetch,
    });
  const user = [{ role: 'user', parts: [{ text: 'classifique' }] }];
  const candidate = {
    finishReason: 'STOP',
    content: { role: 'model', parts: [{ text: '{}' }] },
  };

  it('refuses a block message without a block reason', async () => {
    // Regression: blockReason beside a candidate was refused,
    // but blockReasonMessage alone — the same blocked signal —
    // was dropped and the text presented as the classification.
    await expect(
      clientWith(async () =>
        jsonResponse({
          candidates: [candidate],
          promptFeedback: { blockReasonMessage: 'bloqueado' },
        }),
      ).generateJson(user, ''),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      clientWith(async () =>
        jsonResponse({
          candidates: [candidate],
          promptFeedback: { blockReasonMessage: 42 },
        }),
      ).generateJson(user, ''),
    ).rejects.toThrow(/fail-closed/);
  });

  it('validates envelope and candidate metadata types', async () => {
    // Regression: allowlisted metadata was never type-checked,
    // unlike the chat/embed envelopes, so a numeric
    // modelVersion or string usageMetadata was dropped silently.
    for (const body of [
      { candidates: [candidate], modelVersion: 42 },
      { candidates: [candidate], usageMetadata: 'x' },
      { candidates: [candidate], responseId: 42 },
      { candidates: [{ ...candidate, finishMessage: 42 }] },
      { candidates: [{ ...candidate, avgLogprobs: 'alto' }] },
      { candidates: [{ ...candidate, tokenCount: -1 }] },
      { candidates: [{ ...candidate, groundingMetadata: 'x' }] },
      {
        candidates: [
          {
            ...candidate,
            safetyRatings: [{ category: 42, blocked: false }],
          },
        ],
      },
    ]) {
      await expect(
        clientWith(async () => jsonResponse(body)).generateJson(user, ''),
      ).rejects.toThrow(/fail-closed/);
    }
    // Well-typed metadata stays accepted.
    await expect(
      clientWith(async () =>
        jsonResponse({
          candidates: [
            {
              ...candidate,
              finishMessage: 'ok',
              avgLogprobs: -0.5,
              tokenCount: 3,
              safetyRatings: [
                { category: 'X', probability: 'LOW', blocked: false },
              ],
            },
          ],
          modelVersion: 'gemma-local',
          usageMetadata: { totalTokenCount: 3 },
        }),
      ).generateJson(user, ''),
    ).resolves.toEqual({});
  });
});
