/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { AgentMemoryStore } from './agentMemory.js';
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
    coordinator.start('architect');
    coordinator.complete('architect', 'desenho pronto');
    const restored = SpecialistCoordinator.restore(coordinator.checkpoint());
    expect(restored.memory.agendaSummary().done).toHaveLength(1);
    restored.start('programmer');
    restored.complete('programmer', 'feito');
    expect(restored.memory.agendaSummary().done).toHaveLength(2);
    expect(restored.memory.recall('architect')).toContain('desenho pronto');
  });
});
