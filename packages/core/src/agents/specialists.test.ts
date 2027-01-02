/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  SPECIALIST_AGENTS,
  SpecialistCoordinator,
  specialistAgentDefinitions,
} from './specialists.js';
import { AgentMemoryStore } from './agentMemory.js';
import { ProjectIntelligence } from './projectIntelligence.js';
import {
  EDIT_TOOL_NAME,
  SHELL_TOOL_NAME,
  WRITE_FILE_TOOL_NAME,
} from '../tools/tool-names.js';

describe('central de agentes especializados', () => {
  it('define os especialistas (investigador geral + 7 do pipeline + simulação social opcional) sem duplicar', () => {
    expect(SPECIALIST_AGENTS.map((a) => a.id)).toEqual([
      'codebase_investigator',
      'architect',
      'programmer',
      'security_reviewer',
      'test_engineer',
      'documentation_writer',
      'optimizer',
      'social_engineering_simulator',
      'supervisor',
    ]);
    // Investigador é o agente que já existia, promovido à central:
    // um só, sem duplicar generalist/cli_help.
    const existing = ['generalist', 'cli_help'];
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
    // Otimizador tem shell (pode escrever): readOnly reflete a
    // capacidade real e o prompt limita o shell a medição.
    expect(byId['optimizer'].tools).toContain(SHELL_TOOL_NAME);
    expect(byId['optimizer'].readOnly).toBe(false);
    expect(byId['optimizer'].systemPrompt).toContain(
      'shell apenas para medição',
    );
    expect(byId['optimizer'].systemPrompt).toContain(
      'NÃO altera código-fonte (nem via shell)',
    );
    // Invariante: quem é readOnly não tem shell nem escrita.
    for (const agent of SPECIALIST_AGENTS.filter((a) => a.readOnly)) {
      expect(agent.tools).not.toContain(SHELL_TOOL_NAME);
      expect(agent.tools).not.toContain(EDIT_TOOL_NAME);
      expect(agent.tools).not.toContain(WRITE_FILE_TOOL_NAME);
    }
  });

  it('definições locais herdando o modelo da sessão', () => {
    const definitions = specialistAgentDefinitions();
    // 8 geradas aqui; o investigador tem definição própria
    // (codebase-investigator.ts) p/ não duplicar o agente.
    expect(definitions).toHaveLength(8);
    expect(definitions.map((d) => d.name)).not.toContain(
      'codebase_investigator',
    );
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
    expect(
      c.snapshot().agents.find((a) => a.id === 'architect')!.attempts,
    ).toBe(2);
  });

  it('checkpoint restaura entrega longa e quem rodava volta retomável', () => {
    const c = new SpecialistCoordinator('entrega longa');
    c.start('architect');
    c.complete('architect', 'desenho');
    c.start('programmer');
    const restored = SpecialistCoordinator.restore(
      JSON.parse(JSON.stringify(c.checkpoint())),
    );
    expect(
      restored.snapshot().agents.find((a) => a.id === 'architect')!.state,
    ).toBe('done');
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
    const agent = c.snapshot().agents.find((a) => a.id === 'architect')!;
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

  it('complete/fail exigem running e evidência, sem mutar antes do guard', () => {
    const c = new SpecialistCoordinator('entrega guard');
    // Pending: nem complete nem fail passam, e nada muda.
    expect(() => c.complete('architect', 'feito')).toThrow(/não está rodando/);
    expect(() => c.fail('architect', 'quebrou')).toThrow(/não está rodando/);
    expect(c.snapshot().agents.find((a) => a.id === 'architect')!.state).toBe(
      'pending',
    );
    expect(c.memory.agendaSummary().pending).toHaveLength(7);
    expect(c.memory.openErrors()).toHaveLength(0);
    c.start('architect');
    // Evidência vazia: continua rodando, agenda continua doing.
    expect(() => c.complete('architect', '   ')).toThrow(/Evidência/);
    expect(() => c.fail('architect', '')).toThrow(/Evidência/);
    expect(c.snapshot().agents.find((a) => a.id === 'architect')!.state).toBe(
      'running',
    );
    expect(
      c.memory.agendaItems().find((i) => i.owner === 'architect')?.status,
    ).toBe('doing');
    expect(c.memory.openErrors()).toHaveLength(0);
    c.complete('architect', 'desenho pronto');
    // Done: complete/fail duplicados não sobrescrevem.
    expect(() => c.complete('architect', 'de novo')).toThrow(
      /não está rodando/,
    );
    expect(() => c.fail('architect', 'tarde demais')).toThrow(
      /não está rodando/,
    );
    expect(c.snapshot().agents.find((a) => a.id === 'architect')!.summary).toBe(
      'desenho pronto',
    );
  });

  it('retry só desbloqueia dependente sem outra falha anterior aberta', () => {
    const c = new SpecialistCoordinator('entrega retry duplo');
    c.start('architect');
    c.complete('architect', 'desenho');
    c.start('programmer');
    c.complete('programmer', 'implementado');
    c.start('security_reviewer');
    c.start('test_engineer');
    c.fail('security_reviewer', 'vulnerabilidade encontrada');
    c.fail('test_engineer', 'suíte vermelha');
    const supervisor = () =>
      c.snapshot().agents.find((a) => a.id === 'supervisor')!;
    expect(supervisor().state).toBe('blocked');
    // Retry de segurança não libera o supervisor: testes seguem falhos.
    expect(c.retry('security_reviewer')).toBe(true);
    expect(supervisor().state).toBe('blocked');
    c.start('security_reviewer');
    c.complete('security_reviewer', 'revisão aprovada');
    expect(supervisor().state).toBe('blocked');
    // Retry de testes, sem outra falha anterior, desbloqueia.
    expect(c.retry('test_engineer')).toBe(true);
    expect(supervisor().state).toBe('pending');
  });

  it('trackStart registra invocação avulsa fora do pipeline', () => {
    const c = new SpecialistCoordinator('entrega avulsa');
    // Programmer pending e fora de ordem (arquiteto não concluiu):
    // marca running/heartbeat/agenda doing sem furar complete/fail.
    c.trackStart('programmer');
    const prog = c.snapshot().agents.find((a) => a.id === 'programmer')!;
    expect(prog.state).toBe('running');
    expect(prog.attempts).toBe(1);
    expect(prog.heartbeatAt).toBeTruthy();
    expect(
      c.memory.agendaItems().find((i) => i.owner === 'programmer')?.status,
    ).toBe('doing');
    // Já rodando: não conta tentativa nova.
    c.trackStart('programmer');
    expect(
      c.snapshot().agents.find((a) => a.id === 'programmer')?.attempts,
    ).toBe(1);
    expect(() => c.complete('programmer', '  ')).toThrow(/Evidência/);
    c.complete('programmer', 'invocação avulsa concluída');
    // Done pode ser invocado de novo; failed/blocked também.
    c.trackStart('programmer');
    const again = c.snapshot().agents.find((a) => a.id === 'programmer')!;
    expect(again.state).toBe('running');
    expect(again.attempts).toBe(2);
    expect(again.progress).toBe(10);
    c.fail('programmer', 'falhou na reexecução');
    expect(c.snapshot().agents.find((a) => a.id === 'supervisor')?.state).toBe(
      'blocked',
    );
    c.trackStart('supervisor');
    expect(c.snapshot().agents.find((a) => a.id === 'supervisor')?.state).toBe(
      'running',
    );
    // Supervisor rodando avulso continua sem poder aprovar.
    expect(c.canSupervisorApprove()).toBe(false);
    // Liberado pelo pipeline: trackStart usa o caminho do start().
    const c2 = new SpecialistCoordinator('entrega pipeline');
    c2.trackStart('architect');
    expect(c2.snapshot().agents.find((a) => a.id === 'architect')!.state).toBe(
      'running',
    );
    expect(
      c2.snapshot().agents.find((a) => a.id === 'architect')!.attempts,
    ).toBe(1);
  });

  it('restore aceita intelligence e memória viva, sem duplicar agenda/apoio', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'imperio-spec-'));
    try {
      fs.writeFileSync(path.join(root, 'a.ts'), 'export const a = 1;\n');
      const intelligence = new ProjectIntelligence(root);
      const c = new SpecialistCoordinator('entrega restore');
      c.start('architect');
      c.complete('architect', 'desenho');
      c.start('programmer');
      expect(c.requestSupport('programmer', 'travou no contrato')).toBe(
        'architect',
      );
      const cp = JSON.parse(JSON.stringify(c.checkpoint())) as ReturnType<
        SpecialistCoordinator['checkpoint']
      >;
      expect(cp.supportAgendaIds?.programmer).toBeTruthy();
      expect(c.memory.agendaItems()).toHaveLength(8);
      // Restore só com intelligence: agenda 8 (7 + apoio), sem duplicar.
      const restored = SpecialistCoordinator.restore(cp, intelligence);
      expect(restored.memory.agendaItems()).toHaveLength(8);
      expect(restored.briefingFor('programmer')).toContain(
        'Project Intelligence',
      );
      // Apoio remapeado: resolveSupport fecha o item restaurado e
      // não sequestra o item principal do arquiteto.
      expect(restored.resolveSupport('programmer', 'contrato passado')).toBe(
        true,
      );
      const supportItem = restored.memory
        .agendaItems()
        .find((i) => i.id === cp.supportAgendaIds?.programmer);
      expect(supportItem?.status).toBe('done');
      expect(
        restored.memory.agendaItems().find((i) => i.owner === 'architect')
          ?.status,
      ).toBe('done');
      // Restore com memória viva: usa esse store, não o snapshot.
      const live = new AgentMemoryStore();
      live.remember('architect', 'lesson', 'lição da memória viva');
      const withLive = SpecialistCoordinator.restore(cp, intelligence, live);
      expect(withLive.memory).toBe(live);
      expect(withLive.memory.agendaItems()).toHaveLength(7);
      expect(withLive.memory.recall('architect')).toContain(
        'lição da memória viva',
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('investigador geral: qualquer situação, somente leitura, opcional etapa 0', () => {
    const meta = SPECIALIST_AGENTS.find(
      (a) => a.id === 'codebase_investigator',
    )!;
    expect(meta.optional).toBe(true);
    expect(meta.stage).toBe(0);
    expect(meta.readOnly).toBe(true);
    expect(meta.tools).not.toContain(SHELL_TOOL_NAME);
    expect(meta.tools).not.toContain(WRITE_FILE_TOOL_NAME);
    expect(meta.tools).not.toContain(EDIT_TOOL_NAME);
    // Cobertura de qualquer situação + travas no prompt.
    for (const trecho of [
      'QUALQUER situação',
      'segurança e Kali',
      'conectores',
      'vídeo e estúdio',
      'operação',
      'Project Intelligence',
      'bloqueada nunca executa',
      'nunca coletar credencial real',
      'não é acessado nem pra ler',
      'próximo especialista',
    ]) {
      expect(meta.systemPrompt).toContain(trecho);
    }
    // Fora do pipeline: não ganha agenda em entrega comum, não
    // segura progresso e falha dele não bloqueia ninguém.
    const c = new SpecialistCoordinator('entrega comum');
    expect(c.memory.agendaItems()).toHaveLength(7);
    expect(c.ready()).toEqual(['architect']);
    c.trackStart('codebase_investigator');
    expect(c.memory.agendaItems()).toHaveLength(8);
    c.complete('codebase_investigator', 'causa raiz com evidência');
    // Reexecutar o opcional não invalida etapa concluída.
    c.trackStart('architect');
    c.complete('architect', 'desenho');
    c.trackStart('codebase_investigator');
    expect(c.snapshot().agents.find((a) => a.id === 'architect')?.state).toBe(
      'done',
    );
    c.fail('codebase_investigator', 'sem evidência suficiente');
    expect(c.snapshot().agents.find((a) => a.id === 'supervisor')?.state).toBe(
      'pending',
    );
    // Briefing da central alcança o investigador (memória/agenda).
    expect(c.briefingFor('codebase_investigator')).toContain('Agenda:');
  });

  it('simulação social: opcional, defensiva e fora do pipeline obrigatório', () => {
    const meta = SPECIALIST_AGENTS.find(
      (a) => a.id === 'social_engineering_simulator',
    )!;
    expect(meta.optional).toBe(true);
    expect(meta.readOnly).toBe(true);
    expect(meta.tools).not.toContain(SHELL_TOOL_NAME);
    expect(meta.tools).not.toContain(WRITE_FILE_TOOL_NAME);
    // Travas no prompt: autorização, escopo, sem credencial real,
    // envio só com autorização no painel, quem revisa não executa.
    expect(meta.systemPrompt).toContain('autorização explícita');
    expect(meta.systemPrompt).toContain('nunca colete credencial real');
    expect(meta.systemPrompt).toContain('SEMPRE pede autorização');
    expect(meta.systemPrompt).toContain('quem revisa não executa');
    // Não ganha agenda em entrega comum nem segura o progresso.
    const c = new SpecialistCoordinator('entrega comum');
    expect(c.memory.agendaItems()).toHaveLength(7);
    for (const id of [
      'architect',
      'programmer',
      'security_reviewer',
      'test_engineer',
      'documentation_writer',
      'optimizer',
      'supervisor',
    ] as const) {
      c.trackStart(id);
      c.complete(id, 'ok');
    }
    expect(c.snapshot().overallProgress).toBe(100);
    expect(c.canSupervisorApprove()).toBe(true);
    // Invocado, ganha agenda e o supervisor confere (não executa).
    c.trackStart('social_engineering_simulator');
    expect(c.memory.agendaItems()).toHaveLength(8);
    c.complete(
      'social_engineering_simulator',
      'relatório de conscientização com métricas agregadas',
    );
    expect(c.verifyAgendaAsSupervisor()).toBeGreaterThan(0);
    // Falha do opcional não bloqueia a entrega.
    const c2 = new SpecialistCoordinator('entrega com simulação');
    c2.trackStart('social_engineering_simulator');
    c2.fail('social_engineering_simulator', 'sem autorização do responsável');
    expect(c2.snapshot().agents.find((a) => a.id === 'supervisor')?.state).toBe(
      'pending',
    );
    expect(c2.ready()).toContain('architect');
  });
});
