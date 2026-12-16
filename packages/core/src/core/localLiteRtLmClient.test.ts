/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from "vitest";
import { LocalLiteRtLmClient } from "./localLiteRtLmClient.js";
import type { Config } from "../config/config.js";

vi.mock("../utils/debugLogger.js", () => ({
  debugLogger: { error: vi.fn(), log: vi.fn(), warn: vi.fn() },
}));

function configWith(host: string, model = "gemma-local"): Config {
  return {
    getGemmaModelRouterSettings: () => ({
      classifier: { host, model },
    }),
  } as unknown as Config;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("LocalLiteRtLmClient (no legacy SDK, no credential)", () => {
  it("posts to the local wire endpoint and parses the JSON object", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: '{"route":"local"}' }] } }],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith("http://127.0.0.1:9379"),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(
      client.generateJson(
        [{ role: "user", parts: [{ text: "classifique" }] }],
        "responda JSON",
        "lembrete",
      ),
    ).resolves.toEqual({ route: "local" });

    const [url, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.toString()).toBe(
      "http://127.0.0.1:9379/v1beta/models/gemma-local:generateContent",
    );
    // No credential is read, invented, or sent to the local server.
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
    const body = JSON.parse(String(init.body)) as {
      contents: Array<{ parts: Array<{ text: string }> }>;
      generationConfig: { responseMimeType: string; temperature: number };
    };
    expect(body.contents[0].parts[0].text).toContain("lembrete");
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.generationConfig.temperature).toBe(0);
  });

  it("preserves a host path prefix and strips a models/ prefix", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: "{}" }] } }],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith("http://127.0.0.1:9379/litert/", "models/gemma-local"),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await client.generateJson([{ role: "user", parts: [{ text: "oi" }] }], "");
    const [url] = fetchFn.mock.calls[0] as unknown as [URL];
    expect(url.pathname).toBe(
      "/litert/v1beta/models/gemma-local:generateContent",
    );
  });

  it("fails closed on HTTP error and on empty text", async () => {
    const failing = new LocalLiteRtLmClient(
      configWith("http://127.0.0.1:9379"),
      {
        fetchFn: (async () =>
          jsonResponse({ error: "down" }, 503)) as typeof fetch,
      },
    );
    await expect(
      failing.generateJson([{ role: "user", parts: [{ text: "oi" }] }], ""),
    ).rejects.toThrow(/HTTP 503.*fail-closed/);

    const empty = new LocalLiteRtLmClient(configWith("http://127.0.0.1:9379"), {
      fetchFn: (async () => jsonResponse({ candidates: [] })) as typeof fetch,
    });
    await expect(
      empty.generateJson([{ role: "user", parts: [{ text: "oi" }] }], ""),
    ).rejects.toThrow(/No text found/);
  });

  it("refuses a host with embedded credentials", () => {
    expect(
      () =>
        new LocalLiteRtLmClient(configWith("http://user:pass@127.0.0.1:9379")),
    ).toThrow(/must not embed credentials/);
  });
});

describe("LocalLiteRtLmClient fail-closed regressions", () => {
  it("refuses missing host/model and invalid timeout at construction", () => {
    expect(() => new LocalLiteRtLmClient(configWith(""))).toThrow(
      /fail-closed/,
    );
    expect(
      () => new LocalLiteRtLmClient(configWith("http://127.0.0.1:9379", "  ")),
    ).toThrow(/fail-closed/);
    expect(
      () =>
        new LocalLiteRtLmClient(configWith("http://127.0.0.1:9379"), {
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

  it("refuses inline/tool parts, empty contents, and a droppable reminder", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: "{}" }] } }],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith("http://127.0.0.1:9379"),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(client.generateJson([], "")).rejects.toThrow(/fail-closed/);
    await expect(
      client.generateJson(
        [{ role: "user", parts: [{ inlineData: { data: "x" } }] }],
        "",
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      client.generateJson(
        [
          {
            role: "model",
            parts: [{ functionCall: { name: "ler", args: {} } }],
          },
        ],
        "",
      ),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      client.generateJson(
        [{ role: "model", parts: [{ text: "oi" }] }],
        "",
        "lembrete",
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("wraps non-JSON classifier text as fail-closed", async () => {
    const client = new LocalLiteRtLmClient(
      configWith("http://127.0.0.1:9379"),
      {
        fetchFn: (async () =>
          jsonResponse({
            candidates: [{ content: { parts: [{ text: "não é json" }] } }],
          })) as typeof fetch,
      },
    );
    await expect(
      client.generateJson([{ role: "user", parts: [{ text: "oi" }] }], ""),
    ).rejects.toThrow(/fail-closed/);
  });

  it("excludes thought parts from the classifier answer", async () => {
    // Regression: thought text was joined into the answer, corrupting
    // the JSON parse and leaking reasoning into the result.
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [
          {
            content: {
              parts: [
                { text: "pensando alto...", thought: true },
                { text: '{"route":"local"}' },
              ],
            },
          },
        ],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith("http://127.0.0.1:9379"),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(
      client.generateJson([{ role: "user", parts: [{ text: "oi" }] }], ""),
    ).resolves.toEqual({ route: "local" });
  });

  it("refuses a tool part in the classifier answer", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [
          {
            content: {
              parts: [
                { text: "{}" },
                { functionCall: { name: "ler", args: {} } },
              ],
            },
          },
        ],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith("http://127.0.0.1:9379"),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(
      client.generateJson([{ role: "user", parts: [{ text: "oi" }] }], ""),
    ).rejects.toThrow(/fail-closed/);
  });

  it("refuses malformed contents, non-string instructions, whitespace model", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: "{}" }] } }],
      }),
    );
    const client = new LocalLiteRtLmClient(
      configWith("http://127.0.0.1:9379"),
      { fetchFn: fetchFn as unknown as typeof fetch },
    );
    await expect(
      client.generateJson([null] as never, ""),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      client.generateJson(
        [{ role: "user", parts: [{ text: "oi" }] }],
        42 as never,
      ),
    ).rejects.toThrow(/fail-closed/);
    expect(fetchFn).not.toHaveBeenCalled();
    expect(
      () =>
        new LocalLiteRtLmClient(
          configWith("http://127.0.0.1:9379", "modelo com espaco"),
        ),
    ).toThrow(/fail-closed/);
  });
});

describe("LocalLiteRtLmClient malformed-envelope regressions (frente C)", () => {
  it("refuses null/non-array response envelopes as fail-closed, not TypeError", async () => {
    for (const body of [
      null,
      { candidates: { content: { parts: [{ text: "{}" }] } } },
      { candidates: [{ content: { parts: "not-an-array" } }] },
      { candidates: [{ content: { parts: [42] } }] },
    ]) {
      const client = new LocalLiteRtLmClient(
        configWith("http://127.0.0.1:9379"),
        {
          fetchFn: (async () => jsonResponse(body)) as typeof fetch,
        },
      );
      await expect(
        client.generateJson([{ role: "user", parts: [{ text: "oi" }] }], ""),
      ).rejects.toThrow(/fail-closed/);
    }
  });
});
