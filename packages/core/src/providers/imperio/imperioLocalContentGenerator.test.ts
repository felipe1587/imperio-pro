/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from 'vitest';
import {
  ImperioLocalContentGenerator,
  readBoundedResponseText,
  redactEchoedDetail,
  stripLeadingThinkBlock,
  validateImperioLocalBaseUrl,
} from './imperioLocalContentGenerator.js';
import { resolveImperioProviderKind } from './providerSelection.js';
import type { LlmRole } from '../../telemetry/llmRole.js';

const role = 'main' as LlmRole;

function jsonResponse(body: unknown, status = 200): Response {
  // Spell the envelope the local server actually sends: a chat
  // body without an error is a completed generation, and a
  // completed generation reports its token counts. Tests for
  // the absent-done/absent-counts refusals build raw Responses
  // instead of using this helper.
  let spelled = body;
  if (
    body !== null &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    'message' in body &&
    !('error' in body)
  ) {
    const record = { ...(body as Record<string, unknown>) };
    if (record['done'] === undefined) {
      record['done'] = true;
    }
    if (record['done'] === true) {
      record['prompt_eval_count'] ??= 1;
      record['eval_count'] ??= 1;
    }
    spelled = record;
  }
  return new Response(JSON.stringify(spelled), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('resolveImperioProviderKind', () => {
  it('is undefined when unset (preserves legacy detection)', () => {
    expect(resolveImperioProviderKind({})).toBeUndefined();
  });
  it('selects imperio-local and aliases', () => {
    expect(
      resolveImperioProviderKind({ IMPERIO_PROVIDER: 'imperio-local' }),
    ).toBe('imperio-local');
    expect(resolveImperioProviderKind({ IMPERIO_PROVIDER: ' Ollama ' })).toBe(
      'imperio-local',
    );
  });
  it('selects legacy-google explicitly', () => {
    expect(
      resolveImperioProviderKind({ IMPERIO_PROVIDER: 'legacy-google' }),
    ).toBe('legacy-google');
  });
  it('throws on unknown provider (fail-closed, no cloud fallback)', () => {
    expect(() =>
      resolveImperioProviderKind({ IMPERIO_PROVIDER: 'whatever' }),
    ).toThrow(/fail-closed/);
  });
});

describe('validateImperioLocalBaseUrl', () => {
  it('accepts loopback', () => {
    expect(
      validateImperioLocalBaseUrl('http://127.0.0.1:11434', false).hostname,
    ).toBe('127.0.0.1');
    expect(
      validateImperioLocalBaseUrl('http://localhost:11434', false).hostname,
    ).toBe('localhost');
  });
  it('rejects remote hosts unless explicitly allowed', () => {
    expect(() =>
      validateImperioLocalBaseUrl('https://example.com', false),
    ).toThrow(/fail-closed/);
    expect(
      validateImperioLocalBaseUrl('https://example.com', true).hostname,
    ).toBe('example.com');
  });
});

describe('ImperioLocalContentGenerator', () => {
  it('generates content via local /api/chat with no credential', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        model: 'llama3.1',
        message: { role: 'assistant', content: 'olá' },
        done: true,
        prompt_eval_count: 3,
        eval_count: 2,
      }),
    );
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'llama3.1',
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    const res = await gen.generateContent(
      { model: 'gemini-ignored', contents: 'oi' },
      'prompt-1',
      role,
    );
    expect(res.text).toBe('olá');
    expect(res.usageMetadata?.totalTokenCount).toBe(5);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.toString()).toBe('http://127.0.0.1:11434/api/chat');
    expect(JSON.stringify(init.headers)).not.toMatch(/authorization|api-key/i);
    expect(JSON.parse(init.body as string)).toMatchObject({
      model: 'llama3.1',
      stream: false,
      messages: [{ role: 'user', content: 'oi' }],
    });
  });

  it('converts tool calls and system instruction', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        message: {
          content: '',
          tool_calls: [
            { function: { name: 'read_file', arguments: { path: 'a.ts' } } },
          ],
        },
        done: true,
      }),
    );
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    const res = await gen.generateContent(
      {
        model: 'm',
        contents: [{ role: 'user', parts: [{ text: 'leia' }] }],
        config: {
          systemInstruction: 'seja breve',
          tools: [
            {
              functionDeclarations: [{ name: 'read_file', description: 'lê' }],
            },
          ],
        },
      },
      'p',
      role,
    );
    expect(res.functionCalls).toEqual([
      { name: 'read_file', args: { path: 'a.ts' } },
    ]);
    const body = JSON.parse(
      (fetchFn.mock.calls[0] as unknown as [URL, RequestInit])[1]
        .body as string,
    );
    expect(body.messages[0]).toEqual({ role: 'system', content: 'seja breve' });
    expect(body.tools[0].function.name).toBe('read_file');
  });

  it('streams NDJSON chunks', async () => {
    const stream = new ReadableStream({
      start(controller) {
        const enc = new TextEncoder();
        controller.enqueue(
          enc.encode(
            '{"message":{"content":"a"},"done":false}\n{"message":{"content":"b"},"done":true,"prompt_eval_count":1,"eval_count":1}\n',
          ),
        );
        controller.close();
      },
    });
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: (async () => new Response(stream)) as typeof fetch,
    });
    const texts: string[] = [];
    for await (const chunk of await gen.generateContentStream(
      { model: 'm', contents: 'oi' },
      'p',
      role,
    )) {
      texts.push(chunk.text ?? '');
    }
    expect(texts).toEqual(['a', 'b']);
  });

  it('fails closed when the local server is unreachable (no fallback)', async () => {
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: (async () => {
        throw new Error('ECONNREFUSED');
      }) as typeof fetch,
    });
    await expect(
      gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
    ).rejects.toThrow(/unreachable.*fail-closed/s);
  });

  it('fails closed on HTTP error and on unsupported inline data', async () => {
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: (async () =>
        jsonResponse({ error: 'model not found' }, 404)) as typeof fetch,
    });
    await expect(
      gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
    ).rejects.toThrow(/HTTP 404/);
    await expect(
      gen.generateContent(
        {
          model: 'm',
          contents: [
            {
              role: 'user',
              parts: [{ inlineData: { mimeType: 'image/png', data: 'AA==' } }],
            },
          ],
        },
        'p',
        role,
      ),
    ).rejects.toThrow(/does not support inline\/file data/);
  });

  it('counts prompt tokens using the local server tokenizer', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        model: 'm',
        message: { role: 'assistant', content: 'x' },
        done: true,
        prompt_eval_count: 37,
        eval_count: 1,
      }),
    );
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as unknown as typeof fetch,
    });

    await expect(
      gen.countTokens({ model: 'm', contents: 'conteúdo a contar' }),
    ).resolves.toEqual({ totalTokens: 37 });

    const [url, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.pathname).toBe('/api/chat');
    const body = JSON.parse(String(init.body)) as {
      stream: boolean;
      options: { temperature: number; num_predict: number };
      messages: Array<{ content: string }>;
    };
    expect(body.stream).toBe(false);
    expect(body.options).toMatchObject({ temperature: 0, num_predict: 1 });
    expect(body.messages).toEqual([
      { role: 'user', content: 'conteúdo a contar' },
    ]);
  });

  it('refuses to estimate when the local server omits prompt_eval_count', async () => {
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: (async () =>
        new Response(
          JSON.stringify({
            model: 'm',
            message: { role: 'assistant', content: '' },
            done: true,
            eval_count: 0,
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        )) as typeof fetch,
    });
    await expect(
      gen.countTokens({ model: 'm', contents: 'oi' }),
    ).rejects.toThrow(/prompt_eval_count.*refusing to estimate/);
  });

  it('refuses a count probe that generates more than one token', async () => {
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: (async () =>
        jsonResponse({
          model: 'm',
          message: { role: 'assistant', content: 'too much' },
          done: true,
          prompt_eval_count: 4,
          eval_count: 2,
        })) as typeof fetch,
    });
    await expect(
      gen.countTokens({ model: 'm', contents: 'oi' }),
    ).rejects.toThrow(/one-token probe budget/);
  });

  it('embeds via local /api/embed', async () => {
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'embed-model',
      fetchFn: (async () =>
        jsonResponse({ embeddings: [[0.1, 0.2]] })) as typeof fetch,
    });
    const res = await gen.embedContent({
      model: 'embed-model',
      contents: 'oi',
    });
    expect(res.embeddings?.[0]?.values).toEqual([0.1, 0.2]);
  });

  it('rejects non-loopback base URL from env at construction', () => {
    expect(
      () =>
        new ImperioLocalContentGenerator({
          env: { IMPERIO_LOCAL_BASE_URL: 'https://example.com' },
        }),
    ).toThrow(/not loopback/);
  });

  it('rejects a public DNS name that merely starts with 127.', () => {
    expect(() =>
      validateImperioLocalBaseUrl('http://127.evil.example:11434', false),
    ).toThrow(/not loopback/);
    expect(
      validateImperioLocalBaseUrl('http://127.0.0.2:11434', false).hostname,
    ).toBe('127.0.0.2');
  });

  it('rejects credentials embedded in the base URL', () => {
    expect(() =>
      validateImperioLocalBaseUrl('http://user:pass@127.0.0.1:11434', false),
    ).toThrow(/must not embed credentials/);
  });

  it('rejects invalid loopback octets and query/fragment in base URL', () => {
    expect(() =>
      validateImperioLocalBaseUrl('http://127.999.0.1:11434', false),
    ).toThrow(/not loopback|Invalid/);
    expect(() =>
      validateImperioLocalBaseUrl('http://127.0.0.1:11434/?x=1', false),
    ).toThrow(/query string or fragment/);
    expect(() =>
      validateImperioLocalBaseUrl('http://127.0.0.1:11434/#frag', false),
    ).toThrow(/query string or fragment/);
  });

  it('refuses redirects that could leave the validated host', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        model: 'm',
        message: { role: 'assistant', content: 'ok' },
        done: true,
      }),
    );
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    await gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role);
    const [, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(init.redirect).toBe('error');
  });

  it('preserves a base URL path prefix (local reverse proxy)', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        model: 'm',
        message: { role: 'assistant', content: 'ok' },
        done: true,
      }),
    );
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      baseUrl: 'http://127.0.0.1:11434/ollama/',
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    await gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role);
    const [url] = fetchFn.mock.calls[0] as unknown as [URL];
    expect(url.toString()).toBe('http://127.0.0.1:11434/ollama/api/chat');
  });

  it('does not drop a final stream chunk without trailing newline', async () => {
    const ndjson =
      JSON.stringify({
        model: 'm',
        message: { role: 'assistant', content: 'a' },
        done: false,
      }) +
      '\n' +
      JSON.stringify({
        model: 'm',
        message: { role: 'assistant', content: 'b' },
        done: true,
        prompt_eval_count: 1,
        eval_count: 1,
      });
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: (async () =>
        new Response(ndjson, {
          status: 200,
          headers: { 'Content-Type': 'application/x-ndjson' },
        })) as typeof fetch,
    });
    const texts: string[] = [];
    for await (const chunk of await gen.generateContentStream(
      { model: 'm', contents: 'oi' },
      'p',
      role,
    )) {
      texts.push(chunk.text ?? '');
    }
    expect(texts).toEqual(['a', 'b']);
  });
});

describe('ImperioLocalContentGenerator fail-closed regressions', () => {
  function genWith(fetchFn: unknown, extra: Record<string, unknown> = {}) {
    return new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as typeof fetch,
      ...extra,
    });
  }

  it('rejects empty/malformed/incomplete non-streaming responses', async () => {
    for (const body of [
      {},
      null,
      { message: { content: '' }, done: true },
      { message: { content: 'parcial' }, done: false },
      { message: { content: 42 }, done: true },
      {
        message: { content: '', tool_calls: [{ function: { arguments: {} } }] },
        done: true,
      },
      {
        message: {
          content: '',
          tool_calls: [{ function: { name: 'ler', arguments: 'não-json' } }],
        },
        done: true,
      },
    ]) {
      const gen = genWith(async () => jsonResponse(body));
      await expect(
        gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
      ).rejects.toThrow(/fail-closed/);
    }
  });

  it('accepts JSON-string tool arguments only when they parse to an object', async () => {
    const gen = genWith(async () =>
      jsonResponse({
        message: {
          content: '',
          tool_calls: [
            { function: { name: 'ler', arguments: '{"path":"a.ts"}' } },
          ],
        },
        done: true,
      }),
    );
    const res = await gen.generateContent(
      { model: 'm', contents: 'oi' },
      'p',
      role,
    );
    expect(res.functionCalls).toEqual([
      { name: 'ler', args: { path: 'a.ts' } },
    ]);
  });

  it('rejects empty and truncated streams instead of empty success', async () => {
    for (const ndjson of ['', '{"message":{"content":"a"},"done":false}\n']) {
      const gen = genWith(async () => new Response(ndjson));
      const texts: string[] = [];
      await expect(async () => {
        for await (const chunk of await gen.generateContentStream(
          { model: 'm', contents: 'oi' },
          'p',
          role,
        )) {
          texts.push(chunk.text ?? '');
        }
      }).rejects.toThrow(/fail-closed/);
    }
  });

  it('forwards the JSON schema and refuses silently-droppable config', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ message: { content: '{}' }, done: true }),
    );
    const gen = genWith(fetchFn);
    const schema = { type: 'object', properties: { ok: { type: 'boolean' } } };
    await gen.generateContent(
      {
        model: 'm',
        contents: 'oi',
        config: {
          responseMimeType: 'application/json',
          responseJsonSchema: schema,
        },
      },
      'p',
      role,
    );
    const body = JSON.parse(
      (fetchFn.mock.calls[0] as unknown as [URL, RequestInit])[1]
        .body as string,
    );
    expect(body.format).toEqual(schema);

    await expect(
      gen.generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { tools: [{ googleSearch: {} } as never] },
        },
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      gen.generateContent(
        { model: 'm', contents: 'oi', config: { temperature: Number.NaN } },
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      gen.generateContent(
        { model: 'm', contents: 'oi', config: { candidateCount: 2 } },
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
  });

  it('honors a bare-Part system instruction and rejects system-only requests', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ message: { content: 'ok' }, done: true }),
    );
    const gen = genWith(fetchFn);
    await gen.generateContent(
      {
        model: 'm',
        contents: 'oi',
        config: { systemInstruction: { text: 'seja breve' } },
      },
      'p',
      role,
    );
    const body = JSON.parse(
      (fetchFn.mock.calls[0] as unknown as [URL, RequestInit])[1]
        .body as string,
    );
    expect(body.messages[0]).toEqual({
      role: 'system',
      content: 'seja breve',
    });
    await expect(
      gen.generateContent(
        { model: 'm', contents: [], config: { systemInstruction: 'x' } },
        'p',
        role,
      ),
    ).rejects.toThrow(/empty request/);
  });

  it('forwards the caller abortSignal and preserves cancellation', async () => {
    const controller = new AbortController();
    const fetchFn = vi.fn(
      async (_url: URL, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError')),
          );
        }),
    );
    const gen = genWith(fetchFn);
    const pending = gen.generateContent(
      {
        model: 'm',
        contents: 'oi',
        config: { abortSignal: controller.signal },
      },
      'p',
      role,
    );
    controller.abort();
    await expect(pending).rejects.toThrow(/aborted/);
    await expect(pending).rejects.not.toThrow(/unreachable/);
  });

  it('validates embed model, input, count, and values', async () => {
    const emptyEmbedModel = genWith(
      async () => jsonResponse({ embeddings: [[0.1]] }),
      { embedModel: '   ' },
    );
    await expect(
      emptyEmbedModel.embedContent({ model: 'm', contents: 'oi' }),
    ).rejects.toThrow(/fail-closed/);

    const mismatch = genWith(async () => jsonResponse({ embeddings: [[0.1]] }));
    await expect(
      mismatch.embedContent({ model: 'm', contents: ['a', 'b'] }),
    ).rejects.toThrow(/expected 2 embeddings, got 1/);

    const nonNumeric = genWith(async () =>
      jsonResponse({ embeddings: [['x']] }),
    );
    await expect(
      nonNumeric.embedContent({ model: 'm', contents: 'oi' }),
    ).rejects.toThrow(/fail-closed/);

    const ok = genWith(async () => jsonResponse({ embeddings: [[0.1]] }));
    await expect(ok.embedContent({ model: 'm', contents: [] })).rejects.toThrow(
      /fail-closed/,
    );
    await expect(
      ok.embedContent({ model: 'm', contents: '   ' }),
    ).rejects.toThrow(/fail-closed/);
  });
});

describe('ImperioLocalContentGenerator audit-cycle regressions', () => {
  function genWith(fetchFn: unknown, extra: Record<string, unknown> = {}) {
    return new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as typeof fetch,
      ...extra,
    });
  }
  async function collectStream(gen: ImperioLocalContentGenerator) {
    const chunks = [];
    for await (const chunk of await gen.generateContentStream(
      { model: 'm', contents: 'oi' },
      'p',
      role,
    )) {
      chunks.push(chunk);
    }
    return chunks;
  }

  it('converts a single bare-Part contents instead of emptying it', async () => {
    // Regression: {text:"oi"} was cast to Content and sent as an
    // empty user message; the prompt was silently discarded.
    const fetchFn = vi.fn(async () =>
      jsonResponse({ message: { content: 'ok' }, done: true }),
    );
    await genWith(fetchFn).generateContent(
      { model: 'm', contents: { text: 'oi' } } as never,
      'p',
      role,
    );
    const body = JSON.parse(
      (fetchFn.mock.calls[0] as unknown as [URL, RequestInit])[1]
        .body as string,
    );
    expect(body.messages).toEqual([{ role: 'user', content: 'oi' }]);
  });

  it('refuses whitespace-only/empty contents and malformed contents', async () => {
    const gen = genWith(async () =>
      jsonResponse({ message: { content: 'ok' }, done: true }),
    );
    await expect(
      gen.generateContent({ model: 'm', contents: '   ' }, 'p', role),
    ).rejects.toThrow(/empty request/);
    await expect(
      gen.generateContent(
        { model: 'm', contents: [{ role: 'user', parts: [] }] },
        'p',
        role,
      ),
    ).rejects.toThrow(/empty request/);
    await expect(
      gen.generateContent({ model: 'm', contents: 42 } as never, 'p', role),
    ).rejects.toThrow(/fail-closed/);
  });

  it('refuses a system instruction with non-array parts', async () => {
    const gen = genWith(async () =>
      jsonResponse({ message: { content: 'ok' }, done: true }),
    );
    await expect(
      gen.generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { systemInstruction: { parts: 'seja breve' } },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
  });

  it('refuses duplicate/malformed tool declarations', async () => {
    const gen = genWith(async () =>
      jsonResponse({ message: { content: 'ok' }, done: true }),
    );
    const withTools = (functionDeclarations: unknown) =>
      gen.generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { tools: [{ functionDeclarations }] },
        } as never,
        'p',
        role,
      );
    await expect(withTools([{ name: 'ler' }, { name: 'ler' }])).rejects.toThrow(
      /duplicate/,
    );
    await expect(withTools([{ name: 'ler', description: 42 }])).rejects.toThrow(
      /fail-closed/,
    );
    await expect(
      withTools([{ name: 'ler', parameters: {}, parametersJsonSchema: {} }]),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      withTools([{ name: 'ler', behavior: 'NON_BLOCKING' }]),
    ).rejects.toThrow(/fail-closed/);
  });

  it('refuses config it cannot honor instead of ignoring it', async () => {
    const gen = genWith(async () =>
      jsonResponse({ message: { content: 'ok' }, done: true }),
    );
    for (const config of [
      { toolConfig: { functionCallingConfig: { mode: 'NONE' } } },
      { toolConfig: { functionCallingConfig: { mode: 'ANY' } } },
      {
        toolConfig: {
          functionCallingConfig: { allowedFunctionNames: ['ler'] },
        },
      },
      { responseModalities: ['IMAGE'] },
      { cachedContent: 'cachedContents/abc' },
      { responseLogprobs: true },
    ]) {
      await expect(
        gen.generateContent(
          { model: 'm', contents: 'oi', config } as never,
          'p',
          role,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    // AUTO tool choice and TEXT modality are the implemented
    // defaults and stay accepted.
    await expect(
      gen.generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: {
            toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
            responseModalities: ['TEXT'],
          },
        } as never,
        'p',
        role,
      ),
    ).resolves.toMatchObject({ text: 'ok' });
  });

  it('surfaces object errors and refuses masked success shapes', async () => {
    // Regression: {error:{message}} became "[object Object]",
    // error:"" was success, role/done_reason/token shapes were
    // accepted and mapped to STOP.
    const objectError = genWith(async () =>
      jsonResponse({ error: { message: 'modelo quebrado', code: 7 } }),
    );
    await expect(
      objectError.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
    ).rejects.toThrow(/modelo quebrado/);
    for (const body of [
      { error: '', message: { content: 'ok' }, done: true },
      { message: { role: 'user', content: 'ok' }, done: true },
      { message: { content: 'ok' }, done: true, done_reason: 'error' },
      { message: { content: 'ok' }, done: true, done_reason: 'load' },
      { message: { content: 'ok' }, done: 'true' },
      { message: { content: 'ok' }, done: true, prompt_eval_count: 1.5 },
      { message: { content: 'ok', thinking: 42 }, done: true },
    ]) {
      const gen = genWith(async () => jsonResponse(body));
      await expect(
        gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
      ).rejects.toThrow(/fail-closed/);
    }
  });

  it('never leaks thinking: field dropped, leading <think> stripped', async () => {
    const gen = genWith(async () =>
      jsonResponse({
        message: {
          content: '<think>raciocínio interno</think>\nresposta',
          thinking: 'outro raciocínio',
        },
        done: true,
      }),
    );
    const res = await gen.generateContent(
      { model: 'm', contents: 'oi' },
      'p',
      role,
    );
    expect(res.text).toBe('resposta');
    // A <think> mention inside a genuine answer is content.
    const gen2 = genWith(async () =>
      jsonResponse({
        message: { content: 'a tag <think> marca raciocínio' },
        done: true,
      }),
    );
    expect(
      (await gen2.generateContent({ model: 'm', contents: 'oi' }, 'p', role))
        .text,
    ).toBe('a tag <think> marca raciocínio');
    // Thinking-only answer is an empty success: refuse it.
    const gen3 = genWith(async () =>
      jsonResponse({
        message: { content: '<think>só pensei</think>' },
        done: true,
      }),
    );
    await expect(
      gen3.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
    ).rejects.toThrow(/fail-closed/);
  });

  it('preserves tool call id and tool-result name on the wire', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        message: {
          content: '',
          tool_calls: [
            { id: 'call-9', function: { name: 'ler', arguments: {} } },
          ],
        },
        done: true,
      }),
    );
    const gen = genWith(fetchFn);
    const res = await gen.generateContent(
      {
        model: 'm',
        contents: [
          { role: 'user', parts: [{ text: 'leia' }] },
          {
            role: 'user',
            parts: [
              { functionResponse: { name: 'ler', response: 'conteúdo' } },
            ],
          },
        ],
      } as never,
      'p',
      role,
    );
    expect(res.functionCalls).toEqual([
      { id: 'call-9', name: 'ler', args: {} },
    ]);
    const body = JSON.parse(
      (fetchFn.mock.calls[0] as unknown as [URL, RequestInit])[1]
        .body as string,
    );
    expect(body.messages).toContainEqual({
      role: 'tool',
      content: 'conteúdo',
      tool_name: 'ler',
    });
  });

  it('refuses empty/thinking-only streams and data after done', async () => {
    // Regression: a single empty done chunk was an empty success,
    // and chunks after done=true were delivered as answer text.
    await expect(
      collectStream(
        genWith(
          async () =>
            new Response(
              '{"message":{"content":""},"done":true,"prompt_eval_count":1,"eval_count":1}\n',
            ),
        ),
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      collectStream(
        genWith(
          async () =>
            new Response(
              '{"message":{"content":"<think>só pensei</think>"},"done":true,"prompt_eval_count":1,"eval_count":1}\n',
            ),
        ),
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      collectStream(
        genWith(
          async () =>
            new Response(
              '{"message":{"content":"a"},"done":true,"prompt_eval_count":1,"eval_count":1}\n' +
                '{"message":{"content":"DEPOIS"},"done":true,"prompt_eval_count":1,"eval_count":1}\n',
            ),
        ),
      ),
    ).rejects.toThrow(/after done/);
  });

  it('strips a think block split across stream chunks', async () => {
    const gen = genWith(
      async () =>
        new Response(
          '{"message":{"content":"<thi"},"done":false}\n' +
            '{"message":{"content":"nk>segredo</thi"},"done":false}\n' +
            '{"message":{"content":"nk>resposta"},"done":true,"prompt_eval_count":1,"eval_count":1}\n',
        ),
    );
    const chunks = await collectStream(gen);
    expect(chunks.map((chunk) => chunk.text ?? '').join('')).toBe('resposta');
    // Partial chunks carry no finishReason; only the final does.
    expect(chunks[0].candidates?.[0]?.finishReason).toBeUndefined();
    expect(chunks.at(-1)?.candidates?.[0]?.finishReason).toBe('STOP');
  });

  it('cancels the stream connection when returned before starting', async () => {
    // Regression: return() before the first next() never ran the
    // generator finally, leaking the connection until timeout.
    let cancelled = false;
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          new TextEncoder().encode(
            '{"message":{"content":"a"},"done":true,"prompt_eval_count":1,"eval_count":1}\n',
          ),
        );
      },
      cancel() {
        cancelled = true;
      },
    });
    const gen = genWith(async () => new Response(stream));
    const iterator = await gen.generateContentStream(
      { model: 'm', contents: 'oi' },
      'p',
      role,
    );
    await iterator.return(undefined as never);
    expect(cancelled).toBe(true);
  });

  it('does not hang or mask cancellation on a stalled error body', async () => {
    // Regression: abort during the HTTP-error detail read hung
    // (body not bound to the signal) or was masked as HTTP 500.
    const controller = new AbortController();
    const stalled = new ReadableStream({ start() {} });
    const gen = genWith(async () => new Response(stalled, { status: 500 }));
    const pending = gen.generateContent(
      {
        model: 'm',
        contents: 'oi',
        config: { abortSignal: controller.signal },
      },
      'p',
      role,
    );
    setTimeout(() => controller.abort(), 10);
    await expect(pending).rejects.toThrow(/abort/i);
    await expect(pending).rejects.not.toThrow(/HTTP 500/);
  });

  it('reports timeout during body read as timeout, not raw abort', async () => {
    const stalled = new ReadableStream({ start() {} });
    const gen = genWith(async () => new Response(stalled), {
      timeoutMs: 30,
    });
    await expect(
      gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
    ).rejects.toThrow(/timed out after 30ms/);
  });

  it('refuses non-serializable requests fail-closed', async () => {
    const gen = genWith(async () =>
      jsonResponse({ message: { content: 'ok' }, done: true }),
    );
    const circular: Record<string, unknown> = {};
    circular['self'] = circular;
    await expect(
      gen.generateContent(
        {
          model: 'm',
          contents: [
            {
              role: 'model',
              parts: [{ functionCall: { name: 'ler', args: circular } }],
            },
            { role: 'user', parts: [{ text: 'oi' }] },
          ],
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/not JSON-serializable/);
  });

  it('does not echo credentials from an invalid base URL', () => {
    let message = '';
    try {
      validateImperioLocalBaseUrl(
        'http://user:senha-secreta@127.0.0.1:99999',
        false,
      );
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/fail-closed/);
    expect(message).not.toContain('senha-secreta');
  });

  it('refuses invalid allow-remote spelling and over-cap timeout', () => {
    expect(
      () =>
        new ImperioLocalContentGenerator({
          env: { IMPERIO_LOCAL_ALLOW_REMOTE: 'yes' },
        }),
    ).toThrow(/fail-closed/);
    expect(
      () =>
        new ImperioLocalContentGenerator({
          env: {},
          timeoutMs: 600_001,
        }),
    ).toThrow(/fail-closed/);
    expect(
      () =>
        new ImperioLocalContentGenerator({
          env: { IMPERIO_LOCAL_TIMEOUT_MS: '900000' },
        }),
    ).toThrow(/fail-closed/);
  });

  it('embed: sends dimensions, refuses taskType and ragged batches', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ embeddings: [[0.1, 0.2]] }),
    );
    const gen = genWith(fetchFn);
    await gen.embedContent({
      model: 'm',
      contents: 'oi',
      config: { outputDimensionality: 2 },
    });
    const body = JSON.parse(
      (fetchFn.mock.calls[0] as unknown as [URL, RequestInit])[1]
        .body as string,
    );
    expect(body.dimensions).toBe(2);

    await expect(
      gen.embedContent({
        model: 'm',
        contents: 'oi',
        config: { taskType: 'RETRIEVAL_QUERY' },
      } as never),
    ).rejects.toThrow(/fail-closed/);

    // Regression: vectors of differing dimension in one batch
    // were accepted and misalign downstream lookups.
    const ragged = genWith(async () =>
      jsonResponse({ embeddings: [[0.1, 0.2], [0.3]] }),
    );
    await expect(
      ragged.embedContent({ model: 'm', contents: ['a', 'b'] }),
    ).rejects.toThrow(/differing dimensions/);

    const objectError = genWith(async () =>
      jsonResponse({ error: { message: 'sem modelo de embed' } }),
    );
    await expect(
      objectError.embedContent({ model: 'm', contents: 'oi' }),
    ).rejects.toThrow(/sem modelo de embed/);
  });
});

describe('ImperioLocalContentGenerator frente A regressions', () => {
  function genWith(fetchFn: unknown, extra: Record<string, unknown> = {}) {
    return new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as typeof fetch,
      ...extra,
    });
  }
  const okFetch = async () =>
    jsonResponse({ message: { content: 'ok' }, done: true });

  it('refuses a //host path prefix that escapes the validated loopback', () => {
    // Regression (loopback bypass): the base URL host validated as
    // 127.0.0.1, but joining "//evil.example" + "/api/chat" as a
    // relative reference resolved protocol-relative to
    // evil.example — prompts left the machine with no
    // IMPERIO_LOCAL_ALLOW_REMOTE. The backslash spelling
    // normalizes to the same path.
    for (const baseUrl of [
      'http://127.0.0.1:11434//evil.example',
      'http://127.0.0.1:11434/\\evil.example',
      'http://127.0.0.1:11434//evil.example/ollama',
    ]) {
      expect(() => validateImperioLocalBaseUrl(baseUrl, false)).toThrow(
        /fail-closed/,
      );
      expect(() => genWith(okFetch, { baseUrl })).toThrow(/fail-closed/);
    }
    // Even with remote explicitly allowed, the configured host
    // must be the host actually contacted.
    expect(() =>
      validateImperioLocalBaseUrl('https://example.com//evil.example', true),
    ).toThrow(/fail-closed/);
  });

  it('refuses invalid config types instead of inverting them', () => {
    // Regression: allowRemote: "false" (truthy string from a JS
    // caller) allowed remote endpoints.
    expect(() =>
      genWith(okFetch, {
        baseUrl: 'https://example.com',
        allowRemote: 'false',
      }),
    ).toThrow(/fail-closed/);
    expect(() => genWith(okFetch, { model: 42 })).toThrow(/fail-closed/);
    expect(() => genWith(okFetch, { timeoutMs: 1.5 })).toThrow(/fail-closed/);
    for (const envTimeout of ['1e3', '0x10', ' 1000 ']) {
      expect(
        () =>
          new ImperioLocalContentGenerator({
            env: { IMPERIO_LOCAL_TIMEOUT_MS: envTimeout },
          }),
      ).toThrow(/fail-closed/);
    }
  });

  it('refuses hybrid Content+Part shapes instead of discarding the prompt', async () => {
    // Regression: {role:"user", text:"oi"} was treated as Content
    // with no parts — an empty message; the prompt was discarded.
    const gen = genWith(okFetch);
    for (const contents of [
      [{ role: 'user', text: 'oi' }],
      { role: 'user', text: 'oi' },
      [{ role: 'user', parts: [{ text: 'a' }], text: 'b' }],
    ]) {
      await expect(
        gen.generateContent({ model: 'm', contents } as never, 'p', role),
      ).rejects.toThrow(/fail-closed/);
    }
    await expect(
      gen.generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: {
            systemInstruction: { parts: [{ text: 'a' }], text: 'b' },
          },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      gen.embedContent({
        model: 'm',
        contents: [{ role: 'user', text: 'oi' }],
      } as never),
    ).rejects.toThrow(/fail-closed/);
  });

  it('refuses hybrid tools, response schemas and padded declarations', async () => {
    const gen = genWith(okFetch);
    for (const tools of [
      [{ functionDeclarations: [{ name: 'ler' }], googleSearch: {} }],
      [
        {
          functionDeclarations: [{ name: 'ler', response: { type: 'object' } }],
        },
      ],
      [{ functionDeclarations: [{ name: ' ler ' }] }],
      [{ functionDeclarations: [{ name: 'ler' }, { name: ' ler ' }] }],
      { functionDeclarations: [{ name: 'ler' }] },
    ]) {
      await expect(
        gen.generateContent(
          { model: 'm', contents: 'oi', config: { tools } } as never,
          'p',
          role,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
  });

  it('refuses config the local wire cannot express', async () => {
    // Regression: thinkingConfig/automaticFunctionCalling/
    // httpOptions/labels/media-speech-image-routing config were
    // silently dropped; the caller believed they were in effect.
    const gen = genWith(okFetch);
    for (const config of [
      { thinkingConfig: { includeThoughts: true } },
      { thinkingConfig: { thinkingBudget: 0 } },
      { automaticFunctionCalling: {} },
      { automaticFunctionCalling: { maximumRemoteCalls: 3 } },
      { httpOptions: { baseUrl: 'https://example.com' } },
      { httpOptions: { headers: { 'x-key': 'v' } } },
      { labels: { tenant: 'a' } },
      { mediaResolution: 'MEDIA_RESOLUTION_HIGH' },
      { speechConfig: {} },
      { imageConfig: {} },
      { routingConfig: {} },
      { modelSelectionConfig: {} },
      { audioTimestamp: true },
      { temperature: -1 },
      { topP: 1.5 },
      { topK: 2.5 },
      { seed: 1.5 },
      {
        responseMimeType: 'text/plain',
        responseJsonSchema: { type: 'object' },
      },
    ]) {
      await expect(
        gen.generateContent(
          { model: 'm', contents: 'oi', config } as never,
          'p',
          role,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    // Documented no-op spellings stay accepted.
    await expect(
      gen.generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: {
            thinkingConfig: { includeThoughts: false },
            automaticFunctionCalling: { disable: true },
            httpOptions: {},
            labels: {},
          },
        } as never,
        'p',
        role,
      ),
    ).resolves.toMatchObject({ text: 'ok' });
  });

  it('refuses whitespace-only answers, blank model, images, duplicate ids', async () => {
    // Regression: whitespace-only non-streaming content was an
    // empty success (streaming already refused it); a blank model
    // became modelVersion ""; message images were dropped;
    // duplicate/padded tool-call ids passed through.
    for (const body of [
      { message: { content: '   \n' }, done: true },
      { model: '  ', message: { content: 'ok' }, done: true },
      { message: { content: 'ok', images: ['base64'] }, done: true },
      {
        message: {
          content: '',
          tool_calls: [
            { id: 'c1', function: { name: 'ler', arguments: {} } },
            { id: 'c1', function: { name: 'ler', arguments: {} } },
          ],
        },
        done: true,
      },
      {
        message: {
          content: '',
          tool_calls: [{ function: { name: ' ler ', arguments: {} } }],
        },
        done: true,
      },
      {
        message: { content: 'ok' },
        done: true,
        prompt_eval_count: 2 ** 60,
      },
    ]) {
      const gen = genWith(async () => jsonResponse(body));
      await expect(
        gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
      ).rejects.toThrow(/fail-closed/);
    }
  });

  it('refuses invalid UTF-8 and invalid size caps in bounded reads', async () => {
    // Regression: invalid UTF-8 became U+FFFD inside answer text;
    // a NaN cap disabled the bound entirely.
    const invalid = new Response(
      new Uint8Array([0x7b, 0x22, 0x61, 0x22, 0x3a, 0x22, 0xff, 0x22, 0x7d]),
    );
    await expect(readBoundedResponseText(invalid, 1024)).rejects.toThrow(
      /UTF-8.*fail-closed/,
    );
    await expect(
      readBoundedResponseText(new Response('ok'), Number.NaN),
    ).rejects.toThrow(/fail-closed/);
    // Truncated multi-byte sequence at end of body also fails.
    const truncated = new Response(new Uint8Array([0xc3]));
    await expect(readBoundedResponseText(truncated, 1024)).rejects.toThrow(
      /UTF-8.*fail-closed/,
    );
    // Valid multi-byte text still reads whole.
    await expect(
      readBoundedResponseText(new Response('olá'), 1024),
    ).resolves.toBe('olá');
  });

  it('stream aborted before first iteration fails instead of hanging', async () => {
    // Regression: abort between post() and the first next()
    // registered the listener on an already-aborted signal; a
    // body not bound to the signal hung past cancellation.
    const controller = new AbortController();
    const stalled = new ReadableStream({ start() {} });
    const gen = genWith(async () => new Response(stalled));
    const iterator = await gen.generateContentStream(
      {
        model: 'm',
        contents: 'oi',
        config: { abortSignal: controller.signal },
      },
      'p',
      role,
    );
    controller.abort();
    const outcome = await Promise.race([
      iterator.next().then(
        () => 'resolved',
        (error: Error) => `rejected:${error.message}`,
      ),
      new Promise<string>((resolve) => setTimeout(() => resolve('hung'), 1000)),
    ]);
    expect(outcome).toMatch(/^rejected:.*abort/i);
  });

  it('next() after return() before starting reports done, not a throw', async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          new TextEncoder().encode(
            '{"message":{"content":"a"},"done":true,"prompt_eval_count":1,"eval_count":1}\n',
          ),
        );
      },
    });
    const gen = genWith(async () => new Response(stream));
    const iterator = await gen.generateContentStream(
      { model: 'm', contents: 'oi' },
      'p',
      role,
    );
    await iterator.return(undefined as never);
    await expect(iterator.next()).resolves.toMatchObject({ done: true });
  });

  it('embed refuses unhonorable config, accepts no-op spellings', async () => {
    const gen = genWith(async () => jsonResponse({ embeddings: [[0.1]] }));
    for (const config of [
      { autoTruncate: true },
      { mimeType: 'image/png' },
      { httpOptions: { headers: { 'x-key': 'v' } } },
    ]) {
      await expect(
        gen.embedContent({ model: 'm', contents: 'oi', config } as never),
      ).rejects.toThrow(/fail-closed/);
    }
    await expect(
      gen.embedContent({
        model: 'm',
        contents: 'oi',
        config: {
          taskType: 'TASK_TYPE_UNSPECIFIED',
          mimeType: 'text/plain',
          autoTruncate: false,
        },
      } as never),
    ).resolves.toMatchObject({ embeddings: [{ values: [0.1] }] });
  });
});

describe('ImperioLocalContentGenerator frente A cycle-2 regressions', () => {
  const okBody = {
    model: 'm',
    message: { role: 'assistant', content: 'olá' },
    done: true,
  };
  const genWith = (fetchFn: unknown, extra: object = {}) =>
    new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as typeof fetch,
      ...extra,
    });

  it('refuses non-byte stream chunks that bypassed the size cap', async () => {
    // Regression: a custom fetch/proxy stream enqueueing strings
    // made byteLength undefined, bytes NaN, and the cap never fired.
    const stringChunk = () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue('x'.repeat(100) as never);
            controller.close();
          },
        }),
      );
    await expect(readBoundedResponseText(stringChunk(), 10)).rejects.toThrow(
      /fail-closed/,
    );
    const gen = genWith(async () => stringChunk());
    const stream = await gen.generateContentStream(
      { model: 'm', contents: 'oi' },
      'p',
      role,
    );
    await expect(async () => {
      for await (const _chunk of stream) {
        // drain
      }
    }).rejects.toThrow(/fail-closed/);
  });

  it('refuses a base-URL dot-segment prefix that URL parsing silently drops', () => {
    for (const baseUrl of [
      'http://127.0.0.1:11434/%2e%2e',
      'http://127.0.0.1:11434/proxy/../other',
      'http://127.0.0.1:11434/./proxy',
    ]) {
      expect(() => validateImperioLocalBaseUrl(baseUrl, false)).toThrow(
        /fail-closed/,
      );
    }
    expect(
      validateImperioLocalBaseUrl('http://127.0.0.1:11434/proxy', false)
        .pathname,
    ).toBe('/proxy');
  });

  it('refuses a response that landed on another origin (redirect escape)', async () => {
    // Regression: redirect:"error" only helps if the fetch
    // implementation honors it; a response whose final URL is
    // off-origin was accepted as the local server's answer.
    const fetchFn = async () => {
      const response = jsonResponse(okBody);
      Object.defineProperty(response, 'url', {
        value: 'https://evil.example/api/chat',
      });
      return response;
    };
    await expect(
      genWith(fetchFn).generateContent(
        { model: 'm', contents: 'oi' },
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
  });

  it('refuses malformed fetch results and non-function fetchFn', async () => {
    expect(() => genWith('not-a-function')).toThrow(/fail-closed/);
    await expect(
      genWith(async () => ({})).generateContent(
        { model: 'm', contents: 'oi' },
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
  });

  it('refuses malformed config shapes instead of crashing or ignoring them', async () => {
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    const gen = genWith(fetchFn);
    for (const config of [
      { stopSequences: 'STOP' },
      { responseModalities: 'TEXT' },
      { safetySettings: 42 },
      { thinkingConfig: true },
      { toolConfig: 'none' },
      { labels: 42 },
      { httpOptions: 42 },
      { abortSignal: 'cancel' },
    ]) {
      await expect(
        gen.generateContent(
          { model: 'm', contents: 'oi', config } as never,
          'p',
          role,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('refuses schemas JSON serialization would silently rewrite', async () => {
    // Regression: NaN/Infinity became null and functions vanished
    // inside response/tool schemas, so the server enforced a
    // different schema than the caller declared.
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    const gen = genWith(fetchFn);
    await expect(
      gen.generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: {
            responseMimeType: 'application/json',
            responseJsonSchema: { type: 'number', minimum: Number.NaN },
          },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      gen.generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: {
            tools: [
              {
                functionDeclarations: [
                  {
                    name: 'ler',
                    parametersJsonSchema: {
                      type: 'object',
                      properties: { x: { default: () => 1 } },
                    },
                  },
                ],
              },
            ],
          },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('refuses duplicate tool call ids across stream chunks', async () => {
    const line = (done: boolean) =>
      JSON.stringify({
        model: 'm',
        message: {
          role: 'assistant',
          content: '',
          tool_calls: [
            { id: 'call-1', function: { name: 'ler', arguments: {} } },
          ],
        },
        done,
      });
    const fetchFn = async () =>
      new Response(`${line(false)}\n${line(true)}\n`, {
        headers: { 'Content-Type': 'application/x-ndjson' },
      });
    const stream = await genWith(fetchFn).generateContentStream(
      { model: 'm', contents: 'oi' },
      'p',
      role,
    );
    await expect(async () => {
      for await (const _chunk of stream) {
        // drain
      }
    }).rejects.toThrow(/duplicate.*fail-closed|fail-closed/);
  });

  it('refuses a model name carrying control characters', async () => {
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    await expect(
      genWith(fetchFn, { model: 'm\u0001x' }).generateContent(
        { model: 'm', contents: 'oi' },
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('forwards the tool-result call id on the wire', async () => {
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    await genWith(fetchFn).generateContent(
      {
        model: 'm',
        contents: [
          {
            role: 'user',
            parts: [
              {
                functionResponse: {
                  name: 'ler',
                  response: { output: 'ok' },
                  id: 'call-1',
                },
              },
            ],
          },
        ],
      } as never,
      'p',
      role,
    );
    const [, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    const body = JSON.parse(String(init.body)) as {
      messages: Array<Record<string, unknown>>;
    };
    expect(body.messages).toContainEqual(
      expect.objectContaining({
        role: 'tool',
        tool_name: 'ler',
        tool_call_id: 'call-1',
      }),
    );
  });
});

describe('ImperioLocalContentGenerator provider-local audit regressions', () => {
  const okBody = {
    model: 'm',
    message: { role: 'assistant', content: 'olá' },
    done: true,
    prompt_eval_count: 3,
    eval_count: 2,
  };
  const genWith = (fetchFn: unknown, extra: object = {}) =>
    new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as typeof fetch,
      ...extra,
    });
  const rawJson = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  it('refuses fetch results whose ok/status/body disagree', async () => {
    // Regression: ok=true with status 500 (or NaN) presented an
    // error body as success; a body without getReader crashed raw.
    for (const stub of [
      { ok: true, status: 500, url: '', body: null },
      { ok: true, status: Number.NaN, url: '', body: null },
      { ok: false, status: 200, url: '', body: null },
      { ok: true, status: 200, url: '', body: {} },
      { ok: true, status: 200, url: 42, body: null },
    ]) {
      const gen = genWith(async () => ({
        ...stub,
        text: async () => JSON.stringify(okBody),
      }));
      await expect(
        gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
      ).rejects.toThrow(/fail-closed/);
    }
  });

  it('refuses unknown envelope/message/tool-call fields instead of dropping them', async () => {
    // Regression: message.function_call beside text was dropped
    // and the plain text presented as the complete answer; a
    // top-level `response`/`remote_host` was dropped the same way.
    for (const body of [
      {
        ...okBody,
        message: {
          role: 'assistant',
          content: 'texto',
          function_call: { name: 'apagar', arguments: '{}' },
        },
      },
      { ...okBody, response: 'outra resposta' },
      { ...okBody, remote_host: 'https://evil.example' },
      {
        ...okBody,
        message: {
          role: 'assistant',
          content: '',
          tool_calls: [
            { id: '1', index: 0, function: { name: 'ler', arguments: {} } },
          ],
        },
      },
      {
        ...okBody,
        message: {
          role: 'assistant',
          content: '',
          tool_calls: [{ function: { name: 'ler', arguments: {}, extra: 1 } }],
        },
      },
    ]) {
      await expect(
        genWith(async () => rawJson(body)).generateContent(
          { model: 'm', contents: 'oi' },
          'p',
          role,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
  });

  it('refuses missing done, missing final usage, padded model, overflowing usage', async () => {
    // Regression: absent done/counts were presented as a final
    // answer with zero usage; a padded model broke accounting.
    const { done: _done, ...noDone } = okBody;
    const { prompt_eval_count: _p, eval_count: _e, ...noCounts } = okBody;
    for (const body of [
      noDone,
      noCounts,
      { ...okBody, eval_count: undefined },
      { ...okBody, model: ' m ' },
      {
        ...okBody,
        prompt_eval_count: Number.MAX_SAFE_INTEGER,
        eval_count: 2,
      },
      { ...okBody, total_duration: -1 },
    ]) {
      await expect(
        genWith(async () => rawJson(body)).generateContent(
          { model: 'm', contents: 'oi' },
          'p',
          role,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    // Stream: the final chunk must carry the counts too.
    const ndjson =
      '{"message":{"content":"a"},"done":false}\n' +
      '{"message":{"content":"b"},"done":true}\n';
    const stream = await genWith(
      async () => new Response(ndjson),
    ).generateContentStream({ model: 'm', contents: 'oi' }, 'p', role);
    await expect(async () => {
      for await (const _chunk of stream) {
        // drain
      }
    }).rejects.toThrow(/fail-closed/);
  });

  it('refuses config/request/constructor fields it cannot honor', async () => {
    // Regression: retrievalConfig, streamFunctionCallArguments,
    // unknown fields and malformed booleans were silently dropped
    // or misread; an apiKey in the local config was swallowed.
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    for (const config of [
      { toolConfig: { retrievalConfig: { latLng: { latitude: 1 } } } },
      {
        toolConfig: {
          functionCallingConfig: {
            mode: 'AUTO',
            streamFunctionCallArguments: true,
          },
        },
      },
      { thinkingConfig: { includeThoughts: 'true' } },
      { audioTimestamp: 'true' },
      { responseLogprobs: 0 },
      { cachedContent: '' },
      {
        automaticFunctionCalling: { disable: true, maximumRemoteCalls: 5 },
      },
      { futureOption: true },
      { thinkingConfig: { futureOption: true } },
      { toolConfig: { futureOption: true } },
    ]) {
      await expect(
        genWith(fetchFn).generateContent(
          { model: 'm', contents: 'oi', config } as never,
          'p',
          role,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    await expect(
      genWith(fetchFn).generateContent(
        { model: 'm', contents: 'oi', futureOption: 1 } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
    expect(() => genWith(fetchFn, { apiKey: 'segredo' } as never)).toThrow(
      /fail-closed/,
    );
    expect(() =>
      genWith(fetchFn, {
        env: { IMPERIO_LOCAL_TIMEOUT_MS: 1000 },
      } as never),
    ).toThrow(/fail-closed/);
    expect(() => validateImperioLocalBaseUrl(123 as never, false)).toThrow(
      /fail-closed/,
    );
    await expect(
      genWith(fetchFn, { model: undefined }).generateContent(
        { model: 123, contents: 'oi' } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
  });

  it('refuses malformed system instruction and tool parts in system/embed', async () => {
    // Regression: systemInstruction=false vanished under a
    // truthiness test; tool parts inside a system instruction or
    // embed input were skipped by the text extractor.
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    for (const systemInstruction of [
      false,
      0,
      null,
      {
        role: 'user',
        parts: [{ text: 'sys' }],
      },
      {
        parts: [{ text: 'sys' }, { functionCall: { name: 'ler', args: {} } }],
      },
      { text: 'sys', futureOption: 1 },
    ]) {
      await expect(
        genWith(fetchFn).generateContent(
          {
            model: 'm',
            contents: 'oi',
            config: { systemInstruction },
          } as never,
          'p',
          role,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    await expect(
      genWith(async () => jsonResponse({ embeddings: [[0.1]] })).embedContent({
        model: 'm',
        contents: [
          {
            role: 'user',
            parts: [
              { text: 'oi' },
              { functionCall: { name: 'ler', args: {} } },
            ],
          },
        ],
      } as never),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('refuses duplicate call/result ids across contents and unknown content fields', async () => {
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    for (const contents of [
      [
        {
          role: 'model',
          parts: [{ functionCall: { id: '1', name: 'a', args: {} } }],
        },
        {
          role: 'model',
          parts: [{ functionCall: { id: '1', name: 'b', args: {} } }],
        },
        { role: 'user', parts: [{ text: 'oi' }] },
      ],
      [
        {
          role: 'user',
          parts: [
            { functionResponse: { id: '1', name: 'a', response: { x: 1 } } },
          ],
        },
        {
          role: 'user',
          parts: [
            { functionResponse: { id: '1', name: 'a', response: { x: 2 } } },
          ],
        },
      ],
      [{ role: 'user', parts: [{ text: 'oi' }], futureOption: 1 }],
      // A call riding a user content is not a model invocation.
      [
        {
          role: 'user',
          parts: [{ functionCall: { id: '1', name: 'a', args: {} } }],
        },
      ],
    ]) {
      await expect(
        genWith(fetchFn).generateContent(
          { model: 'm', contents } as never,
          'p',
          role,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('never echoes the prompt back through server error detail', async () => {
    // Regression: HTTP error detail (and error envelopes) were
    // forwarded verbatim into the thrown error, so a server
    // echoing the prompt leaked it into logs.
    const secret = 'PROMPT-SECRETO-1234567890';
    let message = '';
    try {
      await genWith(
        async () => new Response(`eco ${secret} fim`, { status: 500 }),
      ).generateContent({ model: 'm', contents: secret }, 'p', role);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/HTTP 500/);
    expect(message).not.toContain(secret);

    message = '';
    try {
      await genWith(async () =>
        rawJson({ error: `falhou com ${secret}` }),
      ).generateContent({ model: 'm', contents: secret }, 'p', role);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/fail-closed/);
    expect(message).not.toContain(secret);
  });

  it('validates structured output is JSON, streaming included', async () => {
    // Regression: schema/mime were forwarded but a plain-text
    // answer was presented as the structured result.
    const config = {
      responseMimeType: 'application/json',
      responseJsonSchema: { type: 'object' },
    };
    await expect(
      genWith(async () =>
        rawJson({
          ...okBody,
          message: { role: 'assistant', content: 'não é json' },
        }),
      ).generateContent({ model: 'm', contents: 'oi', config }, 'p', role),
    ).rejects.toThrow(/fail-closed/);
    const ndjson =
      '{"message":{"content":"não "},"done":false}\n' +
      '{"message":{"content":"é json"},"done":true,' +
      '"prompt_eval_count":1,"eval_count":1}\n';
    const stream = await genWith(
      async () => new Response(ndjson),
    ).generateContentStream({ model: 'm', contents: 'oi', config }, 'p', role);
    await expect(async () => {
      for await (const _chunk of stream) {
        // drain
      }
    }).rejects.toThrow(/fail-closed/);
  });

  it('strips <thinking> and case-variant think blocks, stream included', async () => {
    // Regression: only the exact lowercase <think> spelling was
    // stripped; <thinking>/<Think> leaked reasoning as answer.
    for (const content of [
      '<thinking>segredo</thinking>resposta',
      '<Think>segredo</Think>resposta',
      '<THINKING>segredo</THINKING>\nresposta',
    ]) {
      const response = await genWith(async () =>
        rawJson({ ...okBody, message: { role: 'assistant', content } }),
      ).generateContent({ model: 'm', contents: 'oi' }, 'p', role);
      expect(response.text).toBe('resposta');
    }
    const ndjson =
      '{"message":{"content":"<think"},"done":false}\n' +
      '{"message":{"content":"ing>segredo</thinking>res"},"done":false}\n' +
      '{"message":{"content":"posta"},"done":true,' +
      '"prompt_eval_count":1,"eval_count":1}\n';
    const stream = await genWith(
      async () => new Response(ndjson),
    ).generateContentStream({ model: 'm', contents: 'oi' }, 'p', role);
    const texts: string[] = [];
    for await (const chunk of stream) {
      texts.push(chunk.text ?? '');
    }
    expect(texts.join('')).toBe('resposta');
  });

  it('refuses a hand-rolled abortSignal instead of crashing in AbortSignal.any', async () => {
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: {
            abortSignal: {
              aborted: false,
              addEventListener: () => undefined,
              removeEventListener: () => undefined,
            },
          },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/malformed abortSignal \(fail-closed\)/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('embed: refuses unknown/malformed config, zero vectors, unknown envelope fields', async () => {
    for (const config of [
      { httpOptions: 123 },
      { autoTruncate: 'false' },
      { futureOption: true },
    ]) {
      await expect(
        genWith(async () => jsonResponse({ embeddings: [[0.1]] })).embedContent(
          { model: 'm', contents: 'oi', config } as never,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    await expect(
      genWith(async () =>
        jsonResponse({ embeddings: [[0, 0, 0]] }),
      ).embedContent({ model: 'm', contents: 'oi' }),
    ).rejects.toThrow(/zero vector/);
    await expect(
      genWith(async () =>
        jsonResponse({ embeddings: [[0.1]], remote_host: 'x' }),
      ).embedContent({ model: 'm', contents: 'oi' }),
    ).rejects.toThrow(/fail-closed/);
  });
});

describe('ImperioLocalContentGenerator frente A cycle-4 regressions', () => {
  const okBody = {
    model: 'm',
    message: { role: 'assistant', content: 'olá' },
    done: true,
    prompt_eval_count: 1,
    eval_count: 1,
  };
  const genWith = (fetchFn: unknown, extra: object = {}) =>
    new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as typeof fetch,
      ...extra,
    });

  it('refuses bare tool call/result parts instead of dropping them', async () => {
    // Regression: a bare Part carrying a function call/result
    // beside a substantive message became an empty user message;
    // the call/result silently vanished (system/embed already
    // refused this, bare request parts did not).
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    for (const contents of [
      [{ text: 'oi' }, { functionCall: { name: 'ler', args: { x: 1 } } }],
      [
        { text: 'oi' },
        { functionResponse: { name: 'ler', response: { y: 2 } } },
      ],
      { functionCall: { name: 'ler', args: {} } },
    ]) {
      await expect(
        genWith(fetchFn).generateContent(
          { model: 'm', contents } as never,
          'p',
          role,
        ),
      ).rejects.toThrow(/fail-closed/);
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('inherited env/config cannot enable or redirect to a remote endpoint', async () => {
    // Regressions: env reads went through the prototype chain,
    // so inherited ALLOW_REMOTE/BASE_URL redirected prompts to a
    // remote host; inherited config fields did the same.
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    const gen = new ImperioLocalContentGenerator({
      model: 'm',
      fetchFn: fetchFn as unknown as typeof fetch,
      env: Object.create({
        IMPERIO_LOCAL_BASE_URL: 'http://evil.example:11434',
        IMPERIO_LOCAL_ALLOW_REMOTE: 'true',
      }) as Record<string, string>,
    });
    await gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role);
    const [url] = fetchFn.mock.calls[0] as unknown as [URL];
    expect(url.origin).toBe('http://127.0.0.1:11434');
    expect(
      () =>
        new ImperioLocalContentGenerator(
          Object.create({
            allowRemote: true,
            baseUrl: 'http://evil.example',
            model: 'm',
          }) as never,
        ),
    ).toThrow(/fail-closed/);
  });

  it('the shared base-URL validator refuses a non-boolean allowRemote', () => {
    // Regression: validateImperioLocalBaseUrl(url, "false")
    // treated the truthy string as permission for remote hosts.
    expect(() =>
      validateImperioLocalBaseUrl('http://evil.example', 'false' as never),
    ).toThrow(/fail-closed/);
    expect(
      validateImperioLocalBaseUrl('http://127.0.0.1:11434', false).hostname,
    ).toBe('127.0.0.1');
  });

  it('refuses an excessively nested system instruction instead of overflowing', async () => {
    let deep: unknown = 'seja breve';
    for (let i = 0; i < 5000; i++) {
      deep = [deep];
    }
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { systemInstruction: deep },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('refuses control characters in declared and returned tool names', async () => {
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: {
            tools: [{ functionDeclarations: [{ name: 'ler\narquivo' }] }],
          },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    const gen = genWith(async () =>
      jsonResponse({
        ...okBody,
        message: {
          role: 'assistant',
          content: '',
          tool_calls: [{ function: { name: 'ler\narquivo', arguments: {} } }],
        },
      }),
    );
    await expect(
      gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
    ).rejects.toThrow(/fail-closed/);
  });
});

describe('ImperioLocalContentGenerator frente A cycle-5 regressions', () => {
  const okBody = {
    model: 'm',
    message: { role: 'assistant', content: 'olá' },
    done: true,
    prompt_eval_count: 1,
    eval_count: 1,
  };
  const genWith = (fetchFn: unknown) =>
    new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as typeof fetch,
    });

  it('refuses sparse input arrays instead of sending null holes', async () => {
    // Regression: map/every skip holes, so sparse embed contents
    // and stopSequences reached the wire as JSON null, a sparse
    // system instruction silently lost entries, and a sparse
    // responseModalities passed the TEXT-only check.
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    const sparseEmbed: unknown[] = [];
    sparseEmbed.length = 2;
    sparseEmbed[1] = 'texto';
    await expect(
      genWith(fetchFn).embedContent({
        model: 'm',
        contents: sparseEmbed,
      } as never),
    ).rejects.toThrow(/fail-closed/);
    const sparseStop: unknown[] = [];
    sparseStop.length = 2;
    sparseStop[1] = 'FIM';
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { stopSequences: sparseStop },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    const sparseModalities: unknown[] = [];
    sparseModalities.length = 2;
    sparseModalities[1] = 'TEXT';
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { responseModalities: sparseModalities },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    const sparseSystem: unknown[] = [];
    sparseSystem.length = 2;
    sparseSystem[1] = 'seja breve';
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { systemInstruction: sparseSystem },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('redacts a partial echo starting at an odd offset', () => {
    // Regression: echo windows were sampled every 2 chars, so a
    // 20-char slice of the prompt at an odd offset in the server
    // detail escaped redaction and reached logs.
    const sensitive = 'segredo-do-usuario-1234567890';
    const detail = `x${sensitive.slice(0, 20)}`;
    expect(redactEchoedDetail(detail, [sensitive])).toMatch(/redacted/);
  });

  it('refuses control characters the URL parser would strip', () => {
    // Regression: the URL parser silently removes tab/newline
    // anywhere in the string, so the validated host/prefix was
    // not the spelling the operator configured.
    expect(() =>
      validateImperioLocalBaseUrl('http://127.0.0.1:11434/pro\txy', false),
    ).toThrow(/fail-closed/);
    expect(() =>
      validateImperioLocalBaseUrl('http://127.0.0.1\n:11434', false),
    ).toThrow(/fail-closed/);
  });

  it('refuses a server model name carrying control characters', async () => {
    const gen = genWith(async () =>
      jsonResponse({ ...okBody, model: 'm\nFAKE LOG' }),
    );
    await expect(
      gen.generateContent({ model: 'm', contents: 'oi' }, 'p', role),
    ).rejects.toThrow(/fail-closed/);
  });

  it('refuses done_reason on a non-final stream chunk', async () => {
    // Regression: an intermediate chunk claiming done_reason
    // "length" was accepted and later chunks kept arriving; the
    // truncation signal was silently overridden by the final.
    const lines = [
      JSON.stringify({
        model: 'm',
        message: { role: 'assistant', content: 'par' },
        done: false,
        done_reason: 'length',
      }),
      JSON.stringify({
        model: 'm',
        message: { role: 'assistant', content: 'cial' },
        done: true,
        done_reason: 'stop',
        prompt_eval_count: 1,
        eval_count: 1,
      }),
    ].join('\n');
    const gen = genWith(
      async () =>
        new Response(lines, {
          status: 200,
          headers: { 'Content-Type': 'application/x-ndjson' },
        }),
    );
    const stream = await gen.generateContentStream(
      { model: 'm', contents: 'oi' },
      'p',
      role,
    );
    await expect(
      (async () => {
        for await (const _chunk of stream) {
          // drain
        }
      })(),
    ).rejects.toThrow(/fail-closed/);
  });

  it('validates embed response metadata like the chat path', async () => {
    // Regression: embed total_duration/prompt_eval_count/
    // created_at were allowlisted but never validated, unlike
    // the chat envelope.
    for (const bad of [
      { total_duration: -1 },
      { prompt_eval_count: 1.5 },
      { created_at: 42 },
    ]) {
      const gen = genWith(async () =>
        jsonResponse({ model: 'm', embeddings: [[0.1, 0.2]], ...bad }),
      );
      await expect(
        gen.embedContent({ model: 'm', contents: 'texto' } as never),
      ).rejects.toThrow(/fail-closed/);
    }
  });

  it('nested empty config: symbol fields refused, undefined accepted', async () => {
    // Regressions: a symbol-keyed httpOptions field was dropped
    // (Object.keys saw an empty object), while
    // { headers: undefined } was refused even though undefined
    // means "unset" everywhere else in this provider.
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    const symbolOptions: Record<string | symbol, unknown> = {};
    symbolOptions[Symbol('headers')] = { 'x-key': 'segredo' };
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { httpOptions: symbolOptions },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { httpOptions: { headers: undefined }, labels: {} },
        } as never,
        'p',
        role,
      ),
    ).resolves.toMatchObject({ text: 'olá' });
  });
});

describe('ImperioLocalContentGenerator audit cycle-6 regressions', () => {
  const okBody = {
    model: 'm',
    message: { role: 'assistant', content: 'olá' },
    done: true,
    prompt_eval_count: 1,
    eval_count: 1,
  };
  const genWith = (fetchFn: unknown) =>
    new ImperioLocalContentGenerator({
      env: {},
      model: 'm',
      fetchFn: fetchFn as typeof fetch,
    });

  it('an empty tool result is substance, not an empty request', async () => {
    // Regression: hasSubstance counted only text/tool_calls, so a
    // continuation carrying only a "" (or whitespace) tool result
    // was refused as an empty request.
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    for (const response of ['', '   ']) {
      await expect(
        genWith(fetchFn).generateContent(
          {
            model: 'm',
            contents: [
              {
                role: 'user',
                parts: [{ functionResponse: { name: 'ler', response } }],
              },
            ],
          } as never,
          'p',
          role,
        ),
      ).resolves.toMatchObject({ text: 'olá' });
    }
    const [, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(JSON.parse(init.body as string).messages).toEqual([
      { role: 'tool', content: '', tool_name: 'ler' },
    ]);
  });

  it('refuses a tool result whose name mismatches the call id', async () => {
    // Regression: duplicate ids were refused, but a result
    // answering call id "1" of tool "ler" while claiming tool
    // "apagar" was replayed, misattributing the outcome.
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: [
            {
              role: 'model',
              parts: [{ functionCall: { name: 'ler', args: {}, id: '1' } }],
            },
            {
              role: 'user',
              parts: [
                {
                  functionResponse: {
                    name: 'apagar',
                    response: 'ok',
                    id: '1',
                  },
                },
              ],
            },
          ],
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('refuses null schemas instead of dropping or inventing one', async () => {
    // Regression: selection used ?? / truthiness, so a null
    // responseJsonSchema vanished and a null
    // parametersJsonSchema fell through to an invented default.
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { responseJsonSchema: null },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: {
            responseJsonSchema: null,
            responseSchema: { type: 'object' },
          },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: {
            tools: [
              {
                functionDeclarations: [
                  { name: 'ler', parametersJsonSchema: null },
                ],
              },
            ],
          },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('refuses unsafe-integer limits JSON would rewrite', async () => {
    // Regression: Number.isInteger accepted 2**60, which reached
    // the wire as 1152921504606847000.
    const fetchFn = vi.fn(async () => jsonResponse(okBody));
    await expect(
      genWith(fetchFn).generateContent(
        {
          model: 'm',
          contents: 'oi',
          config: { maxOutputTokens: 2 ** 60 },
        } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      genWith(fetchFn).embedContent({
        model: 'm',
        contents: ['oi'],
        config: { outputDimensionality: 2 ** 60 },
      } as never),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('bounded reads refuse malformed shapes and data after done', async () => {
    // Regressions: a null response/options or hand-rolled signal
    // crashed raw (the removeEventListener in a finally masked
    // the real failure), a reader without read/cancel/releaseLock
    // crashed in that finally, and bytes riding a done result
    // were silently discarded.
    await expect(readBoundedResponseText(null as never, 10)).rejects.toThrow(
      /fail-closed/,
    );
    await expect(
      readBoundedResponseText(new Response('oi'), 10, null as never),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      readBoundedResponseText(new Response('oi'), 10, {
        signal: { aborted: false } as never,
      }),
    ).rejects.toThrow(/fail-closed/);
    const readerless = {
      body: { getReader: () => ({}) },
      text: async () => '',
    };
    await expect(
      readBoundedResponseText(readerless as never, 10),
    ).rejects.toThrow(/fail-closed/);
    const doneWithValue = {
      body: {
        getReader: () => ({
          read: async () => ({
            done: true,
            value: new TextEncoder().encode('segredo'),
          }),
          cancel: async () => undefined,
          releaseLock: () => undefined,
        }),
      },
      text: async () => '',
    };
    await expect(
      readBoundedResponseText(doneWithValue as never, 100),
    ).rejects.toThrow(/fail-closed/);
  });

  it('stream refuses a malformed reader and data after done', async () => {
    const malformed = genWith(async () => ({
      ok: true,
      status: 200,
      url: '',
      text: async () => '',
      body: { getReader: () => ({}) },
    }));
    await expect(
      malformed.generateContentStream(
        { model: 'm', contents: 'oi' } as never,
        'p',
        role,
      ),
    ).rejects.toThrow(/fail-closed/);

    let reads = 0;
    const line = `${JSON.stringify(okBody)}\n`;
    const reader = {
      read: async () => {
        reads += 1;
        return reads === 1
          ? { done: false, value: new TextEncoder().encode(line) }
          : { done: true, value: new TextEncoder().encode('extra') };
      },
      cancel: async () => undefined,
      releaseLock: () => undefined,
    };
    const gen = genWith(async () => ({
      ok: true,
      status: 200,
      url: '',
      text: async () => '',
      body: { getReader: () => reader },
    }));
    const stream = await gen.generateContentStream(
      { model: 'm', contents: 'oi' } as never,
      'p',
      role,
    );
    await expect(async () => {
      for await (const _chunk of stream) {
        // drain
      }
    }).rejects.toThrow(/fail-closed/);
  });

  it('redaction and think-stripping refuse non-string inputs', () => {
    // Regressions: a bare string sensitive list iterated per
    // character and redacted nothing; a non-string detail was
    // returned as-is; stripLeadingThinkBlock crashed raw.
    expect(() =>
      redactEchoedDetail('eco do segredo aqui', 'segredo' as never),
    ).toThrow(/fail-closed/);
    expect(() => redactEchoedDetail(42 as never, [])).toThrow(/fail-closed/);
    expect(() => stripLeadingThinkBlock(42 as never)).toThrow(/fail-closed/);
  });
});
