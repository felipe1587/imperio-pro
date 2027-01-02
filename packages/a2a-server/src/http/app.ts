/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { createReadStream } from 'node:fs';
import * as path from 'node:path';
import express from 'express';
import { rateLimit } from 'express-rate-limit';

import type { AgentCard, Message } from '@a2a-js/sdk';
import {
  type TaskStore,
  DefaultRequestHandler,
  InMemoryTaskStore,
  DefaultExecutionEventBus,
  type AgentExecutionEvent,
  UnauthenticatedUser,
} from '@a2a-js/sdk/server';
import { A2AExpressApp, type UserBuilder } from '@a2a-js/sdk/server/express'; // Import server components
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger.js';
import type { AgentSettings } from '../types.js';
import { GCSTaskStore, NoOpTaskStore } from '../persistence/gcs.js';
import { CoderAgentExecutor } from '../agent/executor.js';
import { requestStorage } from './requestStorage.js';
import {
  getConfiguredAuthToken,
  isAuthorizedRequest,
  requireAuth,
} from './auth.js';
import { loadConfig, loadEnvironment, setTargetDir } from '../config/config.js';
import { loadSettings } from '../config/settings.js';
import { loadExtensions } from '../config/extension.js';
import { commandRegistry } from '../commands/command-registry.js';
import {
  debugLogger,
  SimpleExtensionLoader,
  GitService,
  checkPathTrust,
  isHeadlessMode,
  ProjectIntelligence,
  AutonomousFlow,
  FLOW_STEPS,
  getSharedCoordinator,
  saveCoordinatorCheckpoint,
  resolveConnectorStates,
  ConnectorTaskManager,
  buildConnectorExecutePrompt,
  buildConnectorPreparePrompt,
  tmpdir,
  type ConnectorActionKind,
  type ConnectorTaskCheckpoint,
  type SpecialistId,
  type FlowCheckpoint,
  type FlowPolicy,
  type FlowStepId,
} from '@imperio-pro/imperio-pro-core';
import type { Command, CommandArgument } from '../commands/types.js';
import { OperationLog } from '../panel/operationLog.js';
import { buildPanelState, probeOllamaModels } from '../panel/panelState.js';
import { PANEL_HTML } from '../panel/panelPage.js';
import {
  diffIdeContent,
  IdeError,
  listIdeScripts,
  listIdeTree,
  readIdeFile,
  runIdeScript,
  writeIdeFile,
} from '../panel/ideWorkspace.js';
import {
  addVideoCharacter,
  editVideoStoryboard,
  getVideoStudioState,
  queueVideoRender,
  resolveVideoMedia,
  setVideoSceneApproval,
} from '../panel/videoStudio.js';
import {
  capText,
  memoizePanelState,
  readJsonSafe,
  summarizeApproval,
  writeJsonAtomic,
} from '../panel/panelRuntime.js';
import { ResourceHistory } from '../panel/resourceHistory.js';
import {
  createFlowHandlers,
  TaskFlowAgentRunner,
  type FlowAgentRunner,
} from '../panel/flowExecutor.js';

/** Panel input caps: bounded payloads in both directions. */
const MAX_FLOW_OBJECTIVE_LENGTH = 500;
const MAX_FLOW_EVIDENCE_LENGTH = 2000;
const MAX_PANEL_SSE_CONNECTIONS = 10;

type CommandResponse = {
  name: string;
  description: string;
  arguments: CommandArgument[];
  subCommands: CommandResponse[];
};

const coderAgentCard: AgentCard = {
  name: 'Imperio Pro SDLC Agent',
  description:
    'An agent that generates code based on natural language instructions and streams file outputs.',
  url: 'http://localhost:41242/',
  provider: {
    organization: 'Imperio Pro',
    url: 'https://github.com/imperio-pro/imperio-pro',
  },
  protocolVersion: '0.3.0',
  version: '0.0.2', // Incremented version
  capabilities: {
    streaming: true,
    pushNotifications: false,
    stateTransitionHistory: true,
  },
  securitySchemes: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
    },
  },
  security: [{ bearerAuth: [] }],
  defaultInputModes: ['text'],
  defaultOutputModes: ['text'],
  skills: [
    {
      id: 'code_generation',
      name: 'Code Generation',
      description:
        'Generates code snippets or complete files based on user requests, streaming the results.',
      tags: ['code', 'development', 'programming'],
      examples: [
        'Write a python function to calculate fibonacci numbers.',
        'Create an HTML file with a basic button that alerts "Hello!" when clicked.',
      ],
      inputModes: ['text'],
      outputModes: ['text'],
    },
  ],
  supportsAuthenticatedExtendedCard: false,
};

export function updateCoderAgentCardUrl(port: number) {
  coderAgentCard.url = `http://localhost:${port}/`;
}

/**
 * Builds the A2A SDK user from the configured bearer token. The
 * requireAuth middleware below already rejects unauthenticated requests
 * before they reach the SDK routes; this keeps the SDK's own view of the
 * caller consistent with that check instead of trusting example
 * credentials.
 */
function createUserBuilder(authToken: string): UserBuilder {
  return async (req) =>
    isAuthorizedRequest(req, authToken)
      ? { userName: 'bearer-user', isAuthenticated: true }
      : new UnauthenticatedUser();
}

async function handleExecuteCommand(
  req: express.Request,
  res: express.Response,
  context: {
    config: Awaited<ReturnType<typeof loadConfig>>;
    git: GitService | undefined;
    agentExecutor: CoderAgentExecutor;
  },
) {
  logger.info('[CoreAgent] Received /executeCommand request: ', req.body);
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const { command, args } = req.body ?? {};
  try {
    if (typeof command !== 'string') {
      return res.status(400).json({ error: 'Invalid "command" field.' });
    }

    if (args && !Array.isArray(args)) {
      return res.status(400).json({ error: '"args" field must be an array.' });
    }

    const commandToExecute = commandRegistry.get(command);

    if (commandToExecute?.requiresWorkspace) {
      if (!process.env['CODER_AGENT_WORKSPACE_PATH']) {
        return res.status(400).json({
          error: `Command "${command}" requires a workspace, but CODER_AGENT_WORKSPACE_PATH is not set.`,
        });
      }
    }

    if (!commandToExecute) {
      return res.status(404).json({ error: `Command not found: ${command}` });
    }

    if (commandToExecute.streaming) {
      const eventBus = new DefaultExecutionEventBus();
      res.setHeader('Content-Type', 'text/event-stream');
      const eventHandler = (event: AgentExecutionEvent) => {
        const jsonRpcResponse = {
          jsonrpc: '2.0',
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
          id: 'taskId' in event ? event.taskId : (event as Message).messageId,
          result: event,
        };
        res.write(`data: ${JSON.stringify(jsonRpcResponse)}\n`);
      };
      eventBus.on('event', eventHandler);

      await commandToExecute.execute({ ...context, eventBus }, args ?? []);

      eventBus.off('event', eventHandler);
      eventBus.finished();
      return res.end(); // Explicit return for streaming path
    } else {
      const result = await commandToExecute.execute(context, args ?? []);
      logger.info('[CoreAgent] Sending /executeCommand response: ', result);
      return res.status(200).json(result);
    }
  } catch (e) {
    logger.error(
      `Error executing /executeCommand: ${command} with args: ${JSON.stringify(
        args,
      )}`,
      e,
    );
    const errorMessage =
      e instanceof Error ? e.message : 'Unknown error executing command';
    return res.status(500).json({ error: errorMessage });
  }
}

/**
 * Rate limiter for every HTTP route of the A2A server, including the
 * public agent card. Generous enough for legitimate agent polling while
 * still bounding abuse of the authenticated task/command endpoints.
 */
export function createRateLimiter(limit = 300) {
  return rateLimit({
    windowMs: 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  });
}

export interface CreateAppOptions {
  /**
   * Executor dos especialistas do fluxo autônomo. Padrão: runner
   * real (invoke_agent na task do servidor). `null` = modo manual
   * (etapas estacionam aguardando evidência via /panel/flow/complete),
   * usado em testes e como fallback.
   */
  flowAgentRunner?: FlowAgentRunner | null;
}

export async function createApp(options: CreateAppOptions = {}) {
  try {
    // Fail closed before doing any other startup work: without a
    // configured token this server would accept tasks and commands from
    // anyone able to reach the port.
    const authToken = getConfiguredAuthToken();

    // Load the server configuration once on startup.
    const workspaceRoot = await setTargetDir(undefined);

    // Use a temporary settings load to check if folder trust is enabled.
    // This is similar to how the CLI handles the initial trust check.
    const initialSettings = loadSettings(workspaceRoot, false);
    const { isTrusted } = checkPathTrust({
      path: workspaceRoot,
      isFolderTrustEnabled:
        initialSettings.security?.folderTrust?.enabled ?? true,
      isHeadless: isHeadlessMode(),
    });

    // Change the global working directory to the workspace root during startup
    process.chdir(workspaceRoot);

    // Load environment globally for the server startup
    const globalEnv = await loadEnvironment(isTrusted ?? false, workspaceRoot);
    // Only assign safe server-config variables to process.env to prevent credential leakage
    const allowedServerKeys = [
      'CODER_AGENT_PORT',
      'CODER_AGENT_WORKSPACE_PATH',
      'GCS_BUCKET_NAME',
      'LOG_LEVEL',
      'GOOGLE_APPLICATION_CREDENTIALS',
      'GOOGLE_CLOUD_PROJECT',
      'IMPERIO_PRO_USE_COMPUTE_ADC',
    ];
    for (const key of allowedServerKeys) {
      if (globalEnv[key] !== undefined) {
        process.env[key] = globalEnv[key];
      }
    }

    const settings = loadSettings(workspaceRoot, isTrusted ?? false);
    const extensions = loadExtensions(workspaceRoot, isTrusted ?? false);
    const config = await loadConfig(
      settings,
      new SimpleExtensionLoader(extensions),
      'a2a-server',
      isTrusted ?? false,
      workspaceRoot,
    );

    let git: GitService | undefined;
    if (config.getCheckpointingEnabled()) {
      git = new GitService(config.getTargetDir(), config.storage);
      await git.initialize();
    }

    // loadEnvironment() is called within getConfig now
    const bucketName = process.env['GCS_BUCKET_NAME'];
    let taskStoreForExecutor: TaskStore;
    let taskStoreForHandler: TaskStore;

    if (bucketName) {
      logger.info(`Using GCSTaskStore with bucket: ${bucketName}`);
      const gcsTaskStore = new GCSTaskStore(bucketName);
      taskStoreForExecutor = gcsTaskStore;
      taskStoreForHandler = new NoOpTaskStore(gcsTaskStore);
    } else {
      logger.info('Using InMemoryTaskStore');
      const inMemoryTaskStore = new InMemoryTaskStore();
      taskStoreForExecutor = inMemoryTaskStore;
      taskStoreForHandler = inMemoryTaskStore;
    }

    const agentExecutor = new CoderAgentExecutor(taskStoreForExecutor);
    const operationLog = new OperationLog();
    const resourceHistory = new ResourceHistory();
    // Estado do painel/coordenador por workspace (pasta temporária
    // do projeto), nunca na pasta global compartilhada entre projetos.
    const stateDir = (() => {
      try {
        return config.storage.getProjectTempDir();
      } catch (error) {
        logger.error('[Panel] Failed to resolve project temp dir:', error);
        return path.join(tmpdir(), 'imperio-pro-panel');
      }
    })();
    // Central de agentes especializados: o MESMO coordenador
    // compartilhado da sessão principal (getSharedCoordinator),
    // restaurado do checkpoint em disco no boot — nada de instância
    // isolada placeholder só para o painel.
    const specialistCoordinator = getSharedCoordinator({
      objective:
        'Aguardando objetivo — invoque os especialistas pela sessão principal.',
      workspaceRoot,
      stateDir,
    });
    const agentMemory = specialistCoordinator.memory;
    // Project Intelligence: mapa arquitetural persistente do
    // workspace no mesmo stateDir (mesmo arquivo de índice do
    // runtime compartilhado); decisões vêm da memória dos agentes.
    const projectIntelligence = new ProjectIntelligence(
      workspaceRoot,
      path.join(stateDir, 'project-intelligence.json'),
      () =>
        agentMemory
          .snapshot()
          .entries.filter((e) => e.kind === 'decision')
          .slice(-50)
          .map((e) => e.text),
    );
    const persistCoordinator = () => {
      try {
        saveCoordinatorCheckpoint(specialistCoordinator, stateDir);
      } catch (error) {
        logger.error('[Panel] Failed to persist coordinator:', error);
      }
    };
    // Fluxo autônomo sob políticas: pipeline executor exibido no
    // painel. Cada etapa invoca o especialista dono de verdade
    // (invoke_agent na task do servidor, com briefing, catraca e
    // aprovações de ferramentas pelo painel); publicar sempre para
    // pedindo autorização do usuário. Checkpoint em disco a cada
    // transição e restauração no boot (tmp+rename). Execução em
    // segundo plano: os endpoints respondem na hora e o painel
    // acompanha pelo estado/SSE.
    const flowCheckpointFile = path.join(stateDir, 'panel-flow.json');
    let autonomousFlow: AutonomousFlow | null = null;
    // Invalidação do estado memoizado é ligada depois que o memo
    // existe (mais abaixo); até lá, evento só registra/persiste.
    let invalidatePanelState: () => void = () => {};
    const persistFlow = () => {
      if (
        autonomousFlow &&
        !writeJsonAtomic(flowCheckpointFile, autonomousFlow.checkpoint())
      ) {
        logger.error('[Panel] Failed to persist flow checkpoint.');
      }
      // Transição do fluxo mexe na agenda/memória do coordenador.
      persistCoordinator();
    };
    const flowOnEvent = (kind: string, detail: string) => {
      operationLog.record(kind, detail);
      persistFlow();
      invalidatePanelState();
    };
    const flowRunner =
      options.flowAgentRunner === undefined
        ? new TaskFlowAgentRunner({
            agentExecutor,
            workspaceRoot,
            coordinator: specialistCoordinator,
          })
        : options.flowAgentRunner;
    const flowHandlers = flowRunner
      ? createFlowHandlers(flowRunner)
      : undefined;
    /** Roda o fluxo em segundo plano até estacionar/terminar. */
    const kickFlow = () => {
      if (!autonomousFlow) return;
      void autonomousFlow
        .run()
        .then(() => {
          persistFlow();
          invalidatePanelState();
        })
        .catch((error: unknown) =>
          logger.error('[Panel] Flow execution failed:', error),
        );
    };
    const savedFlow = readJsonSafe<FlowCheckpoint>(flowCheckpointFile);
    if (savedFlow) {
      try {
        autonomousFlow = AutonomousFlow.restore(savedFlow, {
          memory: agentMemory,
          onEvent: flowOnEvent,
          handlers: flowHandlers,
        });
        operationLog.record(
          'flow',
          `Fluxo restaurado do checkpoint: ${capText(autonomousFlow.objective, 200)}`,
        );
        if (autonomousFlow.snapshot().state === 'idle') {
          // Estava executando/aguardando quando caiu: retoma sozinho
          // até o próximo gate de autorização ou o fim.
          kickFlow();
        }
      } catch (error) {
        logger.error('[Panel] Failed to restore flow checkpoint:', error);
        autonomousFlow = null;
      }
    }
    // Tarefas de conector: agente prepara (pesquisa/orçamento/
    // rascunho), usuário autoriza no painel, agente executa e
    // registra evidência. Checkpoint em disco; autorização não
    // sobrevive a restart como execução liberada.
    const connectorTasksFile = path.join(
      stateDir,
      'panel-connector-tasks.json',
    );
    const connectorTaskEvents = (kind: string, detail: string) => {
      operationLog.record(kind, detail);
      invalidatePanelState();
    };
    const savedConnectorTasks =
      readJsonSafe<ConnectorTaskCheckpoint>(connectorTasksFile);
    let connectorTasks: ConnectorTaskManager;
    try {
      connectorTasks = savedConnectorTasks
        ? ConnectorTaskManager.restore(savedConnectorTasks, {
            memory: agentMemory,
            onEvent: connectorTaskEvents,
          })
        : new ConnectorTaskManager({
            memory: agentMemory,
            onEvent: connectorTaskEvents,
          });
    } catch (error) {
      // Corrupt checkpoint shape must not kill boot (same guard as flow).
      logger.error(
        `[Panel] Connector checkpoint inválido, começando limpo: ${String(error)}`,
      );
      connectorTasks = new ConnectorTaskManager({
        memory: agentMemory,
        onEvent: connectorTaskEvents,
      });
    }
    const persistConnectorTasks = () => {
      if (!writeJsonAtomic(connectorTasksFile, connectorTasks.checkpoint())) {
        logger.error('[Panel] Failed to persist connector tasks.');
      }
      persistCoordinator();
      invalidatePanelState();
    };
    const connectorStatesNow = () => {
      let mcpServerNames: string[] = [];
      try {
        mcpServerNames = Object.keys(config.getMcpServers() ?? {});
      } catch {
        // Sem MCP configurado: catálogo resolve só por env/local.
      }
      return resolveConnectorStates({
        env: process.env,
        mcpServerNames,
        confirmedConnectorIds: connectorTasks.confirmedConnectorIds(),
      });
    };
    resourceHistory.maybeSample();
    operationLog.record('server', 'Servidor A2A iniciado');

    const context = { config, git, agentExecutor };

    const requestHandler = new DefaultRequestHandler(
      coderAgentCard,
      taskStoreForHandler,
      agentExecutor,
    );

    let expressApp = express();
    expressApp.use((req, res, next) => {
      requestStorage.run({ req }, next);
    });
    // Rate limit before body parsing, so abusive payloads are
    // rejected before the JSON parser spends work on them.
    expressApp.use(createRateLimiter());
    expressApp.use(express.json({ limit: '600kb' }));

    // Authenticate everything except the public agent card and the
    // panel's static HTML shell (GET /panel carries no data; the
    // page asks for the token and every data route below still
    // requires it), including the SDK's JSON-RPC routes and the
    // custom /tasks and /executeCommand routes registered below.
    const authMiddleware = requireAuth(authToken);
    expressApp.use((req, res, next) => {
      if (
        req.method === 'GET' &&
        (req.path === '/.well-known/agent-card.json' || req.path === '/panel')
      ) {
        next();
        return;
      }
      authMiddleware(req, res, next);
    });

    const appBuilder = new A2AExpressApp(
      requestHandler,
      createUserBuilder(authToken),
    );
    expressApp = appBuilder.setupRoutes(expressApp, '');

    expressApp.post('/tasks', async (req, res) => {
      try {
        const taskId = uuidv4();
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        const agentSettings = req.body?.agentSettings as
          | AgentSettings
          | undefined;
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const contextId = req.body?.contextId || uuidv4();
        const wrapper = await agentExecutor.createTask(
          taskId,
          contextId,
          agentSettings,
        );
        await taskStoreForExecutor.save(wrapper.toSDKTask());
        operationLog.record('task', `Tarefa criada: ${taskId}`);
        res.status(201).json(wrapper.id);
      } catch (error) {
        logger.error('[CoreAgent] Error creating task:', error);
        const errorMessage =
          error instanceof Error
            ? error.message
            : 'Unknown error creating task';
        res.status(500).send({ error: errorMessage });
      }
    });

    expressApp.post('/executeCommand', (req, res) => {
      operationLog.record(
        'command',
        `Comando executado: ${String(req.body?.command ?? '?')}`,
      );
      void handleExecuteCommand(req, res, context);
    });

    // Unified panel: control the whole product from the browser
    // instead of following everything in the terminal. Only the
    // static HTML shell is public (it carries no data; the page
    // itself asks for the token). State, events, approvals and flow
    // keep the same bearer auth and rate limit as every other route,
    // with a tighter limit on panel POSTs.
    const panelPostLimiter = createRateLimiter(60);
    expressApp.get('/panel', (req, res) => {
      res.set({
        'Content-Security-Policy':
          "default-src 'none'; script-src 'unsafe-inline'; " +
          "style-src 'unsafe-inline'; connect-src 'self'; img-src data: blob:; media-src blob:; " +
          "base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'no-store',
      });
      res.type('html').send(PANEL_HTML);
    });

    /** One broken panel section degrades alone, never blanks the page. */
    const safeSection = <T>(name: string, build: () => T, fallback: T): T => {
      try {
        return build();
      } catch (error) {
        logger.error(`[Panel] Section ${name} failed:`, error);
        return fallback;
      }
    };

    const buildRawPanelState = () =>
      buildPanelState({
        agentName: coderAgentCard.name,
        listTasks: async () =>
          Promise.all(
            agentExecutor.getAllTasks().map(async (wrapper) => {
              const meta = await wrapper.task.getMetadata();
              return {
                id: meta.id,
                contextId: meta.contextId,
                state: meta.taskState,
                model: meta.model,
              };
            }),
          ),
        operationLog,
        configuredModel:
          process.env['IMPERIO_LOCAL_MODEL'] ??
          safeSection('models', () => config.getModel(), ''),
        provider: process.env['IMPERIO_PROVIDER'] ?? 'não selecionado',
        localEndpoint:
          process.env['IMPERIO_LOCAL_BASE_URL'] ?? 'http://127.0.0.1:11434',
        probeLocalModels: probeOllamaModels,
        tools: safeSection(
          'tools',
          () =>
            config
              .getToolRegistry()
              .getAllTools()
              .map((tool) => ({
                name: tool.name,
                description: capText(tool.description, 300),
              })),
          [],
        ),
        approvalMode: safeSection(
          'approvals',
          () => String(config.getApprovalMode()),
          'default',
        ),
        workspace: workspaceRoot,
        trusted: isTrusted ?? false,
        sandboxEnabled: safeSection(
          'environment',
          () => config.getSandboxEnabled(),
          false,
        ),
        resourceHistory,
        onSectionError: (section, error) =>
          logger.error(`[Panel] Section ${section} failed:`, error),
        intelligence: safeSection(
          'intelligence',
          () => {
            const snap = projectIntelligence.scan(60_000);
            return {
              health: snap.health,
              totals: snap.totals,
              modules: snap.modules.map((m) => ({
                name: m.name,
                files: m.files,
                lines: m.lines,
                dependsOn: m.dependsOn.slice(0, 20),
                usedBy: m.usedBy.slice(0, 20),
              })),
              features: snap.features.map((f) => ({
                name: f.name,
                files: f.files.length,
              })),
              issues: snap.issues.map((i) => ({
                kind: i.kind,
                severity: i.severity,
                message: i.message,
              })),
              decisions: snap.decisions.slice(-50),
              scannedAt: snap.scannedAt,
            };
          },
          null,
        ),
        specialists: safeSection(
          'specialists',
          () => {
            // Catraca: travamento vira pedido de apoio em tempo real,
            // registrado no histórico de operações do painel e no
            // checkpoint do coordenador.
            const supportEvents = specialistCoordinator.autoSupport();
            for (const event of supportEvents) {
              operationLog.record(
                'support',
                `Agente ${event.id} travado — ${event.supporter} entrou apoiando: ${event.reason}`,
              );
            }
            if (supportEvents.length > 0) {
              persistCoordinator();
            }
            const snap = specialistCoordinator.snapshot();
            return {
              objective: snap.objective,
              overallProgress: snap.overallProgress,
              agenda: (() => {
                const sum = specialistCoordinator.memory.agendaSummary();
                const pick = (items: typeof sum.done) =>
                  items.map((i) => ({
                    title: i.title,
                    owner: i.owner,
                    status: i.status,
                    evidence: i.evidence,
                    verifiedBy: i.verifiedBy,
                  }));
                return {
                  done: pick(sum.done),
                  pending: pick(sum.pending),
                  resolved: pick(sum.resolved),
                  blocked: pick(sum.blocked),
                };
              })(),
              memory: {
                openErrors: specialistCoordinator.memory.openErrors().length,
                lessons: specialistCoordinator.memory
                  .snapshot()
                  .entries.filter((e) => e.kind === 'lesson').length,
                entries: specialistCoordinator.memory.snapshot().entries.length,
              },
              turnstile: snap.turnstile,
              lab: {
                network: snap.lab?.network ?? 'off',
                syntheticDomain: snap.lab?.syntheticDomain ?? '',
                activeSessions: snap.lab?.activeSessions ?? 0,
                labTools: snap.lab?.labTools ?? [],
              },
              counterOffense: {
                cycles: snap.counterOffense?.cycles ?? 0,
                incidents: snap.counterOffense?.incidents ?? 0,
                simulations: snap.counterOffense?.simulations ?? 0,
                attackCoveragePercent:
                  snap.counterOffense?.attackCoveragePercent ?? 0,
                blindSpots: snap.counterOffense?.blindSpots ?? [],
                averageMinutesToContain:
                  snap.counterOffense?.averageMinutesToContain ?? null,
                detectionRules: snap.counterOffense?.detectionRules ?? 0,
              },
              agents: snap.agents.map((a) => ({
                id: a.id,
                displayName: a.displayName,
                responsibility: a.responsibility,
                stage: a.stage,
                color: a.color,
                readOnly: a.readOnly,
                state: a.state,
                progress: a.progress,
                summary: a.summary ? capText(a.summary) : a.summary,
                currentModule: a.currentModule,
                currentFile: a.currentFile,
                activity: a.activity ? capText(a.activity, 300) : a.activity,
                heartbeatAt: a.heartbeatAt,
                stuckSince: a.stuckSince,
                support: a.support,
              })),
            };
          },
          null,
        ),
        flow: safeSection(
          'flow',
          () => (autonomousFlow ? autonomousFlow.snapshot() : null),
          null,
        ),
        // Conectores: só estado e permissões — credencial nunca
        // sai do cofre/env nem aparece no painel.
        connectors: safeSection(
          'connectors',
          () =>
            connectorStatesNow().map((connector) => ({
              id: connector.id,
              name: connector.name,
              category: connector.category,
              state: connector.state,
              detectedVia: connector.detectedVia,
              confirmedByUser: connector.confirmedByUser,
              accessReleased: connector.accessReleased,
              allowedAgents: connector.allowedAgents,
              actions: connector.actions,
              note: connector.note,
            })),
          [],
        ),
        connectorTasks: safeSection(
          'connectorTasks',
          () => connectorTasks.list(),
          [],
        ),
        listPendingApprovals: () =>
          agentExecutor.getAllTasks().flatMap((wrapper) =>
            [...wrapper.task.pendingToolConfirmationDetails.entries()].map(
              ([callId, details]) => ({
                taskId: wrapper.id,
                callId,
                type: details.type,
                title: details.title,
                // Resumo seguro do que será aprovado: nunca aprovar
                // no escuro (comando/diff/args, com teto).
                summary: summarizeApproval(
                  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
                  details as unknown as {
                    type: string;
                    title?: string;
                    [key: string]: unknown;
                  },
                ),
              }),
            ),
          ),
      });

    // One shared build for every consumer (SSE ticks, polling,
    // manual refresh), cached briefly; mutations invalidate it.
    const panelStateMemo = memoizePanelState(buildRawPanelState, 1500);
    const panelState = () => panelStateMemo.get();
    // Eventos do fluxo (transições em segundo plano) invalidam o
    // estado memoizado para o painel/SSE refletirem na hora.
    invalidatePanelState = () => panelStateMemo.invalidate();

    expressApp.get('/panel/state', async (req, res) => {
      try {
        res.set({
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.status(200).json(await panelState());
      } catch (error) {
        logger.error('[Panel] Error building panel state:', error);
        res.status(500).json({ error: 'Failed to build panel state' });
      }
    });

    // Real-time panel updates over SSE. The page reads this with
    // fetch() so it can send the same Authorization header as every
    // other route (EventSource cannot); if the stream drops, the
    // page falls back to polling /panel/state.
    let sseConnections = 0;
    expressApp.get('/panel/events', async (req, res) => {
      if (sseConnections >= MAX_PANEL_SSE_CONNECTIONS) {
        res
          .status(429)
          .json({ error: 'Muitas conexões de tempo real abertas.' });
        return;
      }
      sseConnections += 1;
      let closed = false;
      let sending = false;
      let failures = 0;
      const send = async () => {
        // Anti-overlap: a slow build never stacks ticks.
        if (closed || sending) return;
        sending = true;
        try {
          const payload = JSON.stringify(await panelState());
          if (!closed) {
            res.write(`data: ${payload}\n\n`);
            failures = 0;
          }
        } catch (error) {
          failures += 1;
          logger.error('[Panel] Error streaming panel state:', error);
          if (failures >= 3) {
            cleanup();
            res.end();
          }
        } finally {
          sending = false;
        }
      };
      const timer = setInterval(() => void send(), 3000);
      timer.unref?.();
      function cleanup() {
        if (closed) return;
        closed = true;
        clearInterval(timer);
        sseConnections -= 1;
      }
      // Close/error handlers go in before the first send, so a
      // client that drops immediately never leaks the interval.
      req.on('close', cleanup);
      req.on('error', cleanup);
      res.on('close', cleanup);
      res.on('error', cleanup);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-store',
        Connection: 'keep-alive',
        'X-Content-Type-Options': 'nosniff',
        'X-Accel-Buffering': 'no',
      });
      await send();
    });

    // IDE view: explorer, editor with diff, project-script terminal
    // and results, all confined to the workspace. Same bearer auth
    // as every route; POSTs under the tighter panel limiter. No
    // free-form shell: only package.json scripts run, with timeout.
    const ideFail = (res: express.Response, error: unknown) => {
      if (error instanceof IdeError) {
        res.status(error.status).json({ error: error.message });
      } else {
        logger.error('[Panel] IDE error:', error);
        res.status(500).json({ error: 'Erro na visão IDE do painel' });
      }
    };
    expressApp.get('/panel/ide/tree', (req, res) => {
      try {
        res.json(listIdeTree(workspaceRoot, String(req.query['dir'] ?? '')));
      } catch (error) {
        ideFail(res, error);
      }
    });
    expressApp.get('/panel/ide/file', (req, res) => {
      try {
        res.json(readIdeFile(workspaceRoot, String(req.query['path'] ?? '')));
      } catch (error) {
        ideFail(res, error);
      }
    });
    expressApp.get('/panel/ide/scripts', (_req, res) => {
      res.json({ scripts: listIdeScripts(workspaceRoot) });
    });
    expressApp.post('/panel/ide/diff', panelPostLimiter, (req, res) => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const { path: filePath, content } = req.body ?? {};
        if (typeof filePath !== 'string' || typeof content !== 'string') {
          res.status(400).json({ error: 'path e content obrigatórios' });
          return;
        }
        const current = readIdeFile(workspaceRoot, filePath);
        res.json(diffIdeContent(current.content, content));
      } catch (error) {
        ideFail(res, error);
      }
    });
    expressApp.post('/panel/ide/save', panelPostLimiter, (req, res) => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const { path: filePath, content, expectedHash } = req.body ?? {};
        if (
          typeof filePath !== 'string' ||
          typeof content !== 'string' ||
          typeof expectedHash !== 'string'
        ) {
          res
            .status(400)
            .json({ error: 'path, content e expectedHash obrigatórios' });
          return;
        }
        const saved = writeIdeFile(
          workspaceRoot,
          filePath,
          content,
          expectedHash,
        );
        operationLog.record('ide', `Arquivo salvo pelo painel: ${saved.path}`);
        panelStateMemo.invalidate();
        res.json(saved);
      } catch (error) {
        ideFail(res, error);
      }
    });
    let ideRunInFlight = false;
    expressApp.post('/panel/ide/run', panelPostLimiter, async (req, res) => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const { script } = req.body ?? {};
      if (typeof script !== 'string' || !script) {
        res.status(400).json({ error: 'script obrigatório' });
        return;
      }
      if (ideRunInFlight) {
        res
          .status(409)
          .json({ error: 'Já existe uma execução rodando no terminal.' });
        return;
      }
      ideRunInFlight = true;
      try {
        const result = await runIdeScript(workspaceRoot, script);
        operationLog.record(
          'ide',
          `Script ${script}: exit ${result.exitCode ?? '—'} em ${result.durationMs}ms`,
        );
        panelStateMemo.invalidate();
        res.json(result);
      } catch (error) {
        ideFail(res, error);
      } finally {
        ideRunInFlight = false;
      }
    });

    // Video studio: visual production over the Video Engine files in
    // the workspace (project, production library, model registry, job
    // queue). Same bearer auth and POST limiter; render only queues an
    // engine job after explicit confirmation and full scene approval.
    expressApp.get('/panel/video/state', (req, res) => {
      try {
        const projectParam: unknown = req.query['project'];
        const project =
          typeof projectParam === 'string' ? projectParam : undefined;
        res.json(getVideoStudioState(workspaceRoot, project));
      } catch (error) {
        ideFail(res, error);
      }
    });
    expressApp.get('/panel/video/media', (req, res) => {
      try {
        const media = resolveVideoMedia(
          workspaceRoot,
          String(req.query['path'] ?? ''),
        );
        res.setHeader('Content-Type', media.contentType);
        res.setHeader('Content-Length', String(media.size));
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        const stream = createReadStream(media.abs);
        stream.on('error', () => res.destroy());
        stream.pipe(res);
      } catch (error) {
        ideFail(res, error);
      }
    });
    const isRecordBody = (value: unknown): value is Record<string, unknown> =>
      typeof value === 'object' && value !== null && !Array.isArray(value);
    const videoPost = (
      route: string,
      handler: (body: Record<string, unknown>) => unknown,
      logDetail: (body: Record<string, unknown>) => string,
    ) => {
      expressApp.post(route, panelPostLimiter, (req, res) => {
        try {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          const rawBody = req.body ?? {};
          const body: Record<string, unknown> = isRecordBody(rawBody)
            ? rawBody
            : {};
          const result = handler(body);
          operationLog.record('video', logDetail(body));
          panelStateMemo.invalidate();
          res.json(result);
        } catch (error) {
          ideFail(res, error);
        }
      });
    };
    const videoProject = (body: Record<string, unknown>): string => {
      const project: unknown = body['project'];
      if (typeof project !== 'string' || !project) {
        throw new IdeError('project obrigatório', 400);
      }
      return project;
    };
    videoPost(
      '/panel/video/approval',
      (body) =>
        setVideoSceneApproval(
          workspaceRoot,
          videoProject(body),
          String(body['sceneId'] ?? ''),
          String(body['approval'] ?? ''),
        ),
      (body) => `Cena ${String(body['sceneId'])}: ${String(body['approval'])}`,
    );
    videoPost(
      '/panel/video/storyboard',
      (body) =>
        editVideoStoryboard(
          workspaceRoot,
          videoProject(body),
          isRecordBody(body['action']) ? body['action'] : {},
        ),
      () => 'Storyboard editado pelo painel',
    );
    videoPost(
      '/panel/video/character',
      (body) =>
        addVideoCharacter(
          workspaceRoot,
          videoProject(body),
          isRecordBody(body['character']) ? body['character'] : {},
        ),
      () => 'Personagem adicionado à biblioteca de produção',
    );
    videoPost(
      '/panel/video/render',
      (body) =>
        queueVideoRender(workspaceRoot, videoProject(body), body['confirm']),
      () => 'Renderização enfileirada no Video Engine',
    );

    // Approve/reject a pending tool call from the panel. This goes
    // through the exact same path as a client confirmation message:
    // an A2A user message with a { callId, outcome } data part,
    // executed by the agent executor. Only proceed_once/cancel are
    // accepted here (least privilege: no "always" from the panel),
    // under the same bearer auth and rate limit as every route.
    const approvalsInFlight = new Set<string>();
    expressApp.post('/panel/approvals', panelPostLimiter, async (req, res) => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const { taskId, callId, outcome } = req.body ?? {};
      if (
        typeof taskId !== 'string' ||
        !taskId ||
        taskId.length > 256 ||
        typeof callId !== 'string' ||
        !callId ||
        callId.length > 256 ||
        (outcome !== 'proceed_once' && outcome !== 'cancel')
      ) {
        return res.status(400).json({
          error:
            'Expected { taskId, callId, outcome: "proceed_once" | "cancel" }.',
        });
      }
      const wrapper = agentExecutor.getTask(taskId);
      if (!wrapper) {
        return res.status(404).json({ error: 'Task not found' });
      }
      if (!wrapper.task.pendingToolConfirmationDetails.has(callId)) {
        return res
          .status(409)
          .json({ error: 'Approval not pending for this callId' });
      }
      // Trava contra aprovar+rejeitar concorrentes na mesma chamada.
      const decisionKey = `${taskId}:${callId}`;
      if (approvalsInFlight.has(decisionKey)) {
        return res.status(409).json({
          error: 'Decisão já em andamento para esta aprovação.',
        });
      }
      approvalsInFlight.add(decisionKey);
      const eventBus = new DefaultExecutionEventBus();
      void agentExecutor
        .execute(
          {
            userMessage: {
              kind: 'message',
              messageId: uuidv4(),
              role: 'user',
              taskId,
              contextId: wrapper.task.contextId,
              parts: [{ kind: 'data', data: { callId, outcome } }],
            },
            taskId,
            contextId: wrapper.task.contextId,
            task: wrapper.toSDKTask(),
          },
          eventBus,
        )
        .catch((error: unknown) => {
          logger.error('[Panel] Error executing approval:', error);
        })
        .finally(() => {
          approvalsInFlight.delete(decisionKey);
          panelStateMemo.invalidate();
        });
      // Log só depois de a decisão ser aceita.
      operationLog.record(
        'approval',
        `${outcome === 'cancel' ? 'Rejeitado' : 'Aprovado'} pelo painel: ${callId} (tarefa ${taskId})`,
      );
      panelStateMemo.invalidate();
      return res.status(202).json({ accepted: true });
    });

    // Fluxo autônomo: iniciar, concluir etapa com evidência, tentar
    // de novo e autorizar/negar nos pontos de política. Mesma auth
    // Bearer das demais rotas (limite menor nos POSTs); publicar
    // nunca roda sem o usuário autorizar aqui. Cada transição
    // persiste checkpoint do fluxo e do coordenador em disco.
    const flowStepIds = new Set<string>(FLOW_STEPS.map((s) => s.id));
    const isFlowStepId = (value: string): value is FlowStepId =>
      flowStepIds.has(value);
    const flowIsActive = () =>
      autonomousFlow !== null &&
      !['done', 'cancelled', 'failed'].includes(
        autonomousFlow.snapshot().state,
      );
    const afterFlowTransition = () => {
      persistFlow();
      panelStateMemo.invalidate();
    };
    // Transição que dispara execução de especialistas roda em
    // segundo plano; o endpoint responde com o snapshot atual e o
    // painel acompanha pelo estado/SSE.
    const flowInBackground = (transition: Promise<unknown>) => {
      void transition
        .then(() => afterFlowTransition())
        .catch((error: unknown) =>
          logger.error('[Panel] Flow transition failed:', error),
        );
    };

    expressApp.post('/panel/flow/start', panelPostLimiter, async (req, res) => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const objective = req.body?.objective;
      if (
        typeof objective !== 'string' ||
        !objective.trim() ||
        objective.trim().length > MAX_FLOW_OBJECTIVE_LENGTH
      ) {
        return res.status(400).json({
          error: `Expected { objective } (texto não vazio, até ${MAX_FLOW_OBJECTIVE_LENGTH} caracteres).`,
        });
      }
      let policy: FlowPolicy | undefined;
      if (req.body?.policy !== undefined) {
        const raw: unknown = req.body.policy;
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
          return res.status(400).json({
            error: 'Expected { policy } como objeto etapa → auto|approval.',
          });
        }
        const validated: FlowPolicy = {};
        for (const [step, value] of Object.entries(raw) as Array<
          [string, unknown]
        >) {
          if (
            !isFlowStepId(step) ||
            (value !== 'auto' && value !== 'approval')
          ) {
            return res.status(400).json({
              error: `Política inválida: ${step}=${String(value)}. Etapas: ${[...flowStepIds].join(', ')}; valores: auto|approval.`,
            });
          }
          validated[step] = value;
        }
        policy = validated;
      }
      if (flowIsActive()) {
        return res.status(409).json({
          error:
            'Já há um fluxo ativo. Conclua, cancele ou aguarde o atual antes de iniciar outro.',
        });
      }
      try {
        autonomousFlow = new AutonomousFlow(objective.trim(), {
          policy,
          memory: agentMemory,
          onEvent: flowOnEvent,
          handlers: flowHandlers,
        });
        operationLog.record('flow', `Fluxo iniciado: ${objective.trim()}`);
        // Execução em segundo plano: especialistas rodam sozinhos
        // etapa a etapa até o gate de publicação; o painel
        // acompanha pelo estado/SSE.
        kickFlow();
        afterFlowTransition();
        return res.status(201).json({
          state: autonomousFlow.snapshot().state,
          flow: autonomousFlow.snapshot(),
        });
      } catch (error) {
        logger.error('[Panel] Error starting flow:', error);
        return res.status(500).json({ error: 'Falha ao iniciar o fluxo.' });
      }
    });

    expressApp.post(
      '/panel/flow/complete',
      panelPostLimiter,
      async (req, res) => {
        if (!autonomousFlow) {
          return res.status(409).json({ error: 'Nenhum fluxo ativo.' });
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const evidence = req.body?.evidence;
        if (
          typeof evidence !== 'string' ||
          !evidence.trim() ||
          evidence.trim().length > MAX_FLOW_EVIDENCE_LENGTH
        ) {
          return res.status(400).json({
            error: `Expected { evidence } (texto não vazio, até ${MAX_FLOW_EVIDENCE_LENGTH} caracteres).`,
          });
        }
        // Conclusão manual é o fallback (modo sem executor); com
        // handlers automáticos nenhuma etapa estaciona aqui.
        const waiting = autonomousFlow
          .snapshot()
          .steps.find((s) => s.state === 'waiting-executor');
        if (!waiting) {
          return res
            .status(409)
            .json({ error: 'Nenhuma etapa aguardando o executor.' });
        }
        flowInBackground(autonomousFlow.completeCurrent(evidence.trim()));
        afterFlowTransition();
        return res.status(200).json({
          state: autonomousFlow.snapshot().state,
          flow: autonomousFlow.snapshot(),
        });
      },
    );

    expressApp.post('/panel/flow/retry', panelPostLimiter, async (req, res) => {
      if (!autonomousFlow) {
        return res.status(409).json({ error: 'Nenhum fluxo ativo.' });
      }
      const failed = autonomousFlow
        .snapshot()
        .steps.find((s) => s.state === 'failed');
      if (!failed) {
        return res
          .status(409)
          .json({ error: 'Nenhuma etapa falha para tentar de novo.' });
      }
      // Teto padrão do motor (maxAttempts=3, sem override no painel).
      if (failed.attempts >= 3) {
        return res.status(409).json({
          error: `Teto de tentativas atingido na etapa ${failed.id}.`,
        });
      }
      flowInBackground(autonomousFlow.retry());
      afterFlowTransition();
      return res.status(200).json({
        state: autonomousFlow.snapshot().state,
        flow: autonomousFlow.snapshot(),
      });
    });

    expressApp.post(
      '/panel/flow/authorize',
      panelPostLimiter,
      async (req, res) => {
        if (!autonomousFlow) {
          return res.status(409).json({ error: 'Nenhum fluxo ativo.' });
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const { step, approved } = req.body ?? {};
        if (
          typeof step !== 'string' ||
          !isFlowStepId(step) ||
          typeof approved !== 'boolean'
        ) {
          return res.status(400).json({
            error: `Expected { step, approved: boolean } com step em: ${[...flowStepIds].join(', ')}.`,
          });
        }
        if (autonomousFlow.snapshot().waitingApproval !== step) {
          return res.status(409).json({
            error: `Etapa ${step} não está aguardando autorização.`,
          });
        }
        // Autorizar retoma a execução em segundo plano (publicar
        // invoca o supervisor); negar cancela sem contorno.
        flowInBackground(
          autonomousFlow.authorize(
            // waitingApproval conferido acima: step é uma etapa válida.
            step,
            approved,
            'usuário (painel)',
          ),
        );
        afterFlowTransition();
        return res.status(200).json({
          state: autonomousFlow.snapshot().state,
          flow: autonomousFlow.snapshot(),
        });
      },
    );

    // Tarefas de conector sem manual: o agente prepara (pesquisa,
    // orçamento, rascunho, formulário), o painel mostra e o usuário
    // só autoriza; aí o agente executa e registra evidência.
    // Cadastrar, contratar, pagar, publicar e enviar mensagem em
    // nome do usuário sempre param na autorização dele.
    const connectorKinds = new Set<string>([
      'read',
      'write',
      'publish',
      'pay',
      'register',
      'contract',
      'message',
    ]);
    const specialistIds = new Set<string>([
      'architect',
      'programmer',
      'security_reviewer',
      'test_engineer',
      'documentation_writer',
      'optimizer',
      'supervisor',
    ]);
    const connectorTaskInBackground = (work: Promise<unknown>) => {
      void work
        .then(() => persistConnectorTasks())
        .catch((error: unknown) =>
          logger.error('[Panel] Connector task failed:', error),
        );
    };
    const prepareConnectorTask = async (taskId: string) => {
      const task = connectorTasks.get(taskId);
      if (!task || !flowRunner) return;
      try {
        const preparation = await flowRunner.runSpecialist(
          task.agentId,
          buildConnectorPreparePrompt(task),
          (line) => operationLog.record('connector-task', line),
        );
        connectorTasks.prepared(taskId, { summary: preparation });
      } catch (error) {
        // Preparação falhou: registra e deixa retry pelo painel.
        try {
          connectorTasks.prepared(taskId, {
            summary: `Falha na preparação: ${error instanceof Error ? error.message : String(error)}`,
          });
        } catch {
          // Tarefa já mudou de estado; nada a fazer.
        }
      }
      persistConnectorTasks();
    };
    const executeConnectorTask = async (taskId: string) => {
      const task = connectorTasks.get(taskId);
      if (!task || !flowRunner) return;
      const connector = connectorStatesNow().find(
        (c) => c.id === task.connectorId,
      );
      if (!connector) return;
      await connectorTasks.execute(taskId, connector, (t) =>
        flowRunner.runSpecialist(
          t.agentId,
          buildConnectorExecutePrompt(t),
          (line) => operationLog.record('connector-task', line),
        ),
      );
      persistConnectorTasks();
    };

    expressApp.post(
      '/panel/connectors/task/start',
      panelPostLimiter,
      async (req, res) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const { connectorId, agentId, kind, objective } = req.body ?? {};
        if (
          typeof connectorId !== 'string' ||
          typeof agentId !== 'string' ||
          !specialistIds.has(agentId) ||
          typeof kind !== 'string' ||
          !connectorKinds.has(kind) ||
          typeof objective !== 'string' ||
          !objective.trim() ||
          objective.trim().length > MAX_FLOW_OBJECTIVE_LENGTH
        ) {
          return res.status(400).json({
            error:
              'Expected { connectorId, agentId, kind, objective } com agente e ação válidos.',
          });
        }
        const connector = connectorStatesNow().find(
          (c) => c.id === connectorId,
        );
        if (!connector) {
          return res
            .status(404)
            .json({ error: `Conector desconhecido: ${connectorId}` });
        }
        if (!flowRunner) {
          return res.status(409).json({
            error: 'Executor de agentes indisponível neste servidor.',
          });
        }
        try {
          const task = connectorTasks.start({
            connector,
            // validado acima contra as listas de especialistas/ações
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
            agentId: agentId as SpecialistId,
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
            kind: kind as ConnectorActionKind,
            title: objective.trim().slice(0, 120),
            objective: objective.trim(),
          });
          persistConnectorTasks();
          // Agente prepara em segundo plano; painel acompanha.
          connectorTaskInBackground(prepareConnectorTask(task.id));
          return res.status(201).json({ task });
        } catch (error) {
          return res.status(409).json({
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    );

    expressApp.post(
      '/panel/connectors/task/authorize',
      panelPostLimiter,
      async (req, res) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const { id, approved, userData } = req.body ?? {};
        if (
          typeof id !== 'string' ||
          typeof approved !== 'boolean' ||
          (userData !== undefined &&
            (typeof userData !== 'string' || userData.length > 2000))
        ) {
          return res.status(400).json({
            error: 'Expected { id, approved: boolean, userData?: string }.',
          });
        }
        try {
          const task = connectorTasks.authorize(
            id,
            approved,
            'usuário (painel)',
            userData,
          );
          persistConnectorTasks();
          if (approved) {
            // Autorizou: agente executa em segundo plano e registra
            // evidência; aprovações de ferramentas seguem no painel.
            connectorTaskInBackground(executeConnectorTask(id));
          }
          return res.status(200).json({ task });
        } catch (error) {
          return res.status(409).json({
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    );

    // Confirmação da conexão pelo usuário: é ela que libera o
    // conector pros agentes. Antes disso, nenhum agente acessa —
    // mesmo com credencial/MCP presente. Revogar trava de novo.
    expressApp.post(
      '/panel/connectors/confirm',
      panelPostLimiter,
      async (req, res) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const { connectorId, confirmed } = req.body ?? {};
        if (typeof connectorId !== 'string' || typeof confirmed !== 'boolean') {
          return res
            .status(400)
            .json({ error: 'Expected { connectorId, confirmed: boolean }.' });
        }
        const connector = connectorStatesNow().find(
          (c) => c.id === connectorId,
        );
        if (!connector) {
          return res
            .status(404)
            .json({ error: `Conector desconhecido: ${connectorId}` });
        }
        connectorTasks.setConfirmed(connectorId, confirmed);
        persistConnectorTasks();
        const updated = connectorStatesNow().find((c) => c.id === connectorId);
        return res.status(200).json({
          connectorId,
          confirmedByUser: updated?.confirmedByUser ?? confirmed,
          accessReleased: updated?.accessReleased ?? false,
        });
      },
    );

    expressApp.post(
      '/panel/connectors/task/retry',
      panelPostLimiter,
      async (req, res) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const { id } = req.body ?? {};
        if (typeof id !== 'string') {
          return res.status(400).json({ error: 'Expected { id }.' });
        }
        try {
          const task = connectorTasks.retry(id);
          persistConnectorTasks();
          connectorTaskInBackground(prepareConnectorTask(id));
          return res.status(200).json({ task });
        } catch (error) {
          return res.status(409).json({
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    );

    expressApp.get('/listCommands', (req, res) => {
      try {
        const transformCommand = (
          command: Command,
          visited: string[],
        ): CommandResponse | undefined => {
          const commandName = command.name;
          if (visited.includes(commandName)) {
            debugLogger.warn(
              `Command ${commandName} already inserted in the response, skipping`,
            );
            return undefined;
          }

          return {
            name: command.name,
            description: command.description,
            arguments: command.arguments ?? [],
            subCommands: (command.subCommands ?? [])
              .map((subCommand) =>
                transformCommand(subCommand, visited.concat(commandName)),
              )
              .filter(
                (subCommand): subCommand is CommandResponse => !!subCommand,
              ),
          };
        };

        const commands = commandRegistry
          .getAllCommands()
          .filter((command) => command.topLevel)
          .map((command) => transformCommand(command, []));

        return res.status(200).json({ commands });
      } catch (e) {
        logger.error('Error executing /listCommands:', e);
        const errorMessage =
          e instanceof Error ? e.message : 'Unknown error listing commands';
        return res.status(500).json({ error: errorMessage });
      }
    });

    expressApp.get('/tasks/metadata', async (req, res) => {
      // This endpoint is only meaningful if the task store is in-memory.
      if (!(taskStoreForExecutor instanceof InMemoryTaskStore)) {
        res.status(501).send({
          error:
            'Listing all task metadata is only supported when using InMemoryTaskStore.',
        });
        return;
      }
      try {
        const wrappers = agentExecutor.getAllTasks();
        if (wrappers && wrappers.length > 0) {
          const tasksMetadata = await Promise.all(
            wrappers.map((wrapper) => wrapper.task.getMetadata()),
          );
          res.status(200).json(tasksMetadata);
        } else {
          res.status(204).send();
        }
      } catch (error) {
        logger.error('[CoreAgent] Error getting all task metadata:', error);
        const errorMessage =
          error instanceof Error
            ? error.message
            : 'Unknown error getting task metadata';
        res.status(500).send({ error: errorMessage });
      }
    });

    expressApp.get('/tasks/:taskId/metadata', async (req, res) => {
      const taskId = req.params.taskId;
      let wrapper = agentExecutor.getTask(taskId);
      if (!wrapper) {
        const sdkTask = await taskStoreForExecutor.load(taskId);
        if (sdkTask) {
          wrapper = await agentExecutor.reconstruct(sdkTask);
        }
      }
      if (!wrapper) {
        res.status(404).send({ error: 'Task not found' });
        return;
      }
      res.json({ metadata: await wrapper.task.getMetadata() });
    });
    return expressApp;
  } catch (error) {
    logger.error('[CoreAgent] Error during startup:', error);
    process.exit(1);
  }
}

export async function main() {
  try {
    const expressApp = await createApp();
    const port = Number(process.env['CODER_AGENT_PORT'] || 0);

    const server = expressApp.listen(port, 'localhost', () => {
      const address = server.address();
      let actualPort;
      if (process.env['CODER_AGENT_PORT']) {
        actualPort = process.env['CODER_AGENT_PORT'];
      } else if (address && typeof address !== 'string') {
        actualPort = address.port;
      } else {
        throw new Error('[Core Agent] Could not find port number.');
      }
      updateCoderAgentCardUrl(Number(actualPort));
      logger.info(
        `[CoreAgent] Agent Server started on http://localhost:${actualPort}`,
      );
      logger.info(
        `[CoreAgent] Agent Card: http://localhost:${actualPort}/.well-known/agent-card.json`,
      );
      logger.info('[CoreAgent] Press Ctrl+C to stop the server');
    });
  } catch (error) {
    logger.error('[CoreAgent] Error during startup:', error);
    process.exit(1);
  }
}
