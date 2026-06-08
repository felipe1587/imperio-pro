/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ExecutionEventBus, AgentExecutor } from '@a2a-js/sdk/server';
import type {
  Config,
  GitService,
  UserTierId,
} from '@google/gemini-cli-core';

export interface CommandContext {
  config: Config;
  git?: GitService;
  agentExecutor?: AgentExecutor;
  eventBus?: ExecutionEventBus;

  /**
   * Current workspace path.
   */
  workspacePath?: string;

  /**
   * Active task information when command execution
   * originates from an A2A request.
   */
  taskId?: string;
  contextId?: string;

  /**
   * Optional execution metadata.
   */
  model?: string;
  userTier?: UserTierId;

  /**
   * Enable automatic execution mode.
   */
  autoExecute?: boolean;
}

export interface CommandArgument {
  readonly name: string;
  readonly description: string;
  readonly isRequired?: boolean;
  readonly defaultValue?: string;
}

export interface CommandMetadata {
  readonly category?: string;
  readonly version?: string;
  readonly experimental?: boolean;
  readonly hidden?: boolean;
}

export interface Command {
  /**
   * Command name.
   * Example:
   *  memory
   *  memory add
   *  restore
   */
  readonly name: string;

  /**
   * User-facing description.
   */
  readonly description: string;

  /**
   * Optional command arguments.
   */
  readonly arguments?: CommandArgument[];

  /**
   * Nested subcommands.
   */
  readonly subCommands?: Command[];

  /**
   * Exposed as top-level command.
   */
  readonly topLevel?: boolean;

  /**
   * Requires workspace initialization.
   */
  readonly requiresWorkspace?: boolean;

   /**
   * Emits streaming responses.
   */
  readonly streaming?: boolean;

  /**
   * Additional metadata for command discovery.
   */
  readonly metadata?: CommandMetadata;

  execute(
    context: CommandContext,
    args: string[],
  ): Promise<CommandExecutionResponse>;
}

export interface CommandExecutionResponse {
  /**
   * Executed command name.
   */
  readonly name: string;

  /**
   * Arbitrary response payload.
   */
  readonly data: unknown;

  /**
   * Execution success state.
   */
  readonly success?: boolean;

  /**
   * Optional execution message.
   */
  readonly message?: string;

  /**
   * Optional machine-readable metadata.
   */
  readonly metadata?: Record<string, unknown>;
}

export interface SlashCommandDescriptor {
  readonly name: string;
  readonly description: string;
  readonly arguments?: CommandArgument[];
  readonly subCommands?: SlashCommandDescriptor[];
}

export interface CommandExecutionRequest {
  readonly commandPath: string[];
  readonly args: string;
}

export enum CommandExecutionStatus {
  COMMAND_EXECUTION_STATUS_UNSPECIFIED = 0,
  STARTED = 1,
  FAILED_TO_START = 2,
  AWAITING_SHELL_CONFIRMATION = 3,
  AWAITING_ACTION_CONFIRMATION = 4,
}

export interface ExecuteCommandResponse {
  readonly executionId: string;
  readonly status: CommandExecutionStatus;
  readonly message?: string;
}
