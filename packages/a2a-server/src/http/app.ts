/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import rateLimit from 'express-rate-limit';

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
  SpecialistCoordinator,
  AgentMemoryStore,
  ProjectIntelligence,
  AutonomousFlow,
  Storage,
} from '@imperio-pro/imperio-pro-core';
import type { Command, CommandArgument } from '../commands/types.js';
import { OperationLog } from '../panel/operationLog.js';
import { buildPanelState, probeOllamaModels } from '../panel/panelState.js';
import { PANEL_HTML } from '../panel/panelPage.js';
import { ResourceHistory } from '../panel/resourceHistory.js';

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

export async function createApp() {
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
    // Central de agentes especializados: mesmo coordenador do core,
    // exibido no painel unificado (sem tela nova).
    const agentMemory = new AgentMemoryStore(
      `${Storage.getGlobalImperioProDir()}/agent-memory.json`,
    );
    // Project Intelligence: mapa arquitetural persistente do workspace,
    // decisões vêm da memória dos agentes (sem duplicar histórico).
    const projectIntelligence = new ProjectIntelligence(
      workspaceRoot,
      `${Storage.getGlobalImperioProDir()}/project-intelligence.json`,
      () =>
        agentMemory
          .snapshot()
          .entries.filter((e) => e.kind === 'decision')
          .map((e) => e.text),
    );
    const specialistCoordinator = new SpecialistCoordinator(
      'Aguardando objetivo — invoque os especialistas pela sessão principal.',
      3,
      agentMemory,
      projectIntelligence,
    );
    // Fluxo autônomo sob políticas: pipeline executor exibido no
    // painel. Sem handlers no servidor, cada etapa estaciona até o
    // executor (sessão principal/agentes) concluir com evidência;
    // publicar sempre para pedindo autorização do usuário.
    let autonomousFlow: AutonomousFlow | null = null;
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
    expressApp.use(express.json());
    expressApp.use(createRateLimiter());

    // Authenticate everything except the public agent card, including the
    // SDK's JSON-RPC routes and the custom /tasks and /executeCommand
    // routes registered below.
    const authMiddleware = requireAuth(authToken);
    expressApp.use((req, res, next) => {
      if (req.method === 'GET' && req.path === '/.well-known/agent-card.json') {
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
    // instead of following everything in the terminal. Same bearer
    // auth and rate limit as every other route.
    expressApp.get('/panel', (req, res) => {
      res.type('html').send(PANEL_HTML);
    });

    const panelState = () =>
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
          process.env['IMPERIO_LOCAL_MODEL'] ?? config.getModel(),
        provider: process.env['IMPERIO_PROVIDER'] ?? 'legacy-google',
        localEndpoint:
          process.env['IMPERIO_LOCAL_BASE_URL'] ?? 'http://127.0.0.1:11434',
        probeLocalModels: probeOllamaModels,
        tools: config
          .getToolRegistry()
          .getAllTools()
          .map((tool) => ({
            name: tool.name,
            description: tool.description,
          })),
        approvalMode: String(config.getApprovalMode()),
        workspace: workspaceRoot,
        trusted: isTrusted ?? false,
        sandboxEnabled: config.getSandboxEnabled(),
        resourceHistory,
        intelligence: (() => {
          try {
            const snap = projectIntelligence.scan(60_000);
            return {
              health: snap.health,
              totals: snap.totals,
              modules: snap.modules.map((m) => ({
                name: m.name,
                files: m.files,
                lines: m.lines,
                dependsOn: m.dependsOn,
                usedBy: m.usedBy,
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
              decisions: snap.decisions,
              scannedAt: snap.scannedAt,
            };
          } catch {
            return null;
          }
        })(),
        specialists: (() => {
          // Catraca: travamento vira pedido de apoio em tempo real,
          // registrado no histórico de operações do painel.
          for (const event of specialistCoordinator.autoSupport()) {
            operationLog.record(
              'support',
              `Agente ${event.id} travado — ${event.supporter} entrou apoiando: ${event.reason}`,
            );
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
            agents: snap.agents.map((a) => ({
              id: a.id,
              displayName: a.displayName,
              responsibility: a.responsibility,
              stage: a.stage,
              color: a.color,
              readOnly: a.readOnly,
              state: a.state,
              progress: a.progress,
              summary: a.summary,
              currentModule: a.currentModule,
              currentFile: a.currentFile,
              activity: a.activity,
              heartbeatAt: a.heartbeatAt,
              stuckSince: a.stuckSince,
              support: a.support,
            })),
          };
        })(),
        flow: autonomousFlow ? autonomousFlow.snapshot() : null,
        listPendingApprovals: () =>
          agentExecutor.getAllTasks().flatMap((wrapper) =>
            [...wrapper.task.pendingToolConfirmationDetails.entries()].map(
              ([callId, details]) => ({
                taskId: wrapper.id,
                callId,
                type: details.type,
                title: details.title,
              }),
            ),
          ),
      });

    expressApp.get('/panel/state', async (req, res) => {
      try {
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
    expressApp.get('/panel/events', async (req, res) => {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      let closed = false;
      const send = async () => {
        if (closed) return;
        try {
          res.write(`data: ${JSON.stringify(await panelState())}\n\n`);
        } catch (error) {
          logger.error('[Panel] Error streaming panel state:', error);
        }
      };
      await send();
      const timer = setInterval(() => void send(), 3000);
      timer.unref?.();
      req.on('close', () => {
        closed = true;
        clearInterval(timer);
      });
    });

    // Approve/reject a pending tool call from the panel. This goes
    // through the exact same path as a client confirmation message:
    // an A2A user message with a { callId, outcome } data part,
    // executed by the agent executor. Only proceed_once/cancel are
    // accepted here (least privilege: no "always" from the panel),
    // under the same bearer auth and rate limit as every route.
    expressApp.post('/panel/approvals', async (req, res) => {
      const { taskId, callId, outcome } = req.body ?? {};
      if (
        typeof taskId !== 'string' ||
        typeof callId !== 'string' ||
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
      operationLog.record(
        'approval',
        `${outcome === 'cancel' ? 'Rejeitado' : 'Aprovado'} pelo painel: ${callId} (tarefa ${taskId})`,
      );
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
            task: wrapper.toSDKTask(),
          },
          eventBus,
        )
        .catch((error: unknown) => {
          logger.error('[Panel] Error executing approval:', error);
        });
      return res.status(202).json({ accepted: true });
    });

    // Fluxo autônomo: iniciar, concluir etapa com evidência e
    // autorizar/negar nos pontos de política. Mesma auth Bearer e
    // rate limit de todas as rotas; publicar nunca roda sem o
    // usuário autorizar aqui.
    expressApp.post('/panel/flow/start', async (req, res) => {
      const objective = req.body?.objective;
      if (typeof objective !== 'string' || !objective.trim()) {
        return res.status(400).json({ error: 'Expected { objective }.' });
      }
      const policy =
        req.body?.policy && typeof req.body.policy === 'object'
          ? req.body.policy
          : undefined;
      autonomousFlow = new AutonomousFlow(objective.trim(), {
        policy,
        memory: agentMemory,
        onEvent: (kind, detail) => operationLog.record(kind, detail),
      });
      operationLog.record('flow', `Fluxo iniciado: ${objective.trim()}`);
      const state = await autonomousFlow.run();
      return res.status(201).json({ state, flow: autonomousFlow.snapshot() });
    });

    expressApp.post('/panel/flow/complete', async (req, res) => {
      if (!autonomousFlow) {
        return res.status(409).json({ error: 'Nenhum fluxo ativo.' });
      }
      try {
        const state = await autonomousFlow.completeCurrent(
          String(req.body?.evidence ?? ''),
        );
        return res.status(200).json({ state, flow: autonomousFlow.snapshot() });
      } catch (error) {
        return res.status(409).json({
          error: error instanceof Error ? error.message : 'Erro no fluxo.',
        });
      }
    });

    expressApp.post('/panel/flow/authorize', async (req, res) => {
      if (!autonomousFlow) {
        return res.status(409).json({ error: 'Nenhum fluxo ativo.' });
      }
      const { step, approved } = req.body ?? {};
      if (typeof step !== 'string' || typeof approved !== 'boolean') {
        return res
          .status(400)
          .json({ error: 'Expected { step, approved: boolean }.' });
      }
      try {
        const state = await autonomousFlow.authorize(
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
          step as Parameters<AutonomousFlow['authorize']>[0],
          approved,
          'usuário (painel)',
        );
        return res.status(200).json({ state, flow: autonomousFlow.snapshot() });
      } catch (error) {
        return res.status(409).json({
          error: error instanceof Error ? error.message : 'Erro no fluxo.',
        });
      }
    });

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
