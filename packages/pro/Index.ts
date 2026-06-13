#!/usr/bin/env node

/**
 * @license
 * Copyright 2026 Felipe Pupo
 * SPDX-License-Identifier: Apache-2.0
 */

import { main } from './src/imperio.js';
import { FatalError, writeToStderr } from '@felipe1587/imperio-core';
import { runExitCleanup } from './src/utils/cleanup.js';

// -----------------------------------------------------------------------------
// Império PRO - Entry Point
// -----------------------------------------------------------------------------

// Suppress known race condition error in node-pty on Windows
// Tracking bug:
// https://github.com/microsoft/node-pty/issues/827

process.on('uncaughtException', (error) => {
  if (
    process.platform === 'win32' &&
    error instanceof Error &&
    error.message === 'Cannot resize a pty that has already exited'
  ) {
    return;
  }

  if (error instanceof Error) {
    writeToStderr(error.stack + '\n');
  } else {
    writeToStderr(String(error) + '\n');
  }

  process.exit(1);
});

main().catch(async (error) => {
  await runExitCleanup();

  if (error instanceof FatalError) {
    let errorMessage = error.message;

    if (!process.env['NO_COLOR']) {
      errorMessage = `\x1b[31m${errorMessage}\x1b[0m`;
    }

    writeToStderr(errorMessage + '\n');
    process.exit(error.exitCode);
  }

  writeToStderr('Imperio PRO encountered a critical error:\n');

  if (error instanceof Error) {
    writeToStderr(error.stack + '\n');
  } else {
    writeToStderr(String(error) + '\n');
  }

  process.exit(1);
});
