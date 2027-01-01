/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { AgentMemoryStore } from './agentMemory.js';
import { resolveConnectorStates } from './connectors.js';
import {
  buildConnectorExecutePrompt,
  buildConnectorPreparePrompt,
  ConnectorTaskManager,
} from './connectorTasks.js';

const state = (id: string, env: Record<string, string> = {}) =>
  resolveConnectorStates({ env }).find((c) => c.id === id)!;

describe('connectorTasks', () => {
  it('agent prepares quote/draft, user authorizes, agent executes with evidence', async () => {
    const memory = new AgentMemoryStore();
    const manager = new ConnectorTaskManager({ memory });
    const hostinger = state('hostinger');
    const task = manager.start({
      connector: hostinger,
      agentId: 'programmer',
      kind: 'contract',
      title: 'Contratar hospedagem',
      objective: 'Hospedagem para o site da Nuzétta',
    });
    expect(task.status).toBe('preparing');
    const prepared = manager.prepared(task.id, {
      summary: 'Plano Business pesquisado',
      quote: {
        provider: 'Hostinger',
        amount: 29.99,
        currency: 'BRL',
        period: 'mês',
      },
      form: [
        { label: 'Domínio', value: 'exemplo.com.br' },
        { label: 'Senha da conta', value: 'nunca-vazar' },
      ],
    });
    expect(prepared.status).toBe('awaiting-authorization');
    // Campo sensível perde o valor e vira só-do-usuário.
    expect(prepared.form?.[1]).toEqual({
      label: 'Senha da conta',
      userOnly: true,
    });
    expect(JSON.stringify(prepared)).not.toContain('nunca-vazar');

    // Sem autorização não executa; conector desligado não contrata.
    await expect(
      manager.execute(task.id, hostinger, async () => 'feito'),
    ).rejects.toThrow(/sem autorização/);
    manager.authorize(task.id, true);
    await expect(
      manager.execute(task.id, hostinger, async () => 'feito'),
    ).rejects.toThrow(/desligado/);

    const connected = state('hostinger', { HOSTINGER_API_TOKEN: 'x' });
    const done = await manager.execute(
      task.id,
      connected,
      async () => 'Hospedagem contratada, pedido 123',
    );
    expect(done.status).toBe('done');
    expect(done.evidence).toContain('pedido 123');
    const agenda = memory.agendaSummary();
    expect(agenda.done[0]?.evidence).toContain('pedido 123');
  });

  it('denial cancels without execution; reviewer never registers/contracts/messages', async () => {
    const manager = new ConnectorTaskManager();
    const gmail = state('gmail', { GMAIL_CLIENT_ID: 'x' });
    expect(() =>
      manager.start({
        connector: gmail,
        agentId: 'supervisor',
        kind: 'message',
        title: 'Enviar e-mail',
        objective: 'Pedir orçamento',
      }),
    ).toThrow(/revisa\/aprova/);
    const task = manager.start({
      connector: gmail,
      agentId: 'documentation_writer',
      kind: 'message',
      title: 'Enviar e-mail de orçamento',
      objective: 'Pedir orçamento de hospedagem',
    });
    manager.prepared(task.id, {
      summary: 'Rascunho pronto',
      draft: { to: 'contato@exemplo.com', subject: 'Orçamento', body: 'Olá…' },
    });
    const denied = manager.authorize(task.id, false);
    expect(denied.status).toBe('denied');
    await expect(
      manager.execute(task.id, gmail, async () => 'enviado'),
    ).rejects.toThrow(/sem autorização/);
  });

  it('register can execute offline after authorization; empty evidence fails and retries', async () => {
    const memory = new AgentMemoryStore();
    const manager = new ConnectorTaskManager({ memory });
    const registro = state('registro-br');
    const task = manager.start({
      connector: registro,
      agentId: 'programmer',
      kind: 'register',
      title: 'Registrar domínio .br',
      objective: 'Registrar exemplo.com.br',
    });
    manager.prepared(task.id, {
      summary: 'Domínio livre, preço pesquisado',
      quote: {
        provider: 'Registro.br',
        amount: 40,
        currency: 'BRL',
        period: 'ano',
      },
    });
    manager.authorize(task.id, true);
    const failed = await manager.execute(task.id, registro, async () => '  ');
    expect(failed.status).toBe('failed');
    expect(memory.openErrors('programmer')).toHaveLength(1);
    expect(manager.retry(task.id).status).toBe('preparing');
  });

  it('checkpoint restores awaiting authorization, never auto-executes', () => {
    const manager = new ConnectorTaskManager();
    const aws = state('aws-s3', { AWS_ACCESS_KEY_ID: 'x' });
    const task = manager.start({
      connector: aws,
      agentId: 'programmer',
      kind: 'contract',
      title: 'Criar bucket',
      objective: 'Bucket de uploads',
    });
    manager.prepared(task.id, { summary: 'Orçamento S3 pronto' });
    manager.authorize(task.id, true);
    const restored = ConnectorTaskManager.restore(manager.checkpoint());
    // Autorização não sobrevive a restart como execução liberada:
    // volta a pedir o usuário, nada executa sozinho.
    expect(restored.get(task.id)?.status).toBe('awaiting-authorization');
  });

  it('prompts separate preparation from authorized execution', () => {
    const manager = new ConnectorTaskManager();
    const task = manager.start({
      connector: state('wordpress'),
      agentId: 'documentation_writer',
      kind: 'publish',
      title: 'Publicar post',
      objective: 'Post de lançamento',
    });
    expect(buildConnectorPreparePrompt(task)).toContain('NÃO publique');
    expect(buildConnectorExecutePrompt(task)).toContain('EXECUÇÃO AUTORIZADA');
  });
});
