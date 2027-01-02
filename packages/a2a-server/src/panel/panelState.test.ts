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
          lab: {
            network: 'off',
            syntheticDomain: 'lab.invalid',
            activeSessions: 0,
            labTools: ['evilginx2'],
          },
          agents: [
            {
              id: 'codebase_investigator',
              displayName: 'Agente Investigador Geral',
              responsibility: 'Investiga qualquer situação',
              stage: 0,
              color: '#22d3ee',
              readOnly: true,
              optional: true,
              state: 'pending',
              progress: 0,
            },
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
    expect(state.specialists?.lab?.network).toBe('off');
    expect(PANEL_HTML).toContain('catraca girando');
    expect(PANEL_HTML).toContain('confirmação de giro');
    expect(PANEL_HTML).toContain('recebendo energia de');
    expect(state.specialists?.agents[0].displayName).toBe(
      'Agente Investigador Geral',
    );
    expect(PANEL_HTML).toContain('Central de agentes especializados');
    expect(PANEL_HTML).toContain('agent-card');
  });

  it('sem snapshot, specialists é null (nada duplicado)', async () => {
    const state = await buildPanelState(deps());
    expect(state.specialists).toBeNull();
  });
});

describe('caps do payload e isolamento de seções', () => {
  it('corta agenda/decisões/módulos/issues nos últimos N com contagens', async () => {
    const agendaItem = (i: number) => ({
      title: `item ${i}`,
      owner: 'programmer',
      status: 'todo',
      evidence: 'e'.repeat(1000),
    });
    const state = await buildPanelState(
      deps({
        specialists: {
          objective: 'entrega',
          overallProgress: 10,
          agents: [],
          agenda: {
            done: Array.from({ length: 35 }, (_, i) => agendaItem(i)),
            pending: Array.from({ length: 25 }, (_, i) => agendaItem(i)),
            resolved: [],
            blocked: [],
          },
        },
        intelligence: {
          health: { score: 80, grade: 'B' },
          totals: { files: 1, lines: 1, functions: 1, links: 1 },
          modules: Array.from({ length: 45 }, (_, i) => ({
            name: `mod-${i}`,
            files: i,
            lines: i,
            dependsOn: Array.from({ length: 30 }, (_, j) => `dep-${j}`),
            usedBy: [],
          })),
          features: Array.from({ length: 40 }, (_, i) => ({
            name: `feat-${i}`,
            files: i,
          })),
          issues: Array.from({ length: 50 }, (_, i) => ({
            kind: 'cycle',
            severity: 'high',
            message: `issue ${i} ${'x'.repeat(1000)}`,
          })),
          decisions: Array.from({ length: 60 }, (_, i) => `decisão ${i}`),
          scannedAt: new Date().toISOString(),
        },
      }),
    );
    expect(state.specialists?.agenda?.done).toHaveLength(20);
    expect(state.specialists?.agenda?.done[19].title).toBe('item 34');
    expect(state.specialists?.agenda?.counts).toMatchObject({
      done: 35,
      pending: 25,
    });
    expect(
      state.specialists?.agenda?.done[0].evidence?.length,
    ).toBeLessThanOrEqual(301);
    expect(state.intelligence?.modules).toHaveLength(30);
    expect(state.intelligence?.modulesTotal).toBe(45);
    expect(state.intelligence?.modules[0].name).toBe('mod-44');
    expect(state.intelligence?.modules[0].dependsOn).toHaveLength(20);
    expect(state.intelligence?.featuresTotal).toBe(40);
    expect(state.intelligence?.issues).toHaveLength(30);
    expect(state.intelligence?.issuesTotal).toBe(50);
    expect(state.intelligence?.decisions).toHaveLength(20);
    expect(state.intelligence?.decisions[19]).toBe('decisão 59');
    expect(state.intelligence?.decisionsTotal).toBe(60);
  });

  it('seção quebrada degrada sozinha e avisa via onSectionError', async () => {
    const errors: string[] = [];
    const state = await buildPanelState(
      deps({
        listPendingApprovals: () => {
          throw new Error('boom');
        },
        onSectionError: (section) => errors.push(section),
      }),
    );
    expect(state.approvals.pending).toEqual([]);
    expect(errors).toContain('approvals');
    expect(state.tasks.total).toBe(3);
  });

  it('repassa o resumo seguro da aprovação', async () => {
    const state = await buildPanelState(
      deps({
        listPendingApprovals: () => [
          {
            taskId: 't2',
            callId: 'call-1',
            type: 'exec',
            title: 'Confirm: shell',
            summary: 'Comando: npm test',
          },
        ],
      }),
    );
    expect(state.approvals.pending[0].summary).toBe('Comando: npm test');
    expect(PANEL_HTML).toContain('a.summary');
    expect(PANEL_HTML).toContain('data-flow-start');
    expect(PANEL_HTML).toContain('data-flow-complete');
    expect(PANEL_HTML).toContain('data-flow-retry');
    expect(PANEL_HTML).toContain('aguardando executor');
    expect(PANEL_HTML).toContain('reader.cancel()');
  });
});
