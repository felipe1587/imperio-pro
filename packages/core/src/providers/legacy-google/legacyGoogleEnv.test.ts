/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from "vitest";
import {
  detectLegacyGoogleAuthKind,
  legacyApiKeyAuthMechanism,
  legacyVertexRoutingHeaders,
  resolveLegacyApiKeyConfig,
  resolveLegacyBaseUrl,
} from "./legacyGoogleEnv.js";

describe("legacyGoogleEnv (legacy contract isolated in the adapter)", () => {
  it("detects legacy auth in the original order", () => {
    expect(
      detectLegacyGoogleAuthKind({
        GOOGLE_GENAI_USE_GCA: "true",
        GEMINI_API_KEY: "k",
      }),
    ).toBe("oauth-personal");
    expect(
      detectLegacyGoogleAuthKind({
        GOOGLE_GENAI_USE_VERTEXAI: "true",
        GOOGLE_GEMINI_BASE_URL: "https://gw.example.com",
      }),
    ).toBe("vertex-ai");
    expect(
      detectLegacyGoogleAuthKind({
        GOOGLE_GEMINI_BASE_URL: "https://gw.example.com",
        GEMINI_API_KEY: "k",
      }),
    ).toBe("gateway");
    expect(detectLegacyGoogleAuthKind({ GEMINI_API_KEY: "k" })).toBe(
      "gemini-api-key",
    );
    expect(detectLegacyGoogleAuthKind({})).toBeUndefined();
  });

  it("resolves key config per kind, keychain only as before", async () => {
    const loadApiKey = vi.fn(async () => "from-keychain");
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gemini-api-key",
        getEnv: () => undefined,
        loadApiKey,
      }),
    ).resolves.toEqual({ apiKey: "from-keychain", vertexai: false });

    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "vertex-ai",
        getEnv: (k) =>
          k === "GOOGLE_CLOUD_PROJECT"
            ? "proj"
            : k === "GOOGLE_CLOUD_LOCATION"
              ? "us"
              : undefined,
        loadApiKey: async () => null,
      }),
    ).resolves.toEqual({ apiKey: undefined, vertexai: true });

    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gateway",
        getEnv: () => undefined,
        loadApiKey: async () => null,
      }),
    ).resolves.toEqual({ apiKey: "", vertexai: false });

    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gemini-api-key",
        getEnv: () => undefined,
        loadApiKey: async () => null,
      }),
    ).resolves.toBeUndefined();
  });

  it("builds only the Vertex routing headers that were set", () => {
    expect(legacyVertexRoutingHeaders({})).toEqual({});
    expect(
      legacyVertexRoutingHeaders({
        requestType: "shared",
        sharedRequestType: "priority",
      }),
    ).toEqual({
      "X-Vertex-AI-LLM-Request-Type": "shared",
      "X-Vertex-AI-LLM-Shared-Request-Type": "priority",
    });
  });

  it("resolves base URL: config, env, REP endpoint, fail-closed garbage", () => {
    expect(
      resolveLegacyBaseUrl({
        authKind: "gemini-api-key",
        baseUrl: "https://cfg.example.com",
        env: { GOOGLE_GEMINI_BASE_URL: "https://env.example.com" },
      }),
    ).toBe("https://cfg.example.com");
    expect(
      resolveLegacyBaseUrl({
        authKind: "vertex-ai",
        env: { GOOGLE_VERTEX_BASE_URL: "https://vertex.example.com" },
      }),
    ).toBe("https://vertex.example.com");
    expect(
      resolveLegacyBaseUrl({
        authKind: "vertex-ai",
        env: { GOOGLE_CLOUD_LOCATION: "eu" },
      }),
    ).toBe("https://aiplatform.eu.rep.googleapis.com");
    expect(
      resolveLegacyBaseUrl({ authKind: "gemini-api-key", env: {} }),
    ).toBeUndefined();
    expect(() =>
      resolveLegacyBaseUrl({
        authKind: "gateway",
        env: { GOOGLE_GEMINI_BASE_URL: "not a url" },
      }),
    ).toThrow(/Invalid custom base URL/);
  });

  it("keeps the original auth-mechanism default", () => {
    expect(legacyApiKeyAuthMechanism({})).toBe("x-goog-api-key");
    expect(
      legacyApiKeyAuthMechanism({ GEMINI_API_KEY_AUTH_MECHANISM: "bearer" }),
    ).toBe("bearer");
  });
});
