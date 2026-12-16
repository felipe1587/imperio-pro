/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from "vitest";
import {
  LegacyAuthType,
  LegacyAuthValues,
  assertLegacyApiVersion,
  legacyVertexEnvKeyConflict,
  mergeLegacyHeaders,
  buildLegacyGoogleHeaders,
  buildLegacyHeaders,
  buildLegacyVsCodeUserAgent,
  detectLegacyGoogleAuthKind,
  hasLegacyCloudShellEnvSignal,
  isLegacyCodeAssistAuthType,
  legacyApiKeyAuthKindForAuthType,
  legacyApiKeyAuthMechanism,
  legacyApiVersion,
  legacyBearerAuthorizationHeaders,
  legacyCloudModeForAuthKind,
  legacyRoutingHeaders,
  legacyGoogleAuthOptions,
  legacyVertexRoutingHeaders,
  resolveLegacyApiKeyConfig,
  resolveLegacyBaseUrl,
  resolveLegacyCustomHeadersEnv,
  resolveLegacyModelFlags,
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
    ).resolves.toEqual({ apiKey: "from-keychain", useCloudMode: false });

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
    ).resolves.toEqual({ apiKey: undefined, useCloudMode: true });

    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gateway",
        getEnv: () => undefined,
        loadApiKey: async () => null,
      }),
    ).resolves.toEqual({ apiKey: "", useCloudMode: false });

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
        routing: { requestType: "dedicated" },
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
        routing: { requestType: "dedicated" },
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
      legacyGoogleAuthOptions({ useCloudMode: false, baseUrl: undefined }),
    ).toBeUndefined();
    expect(
      legacyGoogleAuthOptions({
        useCloudMode: false,
        baseUrl: "https://gw.example.com",
      }),
    ).toBeUndefined();
    expect(
      legacyGoogleAuthOptions({ proxyAgent: agent, useCloudMode: false }),
    ).toEqual({
      googleAuthOptions: {
        clientOptions: { transporterOptions: { agent } },
      },
    });
    expect(
      legacyGoogleAuthOptions({
        useCloudMode: true,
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
        useCloudMode: true,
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

describe("legacyGoogleEnv regressions (frente C)", () => {
  it("owns the persisted auth values and the historical aliases, once", () => {
    expect(LegacyAuthValues).toEqual({
      LEGACY_OAUTH_PERSONAL: "oauth-personal",
      LEGACY_API_KEY: "gemini-api-key",
      LEGACY_CLOUD_AI: "vertex-ai",
      LEGACY_CLOUD_SHELL: "cloud-shell",
      LEGACY_COMPUTE_ADC: "compute-default-credentials",
      LEGACY_GATEWAY: "gateway",
    });
    expect(LegacyAuthType.LOGIN_WITH_GOOGLE).toBe("oauth-personal");
    expect(LegacyAuthType.USE_GEMINI).toBe("gemini-api-key");
    expect(LegacyAuthType.USE_VERTEX_AI).toBe("vertex-ai");
  });

  it("treats blank env signals as unset and trims credentials", async () => {
    expect(
      detectLegacyGoogleAuthKind({ GEMINI_API_KEY: "   " }),
    ).toBeUndefined();
    expect(
      detectLegacyGoogleAuthKind({ GOOGLE_GEMINI_BASE_URL: " " }),
    ).toBeUndefined();
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gemini-api-key",
        getEnv: (k) => (k === "GEMINI_API_KEY" ? "  env-key\n" : undefined),
        loadApiKey: async () => null,
      }),
    ).resolves.toEqual({ apiKey: "env-key", useCloudMode: false });
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gemini-api-key",
        apiKey: "bad key",
        getEnv: () => undefined,
        loadApiKey: async () => null,
      }),
    ).rejects.toThrow(/fail-closed/);
  });

  it("never probes the keychain for gateway, Vertex, or unknown kinds", async () => {
    const loadApiKey = vi.fn(async () => "from-keychain");
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gateway",
        getEnv: () => undefined,
        loadApiKey,
      }),
    ).resolves.toEqual({ apiKey: "", useCloudMode: false });
    expect(loadApiKey).not.toHaveBeenCalled();
  });

  it("refuses a cloud mode contradicting the auth kind", () => {
    expect(legacyCloudModeForAuthKind("vertex-ai")).toBe(true);
    expect(legacyCloudModeForAuthKind("gemini-api-key", false)).toBe(false);
    expect(() => legacyCloudModeForAuthKind("gemini-api-key", true)).toThrow(
      /contradicts/,
    );
    expect(() => legacyCloudModeForAuthKind("gateway", true)).toThrow(
      /contradicts/,
    );
  });

  it("validates base URLs without echoing them and rejects non-http schemes", () => {
    expect(() =>
      resolveLegacyBaseUrl({
        authKind: "gateway",
        baseUrl: "https://user:secret@exa mple.com/?key=abc",
      }),
    ).toThrow(/Invalid custom base URL \(fail-closed\)/);
    try {
      resolveLegacyBaseUrl({
        authKind: "gateway",
        baseUrl: "not a url with secret",
      });
    } catch (error) {
      expect(String(error)).not.toContain("secret");
    }
    expect(() =>
      resolveLegacyBaseUrl({
        authKind: "gateway",
        baseUrl: "file:///etc/passwd",
      }),
    ).toThrow(/scheme/);
    expect(
      resolveLegacyBaseUrl({
        authKind: "gateway",
        baseUrl: "  https://gw.example.com  ",
      }),
    ).toBe("https://gw.example.com");
    expect(
      resolveLegacyBaseUrl({
        authKind: "gateway",
        baseUrl: "   ",
        env: { GOOGLE_GEMINI_BASE_URL: "https://env.example.com" },
      }),
    ).toBe("https://env.example.com");
  });

  it("normalizes the auth mechanism and dual-reads custom headers", () => {
    expect(
      legacyApiKeyAuthMechanism({
        GEMINI_API_KEY_AUTH_MECHANISM: " Bearer ",
      }),
    ).toBe("bearer");
    expect(resolveLegacyCustomHeadersEnv("X-A: 1", {})).toBe("X-A: 1");
    expect(
      resolveLegacyCustomHeadersEnv(undefined, {
        GEMINI_CLI_CUSTOM_HEADERS: "X-B: 2",
      }),
    ).toBe("X-B: 2");
    expect(
      resolveLegacyCustomHeadersEnv("  ", {
        GEMINI_CLI_CUSTOM_HEADERS: "X-B: 2",
      }),
    ).toBe("X-B: 2");
  });

  it("credential headers win last and header names de-duplicate case-insensitively", () => {
    expect(
      buildLegacyHeaders({
        baseHeaders: { "User-Agent": "base", Authorization: "Bearer base" },
        customHeaders: {
          "user-agent": "custom",
          authorization: "Bearer custom",
        },
        authKind: "gemini-api-key",
        apiKey: "real-key",
        authMechanism: "bearer",
      }),
    ).toEqual({
      "user-agent": "custom",
      Authorization: "Bearer real-key",
    });
    expect(() =>
      buildLegacyHeaders({
        baseHeaders: {},
        customHeaders: { "X-Test": "ok\r\nInjected: yes" },
        authKind: "gemini-api-key",
        apiKey: "k",
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      buildLegacyHeaders({
        baseHeaders: {},
        customHeaders: { "Bad Name": "value" },
        authKind: "gemini-api-key",
        apiKey: "k",
      }),
    ).toThrow(/fail-closed/);
  });

  it("reads model flags with the original call pattern", async () => {
    const getGemini31Launched = vi.fn(async () => true);
    const hasGemini35FlashGAAccess = vi.fn(() => true);
    await expect(
      resolveLegacyModelFlags(
        { getGemini31Launched, hasGemini35FlashGAAccess },
        "gemini-api-key",
      ),
    ).resolves.toEqual({
      legacyModelResolution: true,
      legacyFlashAccess: true,
    });
    // Legacy auth kind already implies the flag: accessor not read.
    expect(getGemini31Launched).not.toHaveBeenCalled();
    await expect(
      resolveLegacyModelFlags(
        { getGemini31Launched, hasGemini35FlashGAAccess },
        "oauth-personal",
      ),
    ).resolves.toEqual({
      legacyModelResolution: true,
      legacyFlashAccess: true,
    });
    expect(getGemini31Launched).toHaveBeenCalledTimes(1);
    await expect(resolveLegacyModelFlags({}, undefined)).resolves.toEqual({
      legacyModelResolution: false,
      legacyFlashAccess: false,
    });
  });
});

describe("legacyGoogleEnv regressions (frente B)", () => {
  it("boolean env signals accept case/space spelling, still only true", () => {
    expect(
      detectLegacyGoogleAuthKind({
        GOOGLE_GENAI_USE_VERTEXAI: " TRUE ",
        GEMINI_API_KEY: "k",
      }),
    ).toBe("vertex-ai");
    expect(detectLegacyGoogleAuthKind({ GOOGLE_GENAI_USE_GCA: "True" })).toBe(
      "oauth-personal",
    );
    expect(hasLegacyCloudShellEnvSignal({ CLOUD_SHELL: " true " })).toBe(true);
    expect(
      detectLegacyGoogleAuthKind({
        GOOGLE_GENAI_USE_VERTEXAI: "1",
        GEMINI_API_KEY: "k",
      }),
    ).toBe("gemini-api-key");
  });

  it("explicit Vertex key wins; malformed unused GOOGLE_API_KEY is ignored", async () => {
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "vertex-ai",
        apiKey: "explicit-key",
        getEnv: (k) => (k === "GOOGLE_API_KEY" ? "env-key" : undefined),
        loadApiKey: async () => null,
      }),
    ).resolves.toEqual({ apiKey: "explicit-key", useCloudMode: true });
    // GOOGLE_API_KEY is Vertex-only: a malformed leftover must not
    // break the Gemini API-key kind that never consumes it.
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gemini-api-key",
        getEnv: (k) =>
          k === "GEMINI_API_KEY"
            ? "gemini-key"
            : k === "GOOGLE_API_KEY"
              ? "bad key"
              : undefined,
        loadApiKey: async () => null,
      }),
    ).resolves.toEqual({ apiKey: "gemini-key", useCloudMode: false });
  });

  it("unknown auth kinds fail at every adapter boundary", async () => {
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "bogus" as never,
        getEnv: () => undefined,
        loadApiKey: async () => null,
      }),
    ).rejects.toThrow(/fail-closed/);
    expect(() => legacyCloudModeForAuthKind("bogus" as never)).toThrow(
      /fail-closed/,
    );
    expect(() =>
      resolveLegacyBaseUrl({ authKind: "oauth-personal" as never, env: {} }),
    ).toThrow(/fail-closed/);
    expect(() =>
      buildLegacyHeaders({ baseHeaders: {}, authKind: "bogus" as never }),
    ).toThrow(/fail-closed/);
  });

  it("routing values, auth mechanism and API version are validated", () => {
    expect(() =>
      legacyRoutingHeaders({ requestType: "bogus" as never }),
    ).toThrow(/fail-closed/);
    expect(() =>
      legacyRoutingHeaders({ sharedRequestType: "urgent" as never }),
    ).toThrow(/fail-closed/);
    expect(() =>
      legacyApiKeyAuthMechanism({ GEMINI_API_KEY_AUTH_MECHANISM: "bearrer" }),
    ).toThrow(/fail-closed/);
    expect(
      legacyApiKeyAuthMechanism({
        GEMINI_API_KEY_AUTH_MECHANISM: " X-Goog-Api-Key ",
      }),
    ).toBe("x-goog-api-key");
    expect(legacyApiVersion({ GOOGLE_GENAI_API_VERSION: "v1beta" })).toBe(
      "v1beta",
    );
    expect(() =>
      legacyApiVersion({ GOOGLE_GENAI_API_VERSION: "../v1" }),
    ).toThrow(/fail-closed/);
    expect(() =>
      legacyApiVersion({ GOOGLE_GENAI_API_VERSION: "v1/models" }),
    ).toThrow(/fail-closed/);
  });

  it("base URLs refuse embedded credentials, query, fragment, spaces", () => {
    for (const baseUrl of [
      "https://user:secret@gw.example.com",
      "https://gw.example.com/?key=abc",
      "https://gw.example.com/#frag",
      "https://gw.example.com/a b",
    ]) {
      expect(() =>
        resolveLegacyBaseUrl({ authKind: "gateway", baseUrl }),
      ).toThrow(/fail-closed/);
    }
    expect(
      resolveLegacyBaseUrl({
        authKind: "gateway",
        baseUrl: "https://gw.example.com/prefix",
      }),
    ).toBe("https://gw.example.com/prefix");
  });

  it("blank privileged id sends no header; control chars are refused", () => {
    expect(
      buildLegacyHeaders({
        baseHeaders: {},
        authKind: "gemini-api-key",
        privilegedUserId: "   ",
        apiKey: "k",
      }),
    ).toEqual({});
    expect(() =>
      buildLegacyHeaders({
        baseHeaders: {},
        customHeaders: { "X-Test": "ok\u0000bad" },
        authKind: "gemini-api-key",
        apiKey: "k",
      }),
    ).toThrow(/fail-closed/);
  });

  it("auth value tables are frozen", () => {
    expect(Object.isFrozen(LegacyAuthValues)).toBe(true);
    expect(Object.isFrozen(LegacyAuthType)).toBe(true);
  });
});

describe("legacyGoogleEnv regressions (coração/legado)", () => {
  it("keeps a __proto__ header as data and refuses non-object header records", () => {
    const merged = mergeLegacyHeaders({ ["__proto__"]: "kept" });
    expect(Object.prototype.hasOwnProperty.call(merged, "__proto__")).toBe(
      true,
    );
    expect(merged["__proto__"]).toBe("kept");
    expect(Object.getPrototypeOf(merged)).toBe(Object.prototype);
    // A string/array custom-headers value used to become index
    // headers (`0: a`) sent to the legacy endpoint.
    expect(() => mergeLegacyHeaders("ab" as never)).toThrow(/fail-closed/);
    expect(() => mergeLegacyHeaders(["a"] as never)).toThrow(/fail-closed/);
  });

  it("refuses non-string runtime values at every adapter boundary", async () => {
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gemini-api-key",
        apiKey: 42 as never,
        getEnv: () => undefined,
        loadApiKey: async () => null,
      }),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gemini-api-key",
        getEnv: () => undefined,
        loadApiKey: async () => 42 as never,
      }),
    ).rejects.toThrow(/fail-closed/);
    // RegExp.test coerced 123 into a passing API version.
    expect(() => assertLegacyApiVersion(123 as never)).toThrow(/fail-closed/);
    expect(() =>
      resolveLegacyBaseUrl({
        authKind: "gemini-api-key",
        baseUrl: 42 as never,
        env: {},
      }),
    ).toThrow(/fail-closed/);
    expect(() => resolveLegacyCustomHeadersEnv(42 as never, {})).toThrow(
      /fail-closed/,
    );
    expect(() =>
      legacyBearerAuthorizationHeaders({
        authKind: "gemini-api-key",
        apiKey: "bad key",
        authMechanism: "bearer",
      }),
    ).toThrow(/fail-closed/);
    expect(
      legacyBearerAuthorizationHeaders({
        authKind: "gemini-api-key",
        apiKey: "  key  ",
        authMechanism: "bearer",
      }),
    ).toEqual({ Authorization: "Bearer key" });
  });

  it("detects exactly the env combination where the SDK would substitute the Gemini key for Vertex ADC", () => {
    expect(legacyVertexEnvKeyConflict({ GEMINI_API_KEY: "k" })).toBe(true);
    // GOOGLE_API_KEY wins over the Gemini key in the SDK.
    expect(
      legacyVertexEnvKeyConflict({
        GEMINI_API_KEY: "k",
        GOOGLE_API_KEY: "g",
      }),
    ).toBe(false);
    // Project/location makes the SDK discard the env key (ADC).
    expect(
      legacyVertexEnvKeyConflict({
        GEMINI_API_KEY: "k",
        GOOGLE_CLOUD_PROJECT: "proj",
      }),
    ).toBe(false);
    expect(
      legacyVertexEnvKeyConflict({
        GEMINI_API_KEY: "k",
        GOOGLE_CLOUD_LOCATION: "us",
      }),
    ).toBe(false);
    expect(legacyVertexEnvKeyConflict({})).toBe(false);
    expect(legacyVertexEnvKeyConflict({ GEMINI_API_KEY: "  " })).toBe(false);
  });
});

describe("legacyGoogleEnv regressions (frente B, ciclo atual)", () => {
  it("refuses control characters in credentials, not only whitespace", async () => {
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gemini-api-key",
        apiKey: "bad\u0000key",
        getEnv: () => undefined,
        loadApiKey: async () => null,
      }),
    ).rejects.toThrow(/fail-closed/);
    expect(() =>
      legacyBearerAuthorizationHeaders({
        authKind: "gemini-api-key",
        apiKey: "bad\u007fkey",
        authMechanism: "bearer",
      }),
    ).toThrow(/fail-closed/);
  });

  it("refuses non-object routing and non-string privileged id instead of dropping/crashing", () => {
    // Settings JSON `"dedicated"` instead of `{ requestType: … }`
    // used to destructure to no routing headers at all.
    expect(() => legacyRoutingHeaders("dedicated" as never)).toThrow(
      /fail-closed/,
    );
    expect(() => legacyRoutingHeaders(null as never)).toThrow(/fail-closed/);
    expect(() =>
      buildLegacyHeaders({
        baseHeaders: {},
        authKind: "vertex-ai",
        routing: "dedicated" as never,
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      buildLegacyHeaders({
        baseHeaders: {},
        authKind: "gemini-api-key",
        privilegedUserId: 42 as never,
      }),
    ).toThrow(/fail-closed/);
  });
});

describe("legacyGoogleEnv regressions (frente B, novo ciclo)", () => {
  it("refuses a typo'd bearer mechanism from direct callers", () => {
    expect(() =>
      legacyBearerAuthorizationHeaders({
        authKind: "gemini-api-key",
        apiKey: "key",
        authMechanism: "bearrer",
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      buildLegacyHeaders({
        baseHeaders: {},
        authKind: "gemini-api-key",
        apiKey: "key",
        authMechanism: "basic",
      }),
    ).toThrow(/fail-closed/);
  });

  it("refuses backslash/control characters in a base URL", () => {
    for (const baseUrl of [
      "https://example.com\\@evil.example.com",
      "https://example.com/\u0000path",
      "https://example.com/\u007f",
    ]) {
      expect(() =>
        resolveLegacyBaseUrl({ authKind: "gemini-api-key", baseUrl }),
      ).toThrow(/fail-closed/);
    }
  });

  it("validates legacyAuthOptions shape and Vertex apiEndpoint", () => {
    expect(() =>
      legacyGoogleAuthOptions({ useCloudMode: "yes" as never }),
    ).toThrow(/fail-closed/);
    expect(() =>
      legacyGoogleAuthOptions({
        useCloudMode: true,
        baseUrl: "https://user:pass@example.com",
      }),
    ).toThrow(/fail-closed/);
    expect(
      legacyGoogleAuthOptions({
        useCloudMode: true,
        baseUrl: " https://example.com ",
      }),
    ).toEqual({
      googleAuthOptions: {
        clientOptions: { apiEndpoint: "https://example.com" },
      },
    });
  });

  it("refuses control characters in VS Code user-agent fields", () => {
    expect(() =>
      buildLegacyVsCodeUserAgent({
        version: "1.0.0",
        platform: "linux",
        arch: "x64",
        release: "6.0",
        env: { TERM_PROGRAM_VERSION: "1.0\r\nX-Injected: 1" },
      }),
    ).toThrow(/fail-closed/);
  });

  it("refuses malformed env/options instead of crashing or detecting nothing", async () => {
    expect(() => detectLegacyGoogleAuthKind(null as never)).toThrow(
      /fail-closed/,
    );
    await expect(
      resolveLegacyApiKeyConfig({
        authKind: "gemini-api-key",
        getEnv: undefined as never,
        loadApiKey: async () => null,
      }),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      resolveLegacyModelFlags(null as never, "gemini-api-key"),
    ).rejects.toThrow(/fail-closed/);
  });
});
