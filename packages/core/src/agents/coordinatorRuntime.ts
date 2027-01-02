/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Elo entre a central de especialistas e a execução real.
 *
 * Antes, coordenador/memória/Project Intelligence eram uma camada de
 * estado paralela: ninguém injetava o briefing no prompt nem
 * alimentava start/heartbeat/complete, então painel e catraca nunca
 * refletiam trabalho de verdade. Este módulo é o único ponto
 * compartilhado: sessão principal (invoke_agent) e servidor A2A
 * (painel) usam o MESMO coordenador por workspace, com memória,
 * agenda e checkpoint persistidos em disco no stateDir do projeto.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { AgentMemoryStore } from './agentMemory.js';
import { ProjectIntelligence } from './projectIntelligence.js';
import { LabEnvironment } from './labEnvironment.js';
import { IncidentResponseTool } from './incidentResponse.js';
import {
  SPECIALIST_AGENTS,
  SpecialistCoordinator,
  type SpecialistCheckpoint,
  type SpecialistId,
} from './specialists.js';

export interface CoordinatorRuntimeOptions {
  objective: string;
  workspaceRoot: string;
  /** Pasta de estado do projeto (ex.: storage.getProjectTempDir()). */
  stateDir: string;
}

interface RuntimeEntry {
  coordinator: SpecialistCoordinator;
  memory: AgentMemoryStore;
  intelligence: ProjectIntelligence;
}

const runtimes = new Map<string, RuntimeEntry>();

export function isSpecialistId(name: string): name is SpecialistId {
  return SPECIALIST_AGENTS.some((m) => m.id === name);
}

function checkpointPath(stateDir: string): string {
  return path.join(stateDir, 'agent-coordinator.json');
}

/** Persiste o checkpoint do coordenador (tmp + rename, nunca derruba). */
export function saveCoordinatorCheckpoint(
  coordinator: SpecialistCoordinator,
  stateDir: string,
): void {
  try {
    fs.mkdirSync(stateDir, { recursive: true });
    const file = checkpointPath(stateDir);
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(coordinator.checkpoint(), null, 2), {
      mode: 0o600,
    });
    fs.renameSync(tmp, file);
  } catch {
    // Checkpoint é apoio à retomada; falha de disco não para o agente.
  }
}

function isSpecialistCheckpoint(value: unknown): value is SpecialistCheckpoint {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    (value.version === 1 || value.version === 2) &&
    'objective' in value &&
    typeof value.objective === 'string' &&
    'maxAttempts' in value &&
    typeof value.maxAttempts === 'number' &&
    'runs' in value &&
    Array.isArray(value.runs)
  );
}

function loadCheckpoint(stateDir: string): SpecialistCheckpoint | null {
  try {
    const parsed: unknown = JSON.parse(
      fs.readFileSync(checkpointPath(stateDir), 'utf8'),
    );
    return isSpecialistCheckpoint(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Coordenador compartilhado do workspace: restaura checkpoint do
 * disco no primeiro acesso (entrega longa sobrevive a restart) e
 * reaproveita memória + Project Intelligence entre invocações.
 */
export function getSharedCoordinator(
  options: CoordinatorRuntimeOptions,
): SpecialistCoordinator {
  const key = path.resolve(options.stateDir);
  let entry = runtimes.get(key);
  if (!entry) {
    const memory = new AgentMemoryStore(
      path.join(options.stateDir, 'agent-memory.json'),
    );
    const intelligence = new ProjectIntelligence(
      options.workspaceRoot,
      path.join(options.stateDir, 'project-intelligence.json'),
      () =>
        memory
          .snapshot()
          .entries.filter((e) => e.kind === 'decision')
          .slice(-50)
          .map((e) => e.text),
    );
    const lab = new LabEnvironment(
      path.join(options.stateDir, 'agent-lab.json'),
    );
    const counterOffense = new IncidentResponseTool(
      memory,
      path.join(options.stateDir, 'agent-purple-team.json'),
    );
    const saved = loadCheckpoint(options.stateDir);
    let coordinator: SpecialistCoordinator;
    try {
      coordinator = saved
        ? SpecialistCoordinator.restore(
            saved,
            intelligence,
            memory,
            lab,
            counterOffense,
          )
        : new SpecialistCoordinator(
            options.objective,
            3,
            memory,
            intelligence,
            lab,
            counterOffense,
          );
    } catch {
      coordinator = new SpecialistCoordinator(
        options.objective,
        3,
        memory,
        intelligence,
        lab,
        counterOffense,
      );
    }
    entry = { coordinator, memory, intelligence };
    runtimes.set(key, entry);
    saveCoordinatorCheckpoint(coordinator, options.stateDir);
  } else if (
    options.objective.trim() &&
    !/aguardando objetivo/i.test(options.objective)
  ) {
    entry.coordinator.setObjective(options.objective);
  }
  return entry.coordinator;
}

/** Só p/ testes: limpa o cache de coordenadores compartilhados. */
export function resetSharedCoordinators(): void {
  runtimes.clear();
}
