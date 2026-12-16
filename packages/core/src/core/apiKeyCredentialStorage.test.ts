/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  loadApiKey,
  saveApiKey,
  clearApiKey,
  resetApiKeyCacheForTesting,
} from "./apiKeyCredentialStorage.js";

const getCredentialsMock = vi.hoisted(() => vi.fn());
const setCredentialsMock = vi.hoisted(() => vi.fn());
const deleteCredentialsMock = vi.hoisted(() => vi.fn());
const storageServiceNames = vi.hoisted(() => [] as string[]);

vi.mock("../mcp/token-storage/hybrid-token-storage.js", () => ({
  HybridTokenStorage: vi.fn().mockImplementation((serviceName: string) => {
    storageServiceNames.push(serviceName);
    return {
      getCredentials: getCredentialsMock,
      setCredentials: setCredentialsMock,
      deleteCredentials: deleteCredentialsMock,
    };
  }),
}));

// `utils/debugLogger` and `utils/cache` are not migrated into this tree
// yet; mock them at the module boundary (same pattern as
// localLiteRtLmClient.test.ts). The cache double keeps only the
// getOrCreate/delete/clear semantics this module relies on; TTL expiry
// is utils/cache's own contract, covered when that module migrates.
vi.mock("../utils/debugLogger.js", () => ({
  debugLogger: { error: vi.fn(), log: vi.fn(), warn: vi.fn() },
}));

vi.mock("../utils/cache.js", () => ({
  createCache: () => {
    const entries = new Map<string, unknown>();
    return {
      getOrCreate: (key: string, factory: () => unknown) => {
        if (!entries.has(key)) {
          entries.set(key, factory());
        }
        return entries.get(key);
      },
      delete: (key: string) => entries.delete(key),
      clear: () => entries.clear(),
    };
  },
}));

describe("ApiKeyCredentialStorage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetApiKeyCacheForTesting();
  });

  it("uses the Império keychain service name, with no Gemini/Google product reference", () => {
    expect(storageServiceNames).toEqual(["imperio-pro-api-key"]);
  });

  it("should load an API key and cache it", async () => {
    getCredentialsMock.mockResolvedValue({
      serverName: "default-api-key",
      token: {
        accessToken: "test-key",
        tokenType: "ApiKey",
      },
      updatedAt: Date.now(),
    });

    const apiKey1 = await loadApiKey();
    expect(apiKey1).toBe("test-key");
    expect(getCredentialsMock).toHaveBeenCalledTimes(1);

    const apiKey2 = await loadApiKey();
    expect(apiKey2).toBe("test-key");
    expect(getCredentialsMock).toHaveBeenCalledTimes(1); // Should be cached
  });

  it("should return null if no API key is stored and cache it", async () => {
    getCredentialsMock.mockResolvedValue(null);
    const apiKey1 = await loadApiKey();
    expect(apiKey1).toBeNull();
    expect(getCredentialsMock).toHaveBeenCalledTimes(1);

    const apiKey2 = await loadApiKey();
    expect(apiKey2).toBeNull();
    expect(getCredentialsMock).toHaveBeenCalledTimes(1); // Should be cached
  });

  it("should return null when stored credentials carry no access token", async () => {
    getCredentialsMock.mockResolvedValue({
      serverName: "default-api-key",
      token: { tokenType: "ApiKey" },
      updatedAt: Date.now(),
    });
    await expect(loadApiKey()).resolves.toBeNull();
  });

  it("should fail closed to null when loading from storage throws", async () => {
    getCredentialsMock.mockRejectedValue(new Error("keychain unavailable"));
    await expect(loadApiKey()).resolves.toBeNull();
  });

  it("should save an API key and clear cache", async () => {
    getCredentialsMock.mockResolvedValue({
      serverName: "default-api-key",
      token: {
        accessToken: "old-key",
        tokenType: "ApiKey",
      },
      updatedAt: Date.now(),
    });

    await loadApiKey();
    expect(getCredentialsMock).toHaveBeenCalledTimes(1);

    await saveApiKey("new-key");
    expect(setCredentialsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        serverName: "default-api-key",
        token: expect.objectContaining({
          accessToken: "new-key",
          tokenType: "ApiKey",
        }),
      }),
    );

    getCredentialsMock.mockResolvedValue({
      serverName: "default-api-key",
      token: {
        accessToken: "new-key",
        tokenType: "ApiKey",
      },
      updatedAt: Date.now(),
    });

    await loadApiKey();
    expect(getCredentialsMock).toHaveBeenCalledTimes(2); // Should have fetched again
  });

  it("should propagate a storage failure when saving a real key", async () => {
    setCredentialsMock.mockRejectedValueOnce(new Error("keychain locked"));
    await expect(saveApiKey("new-key")).rejects.toThrow("keychain locked");
  });

  it("should clear an API key and clear cache", async () => {
    getCredentialsMock.mockResolvedValue({
      serverName: "default-api-key",
      token: {
        accessToken: "old-key",
        tokenType: "ApiKey",
      },
      updatedAt: Date.now(),
    });

    await loadApiKey();
    expect(getCredentialsMock).toHaveBeenCalledTimes(1);

    await clearApiKey();
    expect(deleteCredentialsMock).toHaveBeenCalledWith("default-api-key");

    getCredentialsMock.mockResolvedValue(null);
    await loadApiKey();
    expect(getCredentialsMock).toHaveBeenCalledTimes(2); // Should have fetched again
  });

  it("should clear an API key and cache when saving empty key", async () => {
    await saveApiKey("");
    expect(deleteCredentialsMock).toHaveBeenCalledWith("default-api-key");
    expect(setCredentialsMock).not.toHaveBeenCalled();
  });

  it("should clear an API key and cache when saving a whitespace-only key", async () => {
    await saveApiKey("   ");
    expect(deleteCredentialsMock).toHaveBeenCalledWith("default-api-key");
    expect(setCredentialsMock).not.toHaveBeenCalled();
  });

  it("should clear an API key and cache when saving null key", async () => {
    await saveApiKey(null);
    expect(deleteCredentialsMock).toHaveBeenCalledWith("default-api-key");
    expect(setCredentialsMock).not.toHaveBeenCalled();
  });

  it("resolves a failed delete only when the key is verifiably gone", async () => {
    deleteCredentialsMock.mockRejectedValueOnce(new Error("Failed to delete"));
    getCredentialsMock.mockResolvedValueOnce(null);
    await expect(saveApiKey("")).resolves.not.toThrow();
    expect(deleteCredentialsMock).toHaveBeenCalledWith("default-api-key");
  });

  it("rejects clearApiKey when the key remains stored after a failed delete", async () => {
    // Regression: clear used to report success while the old key
    // stayed in storage and the next load returned it.
    deleteCredentialsMock.mockRejectedValueOnce(new Error("Failed to delete"));
    getCredentialsMock.mockResolvedValueOnce({
      serverName: "default-api-key",
      token: { accessToken: "still-here", tokenType: "ApiKey" },
      updatedAt: Date.now(),
    });
    await expect(clearApiKey()).rejects.toThrow("Failed to delete");
  });

  it("trims a saved key and refuses keys with embedded whitespace", async () => {
    await saveApiKey("  new-key  ");
    expect(setCredentialsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        token: expect.objectContaining({ accessToken: "new-key" }),
      }),
    );
    await expect(saveApiKey("two words")).rejects.toThrow(/fail-closed/);
    await expect(saveApiKey("key\nInjected: x")).rejects.toThrow(/fail-closed/);
  });

  it("refuses a stored non-ApiKey token and does not cache load failures", async () => {
    getCredentialsMock.mockResolvedValueOnce({
      serverName: "default-api-key",
      token: { accessToken: "oauth-token", tokenType: "Bearer" },
      updatedAt: Date.now(),
    });
    await expect(loadApiKey()).resolves.toBeNull();

    resetApiKeyCacheForTesting();
    getCredentialsMock.mockRejectedValueOnce(new Error("keychain locked"));
    await expect(loadApiKey()).resolves.toBeNull();
    getCredentialsMock.mockResolvedValueOnce({
      serverName: "default-api-key",
      token: { accessToken: "recovered-key", tokenType: "ApiKey" },
      updatedAt: Date.now(),
    });
    // Transient failure must not pin "no key" for the cache TTL.
    await expect(loadApiKey()).resolves.toBe("recovered-key");
  });
});
