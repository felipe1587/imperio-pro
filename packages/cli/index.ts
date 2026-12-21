#!/usr/bin/env node

/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { spawn } from 'node:child_process';
import os from 'node:os';
import v8 from 'node:v8';
import {
  getImperioProEnv,
  IMPERIO_PRO_DIR,
  LEGACY_DIR_NAME,
} from '@imperio-pro/imperio-pro-core';
import {
  RELAUNCH_EXIT_CODE,
  getSpawnConfig,
  getScriptArgs,
  setupSignalForwarding,
  handleChildProcessClose,
} from './src/utils/processUtils.js';

// --- Global Entry Point ---

async function getMemoryNodeArgs(): Promise<string[]> {
  let autoConfigureMemory = true;
  try {
    const { readFileSync, existsSync } = await import('node:fs');
    const { join } = await import('node:path');
    // IMPERIO_PRO_HOME is the home root; canonical state lives under .imperio.
    // Read .gemini only as a fallback for users not yet migrated.
    const homeDir = getImperioProEnv('IMPERIO_PRO_HOME') || os.homedir();
    const canonicalSettingsPath = join(
      homeDir,
      IMPERIO_PRO_DIR,
      'settings.json',
    );
    const legacySettingsPath = join(homeDir, LEGACY_DIR_NAME, 'settings.json');
    const settingsPath = existsSync(canonicalSettingsPath)
      ? canonicalSettingsPath
      : legacySettingsPath;
    const rawSettings = readFileSync(settingsPath, 'utf8');
    const settings = JSON.parse(rawSettings);
    if (settings?.advanced?.autoConfigureMemory === false) {
      autoConfigureMemory = false;
    }
  } catch {
    // ignore
  }

  if (autoConfigureMemory) {
    const totalMemoryMB = os.totalmem() / (1024 * 1024);
    const heapStats = v8.getHeapStatistics();
    const currentMaxOldSpaceSizeMb = Math.floor(
      heapStats.heap_size_limit / 1024 / 1024,
    );
    const targetMaxOldSpaceSizeInMB = Math.floor(totalMemoryMB * 0.5);

    if (targetMaxOldSpaceSizeInMB > currentMaxOldSpaceSizeMb) {
      return [`--max-old-space-size=${targetMaxOldSpaceSizeInMB}`];
    }
  }

  return [];
}

async function run() {
  if (
    !getImperioProEnv('IMPERIO_PRO_NO_RELAUNCH') &&
    !process.env['SANDBOX']
  ) {
    // --- Lightweight Parent Process / Daemon ---
    // We avoid importing heavy dependencies here to save ~1.5s of startup time.

    const scriptArgs = getScriptArgs();
    const memoryArgs = await getMemoryNodeArgs();
    const { spawnArgs, env: newEnv } = getSpawnConfig(memoryArgs, scriptArgs);

    let latestAdminSettings: unknown = undefined;

    const runner = () => {
      process.stdin.pause();

      const child = spawn(process.execPath, spawnArgs, {
        stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
        env: newEnv,
      });

      // Clear the one-time auth override after passing it to the child.
      delete process.env['IMPERIO_PRO_AUTH_OVERRIDE'];
      delete newEnv['IMPERIO_PRO_AUTH_OVERRIDE'];

      if (latestAdminSettings) {
        child.send({ type: 'admin-settings', settings: latestAdminSettings });
      }

      child.on(
        'message',
        (msg: { type?: string; settings?: unknown; authType?: string }) => {
          if (msg.type === 'admin-settings-update' && msg.settings) {
            latestAdminSettings = msg.settings;
          }
          if (msg.type === 'auth-selected-type' && msg.authType) {
            process.env['IMPERIO_PRO_AUTH_OVERRIDE'] = msg.authType;
            newEnv['IMPERIO_PRO_AUTH_OVERRIDE'] = msg.authType;
          }
        },
      );

      const removeForwarders = setupSignalForwarding(child);

      return new Promise<number>((resolve) => {
        child.on('error', (err) => {
          removeForwarders();
          process.stderr.write(
            'Error: Failed to start child process: ' + err.message + '\n',
          );
          resolve(1);
        });
        child.on('close', (code, signal) => {
          handleChildProcessClose(code, signal, removeForwarders, resolve);
        });
      });
    };

    while (true) {
      try {
        const exitCode = await runner();
        if (process.platform === 'android' || exitCode !== RELAUNCH_EXIT_CODE) {
          process.exit(exitCode);
        }
      } catch (error: unknown) {
        process.stdin.resume();
        process.stderr.write(
          `Fatal error: Failed to relaunch the CLI process.\n${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
        );
        process.exit(1);
      }
    }
  } else {
    // --- Heavy Child Process ---
    // Now we can safely import everything.
    const { main } = await import('./src/imperio.js');
    const { FatalError, writeToStderr } = await import(
      '@imperio-pro/imperio-pro-core'
    );
    const { runExitCleanup } = await import('./src/utils/cleanup.js');

    main().catch(async (error: unknown) => {
      // Set a timeout to force exit if cleanup hangs
      const cleanupTimeout = setTimeout(() => {
        writeToStderr('Cleanup timed out, forcing exit...\n');
        process.exit(1);
      }, 5000);

      try {
        await runExitCleanup();
      } catch (cleanupError: unknown) {
        writeToStderr(
          `Error during final cleanup: ${cleanupError instanceof Error ? cleanupError.message : String(cleanupError)}\n`,
        );
      } finally {
        clearTimeout(cleanupTimeout);
      }

      if (error instanceof FatalError) {
        let errorMessage = error.message;
        if (!process.env['NO_COLOR']) {
          errorMessage = `\x1b[31m${errorMessage}\x1b[0m`;
        }
        writeToStderr(errorMessage + '\n');
        process.exit(error.exitCode);
      }

      writeToStderr('An unexpected critical error occurred:');
      if (error instanceof Error) {
        writeToStderr(error.stack + '\n');
      } else {
        writeToStderr(String(error) + '\n');
      }
      process.exit(1);
    });
  }
}

run();
