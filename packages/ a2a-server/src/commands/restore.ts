/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  getCheckpointInfoList,
  getToolCallDataSchema,
  isNodeError,
  performRestore,
  debugLogger,
} from '@google/gemini-cli-core';

import * as fs from 'node:fs/promises';
import * as path from 'node:path';

import type {
  Command,
  CommandContext,
  CommandExecutionResponse,
} from './types.js';

export class RestoreCommand implements Command {
  readonly name = 'restore';

  readonly description =
    'Restore a previous checkpoint and recover project state, files, and conversation history.';

  readonly topLevel = true;

  readonly requiresWorkspace = true;

  readonly subCommands = [
    new ListCheckpointsCommand(),
  ];

  async execute(
    context: CommandContext,
    args: string[],
  ): Promise<CommandExecutionResponse> {
    const { config, git: gitService } = context;

    const checkpointName = args.join(' ').trim();

    try {
      if (!checkpointName) {
        return {
          name: this.name,
          data: {
            type: 'message',
            messageType: 'error',
            content:
              'Please provide a checkpoint name to restore.',
          },
        };
      }

      const selectedFile = checkpointName.endsWith(
        '.json',
      )
        ? checkpointName
        : `${checkpointName}.json`;

      const checkpointDir =
        config.storage.getProjectTempCheckpointsDir();

      const filePath = path.join(
        checkpointDir,
        selectedFile,
      );

      let rawData: string;

      try {
        rawData = await fs.readFile(
          filePath,
          'utf8',
        );
      } catch (error) {
        if (
          isNodeError(error) &&
          error.code === 'ENOENT'
        ) {
          return {
            name: this.name,
            data: {
              type: 'message',
              messageType: 'error',
              content: `Checkpoint not found: ${selectedFile}`,
            },
          };
        }

        throw error;
      }

      let parsedData: unknown;

      try {
        parsedData = JSON.parse(rawData);
      } catch {
        return {
          name: this.name,
          data: {
            type: 'message',
            messageType: 'error',
            content:
              'Checkpoint contains invalid JSON.',
          },
        };
      }

      const schema =
        getToolCallDataSchema();

      const validation =
        schema.safeParse(parsedData);

      if (!validation.success) {
        return {
          name: this.name,
          data: {
            type: 'message',
            messageType: 'error',
            content:
              'Checkpoint file is corrupted or incompatible.',
          },
        };
      }

      debugLogger.info(
        `[Restore] Starting restore from checkpoint: ${selectedFile}`,
      );

      const restoreResults = [];

      for await (const result of performRestore(
        validation.data,
        gitService,
      )) {
        restoreResults.push(result);
      }

      debugLogger.info(
        `[Restore] Restore completed successfully: ${selectedFile}`,
      );

      return {
        name: this.name,
        data: {
          success: true,
          checkpoint: selectedFile,
          results: restoreResults,
        },
      };
    } catch (error) {
      debugLogger.error(
        `[Restore] Restore failure: ${String(error)}`,
      );

      return {
        name: this.name,
        data: {
          type: 'message',
          messageType: 'error',
          content:
            error instanceof Error
              ? error.message
              : 'Unexpected restore failure.',
        },
      };
    }
  }
}

export class ListCheckpointsCommand
  implements Command
{
  readonly name = 'restore list';

  readonly description =
    'Lists all available checkpoints.';

  readonly topLevel = false;

  async execute(
    context: CommandContext,
  ): Promise<CommandExecutionResponse> {
    try {
      const checkpointDir =
        context.config.storage.getProjectTempCheckpointsDir();

      await fs.mkdir(checkpointDir, {
        recursive: true,
      });

      const files = await fs.readdir(
        checkpointDir,
      );

      const checkpointFiles =
        new Map<string, string>();

      for (const file of files) {
        if (!file.endsWith('.json')) {
          continue;
        }

        const filePath = path.join(
          checkpointDir,
          file,
        );

        try {
          const content =
            await fs.readFile(
              filePath,
              'utf8',
            );

          checkpointFiles.set(
            file,
            content,
          );
        } catch (error) {
          debugLogger.warn(
            `[Restore] Failed reading checkpoint ${file}: ${String(error)}`,
          );
        }
      }

      const checkpoints =
        getCheckpointInfoList(
          checkpointFiles,
        );

      return {
        name: this.name,
        data: {
          type: 'message',
          messageType: 'info',
          content: JSON.stringify(
            checkpoints,
            null,
            2,
          ),
          total: checkpoints.length,
        },
      };
    } catch (error) {
      debugLogger.error(
        `[Restore] Failed listing checkpoints: ${String(error)}`,
      );

      return {
        name: this.name,
        data: {
          type: 'message',
          messageType: 'error',
          content:
            error instanceof Error
              ? error.message
              : 'Failed to list checkpoints.',
        },
      };
    }
  }
          }
