/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from "vitest";
import {
  ImperioLocalContentGenerator,
  validateImperioLocalBaseUrl,
} from "./imperioLocalContentGenerator.js";
import { resolveImperioProviderKind } from "./providerSelection.js";
import type { LlmRole } from "../../telemetry/llmRole.js";

const role = "main" as LlmRole;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("resolveImperioProviderKind", () => {
  it("is undefined when unset (preserves legacy detection)", () => {
    expect(resolveImperioProviderKind({})).toBeUndefined();
  });
  it("selects imperio-local and aliases", () => {
    expect(
      resolveImperioProviderKind({ IMPERIO_PROVIDER: "imperio-local" }),
    ).toBe("imperio-local");
    expect(resolveImperioProviderKind({ IMPERIO_PROVIDER: " Ollama " })).toBe(
      "imperio-local",
    );
  });
  it("selects legacy-google explicitly", () => {
    expect(
      resolveImperioProviderKind({ IMPERIO_PROVIDER: "legacy-google" }),
    ).toBe("legacy-google");
  });
  it("throws on unknown provider (fail-closed, no cloud fallback)", () => {
    expect(() =>
      resolveImperioProviderKind({ IMPERIO_PROVIDER: "whatever" }),
    ).toThrow(/fail-closed/);
  });
});

describe("validateImperioLocalBaseUrl", () => {
  it("accepts loopback", () => {
    expect(
      validateImperioLocalBaseUrl("http://127.0.0.1:11434", false).hostname,
    ).toBe("127.0.0.1");
    expect(
      validateImperioLocalBaseUrl("http://localhost:11434", false).hostname,
    ).toBe("localhost");
  });
  it("rejects remote hosts unless explicitly allowed", () => {
    expect(() =>
      validateImperioLocalBaseUrl("https://example.com", false),
    ).toThrow(/fail-closed/);
    expect(
      validateImperioLocalBaseUrl("https://example.com", true).hostname,
    ).toBe("example.com");
  });
});

describe("ImperioLocalContentGenerator", () => {
  it("generates content via local /api/chat with no credential", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        model: "llama3.1",
        message: { role: "assistant", content: "olá" },
        done: true,
        prompt_eval_count: 3,
        eval_count: 2,
      }),
    );
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: "llama3.1",
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    const res = await gen.generateContent(
      { model: "gemini-ignored", contents: "oi" },
      "prompt-1",
      role,
    );
    expect(res.text).toBe("olá");
    expect(res.usageMetadata?.totalTokenCount).toBe(5);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.toString()).toBe("http://127.0.0.1:11434/api/chat");
    expect(JSON.stringify(init.headers)).not.toMatch(/authorization|api-key/i);
    expect(JSON.parse(init.body as string)).toMatchObject({
      model: "llama3.1",
      stream: false,
      messages: [{ role: "user", content: "oi" }],
    });
  });

  it("converts tool calls and system instruction", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        message: {
          content: "",
          tool_calls: [
            { function: { name: "read_file", arguments: { path: "a.ts" } } },
          ],
        },
        done: true,
      }),
    );
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: "m",
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    const res = await gen.generateContent(
      {
        model: "m",
        contents: [{ role: "user", parts: [{ text: "leia" }] }],
        config: {
          systemInstruction: "seja breve",
          tools: [
            {
              functionDeclarations: [{ name: "read_file", description: "lê" }],
            },
          ],
        },
      },
      "p",
      role,
    );
    expect(res.functionCalls).toEqual([
      { name: "read_file", args: { path: "a.ts" } },
    ]);
    const body = JSON.parse(
      (fetchFn.mock.calls[0] as unknown as [URL, RequestInit])[1]
        .body as string,
    );
    expect(body.messages[0]).toEqual({ role: "system", content: "seja breve" });
    expect(body.tools[0].function.name).toBe("read_file");
  });

  it("streams NDJSON chunks", async () => {
    const stream = new ReadableStream({
      start(controller) {
        const enc = new TextEncoder();
        controller.enqueue(
          enc.encode(
            '{"message":{"content":"a"},"done":false}\n{"message":{"content":"b"},"done":true}\n',
          ),
        );
        controller.close();
      },
    });
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: "m",
      fetchFn: (async () => new Response(stream)) as typeof fetch,
    });
    const texts: string[] = [];
    for await (const chunk of await gen.generateContentStream(
      { model: "m", contents: "oi" },
      "p",
      role,
    )) {
      texts.push(chunk.text ?? "");
    }
    expect(texts).toEqual(["a", "b"]);
  });

  it("fails closed when the local server is unreachable (no fallback)", async () => {
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: "m",
      fetchFn: (async () => {
        throw new Error("ECONNREFUSED");
      }) as typeof fetch,
    });
    await expect(
      gen.generateContent({ model: "m", contents: "oi" }, "p", role),
    ).rejects.toThrow(/unreachable.*fail-closed/s);
  });

  it("fails closed on HTTP error and on unsupported inline data", async () => {
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: "m",
      fetchFn: (async () =>
        jsonResponse({ error: "model not found" }, 404)) as typeof fetch,
    });
    await expect(
      gen.generateContent({ model: "m", contents: "oi" }, "p", role),
    ).rejects.toThrow(/HTTP 404/);
    await expect(
      gen.generateContent(
        {
          model: "m",
          contents: [
            {
              role: "user",
              parts: [{ inlineData: { mimeType: "image/png", data: "AA==" } }],
            },
          ],
        },
        "p",
        role,
      ),
    ).rejects.toThrow(/does not support inline\/file data/);
  });

  it("countTokens fails closed instead of estimating", async () => {
    const gen = new ImperioLocalContentGenerator({ env: {}, model: "m" });
    await expect(
      gen.countTokens({ model: "m", contents: "oi" }),
    ).rejects.toThrow(/fail-closed/);
  });

  it("embeds via local /api/embed", async () => {
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: "embed-model",
      fetchFn: (async () =>
        jsonResponse({ embeddings: [[0.1, 0.2]] })) as typeof fetch,
    });
    const res = await gen.embedContent({
      model: "embed-model",
      contents: "oi",
    });
    expect(res.embeddings?.[0]?.values).toEqual([0.1, 0.2]);
  });

  it("rejects non-loopback base URL from env at construction", () => {
    expect(
      () =>
        new ImperioLocalContentGenerator({
          env: { IMPERIO_LOCAL_BASE_URL: "https://example.com" },
        }),
    ).toThrow(/not loopback/);
  });

  it("rejects a public DNS name that merely starts with 127.", () => {
    expect(() =>
      validateImperioLocalBaseUrl("http://127.evil.example:11434", false),
    ).toThrow(/not loopback/);
    expect(
      validateImperioLocalBaseUrl("http://127.0.0.2:11434", false).hostname,
    ).toBe("127.0.0.2");
  });

  it("rejects credentials embedded in the base URL", () => {
    expect(() =>
      validateImperioLocalBaseUrl("http://user:pass@127.0.0.1:11434", false),
    ).toThrow(/must not embed credentials/);
  });

  it("rejects invalid loopback octets and query/fragment in base URL", () => {
    expect(() =>
      validateImperioLocalBaseUrl("http://127.999.0.1:11434", false),
    ).toThrow(/not loopback|Invalid/);
    expect(() =>
      validateImperioLocalBaseUrl("http://127.0.0.1:11434/?x=1", false),
    ).toThrow(/query string or fragment/);
    expect(() =>
      validateImperioLocalBaseUrl("http://127.0.0.1:11434/#frag", false),
    ).toThrow(/query string or fragment/);
  });

  it("refuses redirects that could leave the validated host", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        model: "m",
        message: { role: "assistant", content: "ok" },
        done: true,
      }),
    );
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: "m",
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    await gen.generateContent({ model: "m", contents: "oi" }, "p", role);
    const [, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(init.redirect).toBe("error");
  });

  it("preserves a base URL path prefix (local reverse proxy)", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        model: "m",
        message: { role: "assistant", content: "ok" },
        done: true,
      }),
    );
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: "m",
      baseUrl: "http://127.0.0.1:11434/ollama/",
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    await gen.generateContent({ model: "m", contents: "oi" }, "p", role);
    const [url] = fetchFn.mock.calls[0] as unknown as [URL];
    expect(url.toString()).toBe("http://127.0.0.1:11434/ollama/api/chat");
  });

  it("does not drop a final stream chunk without trailing newline", async () => {
    const ndjson =
      JSON.stringify({
        model: "m",
        message: { role: "assistant", content: "a" },
        done: false,
      }) +
      "\n" +
      JSON.stringify({
        model: "m",
        message: { role: "assistant", content: "b" },
        done: true,
      });
    const gen = new ImperioLocalContentGenerator({
      env: {},
      model: "m",
      fetchFn: (async () =>
        new Response(ndjson, {
          status: 200,
          headers: { "Content-Type": "application/x-ndjson" },
        })) as typeof fetch,
    });
    const texts: string[] = [];
    for await (const chunk of await gen.generateContentStream(
      { model: "m", contents: "oi" },
      "p",
      role,
    )) {
      texts.push(chunk.text ?? "");
    }
    expect(texts).toEqual(["a", "b"]);
  });
});

describe("ImperioLocalContentGenerator fail-closed regressions", () => {
  function genWith(fetchFn: unknown, extra: Record<string, unknown> = {}) {
    return new ImperioLocalContentGenerator({
      env: {},
      model: "m",
      fetchFn: fetchFn as typeof fetch,
      ...extra,
    });
  }

  it("rejects empty/malformed/incomplete non-streaming responses", async () => {
    for (const body of [
      {},
      null,
      { message: { content: "" }, done: true },
      { message: { content: "parcial" }, done: false },
      { message: { content: 42 }, done: true },
      {
        message: { content: "", tool_calls: [{ function: { arguments: {} } }] },
        done: true,
      },
      {
        message: {
          content: "",
          tool_calls: [{ function: { name: "ler", arguments: "não-json" } }],
        },
        done: true,
      },
    ]) {
      const gen = genWith(async () => jsonResponse(body));
      await expect(
        gen.generateContent({ model: "m", contents: "oi" }, "p", role),
      ).rejects.toThrow(/fail-closed/);
    }
  });

  it("accepts JSON-string tool arguments only when they parse to an object", async () => {
    const gen = genWith(async () =>
      jsonResponse({
        message: {
          content: "",
          tool_calls: [
            { function: { name: "ler", arguments: '{"path":"a.ts"}' } },
          ],
        },
        done: true,
      }),
    );
    const res = await gen.generateContent(
      { model: "m", contents: "oi" },
      "p",
      role,
    );
    expect(res.functionCalls).toEqual([
      { name: "ler", args: { path: "a.ts" } },
    ]);
  });

  it("rejects empty and truncated streams instead of empty success", async () => {
    for (const ndjson of ["", '{"message":{"content":"a"},"done":false}\n']) {
      const gen = genWith(async () => new Response(ndjson));
      const texts: string[] = [];
      await expect(async () => {
        for await (const chunk of await gen.generateContentStream(
          { model: "m", contents: "oi" },
          "p",
          role,
        )) {
          texts.push(chunk.text ?? "");
        }
      }).rejects.toThrow(/fail-closed/);
    }
  });

  it("forwards the JSON schema and refuses silently-droppable config", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ message: { content: "{}" }, done: true }),
    );
    const gen = genWith(fetchFn);
    const schema = { type: "object", properties: { ok: { type: "boolean" } } };
    await gen.generateContent(
      {
        model: "m",
        contents: "oi",
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: schema,
        },
      },
      "p",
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
          model: "m",
          contents: "oi",
          config: { tools: [{ googleSearch: {} } as never] },
        },
        "p",
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      gen.generateContent(
        { model: "m", contents: "oi", config: { temperature: Number.NaN } },
        "p",
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      gen.generateContent(
        { model: "m", contents: "oi", config: { candidateCount: 2 } },
        "p",
        role,
      ),
    ).rejects.toThrow(/fail-closed/);
  });

  it("honors a bare-Part system instruction and rejects system-only requests", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ message: { content: "ok" }, done: true }),
    );
    const gen = genWith(fetchFn);
    await gen.generateContent(
      {
        model: "m",
        contents: "oi",
        config: { systemInstruction: { text: "seja breve" } },
      },
      "p",
      role,
    );
    const body = JSON.parse(
      (fetchFn.mock.calls[0] as unknown as [URL, RequestInit])[1]
        .body as string,
    );
    expect(body.messages[0]).toEqual({
      role: "system",
      content: "seja breve",
    });
    await expect(
      gen.generateContent(
        { model: "m", contents: [], config: { systemInstruction: "x" } },
        "p",
        role,
      ),
    ).rejects.toThrow(/empty request/);
  });

  it("forwards the caller abortSignal and preserves cancellation", async () => {
    const controller = new AbortController();
    const fetchFn = vi.fn(
      async (_url: URL, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    );
    const gen = genWith(fetchFn);
    const pending = gen.generateContent(
      {
        model: "m",
        contents: "oi",
        config: { abortSignal: controller.signal },
      },
      "p",
      role,
    );
    controller.abort();
    await expect(pending).rejects.toThrow(/aborted/);
    await expect(pending).rejects.not.toThrow(/unreachable/);
  });

  it("validates embed model, input, count, and values", async () => {
    const emptyEmbedModel = genWith(
      async () => jsonResponse({ embeddings: [[0.1]] }),
      { embedModel: "   " },
    );
    await expect(
      emptyEmbedModel.embedContent({ model: "m", contents: "oi" }),
    ).rejects.toThrow(/fail-closed/);

    const mismatch = genWith(async () => jsonResponse({ embeddings: [[0.1]] }));
    await expect(
      mismatch.embedContent({ model: "m", contents: ["a", "b"] }),
    ).rejects.toThrow(/expected 2 embeddings, got 1/);

    const nonNumeric = genWith(async () =>
      jsonResponse({ embeddings: [["x"]] }),
    );
    await expect(
      nonNumeric.embedContent({ model: "m", contents: "oi" }),
    ).rejects.toThrow(/fail-closed/);

    const ok = genWith(async () => jsonResponse({ embeddings: [[0.1]] }));
    await expect(ok.embedContent({ model: "m", contents: [] })).rejects.toThrow(
      /fail-closed/,
    );
    await expect(
      ok.embedContent({ model: "m", contents: "   " }),
    ).rejects.toThrow(/fail-closed/);
  });
});
