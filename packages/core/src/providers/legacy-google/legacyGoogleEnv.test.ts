/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from "vitest";
import {
  buildLegacyGoogleHeaders,
  buildLegacyVsCodeUserAgent,
  detectLegacyGoogleAuthKind,
  hasLegacyCloudShellEnvSignal,
  isLegacyCodeAssistAuthType,
  legacyApiKeyAuthKindForAuthType,
  legacyApiKeyAuthMechanism,
  legacyBearerAuthorizationHeaders,
  legacyGoogleAuthOptions,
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

  it("maps heart AuthType values to the key-based kind, nothing else", () => {
    expect(legacyApiKeyAuthKindForAuthType("gemini-api-key")).toBe(
      "gemini-api-key",
    );
    expect(legacyApiKeyAuthKindForAuthType("vertex-ai")).toBe("vertex-ai");
    expect(legacyApiKeyAuthKindForAuthType("gateway")).toBe("gateway");
    expect(legacyApiKeyAuthKindForAuthType("oauth-personal")).toBeUndefined();
    expect(legacyApiKeyAuthKindForAuthType("imperio-local")).toBeUndefined();
    expect(legacyApiKeyAuthKindForAuthType(undefined)).toBeUndefined();
  });

  it("builds bearer Authorization only for bearer mechanism + key kinds", () => {
    expect(
      legacyBearerAuthorizationHeaders({
        authKind: "gemini-api-key",
        apiKey: "k",
        authMechanism: "bearer",
      }),
    ).toEqual({ Authorization: "Bearer k" });
    expect(
      legacyBearerAuthorizationHeaders({
        authKind: "vertex-ai",
        apiKey: "k",
        authMechanism: "bearer",
      }),
    ).toEqual({ Authorization: "Bearer k" });
    expect(
      legacyBearerAuthorizationHeaders({
        authKind: "gateway",
        apiKey: "k",
        authMechanism: "bearer",
      }),
    ).toEqual({});
    expect(
      legacyBearerAuthorizationHeaders({
        authKind: "gemini-api-key",
        apiKey: "k",
        authMechanism: "x-goog-api-key",
      }),
    ).toEqual({});
    expect(
      legacyBearerAuthorizationHeaders({
        authKind: "gemini-api-key",
        apiKey: undefined,
        authMechanism: "bearer",
      }),
    ).toEqual({});
    expect(
      legacyBearerAuthorizationHeaders({
        authKind: undefined,
        apiKey: "k",
        authMechanism: "bearer",
      }),
    ).toEqual({});
  });

  it("builds legacy headers in the original precedence order", () => {
    // Custom headers override base; routing overrides custom;
    // privileged id overrides custom; gateway empty key comes last.
    expect(
      buildLegacyGoogleHeaders({
        baseHeaders: { "User-Agent": "ua", "X-Custom": "base" },
        customHeaders: {
          "X-Custom": "custom",
          "X-Vertex-AI-LLM-Request-Type": "custom",
          "x-gemini-api-privileged-user-id": "custom",
        },
        authKind: "vertex-ai",
        vertexAiRouting: { requestType: "dedicated" },
        privilegedUserId: "install-1",
        apiKey: "k",
      }),
    ).toEqual({
      "User-Agent": "ua",
      "X-Custom": "custom",
      "X-Vertex-AI-LLM-Request-Type": "dedicated",
      "x-gemini-api-privileged-user-id": "install-1",
    });
    // Routing headers are Vertex-only; no privileged id, no header.
    expect(
      buildLegacyGoogleHeaders({
        baseHeaders: { "User-Agent": "ua" },
        authKind: "gemini-api-key",
        vertexAiRouting: { requestType: "dedicated" },
        apiKey: "k",
      }),
    ).toEqual({ "User-Agent": "ua" });
    // Explicit gateway with empty key: empty api-key header wins last.
    expect(
      buildLegacyGoogleHeaders({
        baseHeaders: {},
        customHeaders: { "x-goog-api-key": "custom" },
        authKind: "gateway",
        apiKey: "",
      }),
    ).toEqual({ "x-goog-api-key": "" });
    // Gateway with a real key gets no empty header.
    expect(
      buildLegacyGoogleHeaders({
        baseHeaders: {},
        authKind: "gateway",
        apiKey: "k",
      }),
    ).toEqual({});
  });

  it("builds googleAuthOptions only for proxy or Vertex base URL", () => {
    const agent = { fake: "agent" };
    expect(
      legacyGoogleAuthOptions({ useVertex: false, baseUrl: undefined }),
    ).toBeUndefined();
    expect(
      legacyGoogleAuthOptions({
        useVertex: false,
        baseUrl: "https://gw.example.com",
      }),
    ).toBeUndefined();
    expect(
      legacyGoogleAuthOptions({ proxyAgent: agent, useVertex: false }),
    ).toEqual({
      googleAuthOptions: {
        clientOptions: { transporterOptions: { agent } },
      },
    });
    expect(
      legacyGoogleAuthOptions({
        useVertex: true,
        baseUrl: "https://vertex.example.com",
      }),
    ).toEqual({
      googleAuthOptions: {
        clientOptions: { apiEndpoint: "https://vertex.example.com" },
      },
    });
    expect(
      legacyGoogleAuthOptions({
        proxyAgent: agent,
        useVertex: true,
        baseUrl: "https://vertex.example.com",
      }),
    ).toEqual({
      googleAuthOptions: {
        clientOptions: {
          transporterOptions: { agent },
          apiEndpoint: "https://vertex.example.com",
        },
      },
    });
  });

  it("keeps the original auth-mechanism default", () => {
    expect(legacyApiKeyAuthMechanism({})).toBe("x-goog-api-key");
    expect(
      legacyApiKeyAuthMechanism({ GEMINI_API_KEY_AUTH_MECHANISM: "bearer" }),
    ).toBe("bearer");
  });

  it("never probes the keychain for Vertex or unknown kinds", async () => {
    const loadApiKey = vi.fn(async () => "from-keychain");
    await resolveLegacyApiKeyConfig({
      authKind: "vertex-ai",
      getEnv: (k) =>
        k === "GOOGLE_CLOUD_PROJECT"
          ? "proj"
          : k === "GOOGLE_CLOUD_LOCATION"
            ? "us"
            : undefined,
      loadApiKey,
    });
    await resolveLegacyApiKeyConfig({
      authKind: undefined,
      getEnv: () => undefined,
      loadApiKey,
    });
    expect(loadApiKey).not.toHaveBeenCalled();
  });

  it("classifies Code Assist auth and builds its VS Code user agent", () => {
    expect(isLegacyCodeAssistAuthType("oauth-personal")).toBe(true);
    expect(isLegacyCodeAssistAuthType("compute-default-credentials")).toBe(
      true,
    );
    expect(isLegacyCodeAssistAuthType("imperio-local")).toBe(false);
    expect(isLegacyCodeAssistAuthType(undefined)).toBe(false);
    expect(
      buildLegacyVsCodeUserAgent({
        version: "1.2.3",
        platform: "linux",
        arch: "x64",
        release: "6.0",
        cloudShell: true,
        env: { TERM_PROGRAM_VERSION: "1.90", CLOUD_SHELL_VERSION: "2" },
      }),
    ).toBe(
      "CloudCodeVSCode/1.2.3 (aidev_client; os_type=Linux; os_version=6.0; arch=x64; host_path=VSCode/1.90 > CloudShell/2; proxy_client=geminicli)",
    );
    expect(hasLegacyCloudShellEnvSignal({ CLOUD_SHELL: "true" })).toBe(true);
    expect(hasLegacyCloudShellEnvSignal({ CLOUD_SHELL: "1" })).toBe(false);
    expect(hasLegacyCloudShellEnvSignal({})).toBe(false);
    expect(
      buildLegacyVsCodeUserAgent({
        version: "1.2.3",
        platform: "freebsd",
        arch: "arm64",
        release: "14",
        env: {},
      }),
    ).toContain("os_type=freebsd");
  });
});
