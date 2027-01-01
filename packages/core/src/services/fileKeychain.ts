/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import * as crypto from 'node:crypto';
import { lock } from 'proper-lockfile';
import type { Keychain } from './keychainTypes.js';
import { IMPERIO_PRO_DIR, homedir } from '../utils/paths.js';

export class FileKeychain implements Keychain {
  private static readonly mutationQueues = new Map<string, Promise<void>>();
  private readonly tokenFilePath: string;
  private readonly legacyTokenFilePaths: string[];
  private readonly encryptionKey: Buffer;

  constructor() {
    const configDir = path.join(homedir(), IMPERIO_PRO_DIR);
    this.tokenFilePath = path.join(configDir, 'gemini-credentials.json');
    this.legacyTokenFilePaths = [
      // Compatibility with installations that still have credentials only in ~/.gemini.
      path.join(homedir(), '.gemini', 'gemini-credentials.json'),
    ];
    this.encryptionKey = this.deriveEncryptionKey();
  }

  private deriveEncryptionKey(): Buffer {
    const salt = `${os.hostname()}-${os.userInfo().username}-imperio-pro`;
    return crypto.scryptSync('imperio-pro-oauth', salt, 32);
  }

  private encrypt(text: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(
      'aes-256-gcm',
      this.encryptionKey,
      iv,
      {
        authTagLength: 16,
      },
    );

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
  }

  private decrypt(encryptedData: string): string {
    const parts = encryptedData.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format');
    }

    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];

    if (iv.length !== 12 && iv.length !== 16) {
      throw new Error('Invalid IV length: Must be 12 or 16 bytes');
    }

    if (authTag.length !== 16) {
      throw new Error('Invalid authentication tag length: Must be 16 bytes');
    }

    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      this.encryptionKey,
      iv,
      { authTagLength: 16 },
    );
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  private async withMutationLock<T>(operation: () => Promise<T>): Promise<T> {
    const key = this.tokenFilePath;
    const previous = FileKeychain.mutationQueues.get(key) ?? Promise.resolve();
    let releaseQueue!: () => void;
    const queued = new Promise<void>((resolve) => {
      releaseQueue = resolve;
    });
    FileKeychain.mutationQueues.set(key, queued);
    await previous;

    let releaseFileLock: (() => Promise<void>) | undefined;
    let operationFailed = false;
    let result!: T;
    let pendingError: unknown;
    let hasPendingError = false;
    try {
      await this.ensureDirectoryExists();
      // proper-lockfile coordinates independent Node processes and refreshes
      // the lock while held. Its stale-lock handling permits recovery after a
      // process exits without running finally.
      releaseFileLock = await lock(path.dirname(this.tokenFilePath), {
        realpath: false,
        stale: 10_000,
        update: 5_000,
        retries: {
          retries: 10,
          minTimeout: 50,
          maxTimeout: 250,
          factor: 1.5,
          randomize: true,
        },
      });
      try {
        result = await operation();
      } catch (error: unknown) {
        operationFailed = true;
        pendingError = error;
        hasPendingError = true;
      }
    } catch (error: unknown) {
      operationFailed = true;
      pendingError = error;
      hasPendingError = true;
    }
    try {
      if (releaseFileLock) {
        try {
          await releaseFileLock();
        } catch (releaseError: unknown) {
          // Preserve the mutation error if both the operation and cleanup
          // fail. Report lock-release errors when the operation succeeded.
          if (!operationFailed) {
            pendingError = releaseError;
            hasPendingError = true;
          }
        }
      }
    } finally {
      // Always unblock this process even if lock cleanup itself fails.
      releaseQueue();
      if (FileKeychain.mutationQueues.get(key) === queued) {
        FileKeychain.mutationQueues.delete(key);
      }
    }
    if (hasPendingError) {
      throw pendingError;
    }
    return result;
  }

  private async ensureDirectoryExists(): Promise<void> {
    const dir = path.dirname(this.tokenFilePath);
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  }

  private async loadData(): Promise<Record<string, Record<string, string>>> {
    let data!: string;
    let sourcePath = this.tokenFilePath;
    try {
      data = await fs.readFile(this.tokenFilePath, 'utf-8');
    } catch (error: unknown) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      const err = error as NodeJS.ErrnoException;
      if (err.code !== 'ENOENT') {
        throw error;
      }

      // Read legacy credentials without forcing users to re-authenticate.
      // Any subsequent write uses the canonical credentials file.
      let foundLegacy = false;
      for (const legacyPath of this.legacyTokenFilePaths) {
        try {
          sourcePath = legacyPath;
          data = await fs.readFile(legacyPath, 'utf-8');
          foundLegacy = true;
          break;
        } catch (legacyError: unknown) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
          const legacyErr = legacyError as NodeJS.ErrnoException;
          if (legacyErr.code !== 'ENOENT') {
            throw legacyError;
          }
        }
      }
      if (!foundLegacy) {
        return {};
      }
    }

    try {
      const decrypted = this.decrypt(data);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      return JSON.parse(decrypted) as Record<string, Record<string, string>>;
    } catch {
      throw new Error(
        `Corrupted credentials file detected at: ${sourcePath}\n` +
          `Please delete or rename this file to resolve the issue.`,
      );
    }
  }

  private async saveData(
    data: Record<string, Record<string, string>>,
  ): Promise<void> {
    await this.ensureDirectoryExists();
    const json = JSON.stringify(data, null, 2);
    const encrypted = this.encrypt(json);

    // Write beside the canonical file, then rename it into place. A crash or
    // failed write must not leave the only credential file truncated.
    const tempPath = path.join(
      path.dirname(this.tokenFilePath),
      `.gemini-credentials.${crypto.randomUUID()}.tmp`,
    );
    let tempHandle: Awaited<ReturnType<typeof fs.open>> | undefined;
    let renamed = false;
    let writeFailed = false;
    let pendingError: unknown;
    let hasPendingError = false;
    try {
      tempHandle = await fs.open(tempPath, 'wx', 0o600);
      await tempHandle.writeFile(encrypted, 'utf-8');
      // Enforce private permissions before the temporary file becomes canonical.
      await tempHandle.chmod(0o600);
      await tempHandle.close();
      tempHandle = undefined;

      // Same-directory rename avoids exposing a partially written JSON payload.
      // Filesystem rename semantics provide atomic replacement on supported
      // platforms; if replacement fails, the old canonical file is preserved.
      await fs.rename(tempPath, this.tokenFilePath);
      renamed = true;
    } catch (error: unknown) {
      writeFailed = true;
      pendingError = error;
      hasPendingError = true;
    }
    await tempHandle?.close().catch(() => undefined);
    if (!renamed) {
      try {
        await fs.unlink(tempPath);
      } catch (cleanupError: unknown) {
        // Do not hide the write/rename error with a secondary cleanup error.
        // If the operation otherwise succeeded, surface unexpected cleanup
        // failures rather than silently leaving a temporary credential file.
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        const err = cleanupError as NodeJS.ErrnoException;
        if (err.code !== 'ENOENT' && !writeFailed) {
          pendingError = cleanupError;
          hasPendingError = true;
        }
      }
    }
    if (hasPendingError) {
      throw pendingError;
    }

    // Keep legacy files as recovery copies. Multiple old locations may contain
    // divergent data, so deleting them automatically could destroy credentials
    // that were not selected by loadData().
  }

  async getPassword(service: string, account: string): Promise<string | null> {
    const data = await this.loadData();
    return data[service]?.[account] ?? null;
  }

  async setPassword(
    service: string,
    account: string,
    password: string,
  ): Promise<void> {
    await this.withMutationLock(async () => {
      const data = await this.loadData();
      if (!data[service]) {
        data[service] = {};
      }
      data[service][account] = password;
      await this.saveData(data);
    });
  }

  async deletePassword(service: string, account: string): Promise<boolean> {
    return this.withMutationLock(async () => {
      const data = await this.loadData();
      if (data[service] && account in data[service]) {
        delete data[service][account];

        if (Object.keys(data[service]).length === 0) {
          delete data[service];
        }

        // Persist even an empty canonical file so legacy credentials cannot
        // become active again after deletion. Legacy files remain untouched as
        // recovery copies, including any divergent data they may contain.
        await this.saveData(data);
        return true;
      }
      return false;
    });
  }

  async findCredentials(
    service: string,
  ): Promise<Array<{ account: string; password: string }>> {
    const data = await this.loadData();
    const serviceData = data[service] || {};
    return Object.entries(serviceData).map(([account, password]) => ({
      account,
      password,
    }));
  }
}
