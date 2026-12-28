/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { HybridTokenStorage } from '../mcp/token-storage/hybrid-token-storage.js';
import type { OAuthCredentials } from '../mcp/token-storage/types.js';
import { debugLogger } from '../utils/debugLogger.js';
import { createCache } from '../utils/cache.js';

/**
 * Keychain storage for the operator-entered API key.
 *
 * Product-neutral by contract: the service/entry names carry no legacy
 * product reference, and this module only stores and returns the key —
 * it never decides who may consume it. That decision lives in the
 * Império auth contract (`providers/imperio/imperioAuth.ts`): the
 * Império local provider reads no credential and never touches this
 * keychain, and the stored key is only ever consumed through the
 * isolated legacy adapter path. Public names (`loadApiKey` /
 * `saveApiKey` / `clearApiKey`) are unchanged, so existing callers keep
 * working without aliases.
 */
const KEYCHAIN_SERVICE_NAME = 'imperio-pro-api-key';
const DEFAULT_API_KEY_ENTRY = 'default-api-key';

const storage = new HybridTokenStorage(KEYCHAIN_SERVICE_NAME);

// Cache to store the results of loadApiKey to avoid redundant keychain access.
const apiKeyCache = createCache<string, Promise<string | null>>({
  storage: 'map',
  defaultTtl: 30000, // 30 seconds
});

/**
 * Bumped on every save/clear. A load that started before a save/clear
 * must not hand the pre-change key to its caller after the change has
 * completed (e.g. clear resolves, then the in-flight load returns the
 * cleared key); it re-reads instead.
 */
let credentialEpoch = 0;

function invalidateApiKeyCache(): void {
  credentialEpoch += 1;
  apiKeyCache.delete(DEFAULT_API_KEY_ENTRY);
}

/**
 * Resets the API key cache. Used exclusively for test isolation.
 * @internal
 */
export function resetApiKeyCacheForTesting() {
  credentialEpoch += 1;
  apiKeyCache.clear();
}

const MAX_EPOCH_REREADS = 5;

async function fetchApiKey(
  epochAtStart: number,
  rereads = 0,
): Promise<string | null> {
  try {
    const credentials = await storage.getCredentials(DEFAULT_API_KEY_ENTRY);
    if (epochAtStart !== credentialEpoch) {
      // Saved/cleared while this read was in flight: whatever it
      // fetched is stale by definition. Re-read the current state
      // directly (the cache entry is this very promise, so going
      // through loadApiKey() would deadlock on itself). Bounded: a
      // backend (or caller) bumping the epoch on every read made
      // this recurse forever instead of failing closed to no key.
      if (rereads >= MAX_EPOCH_REREADS) {
        apiKeyCache.delete(DEFAULT_API_KEY_ENTRY);
        debugLogger.error(
          'API key kept changing while loading; refusing to return ' +
            'a stale key (fail-closed).',
        );
        return null;
      }
      return await fetchApiKey(credentialEpoch, rereads + 1);
    }

    const accessToken = credentials?.token?.accessToken;
    if (
      !credentials ||
      typeof accessToken !== 'string' ||
      !accessToken.trim()
    ) {
      return null;
    }
    // Type confusion: only a credential stored as an API key for
    // this entry may be consumed as one. An OAuth/other token that
    // somehow lands under this entry is not an API key.
    if (
      credentials.serverName !== DEFAULT_API_KEY_ENTRY ||
      (credentials.token?.tokenType !== undefined &&
        credentials.token.tokenType !== 'ApiKey')
    ) {
      debugLogger.error(
        'Stored credential is not an API key for this entry; ' +
          'refusing to consume it (fail-closed).',
      );
      return null;
    }
    const trimmed = accessToken.trim();
    // eslint-disable-next-line no-control-regex -- intentional control-character matching
    if (/[\s\0-\x1f\x7f]/.test(trimmed)) {
      // saveApiKey refuses embedded whitespace/control characters; a
      // stored key that has them was not written by us and must not
      // be consumed either (bad paste / header injection downstream).
      // `\s` alone missed NUL/DEL, which only failed inside the
      // downstream header construction.
      debugLogger.error(
        'Stored API key contains whitespace or control characters; ' +
          'refusing to consume it ' +
          '(fail-closed).',
      );
      return null;
    }
    return trimmed;
  } catch (error: unknown) {
    if (epochAtStart !== credentialEpoch) {
      // Saved/cleared while this read was in flight and then it
      // failed: returning null here handed the caller a stale
      // "no key" after the save had already completed. Re-read the
      // current state, exactly as the success path above does,
      // with the same bound.
      if (rereads >= MAX_EPOCH_REREADS) {
        apiKeyCache.delete(DEFAULT_API_KEY_ENTRY);
        debugLogger.error(
          'API key kept changing while loading; refusing to return ' +
            'a stale key (fail-closed).',
        );
        return null;
      }
      return fetchApiKey(credentialEpoch, rereads + 1);
    }
    // Log other errors but don't crash, just return null so user can re-enter key.
    // Do not cache the failure: a transient keychain error must not
    // pin "no key" for the whole TTL after the keychain recovers.
    // Only evict if no save/clear superseded this load meanwhile —
    // evicting then would drop the newer entry, not this one.
    if (epochAtStart === credentialEpoch) {
      apiKeyCache.delete(DEFAULT_API_KEY_ENTRY);
    }
    debugLogger.error('Failed to load API key from storage:', error);
    return null;
  }
}

/**
 * Load cached API key
 */
export async function loadApiKey(): Promise<string | null> {
  const epochAtStart = credentialEpoch;
  return apiKeyCache.getOrCreate(DEFAULT_API_KEY_ENTRY, () =>
    fetchApiKey(epochAtStart),
  );
}

/**
 * Delete the stored key and prove it is gone. Delete failures were
 * previously swallowed, so clear/save-empty reported success while
 * the old key remained in storage and the next load returned it.
 * The proof now runs on every path, not only when delete throws: a
 * backend whose delete resolves without removing the entry is the
 * same fail-open. Some backends throw when deleting a non-existent
 * entry, so a delete failure is only fatal if a credential is still
 * readable afterwards (or that cannot be verified).
 */
async function deleteStoredApiKey(): Promise<void> {
  invalidateApiKeyCache();
  let deleteError: unknown;
  let deleteFailed = false;
  try {
    await storage.deleteCredentials(DEFAULT_API_KEY_ENTRY);
  } catch (error: unknown) {
    deleteFailed = true;
    deleteError = error;
  }
  try {
    let remaining: unknown;
    try {
      remaining = await storage.getCredentials(DEFAULT_API_KEY_ENTRY);
    } catch (verifyError: unknown) {
      // Cannot prove the key is gone: report the original delete
      // failure if there was one, otherwise the verification failure.
      throw deleteFailed ? deleteError : verifyError;
    }
    const remainingToken =
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      (remaining as { token?: { accessToken?: unknown } } | null)?.token
        ?.accessToken;
    if (
      // A remaining record whose token is present but malformed
      // (non-string) is still a stored credential we cannot prove
      // gone; only an absent/blank token proves the clear.
      (remaining !== null &&
        remaining !== undefined &&
        typeof remaining !== 'object') ||
      (remainingToken !== undefined &&
        !(typeof remainingToken === 'string' && !remainingToken.trim()))
    ) {
      throw deleteFailed
        ? deleteError
        : new Error(
            'API key is still stored after delete; refusing to report ' +
              'a successful clear (fail-closed).',
          );
    }
    if (deleteFailed) {
      debugLogger.warn(
        'Delete reported an error but no API key remains stored:',
        deleteError,
      );
    }
  } finally {
    invalidateApiKeyCache();
  }
}

/**
 * Mutations are serialized in caller order. Without this, a save
 * whose storage write resolves after a later clear's delete+verify
 * resurrects the cleared key while both calls report success — the
 * epoch guard only protects loads, not mutation ordering.
 */
let mutationQueue: Promise<void> = Promise.resolve();

function enqueueMutation<T>(operation: () => Promise<T>): Promise<T> {
  const result = mutationQueue.catch(() => undefined).then(operation);
  mutationQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

/**
 * Save API key
 */
export async function saveApiKey(
  apiKey: string | null | undefined,
): Promise<void> {
  if (apiKey !== null && apiKey !== undefined && typeof apiKey !== 'string') {
    // Runtime callers bypassing the type must not crash on `.trim()`
    // or, worse, be coerced into a stored credential.
    throw new Error('Refusing to store a non-string API key (fail-closed).');
  }
  // eslint-disable-next-line no-control-regex -- intentional control-character matching
  if (apiKey && apiKey.trim() !== '' && /[\s\0-\x1f\x7f]/.test(apiKey.trim())) {
    // Embedded whitespace/control characters mean a bad paste (or a
    // header-injection attempt downstream); never store it verbatim.
    // Refused before enqueueing so it cannot block or invalidate
    // behind a legitimate mutation.
    throw new Error(
      'Refusing to store an API key containing whitespace or ' +
        'control characters (fail-closed).',
    );
  }
  return enqueueMutation(() => saveApiKeySerialized(apiKey));
}

async function saveApiKeySerialized(
  apiKey: string | null | undefined,
): Promise<void> {
  invalidateApiKeyCache();
  if (!apiKey || apiKey.trim() === '') {
    await deleteStoredApiKey();
    return;
  }
  const trimmedApiKey = apiKey.trim();

  // Wrap API key in OAuthCredentials format as required by HybridTokenStorage
  const credentials: OAuthCredentials = {
    serverName: DEFAULT_API_KEY_ENTRY,
    token: {
      accessToken: trimmedApiKey,
      tokenType: 'ApiKey',
    },
    updatedAt: Date.now(),
  };

  await storage.setCredentials(credentials);
  invalidateApiKeyCache();
  // Prove the write landed, symmetric to the delete proof: a
  // backend whose set resolves without storing (or storing
  // something else) previously reported a successful save while
  // the next load returned null or the old key.
  let stored: OAuthCredentials | null;
  try {
    stored = await storage.getCredentials(DEFAULT_API_KEY_ENTRY);
  } catch (verifyError: unknown) {
    // The write may have landed even though verification failed:
    // remove whatever is stored so a failed save does not leave a
    // live key the caller believes was never saved.
    await deleteStoredApiKey().catch((deleteError: unknown) => {
      debugLogger.error(
        'Failed to remove API key after unverifiable save:',
        deleteError,
      );
    });
    invalidateApiKeyCache();
    throw verifyError;
  }
  const storedToken = stored?.token?.accessToken;
  if (
    stored?.serverName !== DEFAULT_API_KEY_ENTRY ||
    stored?.token?.tokenType !== 'ApiKey' ||
    typeof storedToken !== 'string' ||
    storedToken.trim() !== trimmedApiKey
  ) {
    // Same rule: a mismatched stored key must not stay loadable
    // behind a save that reported failure.
    await deleteStoredApiKey().catch((deleteError: unknown) => {
      debugLogger.error(
        'Failed to remove API key after mismatched save:',
        deleteError,
      );
    });
    invalidateApiKeyCache();
    throw new Error(
      'API key was not stored as written; refusing to report a ' +
        'successful save (fail-closed).',
    );
  }
  invalidateApiKeyCache();
}

/**
 * Clear cached API key. Rejects if the key may still be stored:
 * reporting a successful clear while the credential survives is
 * fail-open.
 */
export async function clearApiKey(): Promise<void> {
  return enqueueMutation(() => deleteStoredApiKey());
}
