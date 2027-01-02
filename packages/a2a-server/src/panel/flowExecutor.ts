/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Executor real do fluxo autônomo no servidor: cada etapa invoca o
 * especialista dono de verdade, pelo mesmo caminho que a sessão
 * principal usa — a ferramenta `invoke_agent` agendada no scheduler
 * de uma Task do CoderAgentExecutor. É esse caminho que injeta o
 * briefing (memória + agenda + Project Intelligence), registra
 * start/heartbeat/conclusão na central (catraca girando) e faz as
 * aprovações de ferramentas caírem nas policies/trust/sandbox
 * existentes, sem contorno.
 *
 * Aprovações de ferramentas do subagente: o scheduler dele tem id
 * próprio, então o listener da Task (que só aceita o scheduler dela)
 * não enxerga o awaiting_approval. Como a task do fluxo é dedicada
 * e tem config/messageBus próprios, espelhamos aqui o stash de
 * confirmação (detalhes + correlationId) no registro que o painel
 * já lê — o usuário aprova/rejeita pelo endpoint existente e a
 * resposta volta pelo mesmo caminho de confirmação de cliente.
 */

import { v4 as uuidv4 } from 'uuid';
import {
  MessageBusType,
  SPECIALIST_AGENTS,
  type CompletedToolCall,
  type FlowStepHandler,
  type FlowStepId,
  type SpecialistCoordinator,
  type SpecialistId,
  type ToolCallsUpdateMessage,
} from '@imperio-pro/imperio-pro-core';
import type { CoderAgentExecutor } from '../agent/executor.js';
import type { Task } from '../agent/task.js';
import { CoderAgentEvent } from '../types.js';
import { logger } from '../utils/logger.js';

/** Quem executa um especialista e devolve o relatório (evidência). */
export interface FlowAgentRunner {
  runSpecialist(
    owner: SpecialistId,
    prompt: string,
    log: (line: string) => void,
  ): Promise<string>;
}

const STEP_INSTRUCTIONS: Record<FlowStepId, string> = {
  identify:
    'Identifique o problema com evidência (arquivos, sintomas, impacto). Não altere código nesta etapa.',
  analyze:
    'Analise a origem/causa raiz do problema identificado, com evidência. Não altere código nesta etapa.',
  prepare:
    'Prepare a solução: desenho, arquivos a tocar, ordem de implementação e riscos. Não altere código nesta etapa.',
  edit: 'Crie as alterações preparadas, só no escopo do objetivo. Rode o que der para validar localmente e reporte arquivos tocados.',
  validate:
    'Execute as verificações: testes das áreas tocadas e o que mais o projeto definir. Reporte exatamente o que rodou, passou e falhou.',
  review:
    'Revise a entrega completa (problema, alterações, verificações) e apresente a revisão com veredito e ressalvas.',
  publish:
    'O usuário autorizou a publicação no painel. Execute a publicação preparada (commit/push/PR/merge conforme o fluxo do projeto) e reporte a evidência. Se algo impedir, reporte o impedimento sem fingir que publicou.',
};

/** Prompt completo da etapa: objetivo + evidências anteriores. */
export function buildFlowStepPrompt(ctx: {
  objective: string;
  step: { id: FlowStepId; label: string; detail: string };
  previousEvidence: Partial<Record<FlowStepId, string>>;
}): string {
  const previous = Object.entries(ctx.previousEvidence)
    .map(([id, evidence]) => `- ${id}: ${evidence}`)
    .join('\n');
  return [
    `Fluxo autônomo do Império Pro — etapa "${ctx.step.label}" (${ctx.step.detail}).`,
    `Objetivo do fluxo: ${ctx.objective}`,
    previous
      ? `Evidências das etapas anteriores:\n${previous}`
      : 'Primeira etapa do fluxo, sem evidências anteriores.',
    STEP_INSTRUCTIONS[ctx.step.id],
    'Responda em português brasileiro com o relatório da etapa e a evidência do que foi feito — esse texto fecha a etapa na agenda.',
  ].join('\n\n');
}

/**
 * Handlers automáticos de todas as etapas. A etapa de verificação
 * roda testes E segurança em sequência (quem fez não confere:
 * programador altera, test_engineer + security_reviewer verificam).
 */
export function createFlowHandlers(
  runner: FlowAgentRunner,
): Partial<Record<FlowStepId, FlowStepHandler>> {
  const handlerFor =
    (owner: SpecialistId): FlowStepHandler =>
    async (ctx) => {
      ctx.log(`Invocando ${owner}…`);
      const evidence = await runner.runSpecialist(
        owner,
        buildFlowStepPrompt(ctx),
        ctx.log,
      );
      if (!evidence.trim()) {
        throw new Error(`Especialista ${owner} concluiu sem relatório.`);
      }
      return evidence;
    };
  return {
    identify: handlerFor('architect'),
    analyze: handlerFor('architect'),
    prepare: handlerFor('architect'),
    edit: handlerFor('programmer'),
    validate: async (ctx) => {
      const tests = await handlerFor('test_engineer')(ctx);
      ctx.log('Testes concluídos; chamando o agente de segurança…');
      const security = await runner.runSpecialist(
        'security_reviewer',
        `${buildFlowStepPrompt(ctx)}\n\nRelatório do agente de testes:\n${tests}\n\nFaça a revisão de segurança das alterações (auth, sandbox, policies, segredos) e reporte achados com evidência.`,
        ctx.log,
      );
      if (!security.trim()) {
        throw new Error(
          'Especialista security_reviewer concluiu sem relatório.',
        );
      }
      return `Testes: ${tests}\nSegurança: ${security}`;
    },
    review: handlerFor('supervisor'),
    publish: handlerFor('supervisor'),
  };
}

/** Texto de evidência de uma chamada de ferramenta concluída. */
export function extractToolEvidence(call: CompletedToolCall): string {
  if (call.status === 'error') {
    throw call.response.error ?? new Error('Ferramenta falhou.');
  }
  if (call.status === 'cancelled') {
    throw new Error(
      'Execução cancelada (aprovação negada ou tarefa cancelada).',
    );
  }
  const parts = call.response.responseParts ?? [];
  const text = parts
    .map((part) =>
      part && typeof part === 'object' && 'text' in part
        ? String((part as { text?: unknown }).text ?? '')
        : '',
    )
    .filter(Boolean)
    .join('\n')
    .trim();
  if (text) return text;
  const display = call.response.resultDisplay;
  return typeof display === 'string' ? display.trim() : '';
}

export interface TaskFlowAgentRunnerOptions {
  agentExecutor: CoderAgentExecutor;
  workspaceRoot: string;
  /** Coordenador compartilhado (heartbeat da catraca). */
  coordinator?: SpecialistCoordinator;
  /** Intervalo de polling/heartbeat; testes usam valor curto. */
  pollMs?: number;
  /** Teto por especialista; padrão = orçamento do especialista. */
  timeoutMs?: number;
}

/**
 * Runner real: uma Task dedicada do servidor por fluxo, reutilizada
 * entre etapas (contexto contínuo). Cada especialista é invocado
 * via invoke_agent no scheduler da task — mesmo caminho da sessão
 * principal, com briefing, catraca e aprovações pelo painel.
 */
export class TaskFlowAgentRunner implements FlowAgentRunner {
  private taskPromise: Promise<Task> | null = null;
  private readonly pollMs: number;

  constructor(private readonly options: TaskFlowAgentRunnerOptions) {
    this.pollMs = options.pollMs ?? 1000;
  }

  private async task(): Promise<Task> {
    if (!this.taskPromise) {
      const taskId = `panel-flow-${uuidv4()}`;
      this.taskPromise = this.options.agentExecutor
        .createTask(taskId, uuidv4(), {
          kind: CoderAgentEvent.StateAgentSettingsEvent,
          workspacePath: this.options.workspaceRoot,
          // autoExecute NUNCA: aprovações de ferramentas passam
          // pelo usuário no painel, como em qualquer tarefa.
          autoExecute: false,
        })
        .then((wrapper) => {
          const task = wrapper.task;
          this.mirrorSubagentApprovals(task);
          return task;
        })
        .catch((error: unknown) => {
          this.taskPromise = null;
          throw error;
        });
    }
    return this.taskPromise;
  }

  /**
   * Espelha awaiting_approval de schedulers de subagente no stash
   * que o painel lê (pendingToolConfirmationDetails +
   * pendingCorrelationIds), para a aprovação do usuário voltar
   * pelo endpoint existente. Terminal limpa o stash.
   */
  private mirrorSubagentApprovals(task: Task): void {
    const bus = task.config.messageBus;
    bus.subscribe<ToolCallsUpdateMessage>(
      MessageBusType.TOOL_CALLS_UPDATE,
      (event) => {
        if (event.schedulerId === task.id) return; // Task já trata.
        for (const tc of event.toolCalls) {
          const callId = tc.request.callId;
          if (tc.status === 'awaiting_approval' && tc.confirmationDetails) {
            if (tc.correlationId) {
              task.pendingCorrelationIds.set(callId, tc.correlationId);
            }
            task.pendingToolConfirmationDetails.set(callId, {
              ...tc.confirmationDetails,
              onConfirm: async () => {},
            } as Task['pendingToolConfirmationDetails'] extends Map<
              string,
              infer V
            >
              ? V
              : never);
            logger.info(
              `[PanelFlow] Aprovação de ferramenta do subagente aguardando usuário: ${callId}`,
            );
          } else if (
            tc.status === 'success' ||
            tc.status === 'error' ||
            tc.status === 'cancelled'
          ) {
            task.pendingToolConfirmationDetails.delete(callId);
            task.pendingCorrelationIds.delete(callId);
          }
        }
      },
    );
  }

  async runSpecialist(
    owner: SpecialistId,
    prompt: string,
    log: (line: string) => void,
  ): Promise<string> {
    const task = await this.task();
    const callId = uuidv4();
    const budget = SPECIALIST_AGENTS.find((m) => m.id === owner)?.budget;
    const timeoutMs =
      this.options.timeoutMs ?? (budget ? budget.maxTimeMinutes * 60_000 : 0);
    const startedAt = Date.now();
    let lastLogAt = 0;

    await task.scheduleToolCalls(
      [
        {
          callId,
          name: 'invoke_agent',
          args: { agent_name: owner, prompt },
          isClientInitiated: true,
          prompt_id: uuidv4(),
        },
      ],
      new AbortController().signal,
    );

    for (;;) {
      const completed = task
        .getAndClearCompletedTools()
        .find((c) => c.request.callId === callId);
      if (completed) {
        return extractToolEvidence(completed);
      }
      if (timeoutMs > 0 && Date.now() - startedAt > timeoutMs) {
        task.cancelPendingTools(
          `Especialista ${owner} excedeu o orçamento de tempo do fluxo.`,
        );
        throw new Error(
          `Especialista ${owner} excedeu o orçamento de tempo (${Math.round(timeoutMs / 60_000)}min) e foi cancelado.`,
        );
      }
      // Catraca: heartbeat enquanto o especialista trabalha,
      // inclusive parado aguardando aprovação do usuário.
      try {
        this.options.coordinator?.heartbeat(owner);
      } catch {
        // Heartbeat é apoio; nunca quebra a execução.
      }
      const waitingApproval = task.pendingToolConfirmationDetails.size > 0;
      if (Date.now() - lastLogAt >= 30_000) {
        lastLogAt = Date.now();
        log(
          waitingApproval
            ? `${owner} aguardando aprovação de ferramenta no painel…`
            : `${owner} trabalhando…`,
        );
      }
      await new Promise((resolve) => setTimeout(resolve, this.pollMs));
    }
  }
}
