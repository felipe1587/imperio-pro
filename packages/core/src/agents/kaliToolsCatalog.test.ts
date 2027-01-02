/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  authorizeKaliToolUse,
  KALI_OFFICIAL_CATEGORIES,
  KALI_TOOLS_CATALOG,
  kaliToolCatalogBriefing,
  kaliToolsByCategory,
  searchKaliTools,
} from './kaliToolsCatalog.js';
import { SOCIAL_ENGINEERING_TOOLS } from './socialEngineeringTools.js';

describe('catálogo completo do Kali por categoria oficial', () => {
  it('cobre as 16 categorias oficiais sem duplicar comando', () => {
    expect(KALI_OFFICIAL_CATEGORIES).toHaveLength(16);
    const commands = KALI_TOOLS_CATALOG.map((t) => t.command);
    expect(new Set(commands).size).toBe(commands.length);
    expect(KALI_TOOLS_CATALOG.length).toBeGreaterThan(500);
    for (const category of KALI_OFFICIAL_CATEGORIES) {
      expect(kaliToolsByCategory(category).length).toBeGreaterThan(0);
    }
    for (const tool of KALI_TOOLS_CATALOG) {
      expect(tool.name).toBeTruthy();
      expect(tool.categories.length).toBeGreaterThan(0);
      expect(tool.officialUrl).toMatch(
        /^https:\/\/www\.kali\.org\/tools\/[^/]+\/$/,
      );
      expect(tool.collectsRealCredentials).toBe(false);
    }
  });

  it('cruza as 20 do agente social sem duplicar', () => {
    const socialIds = KALI_TOOLS_CATALOG.map((t) => t.socialToolId).filter(
      Boolean,
    );
    expect(new Set(socialIds).size).toBe(SOCIAL_ENGINEERING_TOOLS.length);
    for (const social of SOCIAL_ENGINEERING_TOOLS) {
      expect(socialIds).toContain(social.id);
    }
  });

  it('trava dura vale p/ o Kali inteiro; bloqueadas continuam bloqueadas', () => {
    expect(
      authorizeKaliToolUse('nmap', {
        userAuthorized: false,
        scopeDefined: true,
      }).allowed,
    ).toBe(false);
    expect(
      authorizeKaliToolUse('nmap', {
        userAuthorized: true,
        scopeDefined: false,
      }).allowed,
    ).toBe(false);
    expect(
      authorizeKaliToolUse('nmap', {
        userAuthorized: true,
        scopeDefined: true,
      }),
    ).toMatchObject({ allowed: true, requiresUserApproval: true });
    for (const command of ['zphisher', 'responder']) {
      expect(
        authorizeKaliToolUse(command, {
          userAuthorized: true,
          scopeDefined: true,
          syntheticLab: true,
        }).allowed,
      ).toBe(false);
    }
    expect(
      authorizeKaliToolUse('evilginx2', {
        userAuthorized: true,
        scopeDefined: true,
      }).allowed,
    ).toBe(false);
    expect(
      authorizeKaliToolUse('ferramenta-fora-do-catalogo', {
        userAuthorized: true,
        scopeDefined: true,
      }).allowed,
    ).toBe(false);
  });

  it('busca e briefing apontam p/ o documento oficial', () => {
    expect(searchKaliTools('nmap').map((t) => t.command)).toContain('nmap');
    expect(searchKaliTools('forensics').length).toBeGreaterThan(50);
    const briefing = kaliToolCatalogBriefing();
    expect(briefing).toContain('docs/reference/kali-tools-catalog.md');
    expect(briefing).toContain('Nunca colete credencial real');
  });
});
