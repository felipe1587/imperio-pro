/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it, vi } from 'vitest';
import {
  A2A_AUTH_TOKEN_ENV,
  getConfiguredAuthToken,
  isAuthorizedRequest,
  requireAuth,
} from './auth.js';

const TOKEN = 'test-auth-token-0123456789';

function reqWithAuth(authorization?: string) {
  return {
    headers: authorization ? { authorization } : {},
  };
}

describe('getConfiguredAuthToken', () => {
  it('returns the configured token', () => {
    expect(getConfiguredAuthToken({ [A2A_AUTH_TOKEN_ENV]: TOKEN })).toBe(TOKEN);
  });

  it('fails closed when the token is not set', () => {
    expect(() => getConfiguredAuthToken({})).toThrow(A2A_AUTH_TOKEN_ENV);
    expect(() =>
      getConfiguredAuthToken({ [A2A_AUTH_TOKEN_ENV]: '   ' }),
    ).toThrow(A2A_AUTH_TOKEN_ENV);
  });

  it('rejects tokens that are too short', () => {
    expect(() =>
      getConfiguredAuthToken({ [A2A_AUTH_TOKEN_ENV]: 'short' }),
    ).toThrow(/at least 16 characters/);
  });
});

describe('isAuthorizedRequest', () => {
  it('accepts the configured bearer token', () => {
    expect(isAuthorizedRequest(reqWithAuth(`Bearer ${TOKEN}`), TOKEN)).toBe(
      true,
    );
  });

  it('rejects requests without an Authorization header', () => {
    expect(isAuthorizedRequest(reqWithAuth(), TOKEN)).toBe(false);
  });

  it('rejects a wrong token', () => {
    expect(
      isAuthorizedRequest(reqWithAuth('Bearer wrong-token-0123456789'), TOKEN),
    ).toBe(false);
  });

  it('rejects the old hardcoded example credentials', () => {
    expect(isAuthorizedRequest(reqWithAuth('Bearer valid-token'), TOKEN)).toBe(
      false,
    );
    const basic = Buffer.from('admin:password').toString('base64');
    expect(isAuthorizedRequest(reqWithAuth(`Basic ${basic}`), TOKEN)).toBe(
      false,
    );
  });

  it('rejects malformed Authorization headers', () => {
    expect(isAuthorizedRequest(reqWithAuth(TOKEN), TOKEN)).toBe(false);
    expect(isAuthorizedRequest(reqWithAuth('Bearer'), TOKEN)).toBe(false);
    expect(
      isAuthorizedRequest(reqWithAuth(`Bearer ${TOKEN} extra`), TOKEN),
    ).toBe(false);
  });
});

describe('requireAuth', () => {
  it('calls next() for an authorized request', () => {
    const next = vi.fn();
    const res = { setHeader: vi.fn(), status: vi.fn(), json: vi.fn() };
    requireAuth(TOKEN)(
      reqWithAuth(`Bearer ${TOKEN}`) as never,
      res as never,
      next,
    );
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('responds 401 for an unauthenticated request', () => {
    const next = vi.fn();
    const res = {
      setHeader: vi.fn(),
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    requireAuth(TOKEN)(reqWithAuth() as never, res as never, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.setHeader).toHaveBeenCalledWith(
      'WWW-Authenticate',
      'Bearer realm="imperio-pro-a2a"',
    );
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Unauthorized' });
  });
});
