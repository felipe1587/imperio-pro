/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Trava de conector na camada de ferramentas (agente principal e
 * especialistas): a confirmação do usuário no painel vale também
 * aqui, não só no fluxo de tarefas. Conector não confirmado não é
 * acessado por nenhuma ferramenta — MCP, shell ou web fetch — nem
 * pra ler. Depois da confirmação, leitura e trabalho normal seguem
 * a política existente; impacto externo em nome do usuário
 * (publicar, pagar, contratar, cadastrar, enviar, apagar) continua
 * pedindo autorização a cada vez.
 *
 * A fonte da confirmação é o mesmo checkpoint que o painel grava
 * (panel-connector-tasks.json no stateDir do workspace), relido a
 * cada chamada: confirmar libera na hora, revogar trava na hora.
 * Nenhum agente se auto-libera: sem o registro do usuário, nega.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  authorizeConnectorAction,
  CONNECTOR_CATALOG,
  resolveConnectorStates,
  type ConnectorActionKind,
  type ConnectorDefinition,
} from './connectors.js';
import type { SpecialistId } from './specialists.js';

export const CONNECTOR_CHECKPOINT_FILE = 'panel-connector-tasks.json';

const SPECIALIST_IDS: SpecialistId[] = [
  'codebase_investigator',
  'architect',
  'programmer',
  'security_reviewer',
  'test_engineer',
  'documentation_writer',
  'optimizer',
  'social_engineering_simulator',
  'supervisor',
];

/** CLIs conhecidos de conectores do catálogo (shell). */
const CONNECTOR_CLIS: Record<string, string> = {
  gh: 'github',
  glab: 'gitlab',
  aws: 'aws',
  gcloud: 'google-cloud',
  az: 'azure',
  vercel: 'vercel',
  netlify: 'netlify',
  railway: 'railway',
  flyctl: 'flyio',
  fly: 'flyio',
  heroku: 'heroku',
  supabase: 'supabase',
  wrangler: 'cloudflare',
  doctl: 'digitalocean',
  stripe: 'stripe',
  psql: 'postgresql',
  mysql: 'mysql',
  mongosh: 'mongodb',
  'redis-cli': 'redis',
  turso: 'turso',
  neonctl: 'neon',
  planetscale: 'planetscale',
  pscale: 'planetscale',
  sentry: 'sentry',
  'sentry-cli': 'sentry',
  huggingface: 'hugging-face',
  'huggingface-cli': 'hugging-face',
};

/** Hosts de API/serviço -> conector (shell e web fetch). */
const CONNECTOR_HOSTS: Record<string, string> = {
  'api.github.com': 'github',
  'github.com': 'github',
  'gitlab.com': 'gitlab',
  'api.stripe.com': 'stripe',
  'graph.facebook.com': 'facebook',
  'graph.instagram.com': 'instagram',
  'api.linkedin.com': 'linkedin',
  'linkedin.com': 'linkedin',
  'api.twitter.com': 'x-twitter',
  'api.x.com': 'x-twitter',
  'openapi.tiktok.com': 'tiktok',
  'www.googleapis.com': 'google-workspace',
  'gmail.googleapis.com': 'gmail',
  'graph.microsoft.com': 'microsoft365',
  'api.notion.com': 'notion',
  'api.canva.com': 'canva',
  'api.vercel.com': 'vercel',
  'api.netlify.com': 'netlify',
  'api.cloudflare.com': 'cloudflare',
  'api.digitalocean.com': 'digitalocean',
  'api.heroku.com': 'heroku',
  'api.render.com': 'render',
  'backboard.railway.app': 'railway',
  'api.hostinger.com': 'hostinger',
  'api.mercadopago.com': 'mercado-pago',
  'api.pagseguro.com': 'pagbank',
  'api.asaas.com': 'asaas',
  'api.paypal.com': 'paypal',
  'api.openai.com': 'openai',
  'api.anthropic.com': 'anthropic',
  'generativelanguage.googleapis.com': 'google-gemini',
  'api.groq.com': 'groq',
  'openrouter.ai': 'openrouter',
  'api.runpod.io': 'runpod',
  'console.vast.ai': 'vast-ai',
  'api.whatsapp.com': 'whatsapp',
  'graph.whatsapp.com': 'whatsapp',
  'api.telegram.org': 'telegram',
  'discord.com': 'discord',
  'slack.com': 'slack',
  'registro.br': 'registro-br',
  'api.namecheap.com': 'namecheap',
  'api.godaddy.com': 'godaddy',
  's3.amazonaws.com': 'aws-s3',
};

function catalogById(id: string): ConnectorDefinition | undefined {
  return CONNECTOR_CATALOG.find((c) => c.id === id);
}

/** Conector pelo nome do servidor MCP (id ou alias do catálogo). */
export function connectorForMcpServer(
  serverName: string,
  mcpEnvVarNames: string[] = [],
): ConnectorDefinition | undefined {
  const name = serverName.toLowerCase();
  const byName = CONNECTOR_CATALOG.find(
    (c) =>
      c.id === name || c.mcpServerNames.some((n) => n.toLowerCase() === name),
  );
  if (byName) return byName;
  // Servidor com nome livre, mas credencial de conector conhecido
  // na configuração MCP: é aquele conector.
  if (mcpEnvVarNames.length > 0) {
    return CONNECTOR_CATALOG.find((c) =>
      c.credentialEnvVars.some((v) => mcpEnvVarNames.includes(v)),
    );
  }
  return undefined;
}

export interface ConnectorAccess {
  connector: ConnectorDefinition;
  /** Como o acesso foi detectado (sem expor segredo). */
  via: 'mcp' | 'shell-cli' | 'shell-credential' | 'host';
  action: ConnectorActionKind;
  /** Impacto externo em nome do usuário: pede autorização. */
  externalImpact: boolean;
}

const EXTERNAL_VERBS: Array<[RegExp, ConnectorActionKind]> = [
  [
    /\b(publish|post|tweet|upload|deploy|release|share|broadcast)\b/i,
    'publish',
  ],
  [
    /\b(pay|charge|checkout|transfer|payout|refund|withdraw|purchase|buy)\b/i,
    'pay',
  ],
  [/\b(send|message|email|dm|notify|reply)\b/i, 'message'],
  [/\b(contract|subscribe|provision|order)\b/i, 'contract'],
  [/\b(register|signup|sign-up|create-account)\b/i, 'register'],
  [/\b(delete|remove|destroy|drop|terminate)\b/i, 'write'],
];

function inferAction(rawText: string): {
  action: ConnectorActionKind;
  externalImpact: boolean;
} {
  // Nome de ferramenta MCP vem com underscore (publish_post):
  // normaliza separadores pra o verbo casar.
  const text = rawText.replace(/[_-]+/g, ' ');
  for (const [pattern, action] of EXTERNAL_VERBS) {
    if (pattern.test(text)) return { action, externalImpact: true };
  }
  if (
    /\b(create|update|edit|write|insert|upsert|push|merge|close)\b/i.test(text)
  ) {
    return { action: 'write', externalImpact: false };
  }
  return { action: 'read', externalImpact: false };
}

function hostConnector(host: string): ConnectorDefinition | undefined {
  const h = host.toLowerCase();
  const direct = CONNECTOR_HOSTS[h];
  if (direct) return catalogById(direct);
  // Host com o id do conector como rótulo (api.stripe.com,
  // linkedin.com): casa só ids com 4+ letras pra não dar falso
  // positivo em palavra comum.
  const labels = h.split('.');
  return CONNECTOR_CATALOG.find(
    (c) => c.id.length >= 4 && labels.includes(c.id),
  );
}

function hostsInText(text: string): string[] {
  const hosts: string[] = [];
  for (const match of text.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
    hosts.push(match[1]);
  }
  return hosts;
}

/**
 * Detecta acesso a conector numa chamada de ferramenta. Só olha
 * superfícies que acessam serviço externo de verdade: ferramenta
 * MCP, comando shell e web fetch. Escrever um documento que cita
 * uma URL não é acessar o conector.
 */
export function detectConnectorAccess(input: {
  toolName: string;
  serverName?: string;
  mcpEnvVarNames?: string[];
  args?: Record<string, unknown>;
}): ConnectorAccess | null {
  const args = input.args ?? {};
  const argText = Object.values(args)
    .filter((v): v is string => typeof v === 'string')
    .join(' ');

  if (input.serverName) {
    const connector = connectorForMcpServer(
      input.serverName,
      input.mcpEnvVarNames,
    );
    if (connector) {
      const { action, externalImpact } = inferAction(
        `${input.toolName} ${argText}`,
      );
      return { connector, via: 'mcp', action, externalImpact };
    }
    return null;
  }

  const isShell = /shell|exec|bash|terminal/i.test(input.toolName);
  const isWebFetch = /web[_-]?fetch|fetch[_-]?url/i.test(input.toolName);
  if (!isShell && !isWebFetch) return null;

  const commandArg = args['command'];
  const command = typeof commandArg === 'string' ? commandArg : argText;

  if (isShell) {
    // Credencial de conector no comando: acessar a credencial já é
    // acessar o conector (nem ler antes da confirmação).
    for (const connector of CONNECTOR_CATALOG) {
      if (
        connector.credentialEnvVars.some((name) =>
          new RegExp(`\\b${name}\\b`).test(command),
        )
      ) {
        const { action, externalImpact } = inferAction(command);
        return {
          connector,
          via: 'shell-credential',
          action,
          externalImpact,
        };
      }
    }
    // CLI de conector como comando (início ou após ; && || |).
    for (const segment of command.split(/[;&|]+/)) {
      const first = segment
        .trim()
        .replace(/^(sudo|env|npx|bunx)\s+/, '')
        .split(/\s+/)[0]
        ?.split('/')
        .pop();
      const connectorId = first ? CONNECTOR_CLIS[first] : undefined;
      if (connectorId) {
        const connector = catalogById(connectorId);
        if (connector) {
          const { action, externalImpact } = inferAction(command);
          return { connector, via: 'shell-cli', action, externalImpact };
        }
      }
    }
  }

  for (const host of hostsInText(command)) {
    const connector = hostConnector(host);
    if (connector) {
      const mutating =
        /-X\s*(POST|PUT|PATCH|DELETE)|--request\s*(POST|PUT|PATCH|DELETE)/i.test(
          command,
        );
      const inferred = inferAction(command);
      return {
        connector,
        via: 'host',
        action: inferred.action,
        externalImpact: inferred.externalImpact || mutating,
      };
    }
  }
  return null;
}

/**
 * Conectores confirmados pelo usuário, do checkpoint do painel.
 * Arquivo ausente/corrompido = nenhum confirmado (fail-closed).
 * Ids fora do catálogo são descartados (checkpoint forjado não
 * libera nada).
 */
export function loadConfirmedConnectorIds(stateDir: string): string[] {
  try {
    const raw = fs.readFileSync(
      path.join(stateDir, CONNECTOR_CHECKPOINT_FILE),
      'utf8',
    );
    const parsed: unknown = JSON.parse(raw);
    const ids =
      parsed && typeof parsed === 'object' && 'confirmedConnectorIds' in parsed
        ? parsed.confirmedConnectorIds
        : undefined;
    if (!Array.isArray(ids)) return [];
    return ids.filter(
      (id): id is string => typeof id === 'string' && Boolean(catalogById(id)),
    );
  } catch {
    return [];
  }
}

export type ConnectorGateDecision = 'deny' | 'ask' | 'pass';

export interface ConnectorGateResult {
  decision: ConnectorGateDecision;
  reason: string;
  access: ConnectorAccess;
}

/**
 * Decide a trava: não confirmado nega tudo (nem ler); confirmado
 * libera leitura/trabalho normal pra quem tem permissão e pede
 * autorização no impacto externo. Especialista sem permissão no
 * conector (menor privilégio) é negado mesmo confirmado; quem
 * revisa/aprova só lê. Agente principal (sem id de especialista)
 * trabalha como quem constrói, mas impacto externo pede o usuário.
 */
export function evaluateConnectorGate(input: {
  access: ConnectorAccess;
  confirmedConnectorIds: string[];
  subagent?: string;
}): ConnectorGateResult {
  const { access } = input;
  // Confirmado pelo usuário é a autoridade aqui: a detecção
  // (credencial/MCP/local) já aconteceu no painel quando ele
  // confirmou, então o estado é resolvido como detectado.
  const state = resolveConnectorStates({
    env: process.env,
    mcpServerNames: [access.connector.id],
    confirmedConnectorIds: input.confirmedConnectorIds,
  }).find((c) => c.id === access.connector.id);
  const confirmed = input.confirmedConnectorIds.includes(access.connector.id);

  if (!confirmed || !state) {
    return {
      decision: 'deny',
      access,
      reason:
        `Conector ${access.connector.name} ainda não confirmado por você no painel: ` +
        'antes da confirmação nenhum agente acessa, nem pra ler — nem por MCP, shell ou web. ' +
        'O agente conduz o cadastro/conexão, você só preenche seus dados e confirma; ' +
        'depois disso ele trabalha sozinho.',
    };
  }

  const agentId: SpecialistId =
    SPECIALIST_IDS.find((id) => id === input.subagent) ?? 'programmer';
  // Ação inferida pode não estar na lista do adaptador (ex.: delete
  // vira write); a trava usa a autorização do catálogo quando a
  // ação existe, senão decide pelo impacto externo inferido.
  if (state.actions.includes(access.action)) {
    const auth = authorizeConnectorAction(agentId, state, access.action);
    if (!auth.allowed) {
      return { decision: 'deny', access, reason: auth.reason };
    }
    if (auth.requiresUserApproval || access.externalImpact) {
      return {
        decision: 'ask',
        access,
        reason:
          `Impacto externo no conector ${access.connector.name} ` +
          'pede sua autorização a cada vez.',
      };
    }
    return { decision: 'pass', access, reason: auth.reason };
  }
  if (!state.allowedAgents.includes(agentId)) {
    return {
      decision: 'deny',
      access,
      reason: `Agente ${agentId} sem permissão no conector ${access.connector.name} (menor privilégio).`,
    };
  }
  if (
    access.externalImpact ||
    (access.action !== 'read' &&
      (agentId === 'security_reviewer' ||
        agentId === 'supervisor' ||
        agentId === 'codebase_investigator'))
  ) {
    return {
      decision:
        access.action !== 'read' &&
        (agentId === 'security_reviewer' ||
          agentId === 'supervisor' ||
          agentId === 'codebase_investigator')
          ? 'deny'
          : 'ask',
      access,
      reason:
        access.action !== 'read' &&
        (agentId === 'security_reviewer' ||
          agentId === 'supervisor' ||
          agentId === 'codebase_investigator')
          ? 'Quem investiga/revisa/aprova só lê: não escreve nem publica/paga/envia.'
          : `Impacto externo no conector ${access.connector.name} pede sua autorização a cada vez.`,
    };
  }
  return { decision: 'pass', access, reason: 'Conector confirmado.' };
}
