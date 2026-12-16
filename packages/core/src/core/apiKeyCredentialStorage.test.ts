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

const storedKey = (accessToken: string) => ({
  serverName: "default-api-key",
  token: { accessToken, tokenType: "ApiKey" },
  updatedAt: Date.now(),
});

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

  it("uses the Império keychain service name, with no legacy product reference", () => {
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

    // Save proves the write by reading it back.
    getCredentialsMock.mockResolvedValueOnce(storedKey("new-key"));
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
    // load + save verification + load again
    expect(getCredentialsMock).toHaveBeenCalledTimes(3);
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

    // The delete is proven by re-reading: the verification read sees
    // the entry gone, exactly as a real backend would after delete.
    getCredentialsMock.mockResolvedValueOnce(null);
    await clearApiKey();
    expect(deleteCredentialsMock).toHaveBeenCalledWith("default-api-key");

    getCredentialsMock.mockResolvedValue(null);
    await loadApiKey();
    // load + delete verification + load again
    expect(getCredentialsMock).toHaveBeenCalledTimes(3);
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
    getCredentialsMock.mockResolvedValueOnce(storedKey("new-key"));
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

  it("rejects clearApiKey when delete resolves but the key remains", async () => {
    // Regression: the proof only ran when delete threw, so a backend
    // whose delete resolves without removing the entry reported a
    // successful clear while the credential survived.
    deleteCredentialsMock.mockResolvedValueOnce(undefined);
    getCredentialsMock.mockResolvedValueOnce({
      serverName: "default-api-key",
      token: { accessToken: "still-here", tokenType: "ApiKey" },
      updatedAt: Date.now(),
    });
    await expect(clearApiKey()).rejects.toThrow(/fail-closed/);
  });

  it("refuses a stored key with embedded whitespace and a non-string save", async () => {
    getCredentialsMock.mockResolvedValueOnce({
      serverName: "default-api-key",
      token: { accessToken: "two words", tokenType: "ApiKey" },
      updatedAt: Date.now(),
    });
    await expect(loadApiKey()).resolves.toBeNull();

    await expect(saveApiKey(42 as unknown as string)).rejects.toThrow(
      /fail-closed/,
    );
    expect(setCredentialsMock).not.toHaveBeenCalled();
    expect(deleteCredentialsMock).not.toHaveBeenCalled();
  });

  it("an in-flight load does not return the key after clear completes", async () => {
    let resolveFirstRead!: (value: unknown) => void;
    getCredentialsMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirstRead = resolve;
        }),
    );
    const pendingLoad = loadApiKey();

    // Clear runs to completion while the first read is in flight;
    // its verification read sees the entry gone.
    getCredentialsMock.mockResolvedValueOnce(null);
    await clearApiKey();

    // The stale read finally resolves with the pre-clear key: the
    // load must re-read (entry gone) instead of handing it out.
    getCredentialsMock.mockResolvedValueOnce(null);
    resolveFirstRead({
      serverName: "default-api-key",
      token: { accessToken: "cleared-key", tokenType: "ApiKey" },
      updatedAt: Date.now(),
    });
    await expect(pendingLoad).resolves.toBeNull();
  });
});

describe("ApiKeyCredentialStorage mutation ordering (frente C)", () => {
  it("a clear issued after a save cannot be undone by the save resolving late", async () => {
    const events: string[] = [];
    let resolveSet!: () => void;
    setCredentialsMock.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          events.push("set-start");
          resolveSet = () => {
            events.push("set-end");
            resolve();
          };
        }),
    );
    deleteCredentialsMock.mockImplementationOnce(async () => {
      events.push("delete");
    });
    // Save verification read, then clear verification read.
    getCredentialsMock.mockResolvedValueOnce(storedKey("new-key"));
    getCredentialsMock.mockResolvedValueOnce(null);

    const saving = saveApiKey("new-key");
    const clearing = clearApiKey();
    // Let the save reach storage, then finish it: the clear must run
    // strictly after, never interleaved before the write lands.
    await vi.waitFor(() => expect(events).toEqual(["set-start"]));
    resolveSet();
    await saving;
    await clearing;
    expect(events).toEqual(["set-start", "set-end", "delete"]);
  });

  it("a failed mutation does not wedge later mutations", async () => {
    deleteCredentialsMock.mockRejectedValueOnce(new Error("delete failed"));
    getCredentialsMock.mockResolvedValueOnce({
      serverName: "default-api-key",
      token: { accessToken: "still-here", tokenType: "ApiKey" },
      updatedAt: Date.now(),
    });
    await expect(clearApiKey()).rejects.toThrow("delete failed");
    setCredentialsMock.mockResolvedValueOnce(undefined);
    getCredentialsMock.mockResolvedValueOnce(storedKey("next-key"));
    await expect(saveApiKey("next-key")).resolves.not.toThrow();
    expect(setCredentialsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        token: expect.objectContaining({ accessToken: "next-key" }),
      }),
    );
  });
});

describe("ApiKeyCredentialStorage save proof (frente B)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetApiKeyCacheForTesting();
  });

  it("rejects a save whose readback is missing or different", async () => {
    getCredentialsMock.mockResolvedValueOnce(null);
    await expect(saveApiKey("new-key")).rejects.toThrow(/fail-closed/);

    getCredentialsMock.mockResolvedValueOnce(storedKey("old-key"));
    await expect(saveApiKey("new-key")).rejects.toThrow(/fail-closed/);

    getCredentialsMock.mockResolvedValueOnce({
      serverName: "default-api-key",
      token: { accessToken: "new-key", tokenType: "Bearer" },
      updatedAt: Date.now(),
    });
    await expect(saveApiKey("new-key")).rejects.toThrow(/fail-closed/);
  });

  it("rejects a save that cannot be verified", async () => {
    getCredentialsMock.mockRejectedValueOnce(new Error("keychain locked"));
    await expect(saveApiKey("new-key")).rejects.toThrow("keychain locked");
  });
});

describe("ApiKeyCredentialStorage regressions (coração/legado)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetApiKeyCacheForTesting();
  });

  it("a load that fails after a save completes re-reads instead of returning stale null", async () => {
    let rejectLoad: (error: Error) => void = () => undefined;
    getCredentialsMock.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectLoad = reject;
        }),
    );
    const loadPromise = loadApiKey();
    getCredentialsMock.mockResolvedValue(storedKey("new-key"));
    setCredentialsMock.mockResolvedValue(undefined);
    await saveApiKey("new-key");
    rejectLoad(new Error("keychain unavailable"));
    await expect(loadPromise).resolves.toBe("new-key");
  });
});

describe("ApiKeyCredentialStorage regressions (frente B, ciclo atual)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetApiKeyCacheForTesting();
  });

  it("refuses to store or consume a key with control characters", async () => {
    // `\s` alone missed NUL/DEL: the key was stored and handed
    // downstream, failing only inside header construction.
    await expect(saveApiKey("bad\u0000key")).rejects.toThrow(/fail-closed/);
    expect(setCredentialsMock).not.toHaveBeenCalled();
    getCredentialsMock.mockResolvedValue(storedKey("bad\u007fkey"));
    await expect(loadApiKey()).resolves.toBeNull();
  });
});

describe("ApiKeyCredentialStorage regressions (frente B, novo ciclo)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetApiKeyCacheForTesting();
  });

  it("bounds epoch re-reads instead of recursing forever", async () => {
    // Every read bumps the epoch (save/clear racing the load, or a
    // backend doing so): the load must fail closed to null.
    getCredentialsMock.mockImplementation(async () => {
      resetApiKeyCacheForTesting();
      return storedKey("stale-key");
    });
    await expect(loadApiKey()).resolves.toBeNull();
    expect(getCredentialsMock.mock.calls.length).toBeLessThanOrEqual(6);
  });

  it("removes the stored key when save verification mismatches", async () => {
    getCredentialsMock
      .mockResolvedValueOnce(storedKey("someone-elses-key"))
      .mockResolvedValue(null);
    await expect(saveApiKey("new-key")).rejects.toThrow(/fail-closed/);
    expect(deleteCredentialsMock).toHaveBeenCalledWith("default-api-key");
    await expect(loadApiKey()).resolves.toBeNull();
  });

  it("clear refuses when a malformed credential record remains", async () => {
    getCredentialsMock.mockResolvedValue({
      serverName: "default-api-key",
      token: { accessToken: 42, tokenType: "ApiKey" },
      updatedAt: Date.now(),
    });
    await expect(clearApiKey()).rejects.toThrow(/fail-closed/);
  });
});
