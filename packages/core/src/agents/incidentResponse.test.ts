/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { AgentMemoryStore } from './agentMemory.js';
import {
  buildIncidentResponsePlan,
  buildOffensiveSimulationPlan,
  incidentResponseBriefing,
  IncidentResponseTool,
  MITRE_ATTACK_TACTICS,
} from './incidentResponse.js';
import { SPECIALIST_AGENTS } from './specialists.js';

describe('incidentResponse (purple team: contra-ataque defensivo + ataque simulado)', () => {
  it('contra-ataque é defensivo: fases com dono/evidência, impacto externo pede usuário, nunca retalia', () => {
    const plan = buildIncidentResponsePlan({
      indicators: ['keySpy.txt', 'clipboard.txt', 'beaconing periódico'],
      asset: 'notebook do usuário',
    });
    expect(plan.kind).toBe('contra-ataque-defensivo');
    expect(plan.severity).toBe('critico');
    expect(plan.triage.knownProfiles).toContain('mauricelambert-spyware');
    // SpyWare também é stalkerware: segurança da pessoa entra antes.
    expect(plan.actions[0].title).toContain('Segurança da pessoa');
    expect(plan.actions.slice(1).map((a) => a.phase)).toEqual([
      'detectar',
      'conter',
      'isolar',
      'preservar-evidencia',
      'erradicar',
      'recuperar',
      'licao',
    ]);
    for (const action of plan.actions) {
      expect(action.evidence.length).toBeGreaterThan(0);
      expect(SPECIALIST_AGENTS.map((m) => m.id)).toContain(action.owner);
    }
    expect(
      plan.actions.find((a) => a.phase === 'conter')?.requiresUserApproval,
    ).toBe(true);
    expect(plan.behavioralSignals.length).toBeGreaterThanOrEqual(6);
    expect(plan.stopConditions.join(' ')).toContain('Nunca retaliar');
  });

  it('stalkerware: segurança da pessoa entra antes da contenção', () => {
    const plan = buildIncidentResponsePlan({
      indicators: [
        'app oculto disfarçado com permissões amplas',
        'outra pessoa sabe da localização e conversas',
      ],
    });
    expect(plan.actions[0].title).toContain('Segurança da pessoa primeiro');
    expect(plan.actions[0].owner).toBe('social_engineering_simulator');
  });

  it('ataque simulado sem autorização/escopo/janela é bloqueado e não gera fases', () => {
    const plan = buildOffensiveSimulationPlan({
      objective: 'testar detecção',
      scope: '',
      target: '',
      window: '',
      userAuthorized: false,
      syntheticLab: true,
      tools: ['gophish-start'],
    });
    expect(plan.allowed).toBe(false);
    expect(plan.phases).toEqual([]);
    expect(plan.reasons.join(' ')).toContain('autorização explícita');
  });

  it('ferramenta bloqueada continua bloqueada mesmo autorizado e no laboratório', () => {
    const plan = buildOffensiveSimulationPlan({
      objective: 'conscientização',
      scope: 'laboratório sintético',
      target: 'contas sintéticas @lab.invalid',
      window: 'hoje 14h-16h',
      userAuthorized: true,
      syntheticLab: true,
      tools: ['zphisher'],
    });
    expect(plan.allowed).toBe(false);
    expect(plan.toolDecisions[0].allowed).toBe(false);
  });

  it('simulação autorizada mapeia ATT&CK com expectativa de detecção por tática', () => {
    const plan = buildOffensiveSimulationPlan({
      objective: 'medir detecção de phishing e persistência',
      scope: 'laboratório sintético isolado',
      target: 'contas sintéticas @lab.invalid',
      window: 'hoje 14h-16h',
      userAuthorized: true,
      syntheticLab: true,
      tools: ['gophish-start'],
      tactics: ['Initial Access', 'Persistence', 'Collection'],
    });
    expect(plan.allowed).toBe(true);
    expect(plan.phases.map((p) => p.tactic)).toEqual([
      'Initial Access',
      'Persistence',
      'Collection',
    ]);
    for (const phase of plan.phases) {
      expect(phase.detectionExpectation.length).toBeGreaterThan(0);
    }
    expect(plan.rules.join(' ')).toContain('Nunca coletar credencial real');
    expect(plan.rules.join(' ')).toContain('autorização no painel');
    expect(MITRE_ATTACK_TACTICS).toHaveLength(14);
  });

  it('ciclo purple alimenta agenda/memória, lição vira regra e placar mede cobertura/pontos cegos', () => {
    const memory = new AgentMemoryStore();
    const tool = new IncidentResponseTool(memory);
    const incident = tool.openIncident({
      indicators: ['beaconing periódico p/ domínio desconhecido'],
      asset: 'servidor de teste',
    });
    const simulation = tool.openSimulation({
      objective: 'treinar detecção',
      scope: 'laboratório sintético',
      target: 'contas sintéticas',
      window: 'hoje 14h-16h',
      userAuthorized: true,
      syntheticLab: true,
      tools: [],
      tactics: ['Initial Access', 'Persistence', 'Exfiltration'],
    });
    expect(simulation.cycle).toBeDefined();
    expect(memory.agendaItems().length).toBeGreaterThanOrEqual(2);

    tool.closeCycle(incident.cycle.id, {
      minutesToContain: 30,
      lesson: 'beaconing regular p/ destino raro dispara alerta',
    });
    tool.closeCycle(simulation.cycle!.id, {
      detectedTactics: ['Initial Access', 'Persistence'],
      minutesToContain: 10,
      lesson: 'persistência nova fora do padrão dispara alerta',
    });

    const board = tool.scoreboard();
    expect(board.cycles).toBe(2);
    expect(board.incidents).toBe(1);
    expect(board.simulations).toBe(1);
    expect(board.attackCoveragePercent).toBe(67);
    expect(board.blindSpots).toEqual(['Exfiltration']);
    expect(board.averageMinutesToContain).toBe(20);
    expect(board.detectionRules).toBe(2);
    expect(
      memory.snapshot().entries.filter((e) => e.kind === 'lesson').length,
    ).toBeGreaterThanOrEqual(2);
  });

  it('simulação bloqueada não vira ciclo e ciclo só fecha com lição', () => {
    const tool = new IncidentResponseTool(new AgentMemoryStore());
    const blocked = tool.openSimulation({
      objective: 'sem autorização',
      scope: 'x',
      target: 'y',
      window: 'z',
      userAuthorized: false,
      syntheticLab: false,
      tools: [],
    });
    expect(blocked.cycle).toBeUndefined();
    expect(tool.scoreboard().cycles).toBe(0);
    const { cycle } = tool.openIncident({ indicators: ['tudo normal'] });
    expect(() => tool.closeCycle(cycle.id, { lesson: '  ' })).toThrow('lição');
  });

  it('briefing purple entra no prompt do investigador e do agente social', () => {
    expect(incidentResponseBriefing()).toContain('purple team');
    expect(incidentResponseBriefing()).toContain('MITRE ATT&CK');
    for (const id of [
      'codebase_investigator',
      'social_engineering_simulator',
    ]) {
      const meta = SPECIALIST_AGENTS.find((m) => m.id === id)!;
      expect(meta.systemPrompt).toContain('purple team');
      expect(meta.readOnly).toBe(true);
    }
  });
});
