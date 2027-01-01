/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  getSharedCoordinator,
  isSpecialistId,
  resetSharedCoordinators,
  saveCoordinatorCheckpoint,
} from './coordinatorRuntime.js';

describe('coordinatorRuntime', () => {
  afterEach(() => resetSharedCoordinators());

  it('reconhece especialistas e compartilha o mesmo coordenador', () => {
    expect(isSpecialistId('programmer')).toBe(true);
    expect(isSpecialistId('generalist')).toBe(false);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'imperio-runtime-'));
    const opts = { objective: 'Objetivo', workspaceRoot: dir, stateDir: dir };
    expect(getSharedCoordinator(opts)).toBe(getSharedCoordinator(opts));
  });

  it('checkpoint persiste em disco e restaura após restart', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'imperio-runtime-'));
    const opts = {
      objective: 'Entrega longa',
      workspaceRoot: dir,
      stateDir: dir,
    };
    const coordinator = getSharedCoordinator(opts);
    coordinator.trackStart('architect');
    coordinator.complete('architect', 'Desenho pronto com evidência.');
    saveCoordinatorCheckpoint(coordinator, dir);
    expect(fs.existsSync(path.join(dir, 'agent-coordinator.json'))).toBe(true);

    resetSharedCoordinators(); // simula restart do processo
    const restored = getSharedCoordinator(opts);
    const architect = restored
      .snapshot()
      .agents.find((a) => a.id === 'architect');
    expect(architect?.state).toBe('done');
    expect(restored.briefingFor('programmer')).toContain('Entrega longa');
  });
});
