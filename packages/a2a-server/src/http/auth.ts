/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { createHash, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/**
 * Environment variable holding the bearer token clients must present to use
 * this server. It is read from the server process environment only (never
 * from a workspace `.env` file), so a checked-out repository cannot define
 * the credential that protects the agent running against it.
 */
export const A2A_AUTH_TOKEN_ENV = 'CODER_AGENT_AUTH_TOKEN';

const MIN_TOKEN_LENGTH = 16;

/**
 * Returns the configured auth token, failing closed when it is missing or
 * too short. There is deliberately no default or example token: this server
 * can create tasks and execute agent commands, so it must not start in a
 * state where anyone who can reach the port is trusted.
 */
export function getConfiguredAuthToken(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const token = env[A2A_AUTH_TOKEN_ENV]?.trim();
  if (!token) {
    throw new Error(
      `${A2A_AUTH_TOKEN_ENV} must be set before starting the A2A server. ` +
        'Generate a token (for example `openssl rand -hex 32`), export it in ' +
        'the server environment, and send it as ' +
        '`Authorization: Bearer <token>` from clients.',
    );
  }
  if (token.length < MIN_TOKEN_LENGTH) {
    throw new Error(
      `${A2A_AUTH_TOKEN_ENV} must be at least ${MIN_TOKEN_LENGTH} characters long.`,
    );
  }
  return token;
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/**
 * Checks the `Authorization: Bearer <token>` header against the configured
 * token in constant time (via fixed-length digests, so neither the token
 * length nor a matching prefix leaks through timing).
 */
export function isAuthorizedRequest(
  req: Pick<Request, 'headers'>,
  expectedToken: string,
): boolean {
  const auth = req.headers['authorization'];
  if (typeof auth !== 'string') {
    return false;
  }
  const match = /^Bearer[ \t]+(\S+)$/i.exec(auth.trim());
  if (!match) {
    return false;
  }
  return timingSafeEqual(digest(match[1]), digest(expectedToken));
}

/**
 * Express middleware rejecting unauthenticated requests with 401. Apply it
 * to every route except the public agent card.
 */
export function requireAuth(expectedToken: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (isAuthorizedRequest(req, expectedToken)) {
      next();
      return;
    }
    res.setHeader('WWW-Authenticate', 'Bearer realm="imperio-pro-a2a"');
    res.status(401).json({ error: 'Unauthorized' });
  };
}
