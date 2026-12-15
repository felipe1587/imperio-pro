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
