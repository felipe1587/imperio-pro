/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { CodebaseInvestigatorAgent } from './codebase-investigator.js';
import {
  EDIT_TOOL_NAME,
  SHELL_TOOL_NAME,
  WEB_FETCH_TOOL_NAME,
  WEB_SEARCH_TOOL_NAME,
  WRITE_FILE_TOOL_NAME,
} from '../tools/tool-names.js';
import { makeFakeConfig } from '../test-utils/config.js';

describe('CodebaseInvestigatorAgent (Investigador Geral)', () => {
  const config = makeFakeConfig();

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const mockPlatform = (platform: string) => {
    vi.stubGlobal(
      'process',
      Object.create(process, {
        platform: {
          get: () => platform,
        },
      }),
    );
  };

  it('é o investigador da central: qualquer situação, somente leitura', () => {
    const agent = CodebaseInvestigatorAgent(config);
    expect(agent.name).toBe('codebase_investigator');
    expect(agent.displayName).toBe('Agente Investigador Geral');
    expect(agent.description).toContain('qualquer situação');
    const inputSchema =
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      agent.inputConfig.inputSchema as any;
    expect(inputSchema.properties['objective']).toBeDefined();
    expect(inputSchema.required).toContain('objective');
    expect(agent.outputConfig?.outputName).toBe('report');
    // Modelo herdado da sessão (provider local), sem forçar remoto.
    expect(agent.modelConfig?.model).toBe('inherit');
    // Somente leitura + web p/ documento oficial; nada de shell/escrita.
    expect(agent.toolConfig?.tools).toContain(WEB_SEARCH_TOOL_NAME);
    expect(agent.toolConfig?.tools).toContain(WEB_FETCH_TOOL_NAME);
    expect(agent.toolConfig?.tools).not.toContain(SHELL_TOOL_NAME);
    expect(agent.toolConfig?.tools).not.toContain(EDIT_TOOL_NAME);
    expect(agent.toolConfig?.tools).not.toContain(WRITE_FILE_TOOL_NAME);
    // Prompt cobre todos os domínios e as travas existentes.
    for (const trecho of [
      'código e arquitetura',
      'segurança e Kali',
      'conectores',
      'vídeo e estúdio',
      'operação',
      'bloqueada nunca executa',
      'nunca coletar credencial real',
      'não é acessado nem pra ler',
      'Você não corrige',
    ]) {
      expect(agent.promptConfig.systemPrompt).toContain(trecho);
    }
  });

  it('processa o relatório estruturado ampliado', () => {
    const agent = CodebaseInvestigatorAgent(config);
    const report = {
      SummaryOfFindings: 'causa raiz confirmada',
      ExplorationTrace: ['busca', 'leitura'],
      RelevantLocations: [],
      SituationDomain: 'conectores' as const,
      Evidence: ['connectors.ts:1'],
      Risks: ['efeito colateral'],
      OpenQuestions: ['estado real do conector'],
      RecommendedNextAgent: 'programmer',
    };
    expect(agent.processOutput?.(report)).toBe(JSON.stringify(report, null, 2));
  });

  it('inclui comando de listagem do Windows no prompt', () => {
    mockPlatform('win32');
    const agent = CodebaseInvestigatorAgent(config);
    expect(agent.promptConfig.systemPrompt).toContain(
      '`dir /s` (CMD) ou `Get-ChildItem -Recurse` (PowerShell)',
    );
  });

  it('inclui comando de listagem genérico fora do Windows', () => {
    mockPlatform('linux');
    const agent = CodebaseInvestigatorAgent(config);
    expect(agent.promptConfig.systemPrompt).toContain('`ls -R`');
  });
});
