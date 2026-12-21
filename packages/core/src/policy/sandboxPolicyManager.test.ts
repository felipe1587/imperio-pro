/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SandboxPolicyManager } from './sandboxPolicyManager.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

describe('SandboxPolicyManager', () => {
  const tempDir = path.join(os.tmpdir(), 'imperio-test-sandbox-policy');
  const configPath = path.join(tempDir, 'sandbox.toml');

  beforeEach(() => {
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('should add and retrieve session approvals', () => {
    const manager = new SandboxPolicyManager(configPath);
    manager.addSessionApproval('ls', {
      fileSystem: { read: ['/tmp'], write: [] },
      network: false,
    });

    const perms = manager.getCommandPermissions('ls');
    expect(perms.fileSystem?.read).toContain('/tmp');
  });

  it('should protect against prototype pollution (session)', () => {
    const manager = new SandboxPolicyManager(configPath);
    manager.addSessionApproval('__proto__', {
      fileSystem: { read: ['/POLLUTED'], write: [] },
      network: true,
    });

    const perms = manager.getCommandPermissions('any-command');
    expect(perms.fileSystem?.read).not.toContain('/POLLUTED');
  });

  it('should protect against prototype pollution (persistent)', () => {
    const manager = new SandboxPolicyManager(configPath);
    manager.addPersistentApproval('constructor', {
      fileSystem: { read: ['/POLLUTED_PERSISTENT'], write: [] },
      network: true,
    });

    const perms = manager.getCommandPermissions('constructor');
    expect(perms.fileSystem?.read).not.toContain('/POLLUTED_PERSISTENT');
  });

  it('should lowercase command names for normalization', () => {
    const manager = new SandboxPolicyManager(configPath);
    manager.addSessionApproval('NPM', {
      fileSystem: { read: ['/node_modules'], write: [] },
      network: true,
    });

    const perms = manager.getCommandPermissions('npm');
    expect(perms.fileSystem?.read).toContain('/node_modules');
  });

  it('reads legacy ~/.gemini sandbox.toml but writes canonical ~/.imperio', () => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'imperio-home-'));
    const toml = [
      '[modes.plan]',
      'network = false',
      'readonly = true',
      'approvedTools = []',
      '[modes.default]',
      'network = true',
      'readonly = false',
      'approvedTools = []',
      '[modes.accepting_edits]',
      'network = false',
      'readonly = false',
      'approvedTools = []',
      '[commands.ls]',
      'allowed_paths = ["/legacy"]',
      'allow_network = false',
      '',
    ].join('\n');
    const legacyDir = path.join(home, '.gemini', 'policies');
    fs.mkdirSync(legacyDir, { recursive: true });
    fs.writeFileSync(path.join(legacyDir, 'sandbox.toml'), toml);
    const spy = vi.spyOn(os, 'homedir').mockReturnValue(home);
    try {
      const manager = new SandboxPolicyManager();
      // Legacy file is read as a dual-read fallback.
      expect(manager.getCommandPermissions('ls').fileSystem?.read).toContain(
        '/legacy',
      );
      manager.addPersistentApproval('cat', {
        fileSystem: { read: ['/canonical'], write: [] },
        network: false,
      });
      // New writes go to the canonical location only.
      const canonical = path.join(home, '.imperio', 'policies', 'sandbox.toml');
      expect(fs.existsSync(canonical)).toBe(true);
      expect(fs.readFileSync(canonical, 'utf8')).toContain('/canonical');
      expect(
        fs.readFileSync(path.join(legacyDir, 'sandbox.toml'), 'utf8'),
      ).not.toContain('/canonical');
    } finally {
      spy.mockRestore();
      fs.rmSync(home, { recursive: true, force: true });
    }
  });
});
