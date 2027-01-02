/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

vi.unmock('./storageMigration.js');

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { StorageMigration } from './storageMigration.js';

describe('StorageMigration', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gemini-migration-test-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('migrates a directory from old to new path (non-destructively)', async () => {
    const oldPath = path.join(tempDir, 'old-hash');
    const newPath = path.join(tempDir, 'new-slug');
    fs.mkdirSync(oldPath);
    fs.writeFileSync(path.join(oldPath, 'test.txt'), 'hello');

    await StorageMigration.migrateDirectory(oldPath, newPath);

    expect(fs.existsSync(newPath)).toBe(true);
    expect(fs.existsSync(oldPath)).toBe(true); // Should still exist
    expect(fs.readFileSync(path.join(newPath, 'test.txt'), 'utf8')).toBe(
      'hello',
    );
  });

  it('does nothing if old path does not exist', async () => {
    const oldPath = path.join(tempDir, 'non-existent');
    const newPath = path.join(tempDir, 'new-slug');

    await StorageMigration.migrateDirectory(oldPath, newPath);

    expect(fs.existsSync(newPath)).toBe(false);
  });

  it('does nothing if new path already exists', async () => {
    const oldPath = path.join(tempDir, 'old-hash');
    const newPath = path.join(tempDir, 'new-slug');
    fs.mkdirSync(oldPath);
    fs.mkdirSync(newPath);
    fs.writeFileSync(path.join(oldPath, 'old.txt'), 'old');
    fs.writeFileSync(path.join(newPath, 'new.txt'), 'new');

    await StorageMigration.migrateDirectory(oldPath, newPath);

    expect(fs.existsSync(oldPath)).toBe(true);
    expect(fs.existsSync(path.join(newPath, 'new.txt'))).toBe(true);
    expect(fs.existsSync(path.join(newPath, 'old.txt'))).toBe(false);
  });

  it('migrates even if new path contains .project_root (ProjectRegistry initialization)', async () => {
    const oldPath = path.join(tempDir, 'old-hash');
    const newPath = path.join(tempDir, 'new-slug');
    fs.mkdirSync(oldPath);
    fs.mkdirSync(newPath);
    fs.writeFileSync(path.join(oldPath, 'history.db'), 'data');
    fs.writeFileSync(path.join(newPath, '.project_root'), 'path');

    await StorageMigration.migrateDirectory(oldPath, newPath);

    expect(fs.existsSync(path.join(newPath, 'history.db'))).toBe(true);
    expect(fs.readFileSync(path.join(newPath, 'history.db'), 'utf8')).toBe(
      'data',
    );
    expect(fs.readFileSync(path.join(newPath, '.project_root'), 'utf8')).toBe(
      'path',
    );
  });

  it('creates parent directory for new path if it does not exist', async () => {
    const oldPath = path.join(tempDir, 'old-hash');
    const newPath = path.join(tempDir, 'sub', 'new-slug');
    fs.mkdirSync(oldPath);

    await StorageMigration.migrateDirectory(oldPath, newPath);

    expect(fs.existsSync(newPath)).toBe(true);
    expect(fs.existsSync(oldPath)).toBe(true); // Should still exist
  });

  it('copies only missing regular files and preserves existing destination data', async () => {
    const oldPath = path.join(tempDir, '.gemini');
    const newPath = path.join(tempDir, '.imperio-pro');
    fs.mkdirSync(path.join(oldPath, 'nested'), { recursive: true });
    fs.mkdirSync(newPath, { recursive: true });
    fs.writeFileSync(path.join(oldPath, 'settings.json'), 'legacy settings');
    fs.chmodSync(path.join(oldPath, 'settings.json'), 0o644);
    fs.writeFileSync(path.join(newPath, 'settings.json'), 'canonical settings');
    fs.writeFileSync(
      path.join(oldPath, 'nested', 'config.json'),
      'nested config',
    );
    fs.chmodSync(path.join(oldPath, 'nested'), 0o755);
    fs.chmodSync(path.join(oldPath, 'nested', 'config.json'), 0o644);

    await StorageMigration.migrateLegacyGlobalConfigDirectory(oldPath, newPath);

    expect(fs.readFileSync(path.join(newPath, 'settings.json'), 'utf8')).toBe(
      'canonical settings',
    );
    expect(
      fs.readFileSync(path.join(newPath, 'nested', 'config.json'), 'utf8'),
    ).toBe('nested config');
    expect(fs.readFileSync(path.join(oldPath, 'settings.json'), 'utf8')).toBe(
      'legacy settings',
    );
    // Windows does not expose POSIX permission bits through stat.mode
    // (directories report 0o666), so mode assertions are POSIX-only.
    if (process.platform !== 'win32') {
      expect(fs.statSync(path.join(newPath, 'nested')).mode & 0o777).toBe(
        0o700,
      );
      expect(
        fs.statSync(path.join(newPath, 'nested', 'config.json')).mode & 0o777,
      ).toBe(0o600);
    }
  });

  it('creates a private canonical directory and private file copies', async () => {
    const oldPath = path.join(tempDir, '.gemini');
    const newPath = path.join(tempDir, '.imperio-pro');
    fs.mkdirSync(oldPath);
    fs.chmodSync(oldPath, 0o755);
    fs.writeFileSync(path.join(oldPath, 'oauth_creds.json'), 'secret');
    fs.chmodSync(path.join(oldPath, 'oauth_creds.json'), 0o644);

    await StorageMigration.migrateLegacyGlobalConfigDirectory(oldPath, newPath);

    if (process.platform !== 'win32') {
      expect(fs.statSync(newPath).mode & 0o777).toBe(0o700);
      expect(
        fs.statSync(path.join(newPath, 'oauth_creds.json')).mode & 0o777,
      ).toBe(0o600);
    }
    expect(
      fs.readFileSync(path.join(oldPath, 'oauth_creds.json'), 'utf8'),
    ).toBe('secret');
  });

  it('migrates only allowlisted runtime state when a separate runtime directory is used', async () => {
    const oldPath = path.join(tempDir, '.gemini');
    const runtimePath = path.join(tempDir, '.cache', '.imperio-pro');
    fs.mkdirSync(path.dirname(runtimePath), { recursive: true });
    fs.mkdirSync(path.join(oldPath, 'tmp', 'project'), { recursive: true });
    fs.writeFileSync(path.join(oldPath, 'settings.json'), 'settings');
    fs.writeFileSync(path.join(oldPath, 'google_accounts.json'), 'accounts');
    fs.writeFileSync(
      path.join(oldPath, 'tmp', 'project', 'session.json'),
      'session',
    );
    const allowed = new Set(['google_accounts.json', 'tmp']);

    await StorageMigration.migrateLegacyGlobalConfigDirectory(
      oldPath,
      runtimePath,
      allowed,
    );

    expect(
      fs.readFileSync(path.join(runtimePath, 'google_accounts.json'), 'utf8'),
    ).toBe('accounts');
    expect(
      fs.readFileSync(
        path.join(runtimePath, 'tmp', 'project', 'session.json'),
        'utf8',
      ),
    ).toBe('session');
    expect(fs.existsSync(path.join(runtimePath, 'settings.json'))).toBe(false);
    expect(fs.readFileSync(path.join(oldPath, 'settings.json'), 'utf8')).toBe(
      'settings',
    );
  });

  it('rejects overlapping source and destination trees', async () => {
    const oldPath = path.join(tempDir, '.gemini');
    const newPath = path.join(oldPath, '.imperio-pro');
    fs.mkdirSync(oldPath);
    fs.writeFileSync(path.join(oldPath, 'settings.json'), 'legacy settings');

    await StorageMigration.migrateLegacyGlobalConfigDirectory(oldPath, newPath);

    expect(fs.existsSync(newPath)).toBe(false);
    expect(fs.readFileSync(path.join(oldPath, 'settings.json'), 'utf8')).toBe(
      'legacy settings',
    );
  });

  it('rejects a destination that is an ancestor of the source', async () => {
    const newPath = path.join(tempDir, '.imperio-pro');
    const oldPath = path.join(newPath, '.gemini');
    fs.mkdirSync(oldPath, { recursive: true });
    fs.writeFileSync(path.join(oldPath, 'settings.json'), 'legacy settings');

    await StorageMigration.migrateLegacyGlobalConfigDirectory(oldPath, newPath);

    expect(fs.readFileSync(path.join(oldPath, 'settings.json'), 'utf8')).toBe(
      'legacy settings',
    );
    expect(fs.existsSync(path.join(newPath, 'settings.json'))).toBe(false);
  });

  it.skipIf(process.platform === 'win32')(
    'does not follow or copy symbolic links from the legacy directory',
    async () => {
      const oldPath = path.join(tempDir, '.gemini');
      const newPath = path.join(tempDir, '.imperio-pro');
      const outsidePath = path.join(tempDir, 'outside-secret.txt');
      fs.mkdirSync(oldPath, { recursive: true });
      fs.mkdirSync(path.join(tempDir, 'outside-dir'));
      fs.writeFileSync(outsidePath, 'do not copy through symlink');
      fs.writeFileSync(
        path.join(tempDir, 'outside-dir', 'secret.txt'),
        'do not traverse linked directory',
      );
      fs.symlinkSync(outsidePath, path.join(oldPath, 'linked-file'));
      fs.symlinkSync(
        path.join(tempDir, 'outside-dir'),
        path.join(oldPath, 'linked-directory'),
        'dir',
      );

      await StorageMigration.migrateLegacyGlobalConfigDirectory(
        oldPath,
        newPath,
      );

      expect(fs.existsSync(path.join(newPath, 'linked-file'))).toBe(false);
      expect(fs.existsSync(path.join(newPath, 'linked-directory'))).toBe(false);
      expect(fs.existsSync(outsidePath)).toBe(true);
      expect(
        fs.existsSync(path.join(tempDir, 'outside-dir', 'secret.txt')),
      ).toBe(true);
    },
  );

  it.skipIf(process.platform === 'win32')(
    'does not copy through an existing destination directory symlink',
    async () => {
      const oldPath = path.join(tempDir, '.gemini');
      const newPath = path.join(tempDir, '.imperio-pro');
      const outsidePath = path.join(tempDir, 'outside-dir');
      fs.mkdirSync(path.join(oldPath, 'nested'), { recursive: true });
      fs.mkdirSync(outsidePath);
      fs.mkdirSync(newPath);
      fs.writeFileSync(
        path.join(oldPath, 'nested', 'secret.json'),
        'legacy secret',
      );
      fs.symlinkSync(outsidePath, path.join(newPath, 'nested'), 'dir');

      await StorageMigration.migrateLegacyGlobalConfigDirectory(
        oldPath,
        newPath,
      );

      expect(fs.existsSync(path.join(outsidePath, 'secret.json'))).toBe(false);
      expect(fs.lstatSync(path.join(newPath, 'nested')).isSymbolicLink()).toBe(
        true,
      );
      expect(
        fs.readFileSync(path.join(oldPath, 'nested', 'secret.json'), 'utf8'),
      ).toBe('legacy secret');
    },
  );

  it('does nothing when the legacy source directory is a symbolic link', async () => {
    if (process.platform === 'win32') {
      return;
    }
    const actualSource = path.join(tempDir, 'actual-source');
    const linkedSource = path.join(tempDir, '.gemini');
    const newPath = path.join(tempDir, '.imperio-pro');
    fs.mkdirSync(actualSource);
    fs.writeFileSync(path.join(actualSource, 'settings.json'), 'legacy');
    fs.symlinkSync(actualSource, linkedSource, 'dir');

    await StorageMigration.migrateLegacyGlobalConfigDirectory(
      linkedSource,
      newPath,
    );

    expect(fs.existsSync(newPath)).toBe(false);
    expect(fs.existsSync(path.join(actualSource, 'settings.json'))).toBe(true);
  });
});
