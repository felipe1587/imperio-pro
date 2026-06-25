/**
 * @license
 * Copyright 2026 Imperio-Pro
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

import { v4 as uuidv4 } from 'uuid';

import { performInit } from '@imperio-pro/core';

import {
  CoderAgentEvent,
  type AgentSettings,
} from '../types.js';

import type {
  Command,
  CommandContext,
  CommandExecutionResponse,
} from './types.js';

import type { CoderAgentExecutor } from '../agent/executor.js';

import type {
  ExecutionEventBus,
  RequestContext,
  AgentExecutionEvent,
} from '@a2a-js/sdk/server';

import { logger } from '../utils/logger.js';

export class InitCommand implements Command {
  readonly name = 'init';

  readonly description =
    'Analyzes the workspace and generates a tailored IMPERIO.md file.';

  readonly requiresWorkspace = true;

  readonly streaming = true;

  private publishEvent(
    eventBus: ExecutionEventBus,
    event: AgentExecutionEvent,
  ): void {
    logger.info('[InitCommand] Publishing event:', event);
    eventBus.publish(event);
  }

  private buildStatusEvent(
    taskId: string,
    contextId: string,
    model: string,
    state: 'completed' | 'failed',
    content: string,
    eventKind: string,
  ): AgentExecutionEvent {
    return {
      kind: 'status-update',
      taskId,
      contextId,
      status: {
        state,
        message: {
          kind: 'message',
          role: 'agent',
          parts: [
            {
              kind: 'text',
              text: content,
            },
          ],
          messageId: uuidv4(),
          taskId,
          contextId,
        },
        timestamp: new Date().toISOString(),
      },
      final: true,
      metadata: {
        coderAgent: {
          kind: eventKind,
        },
        model,
      },
    };
  }

  private handleMessageResult(
    result: {
      content: string;
      messageType: 'info' | 'error';
    },
    context: CommandContext,
    eventBus: ExecutionEventBus,
    taskId: string,
    contextId: string,
  ): CommandExecutionResponse {
    const failed = result.messageType === 'error';

    const event = this.buildStatusEvent(
      taskId,
      contextId,
      context.config.getModel(),
      failed ? 'failed' : 'completed',
      result.content,
      failed
        ? CoderAgentEvent.StateChangeEvent
        : CoderAgentEvent.TextContentEvent,
    );

    this.publishEvent(eventBus, event);

    return {
      name: this.name,
      data: result,
    };
  }

  private async handleSubmitPromptResult(
    result: { content: unknown },
    context: CommandContext,
    imperioMdPath: string,
    eventBus: ExecutionEventBus,
    taskId: string,
    contextId: string,
  ): Promise<CommandExecutionResponse> {
    if (!context.agentExecutor) {
      throw new Error(
        '[InitCommand] Agent executor not found in context.',
      );
    }

    if (typeof result.content !== 'string') {
      throw new Error(
        '[InitCommand] Expected prompt content to be a string.',
      );
    }

    const workspacePath =
      process.env['CODER_AGENT_WORKSPACE_PATH'];

    if (!workspacePath) {
      throw new Error(
        '[InitCommand] CODER_AGENT_WORKSPACE_PATH is not configured.',
      );
    }

    fs.writeFileSync(imperioMdPath, '', 'utf8');

    const agentExecutor =
      context.agentExecutor as CoderAgentExecutor;

    const agentSettings: AgentSettings = {
      kind: CoderAgentEvent.StateAgentSettingsEvent,

      workspacePath,

      autoExecute: true,
    };

    const requestContext: RequestContext = {
      userMessage: {
        kind: 'message',
        role: 'user',
        parts: [
          {
            kind: 'text',
            text: result.content,
          },
        ],
        messageId: uuidv4(),
        taskId,
        contextId,
        metadata: {
          coderAgent: agentSettings,
        },
      },
      taskId,
      contextId,
    };

    logger.info(
      `[InitCommand] Starting initialization workflow for workspace: ${workspacePath}`,
    );

    await agentExecutor.execute(
      requestContext,
      eventBus,
    );

    return {
      name: this.name,
      data: {
        imperioMdPath,
        workspacePath,
        initialized: true,
      },
    };
  }

  async execute(
    context: CommandContext,
    _args: string[] = [],
  ): Promise<CommandExecutionResponse> {
    if (!context.eventBus) {
      return {
        name: this.name,
        data: 'Use executeStream() for streaming responses.',
      };
    }

    const workspacePath =
      process.env['CODER_AGENT_WORKSPACE_PATH'];

    if (!workspacePath) {
      throw new Error(
        '[InitCommand] Missing CODER_AGENT_WORKSPACE_PATH.',
      );
    }

    const imperioMdPath = path.join(
      workspacePath,
      'IMPERIO.md',
    );

    const result = performInit(
      fs.existsSync(imperioMdPath),
    );

    const taskId = uuidv4();
    const contextId = uuidv4();

    switch (result.type) {
      case 'message':
        return this.handleMessageResult(
          result,
          context,
          context.eventBus,
          taskId,
          contextId,
        );

      case 'submit_prompt':
        return this.handleSubmitPromptResult(
          result,
          context,
          imperioMdPath,
          context.eventBus,
          taskId,
          contextId,
        );

      default:
        throw new Error(
          `[InitCommand] Unsupported performInit result type.`,
        );
    }
  }
    }
