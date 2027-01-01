/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  SPECIALIST_AGENTS,
  SpecialistCoordinator,
  specialistAgentDefinitions,
} from './specialists.js';
import {
  EDIT_TOOL_NAME,
  SHELL_TOOL_NAME,
  WRITE_FILE_TOOL_NAME,
} from '../tools/tool-names.js';

describe('central de agentes especializados', () => {
  it('define os 7 especialistas sem duplicar nomes existentes', () => {
    expect(SPECIALIST_AGENTS.map((a) => a.id)).toEqual([
      'architect',
      'programmer',
      'security_reviewer',
      'test_engineer',
      'documentation_writer',
      'optimizer',
      'supervisor',
    ]);
    const existing = ['codebase_investigator', 'generalist', 'cli_help'];
    for (const agent of SPECIALIST_AGENTS) {
      expect(existing).not.toContain(agent.id);
      expect(agent.responsibility.length).toBeGreaterThan(10);
      expect(agent.systemPrompt).toContain('nunca tente contornar');
    }
  });

  it('menor privilégio: quem revisa/aprova não escreve', () => {
    const byId = Object.fromEntries(SPECIALIST_AGENTS.map((a) => [a.id, a]));
    for (const id of ['architect', 'security_reviewer', 'supervisor']) {
      expect(byId[id].readOnly).toBe(true);
      expect(byId[id].tools).not.toContain(EDIT_TOOL_NAME);
      expect(byId[id].tools).not.toContain(WRITE_FILE_TOOL_NAME);
      expect(byId[id].tools).not.toContain(SHELL_TOOL_NAME);
    }
    expect(byId['programmer'].tools).toContain(EDIT_TOOL_NAME);
    expect(byId['documentation_writer'].tools).not.toContain(SHELL_TOOL_NAME);
  });

  it('definições locais herdando o modelo da sessão', () => {
    const definitions = specialistAgentDefinitions();
    expect(definitions).toHaveLength(7);
    for (const definition of definitions) {
      expect(definition.kind).toBe('local');
      expect(definition.modelConfig.model).toBe('inherit');
    }
  });

  it('coordenador distribui pelo pipeline e trava o supervisor', () => {
    const coordinator = new SpecialistCoordinator('entrega X');
    expect(coordinator.ready()).toEqual(['architect']);
    expect(() => coordinator.start('programmer')).toThrow(/bloqueado/);
    expect(coordinator.canSupervisorApprove()).toBe(false);

    coordinator.start('architect');
    coordinator.complete('architect', 'desenho pronto');
    expect(coordinator.ready()).toEqual(['programmer']);

    coordinator.start('programmer');
    coordinator.progress('programmer', 50);
    coordinator.complete('programmer', 'implementado');
    expect(coordinator.ready().sort()).toEqual(
      [
        'documentation_writer',
        'optimizer',
        'security_reviewer',
        'test_engineer',
      ].sort(),
    );

    for (const id of [
      'security_reviewer',
      'test_engineer',
      'documentation_writer',
      'optimizer',
    ] as const) {
      coordinator.start(id);
      coordinator.complete(id, 'ok');
    }
    expect(coordinator.canSupervisorApprove()).toBe(true);
    expect(coordinator.ready()).toEqual(['supervisor']);
    coordinator.start('supervisor');
    coordinator.complete('supervisor', 'aprovado com evidência');
    const snapshot = coordinator.snapshot();
    expect(snapshot.overallProgress).toBe(100);
    expect(coordinator.consolidate()).toContain('Agente Supervisor');
  });

  it('falha bloqueia dependentes em vez de rodar por cima', () => {
    const coordinator = new SpecialistCoordinator('entrega Y');
    coordinator.start('architect');
    coordinator.fail('architect', 'sem contexto');
    const snapshot = coordinator.snapshot();
    expect(snapshot.agents.find((a) => a.id === 'programmer')?.state).toBe(
      'blocked',
    );
    expect(coordinator.ready()).toEqual([]);
    expect(coordinator.canSupervisorApprove()).toBe(false);
  });

  it('retry recupera falha, desbloqueia dependentes e respeita o teto', () => {
    const c = new SpecialistCoordinator('entrega Z', 2);
    c.start('architect');
    c.fail('architect', 'timeout');
    expect(c.retry('architect')).toBe(true);
    expect(c.ready()).toEqual(['architect']);
    c.start('architect');
    c.fail('architect', 'timeout de novo');
    expect(c.retry('architect')).toBe(false);
    expect(c.snapshot().agents[0].attempts).toBe(2);
  });

  it('checkpoint restaura entrega longa e quem rodava volta retomável', () => {
    const c = new SpecialistCoordinator('entrega longa');
    c.start('architect');
    c.complete('architect', 'desenho');
    c.start('programmer');
    const restored = SpecialistCoordinator.restore(
      JSON.parse(JSON.stringify(c.checkpoint())),
    );
    expect(restored.snapshot().agents[0].state).toBe('done');
    expect(restored.ready()).toEqual(['programmer']);
    expect(restored.consolidate()).toContain('desenho');
  });

  it('catraca: heartbeat diz onde está e confirma o giro', () => {
    const c = new SpecialistCoordinator('entrega catraca');
    expect(c.turnstile().spinning).toBe(false);
    c.start('architect');
    c.heartbeat('architect', {
      module: 'packages/core',
      file: 'packages/core/src/agents/specialists.ts',
      activity: 'desenhando a central',
    });
    const t = c.turnstile();
    expect(t.spinning).toBe(true);
    expect(t.activeAgents).toEqual(['architect']);
    expect(t.lastHeartbeatAt).toBeTruthy();
    const agent = c.snapshot().agents[0];
    expect(agent.currentModule).toBe('packages/core');
    expect(agent.currentFile).toContain('specialists.ts');
    expect(agent.activity).toContain('desenhando');
    // arquivo entra na memória uma vez, sem duplicar a cada heartbeat
    c.heartbeat('architect', { file: agent.currentFile });
    expect(
      c.memory.entriesFor('architect').filter((e) => e.kind === 'file'),
    ).toHaveLength(1);
    expect(c.snapshot().turnstile.spinning).toBe(true);
  });

  it('travado busca apoio de outro especialista e resolve em tempo real', () => {
    const c = new SpecialistCoordinator('entrega travada');
    c.start('architect');
    c.complete('architect', 'desenho');
    c.start('programmer');
    c.heartbeat('programmer', { module: 'packages/a2a-server' });
    const future = new Date(Date.now() + 10 * 60_000);
    const events = c.autoSupport(5, future);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe('programmer');
    expect(events[0].supporter).toBe('architect');
    // segunda varredura não duplica o pedido de apoio
    expect(c.autoSupport(5, future)).toEqual([]);
    const t = c.turnstile(5, future);
    expect(t.stuckAgents).toEqual(['programmer']);
    expect(t.spinning).toBe(false);
    expect(t.energy).toContainEqual({
      from: 'architect',
      to: 'programmer',
      kind: 'support',
      active: true,
    });
    // apoio registrado na agenda e na memória dos dois lados
    expect(
      c.memory.agendaSummary().pending.some((i) => i.owner === 'architect'),
    ).toBe(true);
    expect(c.memory.recall('programmer')).toBeDefined();
    // resolve: catraca volta a girar e vira lição
    expect(c.resolveSupport('programmer', 'arquiteto passou o contrato')).toBe(
      true,
    );
    expect(c.turnstile().spinning).toBe(true);
    expect(c.turnstile().stuckAgents).toEqual([]);
    expect(
      c.memory
        .entriesFor('programmer')
        .some((e) => e.kind === 'lesson' && e.text.includes('apoio')),
    ).toBe(true);
    // checkpoint preserva onde estava e o apoio resolvido
    const restored = SpecialistCoordinator.restore(
      JSON.parse(JSON.stringify(c.checkpoint())),
    );
    const prog = restored.snapshot().agents.find((a) => a.id === 'programmer')!;
    expect(prog.currentModule).toBe('packages/a2a-server');
    expect(prog.support?.resolvedAt).toBeTruthy();
  });

  it('orçamento de projeto complexo por papel e detecção de travado', () => {
    const defs = specialistAgentDefinitions();
    const programmer = defs.find((d) => d.name === 'programmer')!;
    expect(programmer.runConfig.maxTimeMinutes).toBeGreaterThanOrEqual(45);
    expect(programmer.runConfig.maxTurns).toBeGreaterThanOrEqual(120);
    const c = new SpecialistCoordinator('entrega W');
    c.start('architect');
    expect(c.stale(0, new Date(Date.now() + 60_000))).toEqual(['architect']);
  });
});
