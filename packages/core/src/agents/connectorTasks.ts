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
 * Ciclo: preparing (agente conduz cadastro/conexão e prepara) ->
 * awaiting-authorization (painel pede os dados do usuário e para
 * na confirmação dele) -> authorized -> executing -> done (com
 * evidência na agenda/memória) | failed | denied/cancelled.
 * Antes da confirmação do usuário, nenhum agente acessa o
 * conector; cadastro/conexão concluído após a confirmação (ou
 * confirmação explícita no painel) registra o conector como
 * confirmado e só então ele fica liberado pros agentes.
 * Checkpoint serializável pra sobreviver a restart sem repetir
 * o que já foi feito.
 */

import type { AgentMemoryStore } from './agentMemory.js';
import {
  authorizeConnectorAction,
  CONNECTOR_CATALOG,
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
  attempts?: number;
  /**
   * Dados que o usuário preencheu no painel pra o agente concluir.
   * Transitório: nunca vai pro checkpoint nem pro estado do painel.
   * Senha/documento/captcha/pagamento não entram aqui — são só do
   * usuário, na plataforma/cofre.
   */
  userData?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConnectorTaskCheckpoint {
  version: 1 | 2;
  tasks: ConnectorTask[];
  /** Conectores confirmados pelo usuário (liberados pros agentes). */
  confirmedConnectorIds?: string[];
}

let seq = 0;
const nextId = () => `ctask-${Date.now().toString(36)}-${(seq++).toString(36)}`;
const now = () => new Date().toISOString();

/**
 * Ações de impacto externo em nome do usuário: sempre autorização
 * dele a cada vez. Leitura e trabalho normal (write), depois da
 * confirmação da conexão, o agente aplica sozinho sem pedir de novo.
 */
export function connectorTaskNeedsAuthorization(
  kind: ConnectorActionKind,
): boolean {
  return (
    kind === 'publish' ||
    kind === 'pay' ||
    kind === 'contract' ||
    kind === 'register' ||
    kind === 'message'
  );
}

const SENSITIVE_FIELD =
  /senha|password|passcode|token|secret|api[-_ ]?key|chave|cart[aã]o|card|cvv|captcha|documento|cpf|cnpj|passport|passaporte|ssn|\botp\b|\bpin\b/i;

export interface ConnectorTaskManagerOptions {
  memory?: AgentMemoryStore;
  onEvent?: (kind: string, detail: string) => void;
  maxTasks?: number;
}

export class ConnectorTaskManager {
  private tasks: ConnectorTask[] = [];
  private confirmed = new Set<string>();
  private readonly maxTasks: number;

  /** Conectores que o usuário já confirmou (acesso liberado). */
  confirmedConnectorIds(): string[] {
    return [...this.confirmed];
  }

  isConfirmed(connectorId: string): boolean {
    return this.confirmed.has(connectorId);
  }

  /**
   * Confirmação do usuário no painel: libera o conector pros
   * agentes trabalharem. Revogar trava o acesso de novo na hora.
   * Só o usuário confirma — agente nenhum se auto-libera.
   */
  setConfirmed(connectorId: string, confirmed: boolean): string[] {
    if (confirmed && !CONNECTOR_CATALOG.some((c) => c.id === connectorId)) {
      throw new Error(`Conector desconhecido: ${connectorId}`);
    }
    if (confirmed) this.confirmed.add(connectorId);
    else {
      this.confirmed.delete(connectorId);
      // Revogar cancela tarefa autorizada/executando do conector.
      for (const task of this.tasks) {
        if (
          task.connectorId === connectorId &&
          (task.status === 'authorized' || task.status === 'executing')
        ) {
          task.status = 'cancelled';
          task.updatedAt = now();
        }
      }
    }
    this.options.onEvent?.(
      'connector-task',
      confirmed
        ? `Usuário confirmou a conexão de ${connectorId}: conector liberado pros agentes.`
        : `Usuário revogou a confirmação de ${connectorId}: agentes sem acesso.`,
    );
    return this.confirmedConnectorIds();
  }

  constructor(private readonly options: ConnectorTaskManagerOptions = {}) {
    this.maxTasks = options.maxTasks ?? 100;
  }

  list(): ConnectorTask[] {
    // userData é transitório: não aparece no painel.
    return this.tasks.map((t) => ({ ...t, userData: undefined }));
  }

  get(id: string): ConnectorTask | undefined {
    const task = this.tasks.find((t) => t.id === id);
    return task ? { ...task, userData: undefined } : undefined;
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
    // Investigador é somente leitura também em tarefa de conector:
    // ele apura a situação, quem age é o especialista da área.
    if (kind !== 'read' && agentId === 'codebase_investigator') {
      throw new Error(
        'Investigador só lê conector confirmado: não escreve, cadastra, contrata, publica, paga nem envia mensagem.',
      );
    }
    const active = this.tasks.filter(
      (t) => !['done', 'failed', 'denied', 'cancelled'].includes(t.status),
    ).length;
    if (active >= this.maxTasks) {
      throw new Error(
        'Muitas tarefas de conector em andamento; conclua ou cancele antes de abrir outra.',
      );
    }
    const task: ConnectorTask = {
      id: nextId(),
      connectorId: connector.id,
      connectorName: connector.name,
      agentId,
      kind,
      title: input.title.trim().slice(0, 200),
      objective: input.objective.trim().slice(0, 2000),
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
    userData?: string,
  ): ConnectorTask {
    const task = this.find(id);
    if (task.status !== 'awaiting-authorization') {
      throw new Error(
        `Tarefa ${id} não está aguardando autorização (${task.status}).`,
      );
    }
    task.status = approved ? 'authorized' : 'denied';
    task.authorizedBy = approved ? by : undefined;
    // Dados preenchidos pelo usuário: só pra execução, com teto,
    // fora do checkpoint/painel. Negou, descarta.
    task.userData =
      approved && userData?.trim() ? userData.trim().slice(0, 2000) : undefined;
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
    return { ...task, userData: undefined };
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
    if (connector.id !== task.connectorId) {
      throw new Error('Conector divergente da tarefa.');
    }
    if (task.status !== 'authorized') {
      throw new Error(
        `Tarefa ${id} não pode executar sem autorização do usuário (${task.status}).`,
      );
    }
    if (task.kind !== 'register' && !connector.accessReleased) {
      throw new Error(
        connector.state === 'connected'
          ? `Conector ${connector.name} aguardando sua confirmação no painel: antes de confirmar, nenhum agente acessa.`
          : `Conector ${connector.name} desligado: o agente conduz o cadastro/conexão, você preenche seus dados e confirma no painel antes de os agentes trabalharem.`,
      );
    }
    const auth = authorizeConnectorAction(task.agentId, connector, task.kind);
    // Cadastro em conector ainda desligado é o caminho de criar a
    // conta; a trava de autorização do usuário já foi cumprida.
    const registerOffline =
      task.kind === 'register' &&
      connector.state !== 'connected' &&
      connector.actions.includes(task.kind) &&
      connector.allowedAgents.includes(task.agentId) &&
      task.agentId !== 'security_reviewer' &&
      task.agentId !== 'supervisor' &&
      task.agentId !== 'codebase_investigator';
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
      if (
        /n[aã]o consegui|n[aã]o foi poss[ií]vel|falta (um )?passo humano|bloquead|impedimento|captcha/i.test(
          evidence,
        )
      ) {
        throw new Error(
          `Executor reportou impedimento: ${evidence.slice(0, 500)}`,
        );
      }
      task.status = 'done';
      task.evidence = evidence;
      task.userData = undefined;
      // Cadastro/conexão concluído depois da confirmação do
      // usuário: conector fica confirmado e liberado pros agentes
      // (assim que a credencial/MCP for detectada).
      if (task.kind === 'register') this.confirmed.add(task.connectorId);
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
      task.userData = undefined;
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
    return { ...task, userData: undefined };
  }

  /** Nova tentativa de tarefa falha volta pra preparação. */
  retry(id: string): ConnectorTask {
    const task = this.find(id);
    if (task.status !== 'failed') {
      throw new Error(`Tarefa ${id} não está falha (${task.status}).`);
    }
    task.attempts = (task.attempts ?? 0) + 1;
    if (task.attempts > 3) {
      throw new Error('Teto de tentativas da tarefa de conector atingido (3).');
    }
    task.status = 'preparing';
    task.error = undefined;
    task.authorizedBy = undefined;
    task.updatedAt = now();
    return { ...task };
  }

  checkpoint(): ConnectorTaskCheckpoint {
    return {
      version: 2,
      // userData nunca persiste.
      tasks: this.tasks.map((t) => ({ ...t, userData: undefined })),
      confirmedConnectorIds: this.confirmedConnectorIds(),
    };
  }

  static restore(
    checkpoint: ConnectorTaskCheckpoint,
    options: ConnectorTaskManagerOptions = {},
  ): ConnectorTaskManager {
    const manager = new ConnectorTaskManager(options);
    const catalogIds = new Set(CONNECTOR_CATALOG.map((c) => c.id));
    manager.confirmed = new Set(
      (checkpoint.confirmedConnectorIds ?? []).filter((id) =>
        catalogIds.has(id),
      ),
    );
    manager.tasks = (checkpoint.tasks ?? [])
      .filter(
        (task) =>
          task &&
          typeof task.id === 'string' &&
          catalogIds.has(task.connectorId),
      )
      .map((task) => ({
        ...task,
        userData: undefined,
        authorizedBy: task.status === 'done' ? task.authorizedBy : undefined,
        // Caiu executando: resultado desconhecido — falha conferível,
        // nunca repete ação externa sozinho. Preparando volta a
        // preparar; autorizado pede autorização de novo.
        status:
          task.status === 'executing'
            ? 'failed'
            : task.status === 'preparing'
              ? 'preparing'
              : task.status === 'authorized'
                ? 'awaiting-authorization'
                : task.status,
        error:
          task.status === 'executing'
            ? 'Caiu executando no restart: resultado desconhecido, conferir antes de repetir.'
            : task.error,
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
    'Você conduz o processo inteiro de cadastro/conexão — o usuário NÃO faz manual nenhum: pesquise, prepare tudo e liste exatamente os dados que ele precisa preencher no painel (nome, e-mail, domínio etc.), marcando o que é só dele na plataforma/cofre (senha, documento, captcha, pagamento). Ele só preenche os dados e confirma; antes da confirmação dele, nenhum agente acessa o conector.',
    'NÃO cadastre conta, NÃO contrate, NÃO pague, NÃO publique e NÃO envie mensagem nesta etapa. Não contorne captcha nem termos da plataforma.',
    'Responda em português brasileiro com o resumo da preparação, orçamento, rascunho e a lista de dados que o usuário precisa preencher — esse texto vai pro painel e para na confirmação dele.',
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
    task.userData
      ? `Dados preenchidos pelo usuário no painel (use só pra concluir esta tarefa; senha/documento/captcha/pagamento nunca vêm daqui):\n${task.userData}`
      : '',
    'Execute somente o que foi confirmado/autorizado, pela API oficial/MCP configurado, sem contornar captcha nem termos. Credencial vai só pro cofre/env, nunca em texto. Se a plataforma exigir passo humano (captcha, documento, senha, pagamento), pare e reporte exatamente esse passo em vez de fingir conclusão.',
    'Responda em português brasileiro com a evidência do que foi feito (identificador, link, confirmação) — esse texto fecha a tarefa na agenda.',
  ]
    .filter(Boolean)
    .join('\n\n');
}
