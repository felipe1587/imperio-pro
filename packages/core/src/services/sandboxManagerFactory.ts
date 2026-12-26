/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  type SandboxManager,
  NoopSandboxManager,
  type GlobalSandboxOptions,
} from './sandboxManager.js';
import { LinuxSandboxManager } from '../sandbox/linux/LinuxSandboxManager.js';
import { MacOsSandboxManager } from '../sandbox/macos/MacOsSandboxManager.js';
import { WindowsSandboxManager } from '../sandbox/windows/WindowsSandboxManager.js';
import type { SandboxConfig } from '../config/config.js';
import { debugLogger } from '../utils/debugLogger.js';

/**
 * Whether an executable with the given name exists on PATH.
 */
export function findExecutableOnPath(
  name: string,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const pathEnv = env['PATH'] ?? env['Path'] ?? '';
  for (const dir of pathEnv.split(path.delimiter)) {
    if (!dir) continue;
    try {
      fs.accessSync(path.join(dir, name), fs.constants.X_OK);
      return true;
    } catch {
      // Not in this directory; keep looking.
    }
  }
  return false;
}

/**
 * Whether the tool-sandbox backend for a platform can actually run here.
 * Linux needs bubblewrap (`bwrap`) installed; macOS ships `sandbox-exec`;
 * the Windows helper is built on first use, so it is assumed available.
 * Other platforms have no backend.
 */
export function isToolSandboxBackendAvailable(
  platform: NodeJS.Platform = os.platform(),
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  switch (platform) {
    case 'linux':
      return findExecutableOnPath('bwrap', env);
    case 'darwin':
      // sandbox-exec ships with macOS.
      return true;
    case 'win32':
      return true;
    default:
      return false;
  }
}

const warnedPlatforms = new Set<string>();

/** @internal Test hook: forget which platforms already warned. */
export function resetSandboxBackendWarningsForTests(): void {
  warnedPlatforms.clear();
}

function warnBackendUnavailable(platform: NodeJS.Platform): void {
  if (warnedPlatforms.has(platform)) return;
  warnedPlatforms.add(platform);
  const hint =
    platform === 'linux'
      ? 'Install bubblewrap (the `bwrap` command) to enable it, or set ' +
        '"security.toolSandboxing": false to opt out explicitly.'
      : 'Set "security.toolSandboxing": false to opt out explicitly.';
  debugLogger.warn(
    `Tool sandboxing is enabled but no sandbox backend is available on ` +
      `${platform}; tool commands will run WITHOUT sandbox isolation. ${hint}`,
  );
}

/**
 * Creates a sandbox manager based on the provided settings.
 *
 * Tool sandboxing is enabled by default. When it is enabled but the
 * platform backend cannot run (e.g. bubblewrap is not installed on
 * Linux), this falls back to no isolation with a loud warning instead of
 * silently pretending commands are sandboxed or failing every command.
 */
export function createSandboxManager(
  sandbox: SandboxConfig | undefined,
  options: GlobalSandboxOptions,
  approvalMode?: string,
): SandboxManager {
  if (!options.modeConfig && options.policyManager && approvalMode) {
    options.modeConfig = options.policyManager.getModeConfig(approvalMode);
  }

  if (sandbox?.enabled) {
    const platform = os.platform();
    if (!isToolSandboxBackendAvailable(platform)) {
      warnBackendUnavailable(platform);
      return new NoopSandboxManager(options);
    }
    if (platform === 'win32') {
      return new WindowsSandboxManager(options);
    } else if (platform === 'linux') {
      return new LinuxSandboxManager(options);
    } else if (platform === 'darwin') {
      return new MacOsSandboxManager(options);
    }
  }

  return new NoopSandboxManager(options);
}
