/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { HybridTokenStorage } from "../mcp/token-storage/hybrid-token-storage.js";
import type { OAuthCredentials } from "../mcp/token-storage/types.js";
import { debugLogger } from "../utils/debugLogger.js";
import { createCache } from "../utils/cache.js";

/**
 * Keychain storage for the operator-entered API key.
 *
 * Product-neutral by contract: the service/entry names carry no
 * Gemini/Google product reference, and this module only stores and
 * returns the key — it never decides who may consume it. That decision
 * lives in the Império auth contract (`providers/imperio/imperioAuth.ts`):
 * the Império local provider reads no credential and never touches this
 * keychain, and the stored key is only ever consumed through the
 * isolated legacy adapter path. Public names (`loadApiKey` /
 * `saveApiKey` / `clearApiKey`) are unchanged, so existing callers keep
 * working without aliases.
 */
const KEYCHAIN_SERVICE_NAME = "imperio-pro-api-key";
const DEFAULT_API_KEY_ENTRY = "default-api-key";

const storage = new HybridTokenStorage(KEYCHAIN_SERVICE_NAME);

// Cache to store the results of loadApiKey to avoid redundant keychain access.
const apiKeyCache = createCache<string, Promise<string | null>>({
  storage: "map",
  defaultTtl: 30000, // 30 seconds
});

/**
 * Resets the API key cache. Used exclusively for test isolation.
 * @internal
 */
export function resetApiKeyCacheForTesting() {
  apiKeyCache.clear();
}

/**
 * Load cached API key
 */
export async function loadApiKey(): Promise<string | null> {
  return apiKeyCache.getOrCreate(DEFAULT_API_KEY_ENTRY, async () => {
    try {
      const credentials = await storage.getCredentials(DEFAULT_API_KEY_ENTRY);

      const accessToken = credentials?.token?.accessToken;
      if (typeof accessToken !== "string" || !accessToken.trim()) {
        return null;
      }
      // Type confusion: only a credential stored as an API key for
      // this entry may be consumed as one. An OAuth/other token that
      // somehow lands under this entry is not an API key.
      if (
        credentials.serverName !== DEFAULT_API_KEY_ENTRY ||
        (credentials.token.tokenType !== undefined &&
          credentials.token.tokenType !== "ApiKey")
      ) {
        debugLogger.error(
          "Stored credential is not an API key for this entry; " +
            "refusing to consume it (fail-closed).",
        );
        return null;
      }
      return accessToken.trim();
    } catch (error: unknown) {
      // Log other errors but don't crash, just return null so user can re-enter key.
      // Do not cache the failure: a transient keychain error must not
      // pin "no key" for the whole TTL after the keychain recovers.
      apiKeyCache.delete(DEFAULT_API_KEY_ENTRY);
      debugLogger.error("Failed to load API key from storage:", error);
      return null;
    }
  });
}

/**
 * Delete the stored key and prove it is gone. Delete failures were
 * previously swallowed, so clear/save-empty reported success while
 * the old key remained in storage and the next load returned it.
 * Some backends throw when deleting a non-existent entry, so a
 * delete failure is only fatal if a credential is still readable
 * afterwards (or that cannot be verified).
 */
async function deleteStoredApiKey(): Promise<void> {
  apiKeyCache.delete(DEFAULT_API_KEY_ENTRY);
  try {
    await storage.deleteCredentials(DEFAULT_API_KEY_ENTRY);
  } catch (error: unknown) {
    let remaining: unknown;
    try {
      remaining = await storage.getCredentials(DEFAULT_API_KEY_ENTRY);
    } catch {
      throw error;
    }
    const remainingToken = (
      remaining as { token?: { accessToken?: unknown } } | null
    )?.token?.accessToken;
    if (typeof remainingToken === "string" && remainingToken.trim()) {
      throw error;
    }
    debugLogger.warn(
      "Delete reported an error but no API key remains stored:",
      error,
    );
  } finally {
    apiKeyCache.delete(DEFAULT_API_KEY_ENTRY);
  }
}

/**
 * Save API key
 */
export async function saveApiKey(
  apiKey: string | null | undefined,
): Promise<void> {
  apiKeyCache.delete(DEFAULT_API_KEY_ENTRY);
  if (!apiKey || apiKey.trim() === "") {
    await deleteStoredApiKey();
    return;
  }
  const trimmedApiKey = apiKey.trim();
  if (/\s/.test(trimmedApiKey)) {
    // Embedded whitespace/control characters mean a bad paste (or a
    // header-injection attempt downstream); never store it verbatim.
    throw new Error(
      "Refusing to store an API key containing whitespace " + "(fail-closed).",
    );
  }

  // Wrap API key in OAuthCredentials format as required by HybridTokenStorage
  const credentials: OAuthCredentials = {
    serverName: DEFAULT_API_KEY_ENTRY,
    token: {
      accessToken: trimmedApiKey,
      tokenType: "ApiKey",
    },
    updatedAt: Date.now(),
  };

  await storage.setCredentials(credentials);
  apiKeyCache.delete(DEFAULT_API_KEY_ENTRY);
}

/**
 * Clear cached API key. Rejects if the key may still be stored:
 * reporting a successful clear while the credential survives is
 * fail-open.
 */
export async function clearApiKey(): Promise<void> {
  await deleteStoredApiKey();
}
