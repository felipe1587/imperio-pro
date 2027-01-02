/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import os from 'node:os';
import type { OperationLog } from './operationLog.js';
import { capText } from './panelRuntime.js';
import type { ResourceHistory, ResourceSample } from './resourceHistory.js';

/**
 * Unified panel state: one snapshot of the whole product so the user
 * does not need to follow everything from the terminal.
 *
 * Everything here reuses data the server already has (task wrappers,
 * tool registry, config) instead of duplicating tracking elsewhere.
 */

export interface PanelTask {
  id: string;
  contextId: string;
  state: string;
  model: string;
}

export interface PanelApproval {
  taskId: string;
  callId: string;
  type: string;
  title: string;
  /** Safe bounded summary of what approving will do (never blind). */
  summary?: string;
}

export interface PanelSpecialist {
  id: string;
  displayName: string;
  responsibility: string;
  stage: number;
  color: string;
  readOnly: boolean;
  /** Fora do pipeline obrigatório (ex.: simulação social). */
  optional?: boolean;
  state: string;
  progress: number;
  summary?: string;
  /** Catraca: onde o agente está e o último sinal de vida. */
  currentModule?: string;
  currentFile?: string;
  activity?: string;
  heartbeatAt?: string;
  stuckSince?: string;
  support?: {
    from: string;
    reason: string;
    requestedAt: string;
    resolvedAt?: string;
    resolution?: string;
  };
}

/** Catraca girando: confirmação de giro e energia entre agentes. */
export interface PanelTurnstile {
  spinning: boolean;
  lastHeartbeatAt?: string;
  activeAgents: string[];
  stuckAgents: string[];
  waitingAgents: string[];
  energy: Array<{
    from: string;
    to: string;
    kind: 'handoff' | 'support';
    active: boolean;
  }>;
}

export interface PanelState {
  generatedAt: string;
  agents: Array<{
    id: string;
    name: string;
    state: string;
    activeTasks: number;
    totalTasks: number;
  }>;
  tasks: {
    running: PanelTask[];
    total: number;
    byState: Record<string, number>;
  };
  history: ReturnType<OperationLog['list']>;
  models: {
    provider: string;
    configuredModel: string;
    localEndpoint: string;
    localReachable: boolean;
    localModels: string[];
  };
  resources: {
    uptimeSeconds: number;
    processMemoryMb: { rss: number; heapUsed: number; heapTotal: number };
    systemMemoryMb: { total: number; free: number; usedPercent: number };
    cpuCount: number;
    loadAverage: number[];
    history: ResourceSample[];
  };
  tools: Array<{ name: string; description: string }>;
  specialists: {
    objective: string;
    overallProgress: number;
    agents: PanelSpecialist[];
    /** Nosso laboratório isolado, dentro do investigador/social. */
    lab?: {
      network: string;
      syntheticDomain: string;
      activeSessions: number;
      labTools: string[];
    };
    /** Agenda compartilhada: feito / falta / resolvido / bloqueado.
     * Lists carry only the most recent items; counts carry totals. */
    agenda?: {
      done: Array<{ title: string; owner: string; evidence?: string }>;
      pending: Array<{ title: string; owner: string; status: string }>;
      resolved: Array<{ title: string; owner: string; verifiedBy?: string }>;
      blocked: Array<{ title: string; owner: string; evidence?: string }>;
      counts?: {
        done: number;
        pending: number;
        resolved: number;
        blocked: number;
      };
    };
    /** Memória dos agentes: erros abertos e lições aprendidas. */
    memory?: { openErrors: number; lessons: number; entries: number };
    /** Catraca: giro, travamentos e energia entre especialistas. */
    turnstile?: PanelTurnstile;
    /** Purple team: contra-ataque defensivo + ataque simulado autorizado. */
    counterOffense?: {
      cycles: number;
      incidents: number;
      simulations: number;
      attackCoveragePercent: number;
      blindSpots: string[];
      averageMinutesToContain: number | null;
      detectionRules: number;
    };
  } | null;
  approvals: {
    mode: string;
    pending: PanelApproval[];
  };
  /** Fluxo autônomo sob políticas (pipeline executor). */
  flow: {
    objective: string;
    state: string;
    waitingApproval: string | null;
    steps: Array<{
      id: string;
      label: string;
      detail: string;
      owner: string;
      state: string;
      policy: string;
      attempts: number;
      evidence?: string;
    }>;
    output: string[];
    activity: Array<{
      timestamp: string;
      step: string;
      owner: string;
      detail: string;
    }>;
  } | null;
  /** Império Project Intelligence: mapa arquitetural persistente. */
  intelligence: {
    health: { score: number; grade: string };
    totals: { files: number; lines: number; functions: number; links: number };
    /** Capped lists (most relevant first) + totals, never unbounded. */
    modules: Array<{
      name: string;
      files: number;
      lines: number;
      dependsOn: string[];
      usedBy: string[];
    }>;
    modulesTotal?: number;
    features: Array<{ name: string; files: number }>;
    featuresTotal?: number;
    issues: Array<{ kind: string; severity: string; message: string }>;
    issuesTotal?: number;
    decisions: string[];
    decisionsTotal?: number;
    scannedAt: string;
  } | null;
  /** Conectores pros agentes cuidarem (sem segredo, só estado). */
  connectors: Array<{
    id: string;
    name: string;
    category: string;
    state: string;
    detectedVia: string | null;
    /** Usuário confirmou a conexão; sem isso agentes sem acesso. */
    confirmedByUser?: boolean;
    accessReleased?: boolean;
    allowedAgents: string[];
    actions: string[];
    note: string;
  }>;
  /** Tarefas de conector: agente prepara, usuário autoriza, agente executa. */
  connectorTasks: Array<{
    id: string;
    connectorId: string;
    connectorName: string;
    agentId: string;
    kind: string;
    title: string;
    objective: string;
    status: string;
    preparation?: string;
    quote?: {
      provider: string;
      amount?: number;
      currency?: string;
      period?: string;
      notes?: string;
      url?: string;
    };
    draft?: { to?: string; subject?: string; body: string };
    form?: Array<{ label: string; value?: string; userOnly?: boolean }>;
    evidence?: string;
    error?: string;
  }>;
  environment: {
    nodeVersion: string;
    platform: string;
    arch: string;
    workspace: string;
    trusted: boolean;
    sandboxEnabled: boolean;
    pid: number;
  };
}

export interface PanelDeps {
  agentName: string;
  listTasks: () => Promise<PanelTask[]>;
  operationLog: OperationLog;
  configuredModel: string;
  provider: string;
  localEndpoint: string;
  probeLocalModels: (endpoint: string) => Promise<string[] | null>;
  tools: Array<{ name: string; description: string }>;
  approvalMode: string;
  workspace: string;
  trusted: boolean;
  sandboxEnabled: boolean;
  listPendingApprovals?: () => PanelApproval[];
  specialists?: PanelState['specialists'];
  resourceHistory?: ResourceHistory;
  intelligence?: PanelState['intelligence'];
  flow?: PanelState['flow'];
  connectors?: PanelState['connectors'];
  connectorTasks?: PanelState['connectorTasks'];
  /** Section isolation: one broken section never blanks the panel. */
  onSectionError?: (section: string, error: unknown) => void;
}

const RUNNING_STATES = new Set(['submitted', 'working', 'input-required']);
const mb = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;

/**
 * Probes an Ollama-compatible local server for installed models.
 * Returns null when unreachable; never throws and never blocks the
 * panel for long.
 */
export async function probeOllamaModels(
  endpoint: string,
  timeoutMs = 800,
): Promise<string[] | null> {
  try {
    const res = await fetch(`${endpoint.replace(/\/$/, '')}/api/tags`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const data = (await res.json()) as {
      models?: Array<{ name?: string }>;
    };
    return (data.models ?? [])
      .map((m) => m.name)
      .filter((n): n is string => typeof n === 'string');
  } catch {
    return null;
  }
}

export const PANEL_CAPS = {
  agendaPerList: 20,
  decisions: 20,
  modules: 30,
  features: 30,
  issues: 30,
  flowOutput: 50,
  flowActivity: 50,
} as const;

/** Runs one panel section; failure degrades that section only. */
function section<T>(
  deps: PanelDeps,
  name: string,
  build: () => T,
  fallback: T,
): T {
  try {
    return build();
  } catch (error) {
    deps.onSectionError?.(name, error);
    return fallback;
  }
}

function capSpecialists(
  specialists: PanelState['specialists'],
): PanelState['specialists'] {
  if (!specialists?.agenda) return specialists;
  const agenda = specialists.agenda;
  const capItems = <T extends { title: string; evidence?: string }>(
    items: T[],
  ): T[] =>
    items.slice(-PANEL_CAPS.agendaPerList).map((item) => ({
      ...item,
      title: capText(item.title, 300),
      evidence: item.evidence ? capText(item.evidence, 300) : item.evidence,
    }));
  return {
    ...specialists,
    objective: capText(specialists.objective),
    agenda: {
      done: capItems(agenda.done),
      pending: agenda.pending
        .slice(-PANEL_CAPS.agendaPerList)
        .map((item) => ({ ...item, title: capText(item.title, 300) })),
      resolved: agenda.resolved
        .slice(-PANEL_CAPS.agendaPerList)
        .map((item) => ({ ...item, title: capText(item.title, 300) })),
      blocked: capItems(agenda.blocked),
      counts: {
        done: agenda.done.length,
        pending: agenda.pending.length,
        resolved: agenda.resolved.length,
        blocked: agenda.blocked.length,
      },
    },
  };
}

function capIntelligence(
  intelligence: PanelState['intelligence'],
): PanelState['intelligence'] {
  if (!intelligence) return intelligence;
  return {
    ...intelligence,
    modules: [...intelligence.modules]
      .sort((a, b) => b.files - a.files)
      .slice(0, PANEL_CAPS.modules)
      .map((m) => ({
        ...m,
        name: capText(m.name, 200),
        dependsOn: m.dependsOn.slice(0, 20),
        usedBy: m.usedBy.slice(0, 20),
      })),
    modulesTotal: intelligence.modules.length,
    features: intelligence.features.slice(0, PANEL_CAPS.features),
    featuresTotal: intelligence.features.length,
    issues: intelligence.issues.slice(0, PANEL_CAPS.issues).map((issue) => ({
      ...issue,
      message: capText(issue.message, 300),
    })),
    issuesTotal: intelligence.issues.length,
    decisions: intelligence.decisions
      .slice(-PANEL_CAPS.decisions)
      .map((d) => capText(d, 300)),
    decisionsTotal: intelligence.decisions.length,
  };
}

function capFlow(flow: PanelState['flow']): PanelState['flow'] {
  if (!flow) return flow;
  return {
    ...flow,
    objective: capText(flow.objective),
    steps: flow.steps.map((step) => ({
      ...step,
      evidence: step.evidence ? capText(step.evidence) : step.evidence,
    })),
    output: flow.output.slice(-PANEL_CAPS.flowOutput).map((l) => capText(l)),
    activity: flow.activity
      .slice(0, PANEL_CAPS.flowActivity)
      .map((a) => ({ ...a, detail: capText(a.detail, 300) })),
  };
}

export async function buildPanelState(deps: PanelDeps): Promise<PanelState> {
  const [tasks, localModels] = await Promise.all([
    deps.listTasks().catch((error: unknown) => {
      deps.onSectionError?.('tasks', error);
      return [] as PanelTask[];
    }),
    deps.probeLocalModels(deps.localEndpoint).catch((error: unknown) => {
      deps.onSectionError?.('models', error);
      return null;
    }),
  ]);

  const byState: Record<string, number> = {};
  for (const task of tasks) {
    byState[task.state] = (byState[task.state] ?? 0) + 1;
  }
  const running = tasks.filter((t) => RUNNING_STATES.has(t.state));
  // Pending approvals are the tool calls actually awaiting the user,
  // each identified by task + call so the panel can approve/reject it
  // through the same confirmation path a client message would use.
  const pending = section(
    deps,
    'approvals',
    () =>
      (deps.listPendingApprovals?.() ?? []).map((approval) => ({
        ...approval,
        title: capText(approval.title, 200),
        summary: approval.summary
          ? capText(approval.summary, 600)
          : approval.summary,
      })),
    [] as PanelApproval[],
  );

  const mem = process.memoryUsage();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();

  return {
    generatedAt: new Date().toISOString(),
    agents: [
      {
        id: 'coder-agent',
        name: deps.agentName,
        state: running.length > 0 ? 'working' : 'idle',
        activeTasks: running.length,
        totalTasks: tasks.length,
      },
    ],
    tasks: { running, total: tasks.length, byState },
    history: section(deps, 'history', () => deps.operationLog.list(), []),
    models: {
      provider: deps.provider,
      configuredModel: deps.configuredModel,
      localEndpoint: deps.localEndpoint,
      localReachable: localModels !== null,
      localModels: localModels ?? [],
    },
    resources: {
      uptimeSeconds: Math.round(process.uptime()),
      processMemoryMb: {
        rss: mb(mem.rss),
        heapUsed: mb(mem.heapUsed),
        heapTotal: mb(mem.heapTotal),
      },
      systemMemoryMb: {
        total: mb(totalMem),
        free: mb(freeMem),
        usedPercent:
          totalMem > 0
            ? Math.round(((totalMem - freeMem) / totalMem) * 1000) / 10
            : 0,
      },
      cpuCount: os.cpus().length,
      loadAverage: os.loadavg().map((n) => Math.round(n * 100) / 100),
      history: section(
        deps,
        'resources',
        () => deps.resourceHistory?.maybeSample() ?? [],
        [] as ResourceSample[],
      ),
    },
    tools: deps.tools,
    specialists: section(
      deps,
      'specialists',
      () => capSpecialists(deps.specialists ?? null),
      null,
    ),
    approvals: { mode: deps.approvalMode, pending },
    flow: section(deps, 'flow', () => capFlow(deps.flow ?? null), null),
    intelligence: section(
      deps,
      'intelligence',
      () => capIntelligence(deps.intelligence ?? null),
      null,
    ),
    connectors: section(
      deps,
      'connectors',
      () =>
        (deps.connectors ?? []).map((connector) => ({
          ...connector,
          note: capText(connector.note, 300),
        })),
      [] as PanelState['connectors'],
    ),
    connectorTasks: section(
      deps,
      'connectorTasks',
      () =>
        (deps.connectorTasks ?? []).slice(-20).map((task) => ({
          ...task,
          title: capText(task.title, 200),
          objective: capText(task.objective, 500),
          preparation: task.preparation
            ? capText(task.preparation, 2000)
            : task.preparation,
          draft: task.draft
            ? { ...task.draft, body: capText(task.draft.body, 2000) }
            : task.draft,
          evidence: task.evidence
            ? capText(task.evidence, 1000)
            : task.evidence,
          error: task.error ? capText(task.error, 500) : task.error,
        })),
      [] as PanelState['connectorTasks'],
    ),
    environment: {
      nodeVersion: process.version,
      platform: os.platform(),
      arch: os.arch(),
      workspace: deps.workspace,
      trusted: deps.trusted,
      sandboxEnabled: deps.sandboxEnabled,
      pid: process.pid,
    },
  };
}
