#!/usr/bin/env node

/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 *
 * @license
 */

import { main } from './src/imperio.js';
import { FatalError, writeToStderr } from '@imperio-pro/core';
import { runExitCleanup } from './src/utils/cleanup.js';

process.on('uncaughtException', (error) => {
  if (
    process.platform === 'win32' &&
    error instanceof Error &&
    error.message === 'Cannot resize a pty that has already exited'
  ) {
    return;
  }

  if (error instanceof Error) {
    writeToStderr(`${error.stack}\n`);
  } else {
    writeToStderr(`${String(error)}\n`);
  }

  process.exit(1);
});

main().catch(async (error) => {
  await runExitCleanup();

  if (error instanceof FatalError) {
    let message = error.message;

    if (!process.env.NO_COLOR) {
      message = `\x1b[31m${message}\x1b[0m`;
    }

    writeToStderr(`${message}\n`);
    process.exit(error.exitCode);
  }

  writeToStderr('Imperio PRO encountered a critical error:\n');

  if (error instanceof Error) {
    writeToStderr(`${error.stack}\n`);
  } else {
    writeToStderr(`${String(error)}\n`);
  }

  process.exit(1);
});
