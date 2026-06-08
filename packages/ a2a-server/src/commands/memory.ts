/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  addMemory,
  listMemoryFiles,
  refreshMemory,
  showMemory,
  debugLogger,
} from '@google/gemini-cli-core';

import type {
  Command,
  CommandContext,
  CommandExecutionResponse,
} from './types.js';

const DEFAULT_SANITIZATION_CONFIG = {
  allowedEnvironmentVariables: [],
  blockedEnvironmentVariables: [],
  enableEnvironmentVariableRedaction: false,
};

export class MemoryCommand implements Command {
  readonly name = 'memory';

  readonly description = 'Manage persistent memory.';

  readonly topLevel = true;

  readonly requiresWorkspace = true;

  private readonly showCommand = new ShowMemoryCommand();
  private readonly refreshCommand = new RefreshMemoryCommand();
  private readonly listCommand = new ListMemoryCommand();
  private readonly addCommand = new AddMemoryCommand();

  readonly subCommands = [
    this.showCommand,
    this.refreshCommand,
    this.listCommand,
    this.addCommand,
  ];

  async execute(
    context: CommandContext,
    args: string[],
  ): Promise<CommandExecutionResponse> {
    return this.showCommand.execute(context, args);
  }
}

export class ShowMemoryCommand implements Command {
  readonly name = 'memory show';

  readonly description =
    'Displays the current loaded memory contents.';

  async execute(
    context: CommandContext,
    _args: string[],
  ): Promise<CommandExecutionResponse> {
    try {
      const result = showMemory(context.config);

      return {
        name: this.name,
        data: result.content,
      };
    } catch (error) {
      return {
        name: this.name,
        data:
          error instanceof Error
            ? error.message
            : 'Failed to show memory.',
      };
    }
  }
}

export class RefreshMemoryCommand implements Command {
  readonly name = 'memory refresh';

  readonly description =
    'Reloads memory from all configured sources.';

  async execute(
    context: CommandContext,
    _args: string[],
  ): Promise<CommandExecutionResponse> {
    try {
      const result = await refreshMemory(context.config);

      return {
        name: this.name,
        data: result.content,
      };
    } catch (error) {
      return {
        name: this.name,
        data:
          error instanceof Error
            ? error.message
            : 'Failed to refresh memory.',
      };
    }
  }
}

export class ListMemoryCommand implements Command {
  readonly name = 'memory list';

  readonly description =
    'Lists all GEMINI.md memory files currently loaded.';

  async execute(
    context: CommandContext,
    _args: string[],
  ): Promise<CommandExecutionResponse> {
    try {
      const result = listMemoryFiles(context.config);

      return {
        name: this.name,
        data: result.content,
      };
    } catch (error) {
      return {
        name: this.name,
        data:
          error instanceof Error
            ? error.message
            : 'Failed to list memory files.',
      };
    }
  }
}

export class AddMemoryCommand implements Command {
  readonly name = 'memory add';

  readonly description =
    'Adds new content to persistent memory.';

  async execute(
    context: CommandContext,
    args: string[],
  ): Promise<CommandExecutionResponse> {
    const textToAdd = args.join(' ').trim();

    if (!textToAdd.length) {
      return {
        name: this.name,
        data: 'No memory content provided.',
      };
    }

    try {
      const result = addMemory(textToAdd);

      if (result.type === 'message') {
        return {
          name: this.name,
          data: result.content,
        };
      }

      const toolRegistry = context.config.getToolRegistry();

      const tool = toolRegistry.getTool(
        result.toolName,
      );

      if (!tool) {
        return {
          name: this.name,
          data: `Tool "${result.toolName}" not found.`,
        };
      }

      const abortController = new AbortController();

      await tool.buildAndExecute(
        result.toolArgs,
        abortController.signal,
        undefined,
        {
          sanitizationConfig:
            DEFAULT_SANITIZATION_CONFIG,
        },
      );

      await refreshMemory(context.config);

      debugLogger.info(
        `[Memory] Added memory entry: ${textToAdd}`,
      );

      return {
        name: this.name,
        data: {
          success: true,
          content: textToAdd,
          message: 'Memory added successfully.',
        },
      };
    } catch (error) {
      debugLogger.error(
        `[Memory] Failed to add memory: ${String(error)}`,
      );

      return {
        name: this.name,
        data: {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : 'Unknown error',
        },
      };
    }
  }
}
