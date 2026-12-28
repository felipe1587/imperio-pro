/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as vscode from 'vscode';
import {
  CloseDiffRequestSchema,
  IdeContextNotificationSchema,
  OpenDiffRequestSchema,
} from '@imperio-pro/imperio-pro-core/src/ide/types.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express';
import cors from 'cors';
import { randomUUID } from 'node:crypto';
import {
  type OutgoingHttpHeader,
  type OutgoingHttpHeaders,
  type Server as HTTPServer,
} from 'node:http';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';
import { tmpdir } from '@imperio-pro/imperio-pro-core';
import type { z } from 'zod';
import type { DiffManager } from './diff-manager.js';
import { OpenFilesManager } from './open-files-manager.js';

class CORSError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CORSError';
  }
}

const MCP_SESSION_ID_HEADER = 'mcp-session-id';
const IDE_SERVER_PORT_ENV_VAR = 'IMPERIO_PRO_IDE_SERVER_PORT';
const IDE_WORKSPACE_PATH_ENV_VAR = 'IMPERIO_PRO_IDE_WORKSPACE_PATH';
const IDE_AUTH_TOKEN_ENV_VAR = 'IMPERIO_PRO_IDE_AUTH_TOKEN';

interface WritePortAndWorkspaceArgs {
  context: vscode.ExtensionContext;
  port: number;
  authToken: string;
  portFile: string | undefined;
  log: (message: string) => void;
}

async function writePortAndWorkspace({
  context,
  port,
  portFile,
  authToken,
  log,
}: WritePortAndWorkspaceArgs): Promise<void> {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  const workspacePath =
    workspaceFolders && workspaceFolders.length > 0
      ? workspaceFolders.map((folder) => folder.uri.fsPath).join(path.delimiter)
      : '';

  context.environmentVariableCollection.replace(
    IDE_SERVER_PORT_ENV_VAR,
    port.toString(),
  );
  context.environmentVariableCollection.replace(
    IDE_WORKSPACE_PATH_ENV_VAR,
    workspacePath,
  );
  context.environmentVariableCollection.replace(
    IDE_AUTH_TOKEN_ENV_VAR,
    authToken,
  );

  if (!portFile) {
    log('Missing portFile, cannot write port and workspace info.');
    return;
  }

  const content = JSON.stringify({
    port,
    workspacePath,
    authToken,
  });

  log(`Writing port file to: ${portFile}`);

  try {
    await fs.writeFile(portFile, content).then(() => fs.chmod(portFile, 0o600));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    log(`Failed to write port to file: ${message}`);
  }
}

function sendIdeContextUpdateNotification(
  transport: StreamableHTTPServerTransport,
  log: (message: string) => void,
  openFilesManager: OpenFilesManager,
) {
  const ideContext = openFilesManager.state;

  const notification = IdeContextNotificationSchema.parse({
    jsonrpc: '2.0',
    method: 'ide/contextUpdate',
    params: ideContext,
  });

  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  transport.send(notification);
}

function getSessionId(req: Request): string | undefined {
  const header = req.headers[MCP_SESSION_ID_HEADER];
  return Array.isArray(header) ? header[0] : header;
}

export class IDEServer {
  private server: HTTPServer | undefined;
  private context: vscode.ExtensionContext | undefined;
  private log: (message: string) => void;
  private portFile: string | undefined;

  private port: number | undefined;
  private authToken: string | undefined;
  private transports: { [sessionId: string]: StreamableHTTPServerTransport } =
    {};
  private openFilesManager: OpenFilesManager | undefined;
  private status: 'idle' | 'stopping' | 'stopped' = 'idle';
  private stopPromise: Promise<void> | undefined;
  /** Bumped by every start(); lets a late-finishing shutdown recognise that a
   *  newer server now owns the status, env vars and port file. */
  private generation = 0;
  diffManager: DiffManager;

  constructor(log: (message: string) => void, diffManager: DiffManager) {
    this.log = log;
    this.diffManager = diffManager;
  }

  start(context: vscode.ExtensionContext): Promise<void> {
    return new Promise((resolve) => {
      // A restart after stop() must be stoppable again, and any shutdown still
      // in flight must not touch this server's state when it finishes.
      this.status = 'idle';
      this.generation++;
      this.context = context;
      this.authToken = randomUUID();
      const sessionsWithInitialNotification = new Set<string>();

      const app = express();
      app.use(express.json({ limit: '10mb' }));

      app.use(
        cors({
          origin: (origin, callback) => {
            // Only allow non-browser requests with no origin.
            if (!origin) {
              return callback(null, true);
            }
            return callback(
              new CORSError('Request denied by CORS policy.'),
              false,
            );
          },
        }),
      );

      app.use((req, res, next) => {
        const host = req.headers.host || '';
        const allowedHosts = [
          `localhost:${this.port}`,
          `127.0.0.1:${this.port}`,
        ];
        if (!allowedHosts.includes(host)) {
          return res.status(403).json({ error: 'Invalid Host header' });
        }
        next();
      });

      app.use((req, res, next) => {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
          this.log('Missing Authorization header. Rejecting request.');
          res.status(401).send('Unauthorized');
          return;
        }
        const parts = authHeader.split(' ');
        if (parts.length !== 2 || parts[0] !== 'Bearer') {
          this.log('Malformed Authorization header. Rejecting request.');
          res.status(401).send('Unauthorized');
          return;
        }
        const token = parts[1];
        if (token !== this.authToken) {
          this.log('Invalid auth token provided. Rejecting request.');
          res.status(401).send('Unauthorized');
          return;
        }
        next();
      });

      this.openFilesManager = new OpenFilesManager(context);
      const onDidChangeSubscription = this.openFilesManager.onDidChange(() => {
        this.broadcastIdeContextUpdate();
      });
      context.subscriptions.push(onDidChangeSubscription);
      const onDidChangeDiffSubscription = this.diffManager.onDidChange(
        (notification) => {
          for (const transport of Object.values(this.transports)) {
            // eslint-disable-next-line @typescript-eslint/no-floating-promises
            transport.send(notification);
          }
        },
      );
      context.subscriptions.push(onDidChangeDiffSubscription);

      app.post('/mcp', async (req: Request, res: Response) => {
        const sessionId = getSessionId(req);
        let transport: StreamableHTTPServerTransport;

        if (sessionId && this.transports[sessionId]) {
          transport = this.transports[sessionId];
        } else if (!sessionId && isInitializeRequest(req.body)) {
          transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: () => randomUUID(),
            onsessioninitialized: (newSessionId) => {
              this.log(`New session initialized: ${newSessionId}`);
              this.transports[newSessionId] = transport;
            },
          });
          let missedPings = 0;
          const keepAlive = setInterval(() => {
            const sessionId = transport.sessionId ?? 'unknown';
            transport
              .send({ jsonrpc: '2.0', method: 'ping' })
              .then(() => {
                missedPings = 0;
              })
              .catch((error) => {
                missedPings++;
                this.log(
                  `Failed to send keep-alive ping for session ${sessionId}. Missed pings: ${missedPings}. Error: ${error.message}`,
                );
                if (missedPings >= 3) {
                  this.log(
                    `Session ${sessionId} missed ${missedPings} pings. Closing connection and cleaning up interval.`,
                  );
                  clearInterval(keepAlive);
                  // `onclose` evicts the session from `this.transports`.
                  transport.close().catch((error: unknown) => {
                    const message =
                      error instanceof Error ? error.message : String(error);
                    this.log(
                      `Failed to close transport for session ${sessionId}: ${message}`,
                    );
                  });
                }
              });
          }, 60000); // 60 sec

          transport.onclose = () => {
            clearInterval(keepAlive);
            if (transport.sessionId) {
              this.log(`Session closed: ${transport.sessionId}`);
              sessionsWithInitialNotification.delete(transport.sessionId);
              delete this.transports[transport.sessionId];
            }
          };

          // One McpServer per session: a Protocol instance can only be
          // connected to a single transport, so sharing one across
          // sessions makes every concurrent initialize after the first
          // throw "Already connected to a transport".
          const mcpServer = createMcpServer(this.diffManager, this.log);
          try {
            await mcpServer.connect(transport);
          } catch (error) {
            clearInterval(keepAlive);
            const errorMessage =
              error instanceof Error ? error.message : 'Unknown error';
            this.log(`Error connecting MCP session: ${errorMessage}`);
            if (!res.headersSent) {
              res.status(500).json({
                jsonrpc: '2.0' as const,
                error: {
                  code: -32603,
                  message: 'Internal server error',
                },
                id: null,
              });
            }
            return;
          }
        } else {
          this.log(
            'Bad Request: No valid session ID provided for non-initialize request.',
          );
          res.status(400).json({
            jsonrpc: '2.0',
            error: {
              code: -32000,
              message:
                'Bad Request: No valid session ID provided for non-initialize request.',
            },
            id: null,
          });
          return;
        }

        try {
          await transport.handleRequest(req, res, req.body);
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Unknown error';
          this.log(`Error handling MCP request: ${errorMessage}`);
          if (!res.headersSent) {
            res.status(500).json({
              jsonrpc: '2.0' as const,
              error: {
                code: -32603,
                message: 'Internal server error',
              },
              id: null,
            });
          }
        }
      });

      const handleSessionRequest = async (req: Request, res: Response) => {
        const sessionId = getSessionId(req);
        if (!sessionId || !this.transports[sessionId]) {
          this.log('Invalid or missing session ID');
          res.status(400).send('Invalid or missing session ID');
          return;
        }

        const transport = this.transports[sessionId];

        // The initial `ide/contextUpdate` must go out while the GET SSE
        // stream is open, but `transport.handleRequest()` only resolves
        // once that stream ends (the SDK's Node listener awaits the
        // streaming response body), so sending after the `await` below
        // would never deliver it. Sending before it is not an option
        // either: the transport silently drops notifications until the
        // standalone stream is registered. That registration happens
        // before the SDK writes the response headers, so `writeHead` is
        // the first point where the stream is known to be live. Only a
        // 200 means this request actually opened the stream; an error
        // response (e.g. 409 for a duplicate stream) must neither send
        // the notification nor mark the session as notified.
        if (
          this.openFilesManager &&
          !sessionsWithInitialNotification.has(sessionId)
        ) {
          const openFilesManager = this.openFilesManager;
          const log = this.log;
          const notifiedSessionId: string = sessionId;
          const originalWriteHead = res.writeHead;
          const boundWriteHead = originalWriteHead.bind(res);
          let initialNotificationHandled = false;
          function writeHeadAndNotify(
            statusCode: number,
            statusMessage?: string | undefined,
            headers?: OutgoingHttpHeaders | OutgoingHttpHeader[] | undefined,
          ): Response;
          function writeHeadAndNotify(
            statusCode: number,
            headers?: OutgoingHttpHeaders | OutgoingHttpHeader[] | undefined,
          ): Response;
          function writeHeadAndNotify(
            statusCode: number,
            statusMessageOrHeaders?:
              | string
              | OutgoingHttpHeaders
              | OutgoingHttpHeader[],
            headers?: OutgoingHttpHeaders | OutgoingHttpHeader[],
          ): Response {
            const result =
              typeof statusMessageOrHeaders === 'string'
                ? boundWriteHead(statusCode, statusMessageOrHeaders, headers)
                : boundWriteHead(statusCode, statusMessageOrHeaders);
            if (!initialNotificationHandled) {
              initialNotificationHandled = true;
              res.writeHead = originalWriteHead;
              if (res.statusCode === 200) {
                sessionsWithInitialNotification.add(notifiedSessionId);
                sendIdeContextUpdateNotification(
                  transport,
                  log,
                  openFilesManager,
                );
              }
            }
            return result;
          }
          res.writeHead = writeHeadAndNotify;
        }

        try {
          await transport.handleRequest(req, res);
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Unknown error';
          this.log(`Error handling session request: ${errorMessage}`);
          if (!res.headersSent) {
            res.status(400).send('Bad Request');
          }
        }
      };

      app.get('/mcp', handleSessionRequest);

      app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
        this.log(`Error processing request: ${err.message}`);
        this.log(`Stack trace: ${err.stack}`);
        if (err instanceof CORSError) {
          res.status(403).json({ error: 'Request denied by CORS policy.' });
        } else {
          next(err);
        }
      });

      this.server = app.listen(0, '127.0.0.1', async () => {
        const address = this.server?.address();
        if (address && typeof address !== 'string') {
          this.port = address.port;
          this.log(`IDE server listening on http://127.0.0.1:${this.port}`);
          let portFile: string | undefined;
          try {
            const portDir = path.join(tmpdir(), 'imperio', 'ide');
            await fs.mkdir(portDir, { recursive: true });
            portFile = path.join(
              portDir,
              `imperio-pro-ide-server-${process.ppid}-${this.port}.json`,
            );
            this.portFile = portFile;
          } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            this.log(`Failed to create IDE port file: ${message}`);
          }

          await writePortAndWorkspace({
            context,
            port: this.port,
            portFile: this.portFile,
            authToken: this.authToken ?? '',
            log: this.log,
          });
        }
        resolve();
      });

      this.server.on('close', () => {
        this.log('IDE server connection closed.');
      });

      this.server.on('error', (error) => {
        this.log(`IDE server error: ${error.message}`);
      });
    });
  }

  broadcastIdeContextUpdate() {
    if (!this.openFilesManager) {
      return;
    }
    for (const transport of Object.values(this.transports)) {
      sendIdeContextUpdateNotification(
        transport,
        this.log.bind(this),
        this.openFilesManager,
      );
    }
  }

  async syncEnvVars(): Promise<void> {
    if (this.context && this.server && this.port && this.authToken) {
      await writePortAndWorkspace({
        context: this.context,
        port: this.port,
        portFile: this.portFile,
        authToken: this.authToken,
        log: this.log,
      });
      this.broadcastIdeContextUpdate();
    }
  }

  async stop(): Promise<void> {
    switch (this.status) {
      case 'stopping':
        // Join the in-flight shutdown so a concurrent caller resolves only
        // once the listener, sockets and port file are actually gone.
        return this.stopPromise;
      case 'stopped':
        return;
      default: {
        this.status = 'stopping';
        const generation = this.generation;
        this.stopPromise = this.shutdown(generation).finally(() => {
          // A start() issued meanwhile owns the state now; leave it alone.
          if (this.generation === generation) {
            this.status = 'stopped';
          }
        });
        return this.stopPromise;
      }
    }
  }

  private async shutdown(generation: number): Promise<void> {
    // Detach synchronously so a stop() issued after this one completes is a
    // no-op rather than closing the same listener twice, and so a start()
    // issued meanwhile cannot have its port file removed by this shutdown.
    const server = this.server;
    this.server = undefined;
    const transports = Object.values(this.transports);
    this.transports = {};
    const portFile = this.portFile;
    this.portFile = undefined;

    // Close every MCP session first. This ends their long-lived SSE
    // responses and fires `onclose`, which clears the keep-alive interval.
    await Promise.allSettled(transports.map((transport) => transport.close()));

    try {
      if (server) {
        await new Promise<void>((resolve, reject) => {
          server.close((err?: Error) => {
            if (err) {
              this.log(`Error shutting down IDE server: ${err.message}`);
              return reject(err);
            }
            this.log(`IDE server shut down`);
            resolve();
          });
          // `close()` only stops accepting new connections and waits for
          // existing ones to drain. Drop any remaining sockets so the callback
          // above fires promptly instead of hanging on an idle keep-alive.
          server.closeAllConnections();
        });
      }
    } finally {
      // Only clear the env vars if no newer start() has written its own.
      if (this.generation === generation && this.context) {
        this.context.environmentVariableCollection.clear();
      }
      if (portFile) {
        try {
          await fs.unlink(portFile);
        } catch {
          // Ignore errors if the file doesn't exist.
        }
      }
    }
  }
}

const createMcpServer = (
  diffManager: DiffManager,
  log: (message: string) => void,
) => {
  const server = new McpServer(
    {
      name: 'imperio-pro-companion-mcp-server',
      version: '1.0.0',
    },
    { capabilities: { logging: {} } },
  );
  // The MCP SDK and this package resolve different zod copies; cast only
  // at the SDK boundary (runtime registration is unchanged).
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
  const registerTool = server.registerTool.bind(server) as unknown as (
    name: string,
    config: { description: string; inputSchema: unknown },
    handler: (args: never) => Promise<{ content: unknown[] }>,
  ) => void;
  registerTool(
    'openDiff',
    {
      description:
        '(IDE Tool) Open a diff view to create or modify a file. Returns a notification once the diff has been accepted or rejected.',
      inputSchema: OpenDiffRequestSchema.shape,
    },
    async ({ filePath, newContent }: z.infer<typeof OpenDiffRequestSchema>) => {
      log(`Received openDiff request for filePath: ${filePath}`);
      await diffManager.showDiff(filePath, newContent);
      return { content: [] };
    },
  );
  registerTool(
    'closeDiff',
    {
      description: '(IDE Tool) Close an open diff view for a specific file.',
      inputSchema: CloseDiffRequestSchema.shape,
    },
    async ({ filePath }: z.infer<typeof CloseDiffRequestSchema>) => {
      log(`Received closeDiff request for filePath: ${filePath}`);
      const content = await diffManager.closeDiff(filePath);
      const response = { content: content ?? undefined };
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(response),
          },
        ],
      };
    },
  );
  return server;
};
