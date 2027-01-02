/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  authorizeSocialToolUse,
  SOCIAL_ENGINEERING_TOOLS,
  socialEngineeringToolCatalogBriefing,
} from './socialEngineeringTools.js';

describe('catálogo Kali de simulação social defensiva', () => {
  it('cobre as ferramentas relevantes sem duplicar comando', () => {
    const commands = SOCIAL_ENGINEERING_TOOLS.map((t) => t.command);
    expect(new Set(commands).size).toBe(commands.length);
    for (const expected of [
      'gophish',
      'king-phisher',
      'setoolkit',
      'beef-xss',
      'evilginx2',
      'modlishka',
      'zphisher',
      'theHarvester',
      'recon-ng',
      'spiderfoot',
      'maltego',
      'amass',
      'dnsrecon',
      'swaks',
      'checkdmarc',
    ]) {
      expect(commands).toContain(expected);
    }
    // Nenhuma ferramenta coleta credencial real no uso permitido.
    for (const tool of SOCIAL_ENGINEERING_TOOLS) {
      expect(tool.collectsRealCredentials).toBe(false);
      expect(tool.safeguards.length).toBeGreaterThan(0);
    }
  });

  it('trava dura: sem autorização ou sem escopo, nada executa', () => {
    expect(
      authorizeSocialToolUse('gophish', {
        userAuthorized: false,
        scopeDefined: true,
      }).allowed,
    ).toBe(false);
    expect(
      authorizeSocialToolUse('gophish', {
        userAuthorized: true,
        scopeDefined: false,
      }).allowed,
    ).toBe(false);
    expect(
      authorizeSocialToolUse('gophish', {
        userAuthorized: true,
        scopeDefined: true,
      }),
    ).toMatchObject({ allowed: true, requiresUserApproval: true });
    expect(
      authorizeSocialToolUse('ferramenta-fora-do-catalogo', {
        userAuthorized: true,
        scopeDefined: true,
      }).allowed,
    ).toBe(false);
  });

  it('AiTM só em laboratório sintético; captura de credencial é bloqueada', () => {
    for (const id of ['evilginx2', 'modlishka', 'beef-xss']) {
      expect(
        authorizeSocialToolUse(id, {
          userAuthorized: true,
          scopeDefined: true,
        }).allowed,
      ).toBe(false);
      expect(
        authorizeSocialToolUse(id, {
          userAuthorized: true,
          scopeDefined: true,
          syntheticLab: true,
        }).allowed,
      ).toBe(true);
    }
    for (const id of ['zphisher', 'responder']) {
      expect(
        authorizeSocialToolUse(id, {
          userAuthorized: true,
          scopeDefined: true,
          syntheticLab: true,
        }).allowed,
      ).toBe(false);
    }
  });

  it('briefing lista comandos e a regra de nunca coletar credencial', () => {
    const briefing = socialEngineeringToolCatalogBriefing();
    expect(briefing).toContain('gophish');
    expect(briefing).toContain('evilginx2');
    expect(briefing).toContain('Nunca colete credencial real');
  });
});
