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
});
