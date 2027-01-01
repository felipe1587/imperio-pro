/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it, vi } from 'vitest';
import { AutonomousFlow, FLOW_STEPS } from './autonomousFlow.js';
import { AgentMemoryStore } from './agentMemory.js';

const okHandlers = () =>
  Object.fromEntries(
    FLOW_STEPS.map((s) => [s.id, async () => `${s.label} ok`]),
  );

describe('fluxo autônomo sob políticas', () => {
  it('roda as etapas auto e para pedindo autorização pra publicar', async () => {
    const flow = new AutonomousFlow('corrigir login', {
      handlers: okHandlers(),
    });
    expect(await flow.run()).toBe('waiting-approval');
    const snap = flow.snapshot();
    expect(snap.waitingApproval).toBe('publish');
    expect(snap.steps.filter((s) => s.state === 'done')).toHaveLength(6);
    expect(snap.output.join('\n')).toContain('Aguardando autorização');
    expect(await flow.authorize('publish', true, 'Felipe')).toBe('done');
    expect(flow.snapshot().steps.every((s) => s.state === 'done')).toBe(true);
  });

  it('publicar sempre pede autorização, mesmo com política liberando', async () => {
    const flow = new AutonomousFlow('x', {
      policy: { publish: 'auto', edit: 'approval' },
      handlers: okHandlers(),
    });
    expect(flow.policy.publish).toBe('approval');
    // Para primeiro na etapa de alterar (política do usuário).
    expect(await flow.run()).toBe('waiting-approval');
    expect(flow.snapshot().waitingApproval).toBe('edit');
    expect(await flow.authorize('edit', true)).toBe('waiting-approval');
    expect(flow.snapshot().waitingApproval).toBe('publish');
  });

  it('autorização negada cancela e não contorna a decisão', async () => {
    const flow = new AutonomousFlow('x', { handlers: okHandlers() });
    await flow.run();
    expect(await flow.authorize('publish', false, 'Felipe')).toBe('cancelled');
    expect(await flow.run()).toBe('cancelled');
  });

  it('sem handler estaciona e só fecha com evidência do executor', async () => {
    const flow = new AutonomousFlow('x');
    expect(await flow.run()).toBe('waiting-executor');
    await expect(flow.completeCurrent('  ')).rejects.toThrow(/Evidência/);
    expect(await flow.completeCurrent('problema identificado')).toBe(
      'waiting-executor',
    );
    expect(flow.snapshot().steps[0].state).toBe('done');
  });

  it('falha registra erro na memória, bloqueia agenda e retry retoma', async () => {
    const memory = new AgentMemoryStore();
    let calls = 0;
    const flow = new AutonomousFlow('x', {
      memory,
      handlers: {
        ...okHandlers(),
        edit: async () => {
          calls += 1;
          if (calls === 1) throw new Error('conflito de merge');
          return 'alterações criadas';
        },
      },
    });
    expect(await flow.run()).toBe('failed');
    expect(memory.openErrors().map((e) => e.text)).toContain(
      'conflito de merge',
    );
    expect(memory.agendaSummary().blocked.length).toBeGreaterThan(0);
    expect(await flow.retry()).toBe('waiting-approval');
    expect(flow.snapshot().steps.find((s) => s.id === 'edit')?.attempts).toBe(
      2,
    );
  });

  it('checkpoint retoma sem repetir etapa feita e mantém o gate', async () => {
    const flow = new AutonomousFlow('x', { handlers: okHandlers() });
    await flow.run();
    const restored = AutonomousFlow.restore(flow.checkpoint(), {
      handlers: okHandlers(),
    });
    expect(restored.snapshot().state).toBe('waiting-approval');
    expect(
      restored.snapshot().steps.filter((s) => s.state === 'done'),
    ).toHaveLength(6);
    expect(await restored.authorize('publish', true)).toBe('done');
  });

  it('agenda compartilhada registra cada etapa com evidência', async () => {
    const memory = new AgentMemoryStore();
    const flow = new AutonomousFlow('x', { memory, handlers: okHandlers() });
    await flow.run();
    await flow.authorize('publish', true);
    const summary = memory.agendaSummary();
    expect(summary.done.length + summary.resolved.length).toBe(7);
    expect(summary.done.every((i) => i.evidence)).toBe(true);
  });

  it('construtor e restore não duplicam a agenda (7 continua 7)', async () => {
    const memory = new AgentMemoryStore();
    const flow = new AutonomousFlow('corrigir login', {
      memory,
      handlers: okHandlers(),
    });
    expect(memory.agendaItems()).toHaveLength(7);
    // Mesmo objetivo + mesma memória: reaproveita os itens.
    new AutonomousFlow('corrigir login', { memory });
    expect(memory.agendaItems()).toHaveLength(7);
    await flow.run();
    const restored = AutonomousFlow.restore(flow.checkpoint(), {
      memory,
      handlers: okHandlers(),
    });
    expect(memory.agendaItems()).toHaveLength(7);
    expect(await restored.authorize('publish', true)).toBe('done');
    expect(memory.agendaSummary().done).toHaveLength(7);
  });

  it("handler retornando '' usa a evidência padrão da etapa", async () => {
    const memory = new AgentMemoryStore();
    const flow = new AutonomousFlow('x', {
      memory,
      handlers: { ...okHandlers(), identify: async () => '' },
    });
    expect(await flow.run()).toBe('waiting-approval');
    const identify = flow.snapshot().steps.find((s) => s.id === 'identify')!;
    expect(identify.state).toBe('done');
    expect(identify.evidence).toBe('Identificar concluído.');
    expect(
      memory.agendaItems().every((i) => i.status !== 'done' || i.evidence),
    ).toBe(true);
  });

  it('completeCurrent marca a agenda doing antes de fechar', async () => {
    const memory = new AgentMemoryStore();
    const startAgenda = vi.spyOn(memory, 'startAgenda');
    const flow = new AutonomousFlow('x', { memory });
    expect(await flow.run()).toBe('waiting-executor');
    expect(await flow.completeCurrent('problema identificado')).toBe(
      'waiting-executor',
    );
    expect(startAgenda).toHaveBeenCalledTimes(1);
    const item = memory
      .agendaItems()
      .find((i) => i.title.includes('Identificar'));
    expect(item?.status).toBe('done');
    expect(item?.evidence).toBe('problema identificado');
  });

  it('checkpoint guarda maxAttempts e restore respeita o teto', async () => {
    const handlers = {
      ...okHandlers(),
      edit: async () => {
        throw new Error('conflito de merge');
      },
    };
    const flow = new AutonomousFlow('x', { handlers, maxAttempts: 1 });
    expect(await flow.run()).toBe('failed');
    const cp = flow.checkpoint();
    expect(cp.maxAttempts).toBe(1);
    const restored = AutonomousFlow.restore(
      JSON.parse(JSON.stringify(cp)) as typeof cp,
      { handlers: okHandlers() },
    );
    // Teto 1 já consumido: retry não roda de novo (sem o checkpoint
    // o padrão 3 deixaria a etapa concluir).
    expect(await restored.retry()).toBe('failed');
    expect(
      restored.snapshot().steps.find((s) => s.id === 'edit')?.attempts,
    ).toBe(1);
  });
});
