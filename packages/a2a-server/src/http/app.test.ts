/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ImperioEventType,
  ApprovalMode,
  type Config,
  type ToolCallConfirmationDetails,
} from '@imperio-pro/imperio-pro-core';
import type {
  TaskStatusUpdateEvent,
  SendStreamingMessageSuccessResponse,
} from '@a2a-js/sdk';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import express from 'express';
import type { Server } from 'node:http';
import request from 'supertest';
import {
  afterAll,
  afterEach,
  beforeEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { createApp, main } from './app.js';
import { commandRegistry } from '../commands/command-registry.js';
import {
  assertUniqueFinalEventIsLast,
  assertTaskCreationAndWorkingStatus,
  createStreamMessageRequest,
  createMockConfig,
} from '../utils/testing_utils.js';
// Import MockTool from specific path to avoid vitest dependency in main core bundle
import { MockTool } from '@imperio-pro/imperio-pro-core/src/test-utils/mock-tool.js';
import type { Command, CommandContext } from '../commands/types.js';

const TEST_AUTH_TOKEN = 'test-auth-token-0123456789';
// The server fails closed without a configured token; set one for the
// whole suite so createApp() can start.
process.env['CODER_AGENT_AUTH_TOKEN'] = TEST_AUTH_TOKEN;

const authedAgent = (target: express.Express) =>
  request.agent(target).set('Authorization', `Bearer ${TEST_AUTH_TOKEN}`);

const mockToolConfirmationFn = async () =>
  ({}) as unknown as ToolCallConfirmationDetails;

const streamToSSEEvents = (
  stream: string,
): SendStreamingMessageSuccessResponse[] =>
  stream
    .split('\n\n')
    .filter(Boolean) // Remove empty strings from trailing newlines
    .map((chunk) => {
      const dataLine = chunk
        .split('\n')
        .find((line) => line.startsWith('data: '));
      if (!dataLine) {
        throw new Error(`Invalid SSE chunk found: "${chunk}"`);
      }
      return JSON.parse(dataLine.substring(6));
    });

// Mock the logger to avoid polluting test output
// Comment out to debug tests
vi.mock('../utils/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

let config: Config;
const getToolRegistrySpy = vi.fn().mockReturnValue({
  getTool: vi.fn(),
  getAllToolNames: vi.fn().mockReturnValue([]),
  getAllTools: vi.fn().mockReturnValue([]),
  getToolsByServer: vi.fn().mockReturnValue([]),
});
const getApprovalModeSpy = vi.fn();
const getShellExecutionConfigSpy = vi.fn();
const getExtensionsSpy = vi.fn();

vi.mock('../config/config.js', async () => {
  const actual = await vi.importActual('../config/config.js');
  return {
    ...actual,
    loadConfig: vi.fn().mockImplementation(async () => {
      const mockConfig = createMockConfig({
        getToolRegistry: getToolRegistrySpy,
        getApprovalMode: getApprovalModeSpy,
        getShellExecutionConfig: getShellExecutionConfigSpy,
        getExtensions: getExtensionsSpy,
      });
      config = mockConfig as Config;
      return config;
    }),
  };
});

// Mock the ImperioClient to avoid actual API calls
const sendMessageStreamSpy = vi.fn();
vi.mock('@imperio-pro/imperio-pro-core', async () => {
  const actual = await vi.importActual('@imperio-pro/imperio-pro-core');
  return {
    ...actual,
    ImperioClient: vi.fn().mockImplementation(() => ({
      sendMessageStream: sendMessageStreamSpy,
      getUserTier: vi.fn().mockReturnValue('free'),
      initialize: vi.fn(),
    })),
    performRestore: vi.fn(),
  };
});

describe('E2E Tests', () => {
  let app: express.Express;
  let server: Server;

  beforeAll(async () => {
    app = await createApp();
    server = app.listen(0); // Listen on a random available port
  });

  beforeEach(() => {
    getApprovalModeSpy.mockReturnValue(ApprovalMode.DEFAULT);
  });

  afterAll(
    () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      }),
  );

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it('should create a new task and stream status updates (text-content) via POST /', async () => {
    sendMessageStreamSpy.mockImplementation(async function* () {
      yield* [{ type: 'content', value: 'Hello how are you?' }];
    });

    const agent = authedAgent(app);
    const res = await agent
      .post('/')
      .send(createStreamMessageRequest('hello', 'a2a-test-message'))
      .set('Content-Type', 'application/json')
      .expect(200);

    const events = streamToSSEEvents(res.text);

    assertTaskCreationAndWorkingStatus(events);

    // Status update: text-content
    const textContentEvent = events[2].result as TaskStatusUpdateEvent;
    expect(textContentEvent.kind).toBe('status-update');
    expect(textContentEvent.status.state).toBe('working');
    expect(textContentEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'text-content',
    });
    expect(textContentEvent.status.message?.parts).toMatchObject([
      { kind: 'text', text: 'Hello how are you?' },
    ]);

    // Status update: input-required (final)
    const finalEvent = events[3].result as TaskStatusUpdateEvent;
    expect(finalEvent.kind).toBe('status-update');
    expect(finalEvent.status?.state).toBe('input-required');
    expect(finalEvent.final).toBe(true);

    assertUniqueFinalEventIsLast(events);
    expect(events.length).toBe(4);
  });

  it('should create a new task, schedule a tool call, and wait for approval', async () => {
    // First call yields the tool request
    sendMessageStreamSpy.mockImplementationOnce(async function* () {
      yield* [
        {
          type: ImperioEventType.ToolCallRequest,
          value: {
            callId: 'test-call-id',
            name: 'test-tool',
            args: {},
          },
        },
      ];
    });
    // Subsequent calls yield nothing
    sendMessageStreamSpy.mockImplementation(async function* () {
      yield* [];
    });

    const mockTool = new MockTool({
      name: 'test-tool',
      shouldConfirmExecute: vi.fn(mockToolConfirmationFn),
    });

    getToolRegistrySpy.mockReturnValue({
      getAllTools: vi.fn().mockReturnValue([mockTool]),
      getToolsByServer: vi.fn().mockReturnValue([]),
      getTool: vi.fn().mockReturnValue(mockTool),
    });

    const agent = authedAgent(app);
    const res = await agent
      .post('/')
      .send(createStreamMessageRequest('run a tool', 'a2a-tool-test-message'))
      .set('Content-Type', 'application/json')
      .expect(200);

    const events = streamToSSEEvents(res.text);
    assertTaskCreationAndWorkingStatus(events);

    // Status update: working
    const workingEvent2 = events[2].result as TaskStatusUpdateEvent;
    expect(workingEvent2.kind).toBe('status-update');
    expect(workingEvent2.status.state).toBe('working');
    expect(workingEvent2.metadata?.['coderAgent']).toMatchObject({
      kind: 'state-change',
    });

    // Status update: tool-call-update
    const toolCallUpdateEvent = events[3].result as TaskStatusUpdateEvent;
    expect(toolCallUpdateEvent.kind).toBe('status-update');
    expect(toolCallUpdateEvent.status.state).toBe('working');
    expect(toolCallUpdateEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(toolCallUpdateEvent.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'scheduled',
          request: { callId: 'test-call-id' },
        },
      },
    ]);

    // State update: awaiting_approval update
    const toolCallConfirmationEvent = events[4].result as TaskStatusUpdateEvent;
    expect(toolCallConfirmationEvent.kind).toBe('status-update');
    expect(toolCallConfirmationEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-confirmation',
    });
    expect(toolCallConfirmationEvent.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'awaiting_approval',
          request: { callId: 'test-call-id' },
        },
      },
    ]);
    expect(toolCallConfirmationEvent.status?.state).toBe('working');

    assertUniqueFinalEventIsLast(events);
    expect(events.length).toBe(6);
  });

  it('should handle multiple tool calls in a single turn', async () => {
    // First call yields the tool request
    sendMessageStreamSpy.mockImplementationOnce(async function* () {
      yield* [
        {
          type: ImperioEventType.ToolCallRequest,
          value: {
            callId: 'test-call-id-1',
            name: 'test-tool-1',
            args: {},
          },
        },
        {
          type: ImperioEventType.ToolCallRequest,
          value: {
            callId: 'test-call-id-2',
            name: 'test-tool-2',
            args: {},
          },
        },
      ];
    });
    // Subsequent calls yield nothing
    sendMessageStreamSpy.mockImplementation(async function* () {
      yield* [];
    });

    const mockTool1 = new MockTool({
      name: 'test-tool-1',
      displayName: 'Test Tool 1',
      shouldConfirmExecute: vi.fn(mockToolConfirmationFn),
    });
    const mockTool2 = new MockTool({
      name: 'test-tool-2',
      displayName: 'Test Tool 2',
      shouldConfirmExecute: vi.fn(mockToolConfirmationFn),
    });

    getToolRegistrySpy.mockReturnValue({
      getAllTools: vi.fn().mockReturnValue([mockTool1, mockTool2]),
      getToolsByServer: vi.fn().mockReturnValue([]),
      getTool: vi.fn().mockImplementation((name: string) => {
        if (name === 'test-tool-1') return mockTool1;
        if (name === 'test-tool-2') return mockTool2;
        return undefined;
      }),
    });

    const agent = authedAgent(app);
    const res = await agent
      .post('/')
      .send(
        createStreamMessageRequest(
          'run two tools',
          'a2a-multi-tool-test-message',
        ),
      )
      .set('Content-Type', 'application/json')
      .expect(200);

    const events = streamToSSEEvents(res.text);
    assertTaskCreationAndWorkingStatus(events);

    // Second working update
    const workingEvent = events[2].result as TaskStatusUpdateEvent;
    expect(workingEvent.kind).toBe('status-update');
    expect(workingEvent.status.state).toBe('working');

    // State Update: Validate the first tool call
    const toolCallValidateEvent1 = events[3].result as TaskStatusUpdateEvent;
    expect(toolCallValidateEvent1.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(toolCallValidateEvent1.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'scheduled',
          request: { callId: 'test-call-id-1' },
        },
      },
    ]);

    // --- Assert the event stream ---
    // 1. Initial "submitted" status.
    expect((events[0].result as TaskStatusUpdateEvent).status.state).toBe(
      'submitted',
    );

    // 2. "working" status after receiving the user prompt.
    expect((events[1].result as TaskStatusUpdateEvent).status.state).toBe(
      'working',
    );

    // 3. A "state-change" event from the agent.
    expect(events[2].result.metadata?.['coderAgent']).toMatchObject({
      kind: 'state-change',
    });

    // 4. Tool 1 is scheduled.
    const toolCallUpdate1 = events[3].result as TaskStatusUpdateEvent;
    expect(toolCallUpdate1.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(toolCallUpdate1.status.message?.parts).toMatchObject([
      {
        data: {
          request: { callId: 'test-call-id-1' },
          status: 'scheduled',
        },
      },
    ]);

    // 5. Tool 2 is scheduled.
    const toolCallUpdate2 = events[4].result as TaskStatusUpdateEvent;
    expect(toolCallUpdate2.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(toolCallUpdate2.status.message?.parts).toMatchObject([
      {
        data: {
          request: { callId: 'test-call-id-2' },
          status: 'scheduled',
        },
      },
    ]);

    // 6. Tool 1 is awaiting approval.
    const toolCallAwaitEvent1 = events[5].result as TaskStatusUpdateEvent;
    expect(toolCallAwaitEvent1.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-confirmation',
    });
    expect(toolCallAwaitEvent1.status.message?.parts).toMatchObject([
      {
        data: {
          request: { callId: 'test-call-id-1' },
          status: 'awaiting_approval',
        },
      },
    ]);

    // 7. Tool 2 is awaiting approval.
    const toolCallAwaitEvent2 = events[6].result as TaskStatusUpdateEvent;
    expect(toolCallAwaitEvent2.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-confirmation',
    });
    expect(toolCallAwaitEvent2.status.message?.parts).toMatchObject([
      {
        data: {
          request: { callId: 'test-call-id-2' },
          status: 'awaiting_approval',
        },
      },
    ]);

    // 8. The final event is "input-required".
    const finalEvent = events[7].result as TaskStatusUpdateEvent;
    expect(finalEvent.final).toBe(true);
    expect(finalEvent.status.state).toBe('input-required');

    // The scheduler now waits for approval, so no more events are sent.
    assertUniqueFinalEventIsLast(events);
    expect(events.length).toBe(8);
  });

  it('should continue to the next sequential edit tool call when the first is rejected', async () => {
    const coreMod = await import('@imperio-pro/imperio-pro-core');
    const originalGetMessageBus = config?.getMessageBus;

    sendMessageStreamSpy.mockImplementationOnce(async function* () {
      yield* [
        {
          type: ImperioEventType.ToolCallRequest,
          value: {
            callId: 'write-call-1',
            name: 'write_file',
            args: { file_path: '/tmp/file1.txt', content: 'one' },
          },
        },
        {
          type: ImperioEventType.ToolCallRequest,
          value: {
            callId: 'write-call-2',
            name: 'write_file',
            args: { file_path: '/tmp/file2.txt', content: 'two' },
          },
        },
      ];
    });
    sendMessageStreamSpy.mockImplementation(async function* () {
      yield* [{ type: 'content', value: 'Completed batch.' }];
    });

    const mockWriteTool = new MockTool({
      name: 'write_file',
      displayName: 'Write File',
      shouldConfirmExecute: vi.fn(
        async () =>
          ({
            type: 'edit',
            title: 'Confirm write_file',
            fileName: 'file.txt',
            fileDiff: 'diff',
            filePath: '/tmp/file.txt',
            originalContent: '',
            newContent: 'content',
          }) as unknown as ToolCallConfirmationDetails,
      ),
      execute: vi.fn().mockResolvedValue({
        llmContent: 'File written successfully.',
        returnDisplay: 'File written successfully.',
      }),
    });

    getToolRegistrySpy.mockReturnValue({
      getAllTools: vi.fn().mockReturnValue([mockWriteTool]),
      getToolsByServer: vi.fn().mockReturnValue([]),
      getAllToolNames: vi.fn().mockReturnValue(['write_file']),
      getTool: vi.fn().mockImplementation((name: string) => {
        if (name === 'write_file') return mockWriteTool;
        return undefined;
      }),
    });

    const configMod = await import('../config/config.js');
    vi.mocked(configMod.loadConfig).mockImplementationOnce(async () => {
      const mockConfig = createMockConfig({
        getToolRegistry: getToolRegistrySpy,
        getApprovalMode: getApprovalModeSpy,
        getShellExecutionConfig: getShellExecutionConfigSpy,
        getExtensions: getExtensionsSpy,
      }) as Config;
      const realBus = new coreMod.MessageBus(mockConfig.getPolicyEngine());
      mockConfig.getMessageBus = vi.fn().mockReturnValue(realBus);
      config = mockConfig;
      return config;
    });

    const agent = authedAgent(app);

    // 1. Initial prompt schedules write-call-1 and write-call-2.
    // write-call-1 transitions to awaiting_approval while write-call-2 stays queued.
    const res1 = await agent
      .post('/')
      .send(
        createStreamMessageRequest('create two files', 'a2a-seq-edit-msg-1'),
      )
      .set('Content-Type', 'application/json')
      .expect(200);

    const events1 = streamToSSEEvents(res1.text);
    assertTaskCreationAndWorkingStatus(events1);
    assertUniqueFinalEventIsLast(events1);

    const taskId = (events1[0].result as { id: string }).id;

    // Verify write-call-1 is awaiting_approval in stream 1
    const awaitingCall1 = events1.find((e) => {
      const update = e.result as TaskStatusUpdateEvent;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const part = update.status?.message?.parts?.[0] as any;
      return (
        part?.data?.request?.callId === 'write-call-1' &&
        part?.data?.status === 'awaiting_approval'
      );
    });
    expect(awaitingCall1).toBeDefined();

    // 2. Reject write-call-1 (outcome: 'cancel')
    const res2 = await agent
      .post('/')
      .send({
        jsonrpc: '2.0',
        id: '2',
        method: 'message/stream',
        params: {
          message: {
            kind: 'message',
            role: 'user',
            taskId,
            parts: [
              {
                kind: 'data',
                data: {
                  callId: 'write-call-1',
                  outcome: 'cancel',
                },
              },
            ],
            messageId: 'a2a-seq-edit-msg-2',
          },
          metadata: {
            coderAgent: {
              kind: 'agent-settings',
              workspacePath: '/tmp',
            },
          },
        },
      })
      .set('Content-Type', 'application/json')
      .expect(200);

    const events2 = streamToSSEEvents(res2.text);
    assertUniqueFinalEventIsLast(events2);

    // Verify write-call-1 was cancelled, and write-call-2 was NOT auto-cancelled,
    // instead transitioning to awaiting_approval!
    const cancelledCall1 = events2.find((e) => {
      const update = e.result as TaskStatusUpdateEvent;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const part = update.status?.message?.parts?.[0] as any;
      return (
        part?.data?.request?.callId === 'write-call-1' &&
        part?.data?.status === 'cancelled'
      );
    });
    expect(cancelledCall1).toBeDefined();

    const cancelledCall2 = events2.find((e) => {
      const update = e.result as TaskStatusUpdateEvent;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const part = update.status?.message?.parts?.[0] as any;
      return (
        part?.data?.request?.callId === 'write-call-2' &&
        part?.data?.status === 'cancelled'
      );
    });
    expect(cancelledCall2).toBeUndefined();

    const awaitingCall2 = events2.find((e) => {
      const update = e.result as TaskStatusUpdateEvent;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const part = update.status?.message?.parts?.[0] as any;
      return (
        part?.data?.request?.callId === 'write-call-2' &&
        part?.data?.status === 'awaiting_approval'
      );
    });
    expect(awaitingCall2).toBeDefined();

    // 3. Approve write-call-2 (outcome: 'proceed_once')
    const res3 = await agent
      .post('/')
      .send({
        jsonrpc: '2.0',
        id: '3',
        method: 'message/stream',
        params: {
          message: {
            kind: 'message',
            role: 'user',
            taskId,
            parts: [
              {
                kind: 'data',
                data: {
                  callId: 'write-call-2',
                  outcome: 'proceed_once',
                },
              },
            ],
            messageId: 'a2a-seq-edit-msg-3',
          },
          metadata: {
            coderAgent: {
              kind: 'agent-settings',
              workspacePath: '/tmp',
            },
          },
        },
      })
      .set('Content-Type', 'application/json')
      .expect(200);

    const events3 = streamToSSEEvents(res3.text);
    assertUniqueFinalEventIsLast(events3);

    const successCall2 = events3.find((e) => {
      const update = e.result as TaskStatusUpdateEvent;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const part = update.status?.message?.parts?.[0] as any;
      return (
        part?.data?.request?.callId === 'write-call-2' &&
        part?.data?.status === 'success'
      );
    });
    expect(successCall2).toBeDefined();
    expect(mockWriteTool.execute).toHaveBeenCalledTimes(1);

    if (originalGetMessageBus && config) {
      config.getMessageBus = originalGetMessageBus;
    }
  });

  it('should handle multiple tool calls sequentially in YOLO mode', async () => {
    // Set YOLO mode to auto-approve tools and test sequential execution.
    getApprovalModeSpy.mockReturnValue(ApprovalMode.YOLO);

    // First call yields the tool request
    sendMessageStreamSpy.mockImplementationOnce(async function* () {
      yield* [
        {
          type: ImperioEventType.ToolCallRequest,
          value: {
            callId: 'test-call-id-1',
            name: 'test-tool-1',
            args: {},
          },
        },
        {
          type: ImperioEventType.ToolCallRequest,
          value: {
            callId: 'test-call-id-2',
            name: 'test-tool-2',
            args: {},
          },
        },
      ];
    });
    // Subsequent calls yield nothing, as the tools will "succeed".
    sendMessageStreamSpy.mockImplementation(async function* () {
      yield* [{ type: 'content', value: 'All tools executed.' }];
    });

    const mockTool1 = new MockTool({
      name: 'test-tool-1',
      displayName: 'Test Tool 1',
      shouldConfirmExecute: vi.fn(mockToolConfirmationFn),
      execute: vi
        .fn()
        .mockResolvedValue({ llmContent: 'tool 1 done', returnDisplay: '' }),
    });
    const mockTool2 = new MockTool({
      name: 'test-tool-2',
      displayName: 'Test Tool 2',
      shouldConfirmExecute: vi.fn(mockToolConfirmationFn),
      execute: vi
        .fn()
        .mockResolvedValue({ llmContent: 'tool 2 done', returnDisplay: '' }),
    });

    getToolRegistrySpy.mockReturnValue({
      getAllTools: vi.fn().mockReturnValue([mockTool1, mockTool2]),
      getToolsByServer: vi.fn().mockReturnValue([]),
      getTool: vi.fn().mockImplementation((name: string) => {
        if (name === 'test-tool-1') return mockTool1;
        if (name === 'test-tool-2') return mockTool2;
        return undefined;
      }),
    });

    const agent = authedAgent(app);
    const res = await agent
      .post('/')
      .send(
        createStreamMessageRequest(
          'run two tools',
          'a2a-multi-tool-test-message',
        ),
      )
      .set('Content-Type', 'application/json')
      .expect(200);

    const events = streamToSSEEvents(res.text);
    assertTaskCreationAndWorkingStatus(events);

    // --- Assert the sequential execution flow ---
    const eventStream = events.slice(2).map((e) => {
      const update = e.result as TaskStatusUpdateEvent;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const agentData = update.metadata?.['coderAgent'] as any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const toolData = update.status.message?.parts[0] as any;
      if (!toolData) {
        return { kind: agentData.kind };
      }
      return {
        kind: agentData.kind,
        status: toolData.data?.status,
        callId: toolData.data?.request.callId,
      };
    });

    const expectedFlow = [
      // Initial state change
      { kind: 'state-change', status: undefined, callId: undefined },
      // Tool 1 Lifecycle
      {
        kind: 'tool-call-update',
        status: 'scheduled',
        callId: 'test-call-id-1',
      },
      {
        kind: 'tool-call-update',
        status: 'scheduled',
        callId: 'test-call-id-1',
      },
      {
        kind: 'tool-call-update',
        status: 'executing',
        callId: 'test-call-id-1',
      },
      {
        kind: 'tool-call-update',
        status: 'success',
        callId: 'test-call-id-1',
      },
      // Tool 2 Lifecycle
      {
        kind: 'tool-call-update',
        status: 'scheduled',
        callId: 'test-call-id-2',
      },
      {
        kind: 'tool-call-update',
        status: 'scheduled',
        callId: 'test-call-id-2',
      },
      {
        kind: 'tool-call-update',
        status: 'executing',
        callId: 'test-call-id-2',
      },
      {
        kind: 'tool-call-update',
        status: 'success',
        callId: 'test-call-id-2',
      },
      // Final updates
      { kind: 'state-change', status: undefined, callId: undefined },
      { kind: 'text-content', status: undefined, callId: undefined },
    ];

    // Use `toContainEqual` for flexibility if other events are interspersed.
    expect(eventStream).toEqual(expect.arrayContaining(expectedFlow));

    assertUniqueFinalEventIsLast(events);
  });

  it('should handle tool calls that do not require approval', async () => {
    // First call yields the tool request
    sendMessageStreamSpy.mockImplementationOnce(async function* () {
      yield* [
        {
          type: ImperioEventType.ToolCallRequest,
          value: {
            callId: 'test-call-id-no-approval',
            name: 'test-tool-no-approval',
            args: {},
          },
        },
      ];
    });
    // Second call, after the tool runs, yields the final text
    sendMessageStreamSpy.mockImplementationOnce(async function* () {
      yield* [{ type: 'content', value: 'Tool executed successfully.' }];
    });

    const mockTool = new MockTool({
      name: 'test-tool-no-approval',
      displayName: 'Test Tool No Approval',
      execute: vi.fn().mockResolvedValue({
        llmContent: 'Tool executed successfully.',
        returnDisplay: 'Tool executed successfully.',
      }),
    });

    getToolRegistrySpy.mockReturnValue({
      getAllTools: vi.fn().mockReturnValue([mockTool]),
      getToolsByServer: vi.fn().mockReturnValue([]),
      getTool: vi.fn().mockReturnValue(mockTool),
    });

    const agent = authedAgent(app);
    const res = await agent
      .post('/')
      .send(
        createStreamMessageRequest(
          'run a tool without approval',
          'a2a-no-approval-test-message',
        ),
      )
      .set('Content-Type', 'application/json')
      .expect(200);

    const events = streamToSSEEvents(res.text);
    assertTaskCreationAndWorkingStatus(events);

    // Status update: working
    const workingEvent2 = events[2].result as TaskStatusUpdateEvent;
    expect(workingEvent2.kind).toBe('status-update');
    expect(workingEvent2.status.state).toBe('working');

    // Status update: tool-call-update (scheduled)
    const scheduledEvent1 = events[3].result as TaskStatusUpdateEvent;
    expect(scheduledEvent1.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(scheduledEvent1.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'scheduled',
          request: { callId: 'test-call-id-no-approval' },
        },
      },
    ]);

    // Status update: tool-call-update (scheduled)
    const scheduledEvent2 = events[4].result as TaskStatusUpdateEvent;
    expect(scheduledEvent2.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(scheduledEvent2.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'scheduled',
          request: { callId: 'test-call-id-no-approval' },
        },
      },
    ]);

    // Status update: tool-call-update (scheduled)
    const scheduledEvent3 = events[5].result as TaskStatusUpdateEvent;
    expect(scheduledEvent3.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(scheduledEvent3.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'scheduled',
          request: { callId: 'test-call-id-no-approval' },
        },
      },
    ]);

    // Status update: tool-call-update (executing)
    const executingEvent = events[6].result as TaskStatusUpdateEvent;
    expect(executingEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(executingEvent.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'executing',
          request: { callId: 'test-call-id-no-approval' },
        },
      },
    ]);

    // Status update: tool-call-update (success)
    const successEvent = events[7].result as TaskStatusUpdateEvent;
    expect(successEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(successEvent.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'success',
          request: { callId: 'test-call-id-no-approval' },
        },
      },
    ]);

    // Status update: working (before sending tool result to LLM)
    const workingEvent3 = events[8].result as TaskStatusUpdateEvent;
    expect(workingEvent3.kind).toBe('status-update');
    expect(workingEvent3.status.state).toBe('working');

    // Status update: text-content (final LLM response)
    const textContentEvent = events[9].result as TaskStatusUpdateEvent;
    expect(textContentEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'text-content',
    });
    expect(textContentEvent.status.message?.parts).toMatchObject([
      { text: 'Tool executed successfully.' },
    ]);

    assertUniqueFinalEventIsLast(events);
    expect(events.length).toBe(11);
  });

  it('should bypass tool approval in YOLO mode', async () => {
    // First call yields the tool request
    sendMessageStreamSpy.mockImplementationOnce(async function* () {
      yield* [
        {
          type: ImperioEventType.ToolCallRequest,
          value: {
            callId: 'test-call-id-yolo',
            name: 'test-tool-yolo',
            args: {},
          },
        },
      ];
    });
    // Second call, after the tool runs, yields the final text
    sendMessageStreamSpy.mockImplementationOnce(async function* () {
      yield* [{ type: 'content', value: 'Tool executed successfully.' }];
    });

    // Set approval mode to yolo
    getApprovalModeSpy.mockReturnValue(ApprovalMode.YOLO);

    const mockTool = new MockTool({
      name: 'test-tool-yolo',
      displayName: 'Test Tool YOLO',
      execute: vi.fn().mockResolvedValue({
        llmContent: 'Tool executed successfully.',
        returnDisplay: 'Tool executed successfully.',
      }),
    });

    getToolRegistrySpy.mockReturnValue({
      getAllTools: vi.fn().mockReturnValue([mockTool]),
      getToolsByServer: vi.fn().mockReturnValue([]),
      getTool: vi.fn().mockReturnValue(mockTool),
    });

    const agent = authedAgent(app);
    const res = await agent
      .post('/')
      .send(
        createStreamMessageRequest(
          'run a tool in yolo mode',
          'a2a-yolo-mode-test-message',
        ),
      )
      .set('Content-Type', 'application/json')
      .expect(200);

    const events = streamToSSEEvents(res.text);
    assertTaskCreationAndWorkingStatus(events);

    // Status update: working
    const workingEvent2 = events[2].result as TaskStatusUpdateEvent;
    expect(workingEvent2.kind).toBe('status-update');
    expect(workingEvent2.status.state).toBe('working');

    // Status update: tool-call-update (scheduled)
    const scheduledEvent = events[3].result as TaskStatusUpdateEvent;
    expect(scheduledEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(scheduledEvent.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'scheduled',
          request: { callId: 'test-call-id-yolo' },
        },
      },
    ]);

    // Status update: tool-call-update (scheduled)
    const awaitingEvent = events[4].result as TaskStatusUpdateEvent;
    expect(awaitingEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(awaitingEvent.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'scheduled',
          request: { callId: 'test-call-id-yolo' },
        },
      },
    ]);

    // Status update: tool-call-update (scheduled)
    const scheduledEvent3 = events[5].result as TaskStatusUpdateEvent;
    expect(scheduledEvent3.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(scheduledEvent3.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'scheduled',
          request: { callId: 'test-call-id-yolo' },
        },
      },
    ]);

    // Status update: tool-call-update (executing)
    const executingEvent = events[6].result as TaskStatusUpdateEvent;
    expect(executingEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(executingEvent.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'executing',
          request: { callId: 'test-call-id-yolo' },
        },
      },
    ]);

    // Status update: tool-call-update (success)
    const successEvent = events[7].result as TaskStatusUpdateEvent;
    expect(successEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'tool-call-update',
    });
    expect(successEvent.status.message?.parts).toMatchObject([
      {
        data: {
          status: 'success',
          request: { callId: 'test-call-id-yolo' },
        },
      },
    ]);

    // Status update: working (before sending tool result to LLM)
    const workingEvent3 = events[8].result as TaskStatusUpdateEvent;
    expect(workingEvent3.kind).toBe('status-update');
    expect(workingEvent3.status.state).toBe('working');

    // Status update: text-content (final LLM response)
    const textContentEvent = events[9].result as TaskStatusUpdateEvent;
    expect(textContentEvent.metadata?.['coderAgent']).toMatchObject({
      kind: 'text-content',
    });
    expect(textContentEvent.status.message?.parts).toMatchObject([
      { text: 'Tool executed successfully.' },
    ]);

    assertUniqueFinalEventIsLast(events);
    expect(events.length).toBe(11);
  });

  it('should include traceId in status updates when available', async () => {
    const traceId = 'test-trace-id';
    sendMessageStreamSpy.mockImplementation(async function* () {
      yield* [
        { type: 'content', value: 'Hello', traceId },
        { type: 'thought', value: { subject: 'Thinking...' }, traceId },
      ];
    });

    const agent = authedAgent(app);
    const res = await agent
      .post('/')
      .send(createStreamMessageRequest('hello', 'a2a-trace-id-test'))
      .set('Content-Type', 'application/json')
      .expect(200);

    const events = streamToSSEEvents(res.text);

    // The first two events are task-creation and working status
    const textContentEvent = events[2].result as TaskStatusUpdateEvent;
    expect(textContentEvent.kind).toBe('status-update');
    expect(textContentEvent.metadata?.['traceId']).toBe(traceId);

    const thoughtEvent = events[3].result as TaskStatusUpdateEvent;
    expect(thoughtEvent.kind).toBe('status-update');
    expect(thoughtEvent.metadata?.['traceId']).toBe(traceId);
  });

  describe('/listCommands', () => {
    it('should return a list of top-level commands', async () => {
      const mockCommands = [
        {
          name: 'test-command',
          description: 'A test command',
          topLevel: true,
          arguments: [{ name: 'arg1', description: 'Argument 1' }],
          subCommands: [
            {
              name: 'sub-command',
              description: 'A sub command',
              topLevel: false,
              execute: vi.fn(),
            },
          ],
          execute: vi.fn(),
        },
        {
          name: 'another-command',
          description: 'Another test command',
          topLevel: true,
          execute: vi.fn(),
        },
        {
          name: 'not-top-level',
          description: 'Not a top level command',
          topLevel: false,
          execute: vi.fn(),
        },
      ];

      const getAllCommandsSpy = vi
        .spyOn(commandRegistry, 'getAllCommands')
        .mockReturnValue(mockCommands);

      const agent = authedAgent(app);
      const res = await agent.get('/listCommands').expect(200);

      expect(res.body).toEqual({
        commands: [
          {
            name: 'test-command',
            description: 'A test command',
            arguments: [{ name: 'arg1', description: 'Argument 1' }],
            subCommands: [
              {
                name: 'sub-command',
                description: 'A sub command',
                arguments: [],
                subCommands: [],
              },
            ],
          },
          {
            name: 'another-command',
            description: 'Another test command',
            arguments: [],
            subCommands: [],
          },
        ],
      });

      expect(getAllCommandsSpy).toHaveBeenCalledOnce();
      getAllCommandsSpy.mockRestore();
    });

    it('should handle cyclic commands gracefully', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const cyclicCommand: Command = {
        name: 'cyclic-command',
        description: 'A cyclic command',
        topLevel: true,
        execute: vi.fn(),
        subCommands: [],
      };
      cyclicCommand.subCommands?.push(cyclicCommand); // Create cycle

      const getAllCommandsSpy = vi
        .spyOn(commandRegistry, 'getAllCommands')
        .mockReturnValue([cyclicCommand]);

      const agent = authedAgent(app);
      const res = await agent.get('/listCommands').expect(200);

      expect(res.body.commands[0].name).toBe('cyclic-command');
      expect(res.body.commands[0].subCommands).toEqual([]);

      expect(warnSpy).toHaveBeenCalledWith(
        'Command cyclic-command already inserted in the response, skipping',
      );

      getAllCommandsSpy.mockRestore();
      warnSpy.mockRestore();
    });
  });

  describe('/executeCommand', () => {
    const mockExtensions = [{ name: 'test-extension', version: '0.0.1' }];

    beforeEach(() => {
      getExtensionsSpy.mockReturnValue(mockExtensions);
    });

    afterEach(() => {
      getExtensionsSpy.mockClear();
    });

    it('should return extensions for valid command', async () => {
      const mockExtensionsCommand = {
        name: 'extensions list',
        description: 'a mock command',
        execute: vi.fn(async (context: CommandContext) => {
          // Simulate the actual command's behavior
          const extensions = context.config.getExtensions();
          return { name: 'extensions list', data: extensions };
        }),
      };
      vi.spyOn(commandRegistry, 'get').mockReturnValue(mockExtensionsCommand);

      const agent = authedAgent(app);
      const res = await agent
        .post('/executeCommand')
        .send({ command: 'extensions list', args: [] })
        .set('Content-Type', 'application/json')
        .expect(200);

      expect(res.body).toEqual({
        name: 'extensions list',
        data: mockExtensions,
      });
      expect(getExtensionsSpy).toHaveBeenCalled();
    });

    it('should return 404 for invalid command', async () => {
      vi.spyOn(commandRegistry, 'get').mockReturnValue(undefined);

      const agent = authedAgent(app);
      const res = await agent
        .post('/executeCommand')
        .send({ command: 'invalid command' })
        .set('Content-Type', 'application/json')
        .expect(404);

      expect(res.body.error).toBe('Command not found: invalid command');
      expect(getExtensionsSpy).not.toHaveBeenCalled();
    });

    it('should return 400 for missing command', async () => {
      const agent = authedAgent(app);
      await agent
        .post('/executeCommand')
        .send({ args: [] })
        .set('Content-Type', 'application/json')
        .expect(400);
      expect(getExtensionsSpy).not.toHaveBeenCalled();
    });

    it('should return 400 when request body is empty', async () => {
      const agent = authedAgent(app);
      const res = await agent.post('/executeCommand').expect(400);
      expect(res.body.error).toBe('Invalid "command" field.');
      expect(getExtensionsSpy).not.toHaveBeenCalled();
    });

    it('should return 400 if args is not an array', async () => {
      const agent = authedAgent(app);
      const res = await agent
        .post('/executeCommand')
        .send({ command: 'extensions.list', args: 'not-an-array' })
        .set('Content-Type', 'application/json')
        .expect(400);

      expect(res.body.error).toBe('"args" field must be an array.');
      expect(getExtensionsSpy).not.toHaveBeenCalled();
    });

    it('should execute a command that does not require a workspace when CODER_AGENT_WORKSPACE_PATH is not set', async () => {
      const mockCommand = {
        name: 'test-command',
        description: 'a mock command',
        execute: vi
          .fn()
          .mockResolvedValue({ name: 'test-command', data: 'success' }),
      };
      vi.spyOn(commandRegistry, 'get').mockReturnValue(mockCommand);

      vi.stubEnv('CODER_AGENT_WORKSPACE_PATH', '');
      const response = await authedAgent(app)
        .post('/executeCommand')
        .send({ command: 'test-command', args: [] });

      expect(response.status).toBe(200);
      expect(response.body.data).toBe('success');
    });

    it('should return 400 for a command that requires a workspace when CODER_AGENT_WORKSPACE_PATH is not set', async () => {
      const mockWorkspaceCommand = {
        name: 'workspace-command',
        description: 'A command that requires a workspace',
        requiresWorkspace: true,
        execute: vi
          .fn()
          .mockResolvedValue({ name: 'workspace-command', data: 'success' }),
      };
      vi.spyOn(commandRegistry, 'get').mockReturnValue(mockWorkspaceCommand);

      vi.stubEnv('CODER_AGENT_WORKSPACE_PATH', '');
      const response = await authedAgent(app)
        .post('/executeCommand')
        .send({ command: 'workspace-command', args: [] });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe(
        'Command "workspace-command" requires a workspace, but CODER_AGENT_WORKSPACE_PATH is not set.',
      );
    });

    it('should execute a command that requires a workspace when CODER_AGENT_WORKSPACE_PATH is set', async () => {
      const mockWorkspaceCommand = {
        name: 'workspace-command',
        description: 'A command that requires a workspace',
        requiresWorkspace: true,
        execute: vi
          .fn()
          .mockResolvedValue({ name: 'workspace-command', data: 'success' }),
      };
      vi.spyOn(commandRegistry, 'get').mockReturnValue(mockWorkspaceCommand);

      vi.stubEnv('CODER_AGENT_WORKSPACE_PATH', '/tmp/test-workspace');
      const response = await authedAgent(app)
        .post('/executeCommand')
        .send({ command: 'workspace-command', args: [] });

      expect(response.status).toBe(200);
      expect(response.body.data).toBe('success');
    });

    it('should include agentExecutor in context', async () => {
      const mockCommand = {
        name: 'context-check-command',
        description: 'checks context',
        execute: vi.fn(async (context: CommandContext) => {
          if (!context.agentExecutor) {
            throw new Error('agentExecutor missing');
          }
          return { name: 'context-check-command', data: 'success' };
        }),
      };
      vi.spyOn(commandRegistry, 'get').mockReturnValue(mockCommand);

      const agent = authedAgent(app);
      const res = await agent
        .post('/executeCommand')
        .send({ command: 'context-check-command', args: [] })
        .set('Content-Type', 'application/json')
        .expect(200);

      expect(res.body.data).toBe('success');
    });

    describe('/executeCommand streaming', () => {
      it('should execute a streaming command and stream back events', (done: (
        err?: unknown,
      ) => void) => {
        const executeSpy = vi.fn(async (context: CommandContext) => {
          context.eventBus?.publish({
            kind: 'status-update',
            status: { state: 'working' },
            taskId: 'test-task',
            contextId: 'test-context',
            final: false,
          });
          context.eventBus?.publish({
            kind: 'status-update',
            status: { state: 'completed' },
            taskId: 'test-task',
            contextId: 'test-context',
            final: true,
          });
          return { name: 'stream-test', data: 'done' };
        });

        const mockStreamCommand = {
          name: 'stream-test',
          description: 'A test streaming command',
          streaming: true,
          execute: executeSpy,
        };
        vi.spyOn(commandRegistry, 'get').mockReturnValue(mockStreamCommand);

        const agent = authedAgent(app);
        agent
          .post('/executeCommand')
          .send({ command: 'stream-test', args: [] })
          .set('Content-Type', 'application/json')
          .set('Accept', 'text/event-stream')
          .on('response', (res) => {
            let data = '';
            res.on('data', (chunk: Buffer) => {
              data += chunk.toString();
            });
            res.on('end', () => {
              try {
                const events = streamToSSEEvents(data);
                expect(events.length).toBe(2);
                expect(events[0].result).toEqual({
                  kind: 'status-update',
                  status: { state: 'working' },
                  taskId: 'test-task',
                  contextId: 'test-context',
                  final: false,
                });
                expect(events[1].result).toEqual({
                  kind: 'status-update',
                  status: { state: 'completed' },
                  taskId: 'test-task',
                  contextId: 'test-context',
                  final: true,
                });
                expect(executeSpy).toHaveBeenCalled();
                done();
              } catch (e) {
                done(e);
              }
            });
          })
          .end();
      });

      it('should handle non-streaming commands gracefully', async () => {
        const mockNonStreamCommand = {
          name: 'non-stream-test',
          description: 'A test non-streaming command',
          execute: vi
            .fn()
            .mockResolvedValue({ name: 'non-stream-test', data: 'done' }),
        };
        vi.spyOn(commandRegistry, 'get').mockReturnValue(mockNonStreamCommand);

        const agent = authedAgent(app);
        const res = await agent
          .post('/executeCommand')
          .send({ command: 'non-stream-test', args: [] })
          .set('Content-Type', 'application/json')
          .expect(200);

        expect(res.body).toEqual({ name: 'non-stream-test', data: 'done' });
      });
    });
  });

  describe('authentication', () => {
    it('rejects unauthenticated requests to custom routes', async () => {
      await request(app)
        .post('/executeCommand')
        .send({ command: 'extensions list', args: [] })
        .expect(401);
      await request(app).get('/listCommands').expect(401);
      await request(app).post('/tasks').send({}).expect(401);
    });

    it('rejects the old hardcoded example credentials', async () => {
      await request(app)
        .post('/executeCommand')
        .set('Authorization', 'Bearer valid-token')
        .send({ command: 'extensions list', args: [] })
        .expect(401);
      const basic = Buffer.from('admin:password').toString('base64');
      await request(app)
        .post('/executeCommand')
        .set('Authorization', `Basic ${basic}`)
        .send({ command: 'extensions list', args: [] })
        .expect(401);
    });

    it('rejects unauthenticated JSON-RPC requests', async () => {
      await request(app)
        .post('/')
        .send(createStreamMessageRequest('hello', 'a2a-unauthenticated'))
        .set('Content-Type', 'application/json')
        .expect(401);
    });

    it('serves the agent card without authentication', async () => {
      const res = await request(app)
        .get('/.well-known/agent-card.json')
        .expect(200);
      expect(res.body.security).toEqual([{ bearerAuth: [] }]);
      expect(res.body.securitySchemes).not.toHaveProperty('basicAuth');
    });
  });

  describe('main', () => {
    it('should listen on localhost only', async () => {
      const listenSpy = vi
        .spyOn(express.application, 'listen')
        .mockImplementation((...args: unknown[]) => {
          // Trigger the callback passed to listen
          const callback = args.find(
            (arg): arg is () => void => typeof arg === 'function',
          );
          if (callback) {
            callback();
          }

          return {
            address: () => ({ port: 1234 }),
            on: vi.fn(),
            once: vi.fn(),
            emit: vi.fn(),
          } as unknown as Server;
        });

      // Avoid process.exit if possible, or mock it if main might fail
      const exitSpy = vi
        .spyOn(process, 'exit')
        .mockImplementation(() => undefined as never);

      await main();

      expect(listenSpy).toHaveBeenCalledWith(
        expect.any(Number),
        'localhost',
        expect.any(Function),
      );

      listenSpy.mockRestore();
      exitSpy.mockRestore();
    });
  });

  describe('createApp V2 settings compatibility', () => {
    it('should read V2 security.folderTrust.enabled from loadSettings during app initialization', async () => {
      const settingsMod = await import('../config/settings.js');
      const coreMod = await import('@imperio-pro/imperio-pro-core');
      const configMod = await import('../config/config.js');

      const loadSettingsSpy = vi
        .spyOn(settingsMod, 'loadSettings')
        .mockReturnValue({
          security: {
            folderTrust: {
              enabled: false,
            },
          },
          logging: {
            level: 'debug',
          },
        });
      const checkPathTrustSpy = vi
        .spyOn(coreMod, 'checkPathTrust')
        .mockReturnValue({ isTrusted: true, source: 'file' });

      await createApp();

      expect(loadSettingsSpy).toHaveBeenCalled();
      expect(checkPathTrustSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          isFolderTrustEnabled: false,
        }),
      );
      expect(configMod.loadConfig).toHaveBeenCalledWith(
        expect.objectContaining({
          security: {
            folderTrust: {
              enabled: false,
            },
          },
        }),
        expect.anything(),
        'a2a-server',
        true,
        expect.any(String),
      );

      loadSettingsSpy.mockRestore();
      checkPathTrustSpy.mockRestore();
    });

    it('should mount express.json() before A2AExpressApp.setupRoutes so SDK routes receive parsed req.body', async () => {
      const sdkExpressMod = await import('@a2a-js/sdk/server/express');
      const originalSetupRoutes =
        sdkExpressMod.A2AExpressApp.prototype.setupRoutes;

      const setupRoutesSpy = vi
        .spyOn(sdkExpressMod.A2AExpressApp.prototype, 'setupRoutes')
        .mockImplementation(function (
          this: InstanceType<typeof sdkExpressMod.A2AExpressApp>,
          expressApp,
          baseUrl,
          middlewares,
          agentCardPath,
        ) {
          expressApp.post('/__sdk_route_body_probe', (req, res) => {
            res.status(200).json({ parsedBody: req.body ?? null });
          });
          return originalSetupRoutes.call(
            this,
            expressApp,
            baseUrl,
            middlewares,
            agentCardPath,
          );
        });

      try {
        const testApp = await createApp();
        const payload = {
          jsonrpc: '2.0',
          id: 1,
          method: 'message/send',
          params: {
            message: {
              kind: 'message',
              role: 'user',
              parts: [{ kind: 'text', text: 'hello' }],
              messageId: 'probe-msg-1',
            },
          },
        };

        const res = await authedAgent(testApp)
          .post('/__sdk_route_body_probe')
          .set('Content-Type', 'application/json')
          .send(payload)
          .expect(200);

        expect(res.body).toEqual({ parsedBody: payload });
      } finally {
        setupRoutesSpy.mockRestore();
      }
    });
  });
});

describe('Panel routes', () => {
  let app: express.Express;
  let server: Server;
  // Executor falso: registra os especialistas invocados pelo fluxo
  // autônomo e conclui cada etapa com evidência, sem modelo real.
  const flowCalls: string[] = [];

  beforeAll(async () => {
    // The mocked config storage points stateDir at os.tmpdir();
    // drop any flow checkpoint from a previous run so boot does
    // not restore a stale active flow into these tests.
    fs.rmSync(path.join(os.tmpdir(), 'panel-flow.json'), { force: true });
    fs.rmSync(path.join(os.tmpdir(), 'panel-connector-tasks.json'), {
      force: true,
    });
    app = await createApp({
      flowAgentRunner: {
        runSpecialist: async (owner) => {
          flowCalls.push(owner);
          return `relatório de ${owner}`;
        },
      },
    });
    server = app.listen(0);
  });

  afterAll(
    () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  );

  it('serves GET /panel HTML without a token, with security headers and no data', async () => {
    const res = await request(app).get('/panel').expect(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.headers['content-security-policy']).toContain(
      "frame-ancestors 'none'",
    );
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cache-control']).toContain('no-store');
    expect(res.text).toContain('Painel Unificado');
    expect(res.text).not.toContain(TEST_AUTH_TOKEN);
  });

  it('requires auth for panel state/events and serves state with no-store', async () => {
    await request(app).get('/panel/state').expect(401);
    await request(app).get('/panel/events').expect(401);
    await request(app)
      .post('/panel/flow/start')
      .send({ objective: 'x' })
      .expect(401);
    await request(app).post('/panel/flow/retry').send({}).expect(401);

    const res = await authedAgent(app).get('/panel/state').expect(200);
    expect(res.headers['cache-control']).toContain('no-store');
    expect(res.body.specialists.agents).toHaveLength(8);
    expect(typeof res.body.specialists.objective).toBe('string');
    expect(res.body).toHaveProperty('flow');
    expect(res.body.approvals.pending).toEqual(expect.arrayContaining([]));
  });

  it('streams the first SSE event to an authenticated client', async () => {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('no port');
    const controller = new AbortController();
    const res = await fetch(`http://127.0.0.1:${address.port}/panel/events`, {
      headers: { Authorization: `Bearer ${TEST_AUTH_TOKEN}` },
      signal: controller.signal,
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const reader = res.body!.getReader();
    // The first SSE event can span several chunks (panel state is large);
    // accumulate until the terminating blank line before parsing.
    const decoder = new TextDecoder();
    let chunk = '';
    while (!chunk.includes('\n\n')) {
      const { value, done } = await reader.read();
      if (done) break;
      chunk += decoder.decode(value, { stream: true });
    }
    expect(chunk.startsWith('data: ')).toBe(true);
    expect(JSON.parse(chunk.slice(6).split('\n')[0])).toHaveProperty(
      'specialists',
    );
    await reader.cancel();
    controller.abort();
  });

  it('validates approvals: 400 bad body, 404 unknown task, 409 not pending', async () => {
    const agent = authedAgent(app);
    await agent
      .post('/panel/approvals')
      .send({ taskId: 't', callId: 'c', outcome: 'proceed_always' })
      .expect(400);
    await agent
      .post('/panel/approvals')
      .send({ taskId: 'no-such-task', callId: 'c', outcome: 'cancel' })
      .expect(404);
    const created = await agent.post('/tasks').send({}).expect(201);
    const taskId = created.body as string;
    expect(typeof taskId).toBe('string');
    await agent
      .post('/panel/approvals')
      .send({ taskId, callId: 'not-pending', outcome: 'proceed_once' })
      .expect(409);
  });

  it('validates flow start input', async () => {
    const agent = authedAgent(app);
    await agent.post('/panel/flow/start').send({}).expect(400);
    await agent
      .post('/panel/flow/start')
      .send({ objective: '   ' })
      .expect(400);
    await agent
      .post('/panel/flow/start')
      .send({ objective: 'x'.repeat(501) })
      .expect(400);
    await agent
      .post('/panel/flow/start')
      .send({ objective: 'ok', policy: { bogus: 'auto' } })
      .expect(400);
    await agent
      .post('/panel/flow/start')
      .send({ objective: 'ok', policy: { edit: 'sometimes' } })
      .expect(400);
    await agent
      .post('/panel/flow/start')
      .send({ objective: 'ok', policy: 'auto' })
      .expect(400);
    await agent
      .post('/panel/flow/complete')
      .send({ evidence: 'x' })
      .expect(409);
    await agent.post('/panel/flow/retry').send({}).expect(409);
  });

  it('runs the flow automatically invoking specialists until the publish gate', async () => {
    const agent = authedAgent(app);
    const flowState = async () => {
      const res = await agent.get('/panel/state').expect(200);
      return res.body.flow as {
        state: string;
        waitingApproval: string | null;
        steps: Array<{ id: string; state: string; evidence?: string }>;
      };
    };
    const waitFor = async (
      predicate: (f: Awaited<ReturnType<typeof flowState>>) => boolean,
    ) => {
      for (let i = 0; i < 100; i++) {
        const flow = await flowState();
        if (predicate(flow)) return flow;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      throw new Error('flow did not reach expected state');
    };

    const started = await agent
      .post('/panel/flow/start')
      .send({ objective: 'Corrigir o painel', policy: { edit: 'approval' } })
      .expect(201);
    expect(started.body.flow.objective).toBe('Corrigir o painel');

    // Roda sozinho (arquiteto ×3) e para na política da etapa edit.
    let flow = await waitFor((f) => f.waitingApproval === 'edit');
    expect(flowCalls).toEqual(['architect', 'architect', 'architect']);

    // Já há fluxo ativo: segundo start é 409. Conclusão manual não
    // se aplica com executor automático; retry sem falha é 409.
    await agent
      .post('/panel/flow/start')
      .send({ objective: 'outro' })
      .expect(409);
    await agent.post('/panel/flow/complete').send({ evidence: '' }).expect(400);
    await agent
      .post('/panel/flow/complete')
      .send({ evidence: 'manual' })
      .expect(409);
    await agent.post('/panel/flow/retry').send({}).expect(409);
    await agent
      .post('/panel/flow/authorize')
      .send({ step: 'bogus', approved: true })
      .expect(400);
    await agent
      .post('/panel/flow/authorize')
      .send({ step: 'publish', approved: true })
      .expect(409);

    // Autorizar edit retoma sozinho: programador, testes+segurança,
    // supervisor revisa e para no gate de publicação.
    await agent
      .post('/panel/flow/authorize')
      .send({ step: 'edit', approved: true })
      .expect(200);
    flow = await waitFor((f) => f.waitingApproval === 'publish');
    expect(flowCalls).toEqual([
      'architect',
      'architect',
      'architect',
      'programmer',
      'test_engineer',
      'security_reviewer',
      'supervisor',
    ]);
    expect(flow.steps.find((s) => s.id === 'validate')?.evidence).toContain(
      'Segurança: relatório de security_reviewer',
    );

    // Autorizar publicar invoca o supervisor e fecha o fluxo.
    await agent
      .post('/panel/flow/authorize')
      .send({ step: 'publish', approved: true })
      .expect(200);
    flow = await waitFor((f) => f.state === 'done');
    expect(flowCalls.at(-1)).toBe('supervisor');

    // Checkpoint persistido no stateDir a cada transição.
    const checkpoint = JSON.parse(
      fs.readFileSync(path.join(os.tmpdir(), 'panel-flow.json'), 'utf8'),
    ) as { state: string; objective: string };
    expect(checkpoint.state).toBe('done');
    expect(checkpoint.objective).toBe('Corrigir o painel');

    // Fluxo terminal libera um novo start; negar no publish cancela.
    await agent
      .post('/panel/flow/start')
      .send({ objective: 'segundo fluxo' })
      .expect(201);
    await waitFor((f) => f.waitingApproval === 'publish');
    await agent
      .post('/panel/flow/authorize')
      .send({ step: 'publish', approved: false })
      .expect(200);
    flow = await waitFor((f) => f.state === 'cancelled');
    expect(flow.steps.find((s) => s.id === 'publish')?.state).toBe('blocked');
  });
  it('connector task: agent prepares, user authorizes, agent executes', async () => {
    const agent = authedAgent(app);
    await request(app)
      .post('/panel/connectors/task/start')
      .send({})
      .expect(401);
    await agent
      .post('/panel/connectors/task/start')
      .send({
        connectorId: 'nope',
        agentId: 'programmer',
        kind: 'contract',
        objective: 'x',
      })
      .expect(404);
    await agent
      .post('/panel/connectors/task/start')
      .send({
        connectorId: 'hostinger',
        agentId: 'supervisor',
        kind: 'contract',
        objective: 'x',
      })
      .expect(409);

    const started = await agent
      .post('/panel/connectors/task/start')
      .send({
        connectorId: 'registro-br',
        agentId: 'programmer',
        kind: 'register',
        objective: 'Registrar domínio exemplo.com.br',
      })
      .expect(201);
    const taskId = started.body.task.id as string;
    expect(started.body.task.status).toBe('preparing');

    const waitTask = async (status: string) => {
      for (let i = 0; i < 100; i++) {
        const res = await agent.get('/panel/state').expect(200);
        const task = (
          res.body.connectorTasks as Array<{
            id: string;
            status: string;
            evidence?: string;
          }>
        ).find((t) => t.id === taskId);
        if (task?.status === status) return task;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      throw new Error(`connector task did not reach ${status}`);
    };

    // Agente prepara sozinho e para aguardando o usuário.
    const prepared = await waitTask('awaiting-authorization');
    expect(prepared).toBeTruthy();
    expect(flowCalls.at(-1)).toBe('programmer');

    // Autorizar executa (cadastro pode rodar com conector desligado:
    // criar a conta é o objetivo) e fecha com evidência.
    await agent
      .post('/panel/connectors/task/authorize')
      .send({ id: taskId, approved: true })
      .expect(200);
    const done = await waitTask('done');
    expect(done.evidence).toContain('relatório de programmer');

    // Negar cancela sem executar.
    const second = await agent
      .post('/panel/connectors/task/start')
      .send({
        connectorId: 'gmail',
        agentId: 'documentation_writer',
        kind: 'message',
        objective: 'Enviar e-mail pedindo orçamento',
      })
      .expect(201);
    const secondId = second.body.task.id as string;
    for (let i = 0; i < 100; i++) {
      const res = await agent.get('/panel/state').expect(200);
      const task = (
        res.body.connectorTasks as Array<{ id: string; status: string }>
      ).find((t) => t.id === secondId);
      if (task?.status === 'awaiting-authorization') break;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    await agent
      .post('/panel/connectors/task/authorize')
      .send({ id: secondId, approved: false })
      .expect(200);
    const state = await agent.get('/panel/state').expect(200);
    const denied = (
      state.body.connectorTasks as Array<{ id: string; status: string }>
    ).find((t) => t.id === secondId);
    expect(denied?.status).toBe('denied');
    // Cadastro concluído após confirmação: conector confirmado
    // (libera quando a credencial for detectada).
    const registro = (
      state.body.connectors as Array<{
        id: string;
        confirmedByUser?: boolean;
        accessReleased?: boolean;
      }>
    ).find((c) => c.id === 'registro-br');
    expect(registro?.confirmedByUser).toBe(true);

    // Antes da confirmação nenhum agente acessa: VS Code local
    // nasce detectado mas travado; confirmar libera, revogar trava.
    const vscodeBefore = (
      state.body.connectors as Array<{
        id: string;
        state: string;
        accessReleased?: boolean;
      }>
    ).find((c) => c.id === 'vscode');
    expect(vscodeBefore?.state).toBe('connected');
    expect(vscodeBefore?.accessReleased).toBe(false);
    await request(app)
      .post('/panel/connectors/confirm')
      .send({ connectorId: 'vscode', confirmed: true })
      .expect(401);
    const confirmedRes = await agent
      .post('/panel/connectors/confirm')
      .send({ connectorId: 'vscode', confirmed: true })
      .expect(200);
    expect(confirmedRes.body.accessReleased).toBe(true);
    const revokedRes = await agent
      .post('/panel/connectors/confirm')
      .send({ connectorId: 'vscode', confirmed: false })
      .expect(200);
    expect(revokedRes.body.accessReleased).toBe(false);
    await agent
      .post('/panel/connectors/confirm')
      .send({ connectorId: 'nope', confirmed: true })
      .expect(404);

    // Catálogo expandido aparece no estado.
    const ids = (state.body.connectors as Array<{ id: string }>).map(
      (c) => c.id,
    );
    for (const id of [
      'aws-s3',
      'hostinger',
      'registro-br',
      'wordpress',
      'gmail',
    ]) {
      expect(ids).toContain(id);
    }
  });
});
