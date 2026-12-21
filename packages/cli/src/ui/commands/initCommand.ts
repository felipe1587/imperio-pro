/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import type {
  CommandContext,
  SlashCommand,
  SlashCommandActionReturn,
} from './types.js';
import { CommandKind } from './types.js';
import {
  IMPERIO_CONTEXT_FILENAME,
  LEGACY_CONTEXT_FILENAME,
  performInit,
} from '@imperio-pro/imperio-pro-core';

export const initCommand: SlashCommand = {
  name: 'init',
  description: 'Analyzes the project and creates a tailored IMPERIO.md file',
  kind: CommandKind.BUILT_IN,
  autoExecute: true,
  action: async (
    context: CommandContext,
    _args: string,
  ): Promise<SlashCommandActionReturn> => {
    if (!context.services.agentContext?.config) {
      return {
        type: 'message',
        messageType: 'error',
        content: 'Configuration not available.',
      };
    }
    const targetDir = context.services.agentContext.config.getTargetDir();
    const imperioContextPath = path.join(targetDir, IMPERIO_CONTEXT_FILENAME);
    const hasContextFile =
      fs.existsSync(imperioContextPath) ||
      fs.existsSync(path.join(targetDir, LEGACY_CONTEXT_FILENAME));

    const result = performInit(hasContextFile);

    if (result.type === 'submit_prompt') {
      // Create the canonical context file; legacy GEMINI.md remains readable.
      fs.writeFileSync(imperioContextPath, '', 'utf8');

      context.ui.addItem(
        {
          type: 'info',
          text: 'Empty IMPERIO.md created. Now analyzing the project to populate it.',
        },
        Date.now(),
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    return result as SlashCommandActionReturn;
  },
};
