/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it, vi } from 'vitest';
import {
  AutonomousFlow,
  MessageBusType,
  type CompletedToolCall,
  type SpecialistId,
} from '@imperio-pro/imperio-pro-core';
import {
  buildFlowStepPrompt,
  createFlowHandlers,
  extractToolEvidence,
  TaskFlowAgentRunner,
  type FlowAgentRunner,
} from './flowExecutor.js';

describe('createFlowHandlers', () => {
  it('runs the whole pipeline invoking each step owner until the publish gate', async () => {
    const calls: SpecialistId[] = [];
    const runner: FlowAgentRunner = {
      runSpecialist: async (owner) => {
        calls.push(owner);
        return `relatório de ${owner}`;
      },
    };
    const flow = new AutonomousFlow('Corrigir o painel', {
      handlers: createFlowHandlers(runner),
    });

    // Roda sozinho etapa a etapa e para no gate de publicação.
    await expect(flow.run()).resolves.toBe('waiting-approval');
    expect(flow.snapshot().waitingApproval).toBe('publish');
    expect(calls).toEqual([
      'architect',
      'architect',
      'architect',
      'programmer',
      // Verificar = testes + segurança (quem fez não confere).
      'test_engineer',
      'security_reviewer',
      'supervisor',
    ]);
    const validate = flow.snapshot().steps.find((s) => s.id === 'validate');
    expect(validate?.evidence).toContain('Testes: relatório de test_engineer');
    expect(validate?.evidence).toContain(
      'Segurança: relatório de security_reviewer',
    );

    // Autorizar publicar invoca o supervisor e fecha o fluxo.
    await expect(flow.authorize('publish', true)).resolves.toBe('done');
    expect(calls.at(-1)).toBe('supervisor');
  });

  it('denying publish cancels without invoking the supervisor again', async () => {
    const runner: FlowAgentRunner = {
      runSpecialist: async (owner) => `ok ${owner}`,
    };
    const flow = new AutonomousFlow('Objetivo', {
      handlers: createFlowHandlers(runner),
    });
    await flow.run();
    await expect(flow.authorize('publish', false)).resolves.toBe('cancelled');
  });

  it('failure records and retry re-invokes the owner', async () => {
    let attempts = 0;
    const runner: FlowAgentRunner = {
      runSpecialist: async (owner) => {
        if (owner === 'programmer' && attempts++ === 0) {
          throw new Error('modelo caiu');
        }
        return `ok ${owner}`;
      },
    };
    const flow = new AutonomousFlow('Objetivo', {
      handlers: createFlowHandlers(runner),
    });
    await expect(flow.run()).resolves.toBe('failed');
    await expect(flow.retry()).resolves.toBe('waiting-approval');
  });

  it('empty specialist report fails the step instead of faking evidence', async () => {
    const runner: FlowAgentRunner = { runSpecialist: async () => '  ' };
    const flow = new AutonomousFlow('Objetivo', {
      handlers: createFlowHandlers(runner),
    });
    await expect(flow.run()).resolves.toBe('failed');
    expect(flow.snapshot().steps[0].evidence).toContain('sem relatório');
  });

  it('prompt carries objective, step instruction and previous evidence', () => {
    const prompt = buildFlowStepPrompt({
      objective: 'Corrigir login',
      step: { id: 'edit', label: 'Alterar', detail: 'Criar as alterações' },
      previousEvidence: { identify: 'bug no token' },
    });
    expect(prompt).toContain('Corrigir login');
    expect(prompt).toContain('bug no token');
    expect(prompt).toContain('Crie as alterações');
  });
});

describe('extractToolEvidence', () => {
  const base = {
    request: { callId: 'c1', name: 'invoke_agent', args: {} },
  } as CompletedToolCall;

  it('extracts text parts from a successful call', () => {
    const call = {
      ...base,
      status: 'success',
      response: {
        callId: 'c1',
        responseParts: [{ text: 'relatório final' }],
        resultDisplay: undefined,
        error: undefined,
        errorType: undefined,
      },
    } as unknown as CompletedToolCall;
    expect(extractToolEvidence(call)).toBe('relatório final');
  });

  it('throws on error and cancelled calls', () => {
    const errored = {
      ...base,
      status: 'error',
      response: {
        callId: 'c1',
        responseParts: [],
        resultDisplay: undefined,
        error: new Error('boom'),
        errorType: undefined,
      },
    } as unknown as CompletedToolCall;
    expect(() => extractToolEvidence(errored)).toThrow('boom');

    const cancelled = {
      ...base,
      status: 'cancelled',
      response: {
        callId: 'c1',
        responseParts: [],
        resultDisplay: undefined,
        error: undefined,
        errorType: undefined,
      },
    } as unknown as CompletedToolCall;
    expect(() => extractToolEvidence(cancelled)).toThrow('cancelada');
  });
});

describe('TaskFlowAgentRunner', () => {
  function fakeTask() {
    const listeners = new Map<string, Array<(event: never) => void>>();
    const completed: CompletedToolCall[] = [];
    const task = {
      id: 'panel-flow-test',
      contextId: 'ctx',
      pendingToolConfirmationDetails: new Map(),
      pendingCorrelationIds: new Map(),
      config: {
        messageBus: {
          subscribe: (type: string, listener: (event: never) => void) => {
            listeners.set(type, [...(listeners.get(type) ?? []), listener]);
          },
        },
      },
      scheduleToolCalls: vi.fn(async (requests: Array<{ callId: string }>) => {
        // Subagente pede aprovação de ferramenta (scheduler próprio)
        // e depois conclui, como no caminho real.
        const emit = (event: unknown) => {
          for (const listener of listeners.get(
            MessageBusType.TOOL_CALLS_UPDATE,
          ) ?? []) {
            listener(event as never);
          }
        };
        emit({
          type: MessageBusType.TOOL_CALLS_UPDATE,
          schedulerId: 'subagent-prompt-1',
          toolCalls: [
            {
              status: 'awaiting_approval',
              request: { callId: 'tool-1', name: 'run_shell_command' },
              confirmationDetails: {
                type: 'exec',
                title: 'Executar comando',
                command: 'npm test',
              },
              correlationId: 'corr-1',
            },
          ],
        });
        completed.push({
          status: 'success',
          request: {
            callId: requests[0].callId,
            name: 'invoke_agent',
            args: {},
          },
          response: {
            callId: requests[0].callId,
            responseParts: [{ text: 'evidência do especialista' }],
            resultDisplay: undefined,
            error: undefined,
            errorType: undefined,
          },
        } as unknown as CompletedToolCall);
      }),
      getAndClearCompletedTools: () => completed.splice(0),
      cancelPendingTools: vi.fn(),
    };
    return task;
  }

  it('schedules invoke_agent, mirrors subagent approval for the panel and returns evidence', async () => {
    const task = fakeTask();
    const createTask = vi.fn(async () => ({ task, id: task.id }));
    const heartbeat = vi.fn();
    const runner = new TaskFlowAgentRunner({
      agentExecutor: { createTask } as never,
      workspaceRoot: '/workspace',
      coordinator: { heartbeat } as never,
      pollMs: 1,
    });

    const evidence = await runner.runSpecialist(
      'programmer',
      'faça a alteração',
      () => {},
    );
    expect(evidence).toBe('evidência do especialista');
    // Task dedicada sem autoExecute: aprovação passa pelo usuário.
    expect(createTask).toHaveBeenCalledWith(
      expect.stringContaining('panel-flow-'),
      expect.any(String),
      expect.objectContaining({ autoExecute: false }),
    );
    expect(task.scheduleToolCalls).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          name: 'invoke_agent',
          args: { agent_name: 'programmer', prompt: 'faça a alteração' },
        }),
      ],
      expect.any(AbortSignal),
    );
    // Aprovação do subagente espelhada p/ o painel aprovar.
    expect(task.pendingToolConfirmationDetails.get('tool-1')).toMatchObject({
      type: 'exec',
      command: 'npm test',
    });
    expect(task.pendingCorrelationIds.get('tool-1')).toBe('corr-1');
  });

  it('times out and cancels pending tools when the specialist hangs', async () => {
    const task = fakeTask();
    task.scheduleToolCalls = vi.fn(async () => {});
    task.getAndClearCompletedTools = () => [];
    const runner = new TaskFlowAgentRunner({
      agentExecutor: {
        createTask: async () => ({ task, id: task.id }),
      } as never,
      workspaceRoot: '/workspace',
      pollMs: 1,
      timeoutMs: 5,
    });
    await expect(
      runner.runSpecialist('architect', 'pense', () => {}),
    ).rejects.toThrow('orçamento de tempo');
    expect(task.cancelPendingTools).toHaveBeenCalled();
  });
});
