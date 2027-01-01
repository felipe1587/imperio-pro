/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import os from 'node:os';
import type { OperationLog } from './operationLog.js';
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
}

export interface PanelSpecialist {
  id: string;
  displayName: string;
  responsibility: string;
  stage: number;
  color: string;
  readOnly: boolean;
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
    /** Agenda compartilhada: feito / falta / resolvido / bloqueado. */
    agenda?: {
      done: Array<{ title: string; owner: string; evidence?: string }>;
      pending: Array<{ title: string; owner: string; status: string }>;
      resolved: Array<{ title: string; owner: string; verifiedBy?: string }>;
      blocked: Array<{ title: string; owner: string; evidence?: string }>;
    };
    /** Memória dos agentes: erros abertos e lições aprendidas. */
    memory?: { openErrors: number; lessons: number; entries: number };
    /** Catraca: giro, travamentos e energia entre especialistas. */
    turnstile?: PanelTurnstile;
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
    modules: Array<{
      name: string;
      files: number;
      lines: number;
      dependsOn: string[];
      usedBy: string[];
    }>;
    features: Array<{ name: string; files: number }>;
    issues: Array<{ kind: string; severity: string; message: string }>;
    decisions: string[];
    scannedAt: string;
  } | null;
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

export async function buildPanelState(deps: PanelDeps): Promise<PanelState> {
  const [tasks, localModels] = await Promise.all([
    deps.listTasks().catch(() => [] as PanelTask[]),
    deps.probeLocalModels(deps.localEndpoint).catch(() => null),
  ]);

  const byState: Record<string, number> = {};
  for (const task of tasks) {
    byState[task.state] = (byState[task.state] ?? 0) + 1;
  }
  const running = tasks.filter((t) => RUNNING_STATES.has(t.state));
  // Pending approvals are the tool calls actually awaiting the user,
  // each identified by task + call so the panel can approve/reject it
  // through the same confirmation path a client message would use.
  const pending = deps.listPendingApprovals?.() ?? [];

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
    history: deps.operationLog.list(),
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
      history: deps.resourceHistory?.maybeSample() ?? [],
    },
    tools: deps.tools,
    specialists: deps.specialists ?? null,
    approvals: { mode: deps.approvalMode, pending },
    flow: deps.flow ?? null,
    intelligence: deps.intelligence ?? null,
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
