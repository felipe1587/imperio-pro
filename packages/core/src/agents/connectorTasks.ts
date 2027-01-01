/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Tarefa de conector: o agente trabalha sem manual do usuário —
 * pesquisa, pede orçamento, prepara cadastro/formulário e rascunho
 * de mensagem (Gmail/WhatsApp/etc.) — e o usuário só autoriza no
 * painel. Executar em nome do usuário (cadastrar conta, contratar,
 * pagar, publicar, enviar mensagem) SEMPRE pede autorização
 * explícita dele: trava dura, nenhuma política desliga, e negar
 * cancela sem contorno. Captcha/termos das plataformas nunca são
 * contornados: se a plataforma exigir passo humano (captcha,
 * documento, senha), a tarefa estaciona pedindo esse passo.
 *
 * Ciclo: preparing (agente prepara) -> awaiting-authorization
 * (painel mostra orçamento/rascunho/formulário) -> authorized ->
 * executing -> done (com evidência na agenda/memória) | failed |
 * denied/cancelled. Checkpoint serializável pra sobreviver a
 * restart sem repetir o que já foi feito.
 */

import type { AgentMemoryStore } from './agentMemory.js';
import {
  authorizeConnectorAction,
  type ConnectorActionKind,
  type ConnectorState,
} from './connectors.js';
import type { SpecialistId } from './specialists.js';

export type ConnectorTaskStatus =
  | 'preparing'
  | 'awaiting-authorization'
  | 'authorized'
  | 'executing'
  | 'done'
  | 'failed'
  | 'denied'
  | 'cancelled';

export interface ConnectorQuote {
  provider: string;
  amount?: number;
  currency?: string;
  period?: string;
  notes?: string;
  url?: string;
}

export interface ConnectorDraft {
  /** Destinatário/canal (e-mail, telefone, página) — nunca credencial. */
  to?: string;
  subject?: string;
  body: string;
}

export interface ConnectorFormField {
  label: string;
  value?: string;
  /** Campo que só o usuário preenche (senha, documento, captcha). */
  userOnly?: boolean;
}

export interface ConnectorTask {
  id: string;
  connectorId: string;
  connectorName: string;
  agentId: SpecialistId;
  kind: ConnectorActionKind;
  title: string;
  objective: string;
  status: ConnectorTaskStatus;
  /** O que o agente preparou (pesquisa, orçamento, rascunho). */
  preparation?: string;
  quote?: ConnectorQuote;
  draft?: ConnectorDraft;
  form?: ConnectorFormField[];
  /** Evidência da execução (obrigatória pra fechar). */
  evidence?: string;
  error?: string;
  authorizedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConnectorTaskCheckpoint {
  version: 1;
  tasks: ConnectorTask[];
}

let seq = 0;
const nextId = () => `ctask-${Date.now().toString(36)}-${(seq++).toString(36)}`;
const now = () => new Date().toISOString();

/** Ações que executam em nome do usuário: sempre autorização dele. */
export function connectorTaskNeedsAuthorization(
  kind: ConnectorActionKind,
): boolean {
  return kind !== 'read';
}

const SENSITIVE_FIELD =
  /senha|password|token|secret|cart[aã]o|card|cvv|captcha|documento|cpf|cnpj/i;

export interface ConnectorTaskManagerOptions {
  memory?: AgentMemoryStore;
  onEvent?: (kind: string, detail: string) => void;
  maxTasks?: number;
}

export class ConnectorTaskManager {
  private tasks: ConnectorTask[] = [];
  private readonly maxTasks: number;

  constructor(private readonly options: ConnectorTaskManagerOptions = {}) {
    this.maxTasks = options.maxTasks ?? 100;
  }

  list(): ConnectorTask[] {
    return this.tasks.map((t) => ({ ...t }));
  }

  get(id: string): ConnectorTask | undefined {
    const task = this.tasks.find((t) => t.id === id);
    return task ? { ...task } : undefined;
  }

  /**
   * Agente começa a preparar. Preparar (pesquisar, orçar, rascunhar)
   * não executa nada externo: pode acontecer mesmo com o conector
   * desligado (ex.: pesquisar domínio antes de ter conta). Permissão
   * do agente no conector é conferida já aqui (menor privilégio) e
   * quem revisa/aprova nunca executa cadastro/contrato/mensagem.
   */
  start(input: {
    connector: ConnectorState;
    agentId: SpecialistId;
    kind: ConnectorActionKind;
    title: string;
    objective: string;
  }): ConnectorTask {
    const { connector, agentId, kind } = input;
    if (!input.title.trim() || !input.objective.trim()) {
      throw new Error('Tarefa de conector exige título e objetivo.');
    }
    if (!connector.actions.includes(kind)) {
      throw new Error(`Conector ${connector.name} não oferece a ação ${kind}.`);
    }
    if (!connector.allowedAgents.includes(agentId)) {
      throw new Error(
        `Agente ${agentId} sem permissão no conector ${connector.name} (menor privilégio).`,
      );
    }
    if (
      kind !== 'read' &&
      kind !== 'write' &&
      (agentId === 'security_reviewer' || agentId === 'supervisor')
    ) {
      throw new Error(
        'Quem revisa/aprova não cadastra, contrata, publica, paga nem envia mensagem.',
      );
    }
    const task: ConnectorTask = {
      id: nextId(),
      connectorId: connector.id,
      connectorName: connector.name,
      agentId,
      kind,
      title: input.title.trim(),
      objective: input.objective.trim(),
      status: 'preparing',
      createdAt: now(),
      updatedAt: now(),
    };
    this.tasks.push(task);
    // Teto com poda só de tarefas terminais antigas.
    while (this.tasks.length > this.maxTasks) {
      const idx = this.tasks.findIndex((t) =>
        ['done', 'failed', 'denied', 'cancelled'].includes(t.status),
      );
      if (idx < 0) break;
      this.tasks.splice(idx, 1);
    }
    this.options.memory?.addAgenda(
      `Conector ${connector.name}: ${task.title}`,
      agentId,
    );
    this.options.onEvent?.(
      'connector-task',
      `Agente ${agentId} preparando ${kind} em ${connector.name}: ${task.title}`,
    );
    return { ...task };
  }

  private find(id: string): ConnectorTask {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) throw new Error(`Tarefa de conector inexistente: ${id}`);
    return task;
  }

  /**
   * Agente terminou de preparar: orçamento/rascunho/formulário vão
   * pro painel e a tarefa estaciona aguardando o usuário. Campo
   * sensível nunca carrega valor (senha/documento/captcha são do
   * usuário) — valor presente é descartado e marcado userOnly.
   */
  prepared(
    id: string,
    preparation: {
      summary: string;
      quote?: ConnectorQuote;
      draft?: ConnectorDraft;
      form?: ConnectorFormField[];
    },
  ): ConnectorTask {
    const task = this.find(id);
    if (task.status !== 'preparing') {
      throw new Error(`Tarefa ${id} não está em preparação (${task.status}).`);
    }
    if (!preparation.summary.trim()) {
      throw new Error(
        'Preparação exige resumo do que foi pesquisado/preparado.',
      );
    }
    task.preparation = preparation.summary.trim();
    task.quote = preparation.quote;
    task.draft = preparation.draft;
    task.form = (preparation.form ?? []).map((field) =>
      SENSITIVE_FIELD.test(field.label)
        ? { label: field.label, userOnly: true }
        : field,
    );
    task.status = connectorTaskNeedsAuthorization(task.kind)
      ? 'awaiting-authorization'
      : 'authorized';
    task.updatedAt = now();
    this.options.onEvent?.(
      'connector-task',
      task.status === 'awaiting-authorization'
        ? `Aguardando autorização do usuário: ${task.title} (${task.connectorName})`
        : `Preparado: ${task.title} (${task.connectorName})`,
    );
    return { ...task };
  }

  /** Usuário autoriza ou nega no painel. Negar cancela sem contorno. */
  authorize(
    id: string,
    approved: boolean,
    by = 'usuário (painel)',
  ): ConnectorTask {
    const task = this.find(id);
    if (task.status !== 'awaiting-authorization') {
      throw new Error(
        `Tarefa ${id} não está aguardando autorização (${task.status}).`,
      );
    }
    task.status = approved ? 'authorized' : 'denied';
    task.authorizedBy = approved ? by : undefined;
    task.updatedAt = now();
    if (!approved) {
      this.options.memory?.blockAgenda(
        this.agendaId(task),
        'Usuário negou a autorização no painel.',
      );
    }
    this.options.onEvent?.(
      'connector-task',
      approved
        ? `Autorizado por ${by}: ${task.title} (${task.connectorName})`
        : `Negado pelo usuário, tarefa cancelada: ${task.title}`,
    );
    return { ...task };
  }

  private agendaId(task: ConnectorTask): string {
    const title = `Conector ${task.connectorName}: ${task.title}`;
    const item = this.options.memory
      ?.agendaItems()
      .find((a) => a.owner === task.agentId && a.title === title);
    return item?.id ?? '';
  }

  /**
   * Executa SOMENTE depois da autorização (ou leitura). O executor
   * é o agente de verdade; evidência vazia falha — nunca finge que
   * cadastrou/contratou/enviou. Conector desligado só executa
   * cadastro (criar a conta é o objetivo); o resto exige ligado.
   */
  async execute(
    id: string,
    connector: ConnectorState,
    executor: (task: ConnectorTask) => Promise<string>,
  ): Promise<ConnectorTask> {
    const task = this.find(id);
    if (task.status !== 'authorized') {
      throw new Error(
        `Tarefa ${id} não pode executar sem autorização do usuário (${task.status}).`,
      );
    }
    if (connector.state !== 'connected' && task.kind !== 'register') {
      throw new Error(
        `Conector ${connector.name} desligado: ligue a credencial no cofre/env ou configure o MCP antes de executar.`,
      );
    }
    const auth = authorizeConnectorAction(task.agentId, connector, task.kind);
    // Cadastro em conector ainda desligado é o caminho de criar a
    // conta; a trava de autorização do usuário já foi cumprida.
    const registerOffline =
      task.kind === 'register' && connector.state !== 'connected';
    if (!auth.allowed && !registerOffline) {
      throw new Error(auth.reason);
    }
    task.status = 'executing';
    task.updatedAt = now();
    const agendaId = this.agendaId(task);
    if (agendaId) this.options.memory?.startAgenda(agendaId);
    try {
      const evidence = (await executor({ ...task })).trim();
      if (!evidence) {
        throw new Error('Executor concluiu sem evidência do que foi feito.');
      }
      task.status = 'done';
      task.evidence = evidence;
      task.updatedAt = now();
      if (agendaId) this.options.memory?.completeAgenda(agendaId, evidence);
      this.options.memory?.remember(
        task.agentId,
        'decision',
        `Conector ${task.connectorName} (${task.kind}): ${task.title} executado com autorização do usuário.`,
        evidence,
      );
      this.options.onEvent?.(
        'connector-task',
        `Executado: ${task.title} (${task.connectorName})`,
      );
    } catch (error) {
      task.status = 'failed';
      task.error = error instanceof Error ? error.message : String(error);
      task.updatedAt = now();
      if (agendaId) this.options.memory?.blockAgenda(agendaId, task.error);
      this.options.memory?.remember(
        task.agentId,
        'error',
        `Conector ${task.connectorName} (${task.kind}): ${task.title} falhou.`,
        task.error,
      );
      this.options.onEvent?.(
        'connector-task',
        `Falhou: ${task.title} (${task.connectorName}) — ${task.error}`,
      );
    }
    return { ...task };
  }

  /** Nova tentativa de tarefa falha volta pra preparação. */
  retry(id: string): ConnectorTask {
    const task = this.find(id);
    if (task.status !== 'failed') {
      throw new Error(`Tarefa ${id} não está falha (${task.status}).`);
    }
    task.status = 'preparing';
    task.error = undefined;
    task.updatedAt = now();
    return { ...task };
  }

  checkpoint(): ConnectorTaskCheckpoint {
    return { version: 1, tasks: this.tasks.map((t) => ({ ...t })) };
  }

  static restore(
    checkpoint: ConnectorTaskCheckpoint,
    options: ConnectorTaskManagerOptions = {},
  ): ConnectorTaskManager {
    const manager = new ConnectorTaskManager(options);
    manager.tasks = (checkpoint.tasks ?? []).map((task) => ({
      ...task,
      // Caiu executando/preparando: volta pra preparação, nunca
      // repete execução externa sem nova autorização se já tinha.
      status:
        task.status === 'executing' || task.status === 'preparing'
          ? 'preparing'
          : task.status === 'authorized'
            ? 'awaiting-authorization'
            : task.status,
    }));
    return manager;
  }
}

/** Prompt de preparação: pesquisar/orçar/rascunhar, sem executar. */
export function buildConnectorPreparePrompt(task: ConnectorTask): string {
  return [
    `Tarefa de conector do Império Pro — PREPARAÇÃO (não execute nada externo ainda).`,
    `Conector: ${task.connectorName} · ação pretendida: ${task.kind} · agente: ${task.agentId}.`,
    `Objetivo: ${task.objective}`,
    'Pesquise e prepare tudo pro usuário só autorizar no painel: disponibilidade, orçamento com preço/período/fonte, rascunho completo da mensagem (se for mensagem/e-mail) e formulário pronto (se for cadastro/contratação), marcando campos que só o usuário preenche (senha, documento, captcha, pagamento).',
    'NÃO cadastre conta, NÃO contrate, NÃO pague, NÃO publique e NÃO envie mensagem nesta etapa. Não contorne captcha nem termos da plataforma.',
    'Responda em português brasileiro com o resumo da preparação, orçamento e rascunho — esse texto vai pro painel pra autorização do usuário.',
  ].join('\n\n');
}

/** Prompt de execução: só roda depois da autorização do usuário. */
export function buildConnectorExecutePrompt(task: ConnectorTask): string {
  return [
    `Tarefa de conector do Império Pro — EXECUÇÃO AUTORIZADA pelo usuário no painel.`,
    `Conector: ${task.connectorName} · ação: ${task.kind} · agente: ${task.agentId}.`,
    `Objetivo: ${task.objective}`,
    task.preparation ? `Preparação aprovada:\n${task.preparation}` : '',
    task.quote ? `Orçamento aprovado: ${JSON.stringify(task.quote)}` : '',
    task.draft ? `Rascunho aprovado:\n${JSON.stringify(task.draft)}` : '',
    'Execute somente o que foi autorizado, pela API oficial/MCP configurado, sem contornar captcha nem termos. Se a plataforma exigir passo humano (captcha, documento, senha, pagamento), pare e reporte exatamente esse passo em vez de fingir conclusão.',
    'Responda em português brasileiro com a evidência do que foi feito (identificador, link, confirmação) — esse texto fecha a tarefa na agenda.',
  ]
    .filter(Boolean)
    .join('\n\n');
}
