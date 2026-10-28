/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import * as crypto from 'node:crypto';
import type { Keychain } from './keychainTypes.js';
import { IMPERIO_PRO_DIR, homedir } from '../utils/paths.js';

export class FileKeychain implements Keychain {
  private readonly tokenFilePath: string;
  private readonly legacyTokenFilePaths: string[];
  private readonly encryptionKey: Buffer;

  constructor() {
    const configDir = path.join(homedir(), IMPERIO_PRO_DIR);
    this.tokenFilePath = path.join(configDir, 'imperio-pro-credentials.json');
    this.legacyTokenFilePaths = [
      // Compatibility with the former filename in the canonical directory.
      path.join(configDir, 'gemini-credentials.json'),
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

  private async ensureDirectoryExists(): Promise<void> {
    const dir = path.dirname(this.tokenFilePath);
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  }

  private async loadData(): Promise<Record<string, Record<string, string>>> {
    let data: string;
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
      // Prefer the legacy filename in the canonical directory, then ~/.gemini.
      // Any subsequent write uses the canonical Imperio Pro filename.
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
    await fs.writeFile(this.tokenFilePath, encrypted, { mode: 0o600 });

    // Remove legacy copies only after the canonical file was safely written.
    for (const legacyPath of this.legacyTokenFilePaths) {
      try {
        await fs.unlink(legacyPath);
      } catch (error: unknown) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        const err = error as NodeJS.ErrnoException;
        if (err.code !== 'ENOENT') {
          throw error;
        }
      }
    }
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
    const data = await this.loadData();
    if (!data[service]) {
      data[service] = {};
    }
    data[service][account] = password;
    await this.saveData(data);
  }

  async deletePassword(service: string, account: string): Promise<boolean> {
    const data = await this.loadData();
    if (data[service] && account in data[service]) {
      delete data[service][account];

      if (Object.keys(data[service]).length === 0) {
        delete data[service];
      }

      if (Object.keys(data).length === 0) {
        try {
          for (const filePath of [
            this.tokenFilePath,
            ...this.legacyTokenFilePaths,
          ]) {
            try {
              await fs.unlink(filePath);
            } catch (error: unknown) {
              // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
              const err = error as NodeJS.ErrnoException;
              if (err.code !== 'ENOENT') {
                throw error;
              }
            }
          }
        } catch (error: unknown) {
          throw error;
        }
      } else {
        await this.saveData(data);
      }
      return true;
    }
    return false;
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
