/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AgentMemoryStore } from './agentMemory.js';
import type { SpecialistId } from './specialists.js';

/**
 * Fluxo autônomo sob políticas: o Império deixa de ser só reativo e
 * executa um pipeline completo (identificar → analisar → preparar →
 * alterar → verificar → revisar → publicar), parando nos pontos que
 * a política manda pedir autorização. Publicar/merge SEMPRE pede
 * autorização do usuário — nem política customizada desliga isso.
 *
 * Reaproveita o que já existe: agenda/memória dos agentes (registro
 * com evidência), especialistas donos de cada etapa e o histórico de
 * operações do painel via onEvent. Os handlers de cada etapa são
 * injetados por quem executa (sessão principal/agentes); sem handler,
 * a etapa estaciona aguardando o executor concluir com evidência —
 * o motor nunca finge trabalho que não aconteceu.
 */

export type FlowStepId =
  | 'identify'
  | 'analyze'
  | 'prepare'
  | 'edit'
  | 'validate'
  | 'review'
  | 'publish';

export type FlowStepState =
  | 'pending'
  | 'running'
  | 'waiting-approval'
  | 'waiting-executor'
  | 'done'
  | 'failed'
  | 'blocked';

export type FlowState =
  | 'idle'
  | 'running'
  | 'waiting-approval'
  | 'waiting-executor'
  | 'failed'
  | 'done'
  | 'cancelled';

/** Política por etapa: roda sozinho ou para e pede autorização. */
export type FlowPolicy = Partial<Record<FlowStepId, 'auto' | 'approval'>>;

export interface FlowStepMeta {
  id: FlowStepId;
  label: string;
  detail: string;
  owner: SpecialistId;
}

export const FLOW_STEPS: FlowStepMeta[] = [
  {
    id: 'identify',
    label: 'Identificar',
    detail: 'Identificar o problema',
    owner: 'architect',
  },
  {
    id: 'analyze',
    label: 'Analisar',
    detail: 'Analisar a origem',
    owner: 'architect',
  },
  {
    id: 'prepare',
    label: 'Preparar',
    detail: 'Preparar a solução',
    owner: 'architect',
  },
  {
    id: 'edit',
    label: 'Alterar',
    detail: 'Criar as alterações',
    owner: 'programmer',
  },
  {
    id: 'validate',
    label: 'Verificar',
    detail: 'Executar verificações (testes e segurança)',
    owner: 'test_engineer',
  },
  {
    id: 'review',
    label: 'Revisar',
    detail: 'Apresentar a revisão',
    owner: 'supervisor',
  },
  {
    id: 'publish',
    label: 'Publicar',
    detail: 'Solicitar autorização para publicar',
    owner: 'supervisor',
  },
];

export interface FlowStepRun extends FlowStepMeta {
  state: FlowStepState;
  policy: 'auto' | 'approval';
  attempts: number;
  evidence?: string;
  startedAt?: string;
  finishedAt?: string;
  authorizedBy?: string;
}

export interface FlowActivity {
  timestamp: string;
  step: FlowStepId;
  owner: SpecialistId;
  detail: string;
}

export interface FlowCheckpoint {
  version: 1;
  objective: string;
  policy: Required<FlowPolicy>;
  state: FlowState;
  steps: FlowStepRun[];
  output: string[];
  activity: FlowActivity[];
  /** Teto de tentativas do retry (checkpoint antigo pode não ter). */
  maxAttempts?: number;
  /** Item da agenda por etapa (remapeio exato na restauração). */
  agendaIds?: Partial<Record<FlowStepId, string>>;
}

export type FlowStepHandler = (ctx: {
  objective: string;
  step: FlowStepMeta;
  previousEvidence: Partial<Record<FlowStepId, string>>;
  log: (line: string) => void;
}) => Promise<string | void>;

export interface AutonomousFlowOptions {
  policy?: FlowPolicy;
  handlers?: Partial<Record<FlowStepId, FlowStepHandler>>;
  /** Agenda/memória existentes dos agentes (registro com evidência). */
  memory?: AgentMemoryStore;
  /** Histórico de operações do painel. */
  onEvent?: (kind: string, detail: string) => void;
  maxAttempts?: number;
}

const MAX_OUTPUT = 200;

export class AutonomousFlow {
  private steps: FlowStepRun[];
  private state: FlowState = 'idle';
  private output: string[] = [];
  private activity: FlowActivity[] = [];
  private running = false;
  private readonly agendaIds = new Map<FlowStepId, string>();
  readonly policy: Required<FlowPolicy>;

  constructor(
    readonly objective: string,
    private readonly options: AutonomousFlowOptions = {},
  ) {
    this.policy = {
      identify: options.policy?.identify ?? 'auto',
      analyze: options.policy?.analyze ?? 'auto',
      prepare: options.policy?.prepare ?? 'auto',
      edit: options.policy?.edit ?? 'auto',
      validate: options.policy?.validate ?? 'auto',
      review: options.policy?.review ?? 'auto',
      publish: options.policy?.publish ?? 'auto',
    };
    // Trava dura: publicar/merge sempre pede autorização do usuário,
    // mesmo se a política tentar liberar.
    this.policy.publish = 'approval';
    this.steps = FLOW_STEPS.map((meta) => ({
      ...meta,
      state: 'pending',
      policy: this.policy[meta.id],
      attempts: 0,
    }));
    if (options.memory) {
      for (const step of this.steps) {
        // addAgenda é idempotente (dono+título): fluxo novo/restaurado
        // sobre a mesma memória reaproveita os 7 itens, sem duplicar.
        const item = options.memory.addAgenda(
          `Fluxo autônomo · ${step.label}: ${step.detail} — ${objective}`,
          step.owner,
        );
        this.agendaIds.set(step.id, item.id);
      }
    }
  }

  private log(step: FlowStepRun, line: string): void {
    this.output.push(`> ${line}`);
    if (this.output.length > MAX_OUTPUT) {
      this.output.splice(0, this.output.length - MAX_OUTPUT);
    }
    this.activity.unshift({
      timestamp: new Date().toISOString(),
      step: step.id,
      owner: step.owner,
      detail: line,
    });
    this.activity = this.activity.slice(0, 50);
    this.options.onEvent?.('flow', `${step.label}: ${line}`);
  }

  private current(): FlowStepRun | undefined {
    return this.steps.find((s) => s.state !== 'done');
  }

  /**
   * Avança o fluxo o quanto a política permitir: etapas auto rodam
   * em sequência; etapa com aprovação para e aguarda authorize();
   * sem handler, estaciona aguardando o executor concluir.
   */
  async run(): Promise<FlowState> {
    if (this.running || this.state === 'done' || this.state === 'cancelled') {
      return this.state;
    }
    this.running = true;
    try {
      for (;;) {
        const step = this.current();
        if (!step) {
          this.state = 'done';
          this.output.push('> Fluxo concluído.');
          return this.state;
        }
        if (step.state === 'failed' || step.state === 'blocked') {
          this.state = 'failed';
          return this.state;
        }
        if (step.policy === 'approval' && !step.authorizedBy) {
          step.state = 'waiting-approval';
          this.state = 'waiting-approval';
          this.log(
            step,
            'Aguardando autorização do usuário (política da etapa).',
          );
          return this.state;
        }
        const handler = this.options.handlers?.[step.id];
        if (!handler) {
          step.state = 'waiting-executor';
          this.state = 'waiting-executor';
          this.log(step, 'Aguardando o executor concluir com evidência.');
          return this.state;
        }
        step.state = 'running';
        step.attempts += 1;
        step.startedAt = new Date().toISOString();
        this.state = 'running';
        const agendaId = this.agendaIds.get(step.id);
        if (agendaId) this.options.memory?.startAgenda(agendaId);
        this.log(step, `${step.detail}…`);
        try {
          const returned = await handler({
            objective: this.objective,
            step,
            previousEvidence: Object.fromEntries(
              this.steps
                .filter((s) => s.evidence)
                .map((s) => [s.id, s.evidence]),
            ),
            log: (line) => this.log(step, line),
          });
          // Evidência vazia é falha: nunca fabricar prova de trabalho.
          if (!returned || !returned.trim()) {
            throw new Error(
              'Executor concluiu sem evidência do que foi feito.',
            );
          }
          this.finishStep(step, returned);
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          step.state = 'failed';
          step.evidence = message;
          step.finishedAt = new Date().toISOString();
          this.state = 'failed';
          this.log(step, `Falhou: ${message}`);
          this.options.memory?.remember(step.owner, 'error', message);
          const agendaId = this.agendaIds.get(step.id);
          if (agendaId) this.options.memory?.blockAgenda(agendaId, message);
          return this.state;
        }
      }
    } finally {
      this.running = false;
    }
  }

  private finishStep(step: FlowStepRun, evidence: string): void {
    step.state = 'done';
    step.evidence = evidence;
    step.finishedAt = new Date().toISOString();
    this.log(step, evidence);
    const agendaId = this.agendaIds.get(step.id);
    if (agendaId) {
      try {
        this.options.memory?.completeAgenda(agendaId, evidence);
      } catch {
        // Item já fechado/restaurado: evidência fica no fluxo.
      }
    }
    this.options.memory?.remember(step.owner, 'decision', evidence);
  }

  /**
   * Autorização do usuário num ponto de política. Rejeitar cancela o
   * fluxo — nunca contorna a decisão. Aprovar retoma a execução.
   */
  async authorize(
    stepId: FlowStepId,
    approved: boolean,
    by = 'usuário',
  ): Promise<FlowState> {
    const step = this.steps.find((s) => s.id === stepId);
    if (!step || step.state !== 'waiting-approval') {
      throw new Error(`Etapa ${stepId} não está aguardando autorização.`);
    }
    if (!approved) {
      step.state = 'blocked';
      step.evidence = `Autorização negada por ${by}.`;
      this.state = 'cancelled';
      this.log(step, `Autorização negada por ${by} — fluxo cancelado.`);
      const agendaId = this.agendaIds.get(step.id);
      if (agendaId) {
        this.options.memory?.blockAgenda(agendaId, step.evidence);
      }
      return this.state;
    }
    step.authorizedBy = by;
    step.state = 'pending';
    this.log(step, `Autorizado por ${by}.`);
    return this.run();
  }

  /** Executor externo conclui a etapa estacionada, com evidência. */
  async completeCurrent(evidence: string): Promise<FlowState> {
    const step = this.current();
    if (!step || step.state !== 'waiting-executor') {
      throw new Error('Nenhuma etapa aguardando o executor.');
    }
    if (!evidence.trim()) {
      throw new Error('Evidência obrigatória para fechar a etapa.');
    }
    step.attempts += 1;
    step.startedAt ??= new Date().toISOString();
    // Agenda acompanha: item sai de todo/blocked p/ doing antes de
    // fechar com a evidência (resolved continua terminal).
    const agendaId = this.agendaIds.get(step.id);
    if (agendaId) this.options.memory?.startAgenda(agendaId);
    this.finishStep(step, evidence);
    return this.run();
  }

  /** Recuperação: etapa falha volta a rodar até o teto de tentativas. */
  async retry(): Promise<FlowState> {
    const step = this.steps.find((s) => s.state === 'failed');
    const max = this.options.maxAttempts ?? 3;
    if (!step || step.attempts >= max) return this.state;
    step.state = 'pending';
    step.evidence = undefined;
    this.state = 'idle';
    this.log(step, `Nova tentativa (${step.attempts + 1}/${max}).`);
    return this.run();
  }

  snapshot(): {
    objective: string;
    state: FlowState;
    policy: Required<FlowPolicy>;
    steps: FlowStepRun[];
    output: string[];
    activity: FlowActivity[];
    waitingApproval: FlowStepId | null;
  } {
    return {
      objective: this.objective,
      state: this.state,
      policy: { ...this.policy },
      steps: this.steps.map((s) => ({ ...s })),
      output: [...this.output],
      activity: [...this.activity],
      waitingApproval:
        this.steps.find((s) => s.state === 'waiting-approval')?.id ?? null,
    };
  }

  checkpoint(): FlowCheckpoint {
    return {
      version: 1,
      objective: this.objective,
      policy: { ...this.policy },
      state: this.state,
      steps: this.steps.map((s) => ({ ...s })),
      output: [...this.output],
      activity: [...this.activity],
      maxAttempts: this.options.maxAttempts ?? 3,
      agendaIds: Object.fromEntries(this.agendaIds),
    };
  }

  /**
   * Retoma após queda: etapa rodando volta retomável, feita não
   * repete, maxAttempts do checkpoint vale (opção explícita manda)
   * e a agenda não duplica — construtor reaproveita item
   * equivalente e o remapeio exato aponta p/ o item restaurado.
   */
  static restore(
    cp: FlowCheckpoint,
    options: AutonomousFlowOptions = {},
  ): AutonomousFlow {
    if (cp.version !== 1) throw new Error('Checkpoint incompatível.');
    const flow = new AutonomousFlow(cp.objective, {
      ...options,
      policy: cp.policy,
      maxAttempts: options.maxAttempts ?? cp.maxAttempts,
    });
    if (options.memory && cp.agendaIds) {
      const known = new Set(
        options.memory.agendaItems().map((item) => item.id),
      );
      for (const step of FLOW_STEPS) {
        const agendaId = cp.agendaIds[step.id];
        if (agendaId && known.has(agendaId)) {
          flow.agendaIds.set(step.id, agendaId);
        }
      }
    }
    // Restore nunca contorna trava: política re-derivada do fluxo
    // (publish sempre approval), autorização de etapa não concluída
    // zerada, e etapa que caiu rodando vira blocked (resultado
    // desconhecido — conferir antes de repetir ação externa).
    const savedById = new Map((cp.steps ?? []).map((s) => [s.id, s]));
    flow.steps = FLOW_STEPS.map((meta) => {
      const s = savedById.get(meta.id);
      const done = s?.state === 'done';
      return {
        ...meta,
        state:
          s?.state === 'running'
            ? ('blocked' as const)
            : (s?.state ?? 'pending'),
        policy: flow.policy[meta.id],
        attempts: Number.isFinite(s?.attempts) ? s!.attempts : 0,
        evidence:
          s?.state === 'running'
            ? 'Caiu executando no restart: resultado desconhecido, conferir antes de repetir.'
            : s?.evidence,
        startedAt: s?.startedAt,
        finishedAt: s?.finishedAt,
        authorizedBy: done ? s?.authorizedBy : undefined,
      };
    });
    flow.output = [...cp.output];
    flow.activity = [...cp.activity];
    flow.state = flow.steps.some((s) => s.state === 'blocked')
      ? 'failed'
      : cp.state === 'running' || cp.state === 'waiting-executor'
        ? 'idle'
        : cp.state;
    return flow;
  }
}
