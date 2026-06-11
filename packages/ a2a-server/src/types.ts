/**
 * @license
 * Copyright 2026 Imperio Systems
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  MCPServerStatus,
  ToolConfirmationOutcome,
} from '@google/gemini-cli-core';
import type { TaskState } from '@a2a-js/sdk';

/**
 * Interfaces e enums do protocolo Imperio Agent.
 */
export enum ImperioAgentEvent {
  /**
   * Evento solicitando confirmação de uma ou mais chamadas de ferramentas.
   */
  ToolCallConfirmationEvent = 'tool-call-confirmation',

  /**
   * Evento atualizando o status de uma ou mais chamadas de ferramentas.
   */
  ToolCallUpdateEvent = 'tool-call-update',

  /**
   * Evento contendo atualizações textuais da tarefa.
   */
  TextContentEvent = 'text-content',

  /**
   * Evento indicando mudança de estado da tarefa.
   */
  StateChangeEvent = 'state-change',

  /**
   * Evento enviado pelo usuário para inicializar o agente.
   */
  StateAgentSettingsEvent = 'agent-settings',

  /**
   * Evento contendo raciocínio interno do agente.
   */
  ThoughtEvent = 'thought',

  /**
   * Evento contendo citações ou referências.
   */
  CitationEvent = 'citation',
}

export interface AgentSettings {
  kind: ImperioAgentEvent.StateAgentSettingsEvent;
  workspacePath: string;
  autoExecute?: boolean;
}

export interface ToolCallConfirmation {
  kind: ImperioAgentEvent.ToolCallConfirmationEvent;
}

export interface ToolCallUpdate {
  kind: ImperioAgentEvent.ToolCallUpdateEvent;
}

export interface TextContent {
  kind: ImperioAgentEvent.TextContentEvent;
}

export interface StateChange {
  kind: ImperioAgentEvent.StateChangeEvent;
}

export interface Thought {
  kind: ImperioAgentEvent.ThoughtEvent;
}

export interface Citation {
  kind: ImperioAgentEvent.CitationEvent;
}

export type ThoughtSummary = {
  subject: string;
  description: string;
};

export interface ToolConfirmationResponse {
  outcome: ToolConfirmationOutcome;
  callId: string;
}

export type ImperioAgentMessage =
  | AgentSettings
  | ToolCallConfirmation
  | ToolCallUpdate
  | TextContent
  | StateChange
  | Thought
  | Citation;

export interface TaskMetadata {
  id: string;
  contextId: string;
  taskState: TaskState;
  model: string;

  mcpServers: Array<{
    name: string;
    status: MCPServerStatus;
    tools: Array<{
      name: string;
      description: string;
      parameterSchema: unknown;
    }>;
  }>;

  availableTools: Array<{
    name: string;
    description: string;
    parameterSchema: unknown;
  }>;
}

export interface PersistedStateMetadata {
  _agentSettings: AgentSettings;
  _taskState: TaskState;
}

export type PersistedTaskMetadata = Record<string, unknown>;

export const METADATA_KEY = '__imperioPersistedState';

export function getPersistedState(
  metadata: PersistedTaskMetadata,
): PersistedStateMetadata | undefined {
  return metadata?.[METADATA_KEY] as PersistedStateMetadata | undefined;
}

export function setPersistedState(
  metadata: PersistedTaskMetadata,
  state: PersistedStateMetadata,
): PersistedTaskMetadata {
  return {
    ...metadata,
    [METADATA_KEY]: state,
  };
}
