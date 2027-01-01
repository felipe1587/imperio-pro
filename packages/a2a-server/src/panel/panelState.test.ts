/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { OperationLog } from './operationLog.js';
import { buildPanelState, type PanelDeps } from './panelState.js';
import { PANEL_HTML } from './panelPage.js';
import { ResourceHistory } from './resourceHistory.js';

function deps(overrides: Partial<PanelDeps> = {}): PanelDeps {
  const operationLog = new OperationLog();
  operationLog.record('server', 'Servidor A2A iniciado');
  return {
    agentName: 'Imperio Pro SDLC Agent',
    listTasks: async () => [
      { id: 't1', contextId: 'c1', state: 'working', model: 'm1' },
      { id: 't2', contextId: 'c1', state: 'input-required', model: 'm1' },
      { id: 't3', contextId: 'c2', state: 'completed', model: 'm1' },
    ],
    operationLog,
    configuredModel: 'modelo-local',
    provider: 'imperio-local',
    localEndpoint: 'http://127.0.0.1:11434',
    probeLocalModels: async () => ['modelo-local'],
    tools: [{ name: 'read_file', description: 'Lê arquivo' }],
    approvalMode: 'default',
    workspace: '/tmp/ws',
    trusted: true,
    sandboxEnabled: true,
    listPendingApprovals: () => [
      { taskId: 't2', callId: 'call-1', type: 'exec', title: 'Confirm: shell' },
    ],
    resourceHistory: new ResourceHistory(3, 0),
    ...overrides,
  };
}

describe('buildPanelState', () => {
  it('aggregates agents, tasks, approvals, models, tools, history, resources and environment', async () => {
    const state = await buildPanelState(deps());
    expect(state.agents[0]).toMatchObject({
      state: 'working',
      activeTasks: 2,
      totalTasks: 3,
    });
    expect(state.tasks.running.map((t) => t.id)).toEqual(['t1', 't2']);
    expect(state.tasks.byState).toEqual({
      working: 1,
      'input-required': 1,
      completed: 1,
    });
    expect(state.approvals.pending).toEqual([
      { taskId: 't2', callId: 'call-1', type: 'exec', title: 'Confirm: shell' },
    ]);
    expect(state.resources.history.length).toBeGreaterThan(0);
    expect(state.models).toMatchObject({
      provider: 'imperio-local',
      localReachable: true,
      localModels: ['modelo-local'],
    });
    expect(state.tools).toHaveLength(1);
    expect(state.history[0].kind).toBe('server');
    expect(state.resources.cpuCount).toBeGreaterThan(0);
    expect(state.environment.workspace).toBe('/tmp/ws');
  });

  it('reports local model server unreachable without failing', async () => {
    const state = await buildPanelState(
      deps({ probeLocalModels: async () => null }),
    );
    expect(state.models.localReachable).toBe(false);
    expect(state.models.localModels).toEqual([]);
  });

  it('survives task listing failure', async () => {
    const state = await buildPanelState(
      deps({
        listTasks: async () => {
          throw new Error('boom');
        },
      }),
    );
    expect(state.tasks.total).toBe(0);
    expect(state.agents[0].state).toBe('idle');
  });
});

describe('OperationLog', () => {
  it('is bounded and returns most recent first', () => {
    const log = new OperationLog();
    for (let i = 0; i < 250; i++) log.record('op', `n${i}`);
    expect(log.size).toBe(200);
    expect(log.list(2).map((e) => e.detail)).toEqual(['n249', 'n248']);
  });
});

describe('ResourceHistory', () => {
  it('is bounded and throttles samples', () => {
    const history = new ResourceHistory(3, 4000);
    history.maybeSample(1000);
    history.maybeSample(2000); // too soon, ignored
    expect(history.size).toBe(1);
    for (let i = 0; i < 5; i++) history.maybeSample(10000 + i * 5000);
    expect(history.size).toBe(3);
    expect(history.list()[0].rssMb).toBeGreaterThan(0);
  });
});

describe('PANEL_HTML', () => {
  it('contains every panel section in pt-BR', () => {
    for (const section of [
      'Agentes ativos',
      'Tarefas em execução',
      'Histórico de operações',
      'Modelos conectados',
      'Consumo de recursos',
      'Ferramentas disponíveis',
      'Aprovações pendentes',
      'Estado do ambiente',
    ]) {
      expect(PANEL_HTML).toContain(section);
    }
    expect(PANEL_HTML).toContain('Aprovar');
    expect(PANEL_HTML).toContain('Rejeitar');
    expect(PANEL_HTML).toContain('/panel/events');
  });
});

describe('central de agentes especializados no painel', () => {
  it('repassa o snapshot dos especialistas e a página tem os cards', async () => {
    const state = await buildPanelState(
      deps({
        specialists: {
          objective: 'entrega X',
          overallProgress: 42,
          agents: [
            {
              id: 'architect',
              displayName: 'Agente Arquiteto',
              responsibility: 'Desenha a solução',
              stage: 1,
              color: '#4ade80',
              readOnly: true,
              state: 'done',
              progress: 100,
            },
          ],
        },
      }),
    );
    expect(state.specialists?.overallProgress).toBe(42);
    expect(PANEL_HTML).toContain('catraca girando');
    expect(PANEL_HTML).toContain('confirmação de giro');
    expect(PANEL_HTML).toContain('recebendo energia de');
    expect(state.specialists?.agents[0].displayName).toBe('Agente Arquiteto');
    expect(PANEL_HTML).toContain('Central de agentes especializados');
    expect(PANEL_HTML).toContain('agent-card');
  });

  it('sem snapshot, specialists é null (nada duplicado)', async () => {
    const state = await buildPanelState(deps());
    expect(state.specialists).toBeNull();
  });
});
