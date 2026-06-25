/**
 * @license
 * Copyright 2026 Imperio-Project
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  Task as SDKTask,
  TaskStatusUpdateEvent,
  SendStreamingMessageSuccessResponse,
} from '@a2a-js/sdk';

import {
  ApprovalMode,
  DEFAULT_IMPERIO_MODEL,
  DEFAULT_TRUNCATE_TOOL_OUTPUT_THRESHOLD,
  ImperioClient,
  ImperioHookSystem,
  PolicyDecision,
} from '@imperio-pro/core';

import { createMockMessageBus } from '@imperio-pro/core/src/test-utils/mock-message-bus.js';

import type { Config, Storage } from '@imperio-pro/core';

import { expect, vi } from 'vitest';

export function createMockConfig(
  overrides: Partial<Config> = {},
): Partial<Config> {
  const mockConfig = {
    getToolRegistry: vi.fn().mockReturnValue({
      getTool: vi.fn(),
      getAllToolNames: vi.fn().mockReturnValue([]),
      getAllTools: vi.fn().mockReturnValue([]),
      getToolsByServer: vi.fn().mockReturnValue([]),
    }),

    getApprovalMode: vi.fn().mockReturnValue(ApprovalMode.DEFAULT),
    getIdeMode: vi.fn().mockReturnValue(false),

    isInteractive: () => true,

    getAllowedTools: vi.fn().mockReturnValue([]),

    getWorkspaceContext: vi.fn().mockReturnValue({
      isPathWithinWorkspace: () => true,
    }),

    getTargetDir: () => '/test',

    getCheckpointingEnabled: vi.fn().mockReturnValue(false),

    storage: {
      getProjectTempDir: () => '/tmp',
      getProjectTempCheckpointsDir: () => '/tmp/checkpoints',
    } as Storage,

    getTruncateToolOutputThreshold: () =>
      DEFAULT_TRUNCATE_TOOL_OUTPUT_THRESHOLD,

    getActiveModel: vi.fn().mockReturnValue(DEFAULT_IMPERIO_MODEL),

    getDebugMode: vi.fn().mockReturnValue(false),

    getContentGeneratorConfig: vi.fn().mockReturnValue({
      model: 'imperio-cognition-v1',
    }),

    getModel: vi.fn().mockReturnValue(
      'imperio-cognition-v1',
    ),

    getUsageStatisticsEnabled: vi.fn().mockReturnValue(false),

    setFallbackModelHandler: vi.fn(),

    initialize: vi.fn().mockResolvedValue(undefined),

    getProxy: vi.fn().mockReturnValue(undefined),

    getHistory: vi.fn().mockReturnValue([]),

    getEmbeddingModel: vi.fn().mockReturnValue(
      'imperio-embedding-v1',
    ),

    getSessionId: vi.fn().mockReturnValue(
      'imperio-test-session-id',
    ),

    getUserTier: vi.fn(),

    getMessageBus: vi.fn(),

    getPolicyEngine: vi.fn(),

    getEnableExtensionReloading: vi.fn().mockReturnValue(false),

    getEnableHooks: vi.fn().mockReturnValue(false),

    getMcpClientManager: vi.fn().mockReturnValue({
      getMcpServers: vi.fn().mockReturnValue({}),
    }),

    getGitService: vi.fn(),

    ...overrides,
  } as unknown as Config;

  mockConfig.getMessageBus = vi
    .fn()
    .mockReturnValue(createMockMessageBus());

  mockConfig.getHookSystem = vi
    .fn()
    .mockReturnValue(
      new ImperioHookSystem(mockConfig),
    );

  mockConfig.getImperioClient = vi
    .fn()
    .mockReturnValue(
      new ImperioClient(mockConfig),
    );

  mockConfig.getPolicyEngine = vi.fn().mockReturnValue({
    check: async () => {
      const mode = mockConfig.getApprovalMode();

      if (mode === ApprovalMode.YOLO) {
        return {
          decision: PolicyDecision.ALLOW,
        };
      }

      return {
        decision: PolicyDecision.ASK_USER,
      };
    },
  });

  return mockConfig;
}

export function createStreamMessageRequest(
  text: string,
  messageId: string,
  taskId?: string,
) {
  const request = {
    jsonrpc: '2.0',
    id: '1',
    method: 'message/stream',

    params: {
      message: {
        kind: 'message',
        role: 'user',
        parts: [
          {
            kind: 'text',
            text,
          },
        ],
        messageId,
      },

      metadata: {
        imperioAgent: {
          kind: 'agent-settings',
          workspacePath: '/tmp',
        },
      },
    },
  };

  if (taskId) {
    request.params.taskId = taskId;
  }

  return request;
}

export function assertUniqueFinalEventIsLast(
  events: SendStreamingMessageSuccessResponse[],
) {
  const finalEvent =
    events[events.length - 1]
      .result as TaskStatusUpdateEvent;

  expect(
    finalEvent.metadata?.['imperioAgent'],
  ).toMatchObject({
    kind: 'state-change',
  });

  expect(finalEvent.status?.state).toBe(
    'input-required',
  );

  expect(finalEvent.final).toBe(true);

  expect(
    events.filter(
      (e) =>
        (e.result as TaskStatusUpdateEvent).final,
    ).length,
  ).toBe(1);

  expect(
    events.findIndex(
      (e) =>
        (e.result as TaskStatusUpdateEvent).final,
    ),
  ).toBe(events.length - 1);
}

export function assertTaskCreationAndWorkingStatus(
  events: SendStreamingMessageSuccessResponse[],
) {
  const taskEvent =
    events[0].result as SDKTask;

  expect(taskEvent.kind).toBe('task');

  expect(taskEvent.status.state).toBe(
    'submitted',
  );

  const workingEvent =
    events[1].result as TaskStatusUpdateEvent;

  expect(workingEvent.kind).toBe(
    'status-update',
  );

  expect(workingEvent.status.state).toBe(
    'working',
  );
    }
