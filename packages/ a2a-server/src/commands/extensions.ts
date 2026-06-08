/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { listExtensions, debugLogger } from '@google/gemini-cli-core';

import type {
  Command,
  CommandContext,
  CommandExecutionResponse,
} from './types.js';

export class ExtensionsCommand implements Command {
  readonly name = 'extensions';
  readonly description = 'Manage installed extensions.';
  readonly topLevel = true;

  private readonly listCommand = new ListExtensionsCommand();

  readonly subCommands = [this.listCommand];

  async execute(
    context: CommandContext,
    _args: string[],
  ): Promise<CommandExecutionResponse> {
    return this.listCommand.execute(context, _args);
  }
}

export class ListExtensionsCommand implements Command {
  readonly name = 'extensions list';
  readonly description =
    'Lists all installed extensions available to the runtime.';

  async execute(
    context: CommandContext,
    _args: string[],
  ): Promise<CommandExecutionResponse> {
    try {
      const extensions = listExtensions(context.config);

      const data =
        extensions.length > 0
          ? extensions
          : 'No extensions installed.';

      return {
        name: this.name,
        data,
      };
    } catch (error) {
      debugLogger.error(
        `[ExtensionsCommand] Failed to retrieve extensions: ${String(error)}`,
      );

      return {
        name: this.name,
        data: 'Failed to retrieve installed extensions.',
        error:
          error instanceof Error
            ? error.message
            : 'Unknown error occurred.',
      };
    }
  }
}
