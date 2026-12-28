/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Own structural types for the legacy Google auth contract.
 *
 * Nothing in the Império core imports `google-auth-library` statically:
 * type-only consumers use these types, and the runtime library is loaded
 * on demand by {@link loadGoogleAuthLibrary} only when a legacy Google
 * auth feature is actually selected. The package therefore lives in
 * `optionalDependencies`; when it is absent the loader fails closed
 * instead of falling back to another provider.
 */

export interface LegacyGoogleCredentials {
  access_token?: string | null;
  refresh_token?: string | null;
  scope?: string;
  token_type?: string | null;
  id_token?: string | null;
  expiry_date?: number | null;
  [key: string]: unknown;
}

export interface LegacyGoogleJwtInput {
  type?: string;
  client_id?: string;
  client_secret?: string;
  refresh_token?: string;
  client_email?: string;
  private_key?: string;
  private_key_id?: string;
  project_id?: string;
  quota_project_id?: string;
  universe_domain?: string;
  [key: string]: unknown;
}

export interface LegacyGoogleAuthClient {
  credentials: LegacyGoogleCredentials;
  quotaProjectId?: string | null;
  getAccessToken(): Promise<{ token?: string | null }>;
  request<T>(options: {
    url: string;
    method?: string;
    data?: unknown;
    headers?: Record<string, string>;
  }): Promise<{ data: T }>;
}

export interface LegacyGoogleOAuth2Client extends LegacyGoogleAuthClient {
  setCredentials(credentials: LegacyGoogleCredentials): void;
  on(
    event: 'tokens',
    listener: (tokens: LegacyGoogleCredentials) => void | Promise<void>,
  ): unknown;
  generateCodeVerifierAsync(): Promise<{
    codeVerifier: string;
    codeChallenge: string;
  }>;
  generateAuthUrl(options: Record<string, unknown>): string;
  getToken(options: {
    code: string;
    codeVerifier?: string;
    redirect_uri?: string;
  }): Promise<{ tokens: LegacyGoogleCredentials }>;
  getTokenInfo(accessToken: string): Promise<unknown>;
}

export interface LegacyGoogleIdTokenClient {
  idTokenProvider: {
    fetchIdToken(audience: string): Promise<string>;
  };
}

export interface LegacyGoogleAuth {
  getClient(): Promise<LegacyGoogleAuthClient>;
  getIdTokenClient(audience: string): Promise<LegacyGoogleIdTokenClient>;
  fromJSON(json: Record<string, unknown>): LegacyGoogleAuthClient;
}

export interface LegacyGoogleAuthLibrary {
  GoogleAuth: new (options?: {
    scopes?: string | string[];
    credentials?: LegacyGoogleJwtInput;
  }) => LegacyGoogleAuth;
  OAuth2Client: new (options: {
    clientId?: string;
    clientSecret?: string;
    transporterOptions?: { proxy?: string };
  }) => LegacyGoogleOAuth2Client;
  Compute: new (options?: Record<string, unknown>) => LegacyGoogleAuthClient;
}

let libraryPromise: Promise<LegacyGoogleAuthLibrary> | undefined;

/**
 * Loads `google-auth-library` dynamically, fail-closed: a missing or
 * broken optional dependency rejects with a clear error and never
 * silently degrades to another auth path.
 */
export function loadGoogleAuthLibrary(): Promise<LegacyGoogleAuthLibrary> {
  if (!libraryPromise) {
    libraryPromise = import('google-auth-library')
      .then((mod) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
        const library = mod as unknown as Partial<LegacyGoogleAuthLibrary>;
        if (
          typeof library.GoogleAuth !== 'function' ||
          typeof library.OAuth2Client !== 'function' ||
          typeof library.Compute !== 'function'
        ) {
          throw new Error(
            'google-auth-library did not expose the expected constructors.',
          );
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
        return library as LegacyGoogleAuthLibrary;
      })
      .catch((error: unknown) => {
        // Allow a later retry once the optional dependency is installed.
        libraryPromise = undefined;
        throw new Error(
          'Legacy Google auth requires the optional "google-auth-library" ' +
            'package, which could not be loaded. Install it or select a ' +
            'non-Google auth provider.',
          { cause: error },
        );
      });
  }
  return libraryPromise;
}
