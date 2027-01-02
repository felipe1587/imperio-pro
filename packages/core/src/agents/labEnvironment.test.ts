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
  LabEnvironment,
  labBriefing,
  labExecutionPolicy,
  labToolCommands,
} from './labEnvironment.js';

describe('nosso laboratório isolado dentro do agente', () => {
  it('só investigador/social têm laboratório, e só com autorização+escopo', () => {
    const lab = new LabEnvironment();
    expect(() =>
      lab.openSession({
        agentId: 'programmer',
        purpose: 'testar',
        scope: 'lab',
        userAuthorized: true,
      }),
    ).toThrow(/não tem laboratório/);
    expect(() =>
      lab.openSession({
        agentId: 'codebase_investigator',
        purpose: 'demonstrar AiTM',
        scope: 'contas sintéticas',
        userAuthorized: false,
      }),
    ).toThrow(/autorização explícita/);
    expect(() =>
      lab.openSession({
        agentId: 'social_engineering_simulator',
        purpose: '',
        scope: '',
        userAuthorized: true,
      }),
    ).toThrow(/objetivo e escopo/);
  });

  it('sessão isolada: rede off, identidades sintéticas, prazo e limpeza', () => {
    const lab = new LabEnvironment();
    const session = lab.openSession({
      agentId: 'codebase_investigator',
      purpose: 'demonstrar técnica sem vítima real',
      scope: 'somente contas sintéticas do laboratório',
      userAuthorized: true,
      identityCount: 2,
    });
    expect(session.network).toBe('off');
    expect(session.identities).toHaveLength(2);
    for (const identity of session.identities) {
      expect(identity.synthetic).toBe(true);
      expect(identity.email).toMatch(/@lab\.invalid$/);
    }
    expect(Date.parse(session.expiresAt)).toBeGreaterThan(Date.now());
    expect(lab.snapshot().activeSessions).toBe(1);
    const closed = lab.closeSession(session.id);
    expect(closed.status).toBe('closed');
    expect(closed.cleanup?.join(' ')).toContain('descartadas');
    expect(lab.snapshot().activeSessions).toBe(0);
  });

  it('ferramenta de laboratório só dentro da sessão do próprio agente; bloqueada nunca', () => {
    const lab = new LabEnvironment();
    const session = lab.openSession({
      agentId: 'social_engineering_simulator',
      purpose: 'treinamento defensivo',
      scope: 'laboratório sintético',
      userAuthorized: true,
    });
    const labTool = labToolCommands()[0];
    expect(labTool).toBeTruthy();
    expect(
      lab.authorizeToolUse(session.id, 'social_engineering_simulator', labTool)
        .allowed,
    ).toBe(true);
    // Isolado por agente: investigador não entra na sessão do social.
    expect(
      lab.authorizeToolUse(session.id, 'codebase_investigator', labTool)
        .allowed,
    ).toBe(false);
    // Bloqueada continua bloqueada até dentro do laboratório.
    expect(
      lab.authorizeToolUse(
        session.id,
        'social_engineering_simulator',
        'zphisher',
      ).allowed,
    ).toBe(false);
    lab.closeSession(session.id);
    expect(
      lab.authorizeToolUse(session.id, 'social_engineering_simulator', labTool)
        .allowed,
    ).toBe(false);
  });

  it('política do sandbox existente: sem rede, só o diretório do lab', () => {
    const policy = labExecutionPolicy('/tmp/lab');
    expect(policy.networkAccess).toBe(false);
    expect(policy.additionalPermissions?.network).toBe(false);
    expect(policy.allowedPaths).toEqual(['/tmp/lab']);
  });

  it('persiste sessões no stateDir e briefing deixa o desenho claro', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'imperio-lab-'));
    try {
      const file = path.join(dir, 'agent-lab.json');
      const lab = new LabEnvironment(file);
      lab.openSession({
        agentId: 'codebase_investigator',
        purpose: 'investigar situação',
        scope: 'laboratório',
        userAuthorized: true,
      });
      const restored = new LabEnvironment(file);
      expect(restored.snapshot().activeSessions).toBe(1);
      expect(labBriefing()).toContain('DENTRO de você, isolado');
      expect(labBriefing()).toContain('bloqueada nunca roda');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
