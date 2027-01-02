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
  AgentMemoryStore,
  MAX_ENTRIES_PER_AGENT,
  type MemoryFile,
} from './agentMemory.js';
import { SpecialistCoordinator } from './specialists.js';

describe('memória reforçada dos agentes', () => {
  it('recall devolve lições e erros abertos p/ não repetir', () => {
    const store = new AgentMemoryStore();
    const err = store.remember('programmer', 'error', 'quebrou o build');
    store.remember('programmer', 'decision', 'usar o registry existente');
    expect(store.recall('programmer')).toContain('quebrou o build');
    expect(store.resolveError(err.id, 'rodar testes antes de entregar')).toBe(
      true,
    );
    const recall = store.recall('programmer');
    expect(recall).toContain('rodar testes antes de entregar');
    expect(recall).not.toContain('Erros seus ainda não resolvidos');
    expect(store.openErrors('programmer')).toHaveLength(0);
  });

  it('persiste em arquivo e sobrevive a restart', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-mem-'));
    const file = path.join(dir, 'agent-memory.json');
    const a = new AgentMemoryStore(file);
    a.remember('architect', 'lesson', 'reaproveitar antes de criar');
    const item = a.addAgenda('desenhar módulo', 'architect');
    a.completeAgenda(item.id, 'desenho entregue');
    const b = new AgentMemoryStore(file);
    expect(b.recall('architect')).toContain('reaproveitar antes de criar');
    expect(b.agendaSummary().done).toHaveLength(1);
  });

  it('agenda não fecha sem evidência e quem fez não confere', () => {
    const store = new AgentMemoryStore();
    const item = store.addAgenda('implementar X', 'programmer');
    expect(() => store.completeAgenda(item.id, '  ')).toThrow(/evidência/);
    store.completeAgenda(item.id, 'commit abc, testes 8/8');
    expect(() => store.verifyAgenda(item.id, 'programmer')).toThrow(
      /Verificação cruzada/,
    );
    const resolved = store.verifyAgenda(item.id, 'supervisor');
    expect(resolved.status).toBe('resolved');
    expect(resolved.verifiedBy).toBe('supervisor');
  });

  it('coordenador alimenta agenda/memória e supervisor confere', () => {
    const coordinator = new SpecialistCoordinator('entrega Y');
    coordinator.start('architect');
    coordinator.complete('architect', 'desenho pronto');
    coordinator.start('programmer');
    coordinator.fail('programmer', 'erro de compilação');
    expect(coordinator.memory.openErrors('programmer')).toHaveLength(1);
    expect(coordinator.briefingFor('programmer')).toContain(
      'erro de compilação',
    );
    expect(coordinator.retry('programmer')).toBe(true);
    coordinator.start('programmer');
    coordinator.complete('programmer', 'implementado, testes verdes');
    expect(coordinator.verifyAgendaAsSupervisor()).toBe(2);
    const summary = coordinator.memory.agendaSummary();
    expect(summary.resolved).toHaveLength(2);
    expect(coordinator.consolidate()).toContain('Agenda: 2 resolvidos');
  });

  it('checkpoint v2 restaura memória e agenda sem duplicar', () => {
    const coordinator = new SpecialistCoordinator('entrega Z');
    expect(coordinator.memory.agendaItems()).toHaveLength(7);
    coordinator.start('architect');
    coordinator.complete('architect', 'desenho pronto');
    const restored = SpecialistCoordinator.restore(coordinator.checkpoint());
    // 7 continua 7: restore remapeia p/ o item restaurado, não duplica.
    expect(restored.memory.agendaItems()).toHaveLength(7);
    expect(restored.memory.agendaSummary().done).toHaveLength(1);
    restored.start('programmer');
    restored.complete('programmer', 'feito');
    expect(restored.memory.agendaSummary().done).toHaveLength(2);
    expect(restored.memory.recall('architect')).toContain('desenho pronto');
  });

  it('agenda idempotente: mesmo dono+título reaproveita o item', () => {
    const store = new AgentMemoryStore();
    const first = store.addAgenda('implementar X', 'programmer');
    const second = store.addAgenda('implementar X', 'programmer');
    expect(second.id).toBe(first.id);
    expect(store.agendaItems()).toHaveLength(1);
    // Dono ou título diferente é item novo de verdade.
    store.addAgenda('implementar X', 'architect');
    store.addAgenda('implementar Y', 'programmer');
    expect(store.agendaItems()).toHaveLength(3);
    // Construtor sobre memória viva também não duplica (7 continua 7).
    const coordinator = new SpecialistCoordinator('entrega idempotente');
    const again = new SpecialistCoordinator(
      'outra entrega',
      3,
      coordinator.memory,
    );
    expect(again.memory.agendaItems()).toHaveLength(7);
  });

  it('máquina de estados: resolved é terminal p/ start/complete/block', () => {
    const store = new AgentMemoryStore();
    const item = store.addAgenda('revisar entrega', 'programmer');
    store.startAgenda(item.id);
    store.completeAgenda(item.id, 'feito, testes verdes');
    store.verifyAgenda(item.id, 'supervisor');
    expect(store.startAgenda(item.id).status).toBe('resolved');
    const afterComplete = store.completeAgenda(item.id, 'outra evidência');
    expect(afterComplete.status).toBe('resolved');
    expect(afterComplete.evidence).toBe('feito, testes verdes');
    expect(afterComplete.verifiedBy).toBe('supervisor');
    const afterBlock = store.blockAgenda(item.id, 'bloqueio tardio');
    expect(afterBlock.status).toBe('resolved');
    expect(afterBlock.evidence).toBe('feito, testes verdes');
    expect(store.agendaSummary().resolved).toHaveLength(1);
  });

  it('persist com caminho inválido nunca derruba o agente', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-mem-'));
    const blocker = path.join(dir, 'arquivo');
    fs.writeFileSync(blocker, 'não é pasta');
    const store = new AgentMemoryStore(
      path.join(blocker, 'sub', 'agent-memory.json'),
    );
    expect(() =>
      store.remember('architect', 'lesson', 'segue em RAM'),
    ).not.toThrow();
    expect(() => store.addAgenda('desenhar', 'architect')).not.toThrow();
    expect(store.recall('architect')).toContain('segue em RAM');
    expect(store.agendaItems()).toHaveLength(1);
    const snapshot: MemoryFile = store.snapshot();
    expect(snapshot.version).toBe(1);
  });

  it('compact corta decisões antigas, segura o teto e preserva lição/erro aberto', () => {
    const store = new AgentMemoryStore();
    store.remember('programmer', 'lesson', 'lição que fica');
    store.remember('programmer', 'error', 'erro ainda aberto');
    for (let i = 0; i < MAX_ENTRIES_PER_AGENT + 25; i++) {
      store.remember('programmer', 'decision', `decisão ${i}`);
    }
    const entries = store.entriesFor('programmer');
    expect(entries.length).toBeLessThanOrEqual(MAX_ENTRIES_PER_AGENT);
    expect(entries.some((e) => e.text === 'lição que fica')).toBe(true);
    expect(store.openErrors('programmer')).toHaveLength(1);
    // Decisões antigas saíram; as recentes ficaram.
    expect(entries.some((e) => e.text === 'decisão 0')).toBe(false);
    expect(
      entries.some((e) => e.text === `decisão ${MAX_ENTRIES_PER_AGENT + 24}`),
    ).toBe(true);
  });
});
