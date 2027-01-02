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

const state = (
  id: string,
  env: Record<string, string> = {},
  confirmedConnectorIds: string[] = [],
) =>
  resolveConnectorStates({ env, confirmedConnectorIds }).find(
    (c) => c.id === id,
  )!;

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

    // Credencial presente mas sem confirmação do usuário: bloqueado.
    const unconfirmed = state('hostinger', { HOSTINGER_API_TOKEN: 'x' });
    expect(unconfirmed.accessReleased).toBe(false);
    await expect(
      manager.execute(task.id, unconfirmed, async () => 'feito'),
    ).rejects.toThrow(/confirmação/);

    // Usuário confirma a conexão: libera e executa.
    manager.setConfirmed('hostinger', true);
    const connected = state(
      'hostinger',
      { HOSTINGER_API_TOKEN: 'x' },
      manager.confirmedConnectorIds(),
    );
    expect(connected.accessReleased).toBe(true);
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

  it('full flow: agent conducts registration, asks user data, stops at confirmation, then works alone', async () => {
    const manager = new ConnectorTaskManager();
    // 1) Agente conduz o cadastro/conexão (conector ainda desligado).
    const registro = state('registro-br');
    expect(registro.accessReleased).toBe(false);
    const task = manager.start({
      connector: registro,
      agentId: 'programmer',
      kind: 'register',
      title: 'Cadastrar e conectar Registro.br',
      objective: 'Registrar exemplo.com.br e conectar',
    });
    // 2) Agente prepara e pede os dados do usuário; para na confirmação.
    const prepared = manager.prepared(task.id, {
      summary: 'Domínio livre. Preciso dos seus dados: nome e e-mail.',
      form: [
        { label: 'Nome completo' },
        { label: 'E-mail' },
        { label: 'Senha da conta', value: 'nunca-vazar' },
      ],
    });
    expect(prepared.status).toBe('awaiting-authorization');
    expect(JSON.stringify(prepared)).not.toContain('nunca-vazar');

    // 3) Antes da confirmação: nenhum agente acessa, nem pra ler.
    const detectedUnconfirmed = state('registro-br', {
      REGISTRO_BR_TOKEN: 'x',
    });
    const readTask = manager.start({
      connector: detectedUnconfirmed,
      agentId: 'programmer',
      kind: 'read',
      title: 'Consultar domínios',
      objective: 'Listar domínios da conta',
    });
    expect(manager.prepared(readTask.id, { summary: 'pronto' }).status).toBe(
      'authorized',
    );
    await expect(
      manager.execute(readTask.id, detectedUnconfirmed, async () => 'lista'),
    ).rejects.toThrow(/confirmação/);

    // 4) Usuário preenche os dados e confirma; agente executa o cadastro.
    manager.authorize(
      task.id,
      true,
      'usuário (painel)',
      'Nome: Felipe; e-mail: felipe@exemplo.com',
    );
    let promptData = '';
    const done = await manager.execute(task.id, registro, async (t) => {
      promptData = t.userData ?? '';
      return 'Conta criada e domínio registrado, protocolo 42';
    });
    expect(done.status).toBe('done');
    expect(promptData).toContain('felipe@exemplo.com');
    // Dados do usuário não vazam pro painel nem pro checkpoint.
    expect(JSON.stringify(manager.list())).not.toContain('felipe@exemplo.com');
    expect(JSON.stringify(manager.checkpoint())).not.toContain(
      'felipe@exemplo.com',
    );

    // 5) Cadastro confirmado: conector liberado, agentes trabalham
    // sozinhos (leitura/escrita sem pedir de novo).
    expect(manager.isConfirmed('registro-br')).toBe(true);
    const released = state(
      'registro-br',
      { REGISTRO_BR_TOKEN: 'x' },
      manager.confirmedConnectorIds(),
    );
    expect(released.accessReleased).toBe(true);
    const readDone = await manager.execute(
      readTask.id,
      released,
      async () => 'exemplo.com.br ativo',
    );
    expect(readDone.status).toBe('done');

    // Checkpoint preserva a confirmação (restart não trava de novo).
    const restored = ConnectorTaskManager.restore(manager.checkpoint());
    expect(restored.isConfirmed('registro-br')).toBe(true);
    // Revogar trava o acesso de novo.
    restored.setConfirmed('registro-br', false);
    expect(restored.isConfirmed('registro-br')).toBe(false);
  });

  it('LinkedIn example: confirmed, agent reads/analyzes and drafts alone, publish asks', async () => {
    const manager = new ConnectorTaskManager();
    manager.setConfirmed('linkedin', true);
    const linkedin = state(
      'linkedin',
      { LINKEDIN_CLIENT_ID: 'x' },
      manager.confirmedConnectorIds(),
    );
    expect(linkedin.accessReleased).toBe(true);

    // Ler/analisar o perfil: sem pedir de novo.
    const read = manager.start({
      connector: linkedin,
      agentId: 'documentation_writer',
      kind: 'read',
      title: 'Analisar meu perfil do LinkedIn',
      objective: 'Ver como está o perfil e montar plano de melhoria',
    });
    expect(
      manager.prepared(read.id, { summary: 'Perfil analisado' }).status,
    ).toBe('authorized');
    const analysis = await manager.execute(
      read.id,
      linkedin,
      async () =>
        'Plano: foto, título, sobre, experiências, competências e caminhos/opções no painel',
    );
    expect(analysis.status).toBe('done');

    // Rascunho interno de melhoria: aplica sozinho.
    const draft = manager.start({
      connector: linkedin,
      agentId: 'documentation_writer',
      kind: 'write',
      title: 'Montar rascunho do novo Sobre',
      objective: 'Rascunho completo de melhoria do perfil',
    });
    expect(
      manager.prepared(draft.id, { summary: 'Rascunho pronto' }).status,
    ).toBe('authorized');
    expect(
      (await manager.execute(draft.id, linkedin, async () => 'rascunho salvo'))
        .status,
    ).toBe('done');

    // Publicar/alterar publicamente: para na autorização dele.
    const publish = manager.start({
      connector: linkedin,
      agentId: 'documentation_writer',
      kind: 'publish',
      title: 'Publicar novo Sobre no LinkedIn',
      objective: 'Aplicar o rascunho no perfil público',
    });
    expect(
      manager.prepared(publish.id, { summary: 'Pronto pra publicar' }).status,
    ).toBe('awaiting-authorization');
    await expect(
      manager.execute(publish.id, linkedin, async () => 'publicado'),
    ).rejects.toThrow(/sem autorização/);
    manager.authorize(publish.id, true);
    expect(
      (await manager.execute(publish.id, linkedin, async () => 'publicado'))
        .status,
    ).toBe('done');
  });
});
