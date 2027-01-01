/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Sistema de conectores do Império: catálogo único dos serviços
 * externos que os agentes podem cuidar (GitHub, redes sociais,
 * bancos/gateways, bancos de dados, mensageria...), com estado,
 * permissões por agente (menor privilégio) e trava dura de
 * aprovação do usuário para ações externas.
 *
 * Regras de segurança (não negociáveis):
 * - Credencial NUNCA vive em código nem aparece no painel: o
 *   catálogo só conhece o NOME da variável de ambiente/cofre; o
 *   estado expõe apenas "configurado: sim/não", nunca o valor.
 * - Conector sem credencial é adaptador pronto pra ligar — nunca
 *   fingimos que está conectado.
 * - Publicar, pagar e escrever em serviço externo SEMPRE pedem
 *   autorização explícita do usuário, mesmo com o conector ligado
 *   e o agente autorizado. Nenhuma política desliga essa trava.
 * - Quem revisa/aprova (segurança, supervisor) não publica nem
 *   paga: menor privilégio por papel.
 * - Integração só por API oficial/MCP configurado pelo usuário,
 *   sem contornar termos das plataformas.
 */

import type { SpecialistId } from './specialists.js';

export type ConnectorCategory =
  | 'codigo'
  | 'produtividade'
  | 'social'
  | 'video'
  | 'design'
  | 'deploy'
  | 'financeiro'
  | 'dados'
  | 'mensageria';

export type ConnectorActionKind = 'read' | 'write' | 'publish' | 'pay';

export interface ConnectorDefinition {
  id: string;
  name: string;
  category: ConnectorCategory;
  /** Como o usuário liga: token/env, OAuth, MCP ou recurso local. */
  auth: 'env' | 'oauth' | 'mcp' | 'local';
  /**
   * Nomes das variáveis de ambiente/cofre que ligam o conector.
   * Só nomes — valores nunca são lidos para exibição.
   */
  credentialEnvVars: string[];
  /** Nome do servidor MCP equivalente, se o usuário configurar um. */
  mcpServerNames: string[];
  /** Especialistas que podem usar (menor privilégio). */
  allowedAgents: SpecialistId[];
  /** Ações que o adaptador sabe fazer quando ligado. */
  actions: ConnectorActionKind[];
  /** Observação honesta sobre o estado da integração. */
  note: string;
}

export interface ConnectorState extends ConnectorDefinition {
  /** 'connected' só com credencial/MCP/local de verdade. */
  state: 'connected' | 'disconnected';
  /** Como foi detectado (sem expor segredo). */
  detectedVia: 'env' | 'mcp' | 'local' | null;
  /** Nomes das credenciais presentes (nunca valores). */
  configuredCredentials: string[];
}

const ALL_READ: SpecialistId[] = [
  'architect',
  'programmer',
  'security_reviewer',
  'test_engineer',
  'documentation_writer',
  'optimizer',
  'supervisor',
];
/** Quem produz conteúdo pode preparar publicação (com aprovação). */
const CONTENT: SpecialistId[] = [
  'documentation_writer',
  'programmer',
  'supervisor',
];
/** Financeiro/dados: só quem constrói, testa e supervisiona. */
const TECHNICAL: SpecialistId[] = [
  'architect',
  'programmer',
  'test_engineer',
  'security_reviewer',
  'supervisor',
];

function def(
  partial: Omit<ConnectorDefinition, 'mcpServerNames' | 'actions'> &
    Partial<Pick<ConnectorDefinition, 'mcpServerNames' | 'actions'>>,
): ConnectorDefinition {
  return {
    mcpServerNames: [partial.id],
    actions: ['read'],
    ...partial,
  };
}

export const CONNECTOR_CATALOG: ConnectorDefinition[] = [
  // Código e deploy
  def({
    id: 'github',
    name: 'GitHub',
    category: 'codigo',
    auth: 'env',
    credentialEnvVars: ['GITHUB_TOKEN', 'GH_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish'],
    note: 'Repos, issues e PRs via API oficial ou servidor MCP do GitHub. Publicar/merge sempre pede sua autorização.',
  }),
  def({
    id: 'vscode',
    name: 'VS Code',
    category: 'codigo',
    auth: 'local',
    credentialEnvVars: [],
    mcpServerNames: [],
    allowedAgents: ALL_READ,
    actions: ['read', 'write'],
    note: 'Companion local já existente no projeto (packages/vscode-ide-companion); sem credencial.',
  }),
  def({
    id: 'vercel',
    name: 'Vercel',
    category: 'deploy',
    auth: 'env',
    credentialEnvVars: ['VERCEL_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'publish'],
    note: 'Deploys e logs via API oficial/MCP. Publicar deploy sempre pede sua autorização.',
  }),
  // Produtividade
  def({
    id: 'microsoft365',
    name: 'Microsoft 365',
    category: 'produtividade',
    auth: 'oauth',
    credentialEnvVars: ['MICROSOFT_CLIENT_ID', 'MICROSOFT_CLIENT_SECRET'],
    mcpServerNames: ['microsoft365', 'microsoft', 'ms-graph'],
    allowedAgents: CONTENT,
    actions: ['read', 'write', 'publish'],
    note: 'Outlook, OneDrive, Teams e Office via Microsoft Graph (OAuth do usuário). Enviar/publicar pede autorização.',
  }),
  def({
    id: 'google-workspace',
    name: 'Google Workspace',
    category: 'produtividade',
    auth: 'oauth',
    credentialEnvVars: ['GOOGLE_WORKSPACE_CLIENT_ID'],
    mcpServerNames: ['google-workspace', 'google'],
    allowedAgents: CONTENT,
    actions: ['read', 'write', 'publish'],
    note: 'Gmail, Drive e Agenda via OAuth do usuário. Enviar/publicar pede autorização.',
  }),
  def({
    id: 'notion',
    name: 'Notion',
    category: 'produtividade',
    auth: 'env',
    credentialEnvVars: ['NOTION_TOKEN'],
    allowedAgents: CONTENT,
    actions: ['read', 'write'],
    note: 'Páginas e bases via API oficial/MCP.',
  }),
  def({
    id: 'canva',
    name: 'Canva',
    category: 'design',
    auth: 'oauth',
    credentialEnvVars: ['CANVA_CLIENT_ID', 'CANVA_CLIENT_SECRET'],
    allowedAgents: CONTENT,
    actions: ['read', 'write', 'publish'],
    note: 'Designs via Canva Connect APIs (OAuth). Publicar pede autorização.',
  }),
  // Social e vídeo — publicar SEMPRE com autorização, API oficial
  def({
    id: 'linkedin',
    name: 'LinkedIn',
    category: 'social',
    auth: 'oauth',
    credentialEnvVars: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
    allowedAgents: CONTENT,
    actions: ['read', 'publish'],
    note: 'Publicação via API oficial do LinkedIn, com sua autorização a cada post.',
  }),
  def({
    id: 'facebook',
    name: 'Facebook',
    category: 'social',
    auth: 'oauth',
    credentialEnvVars: ['FACEBOOK_ACCESS_TOKEN', 'META_ACCESS_TOKEN'],
    mcpServerNames: ['facebook', 'meta'],
    allowedAgents: CONTENT,
    actions: ['read', 'publish'],
    note: 'Páginas via Graph API oficial, com sua autorização a cada publicação.',
  }),
  def({
    id: 'instagram',
    name: 'Instagram',
    category: 'social',
    auth: 'oauth',
    credentialEnvVars: ['INSTAGRAM_ACCESS_TOKEN', 'META_ACCESS_TOKEN'],
    mcpServerNames: ['instagram', 'meta'],
    allowedAgents: CONTENT,
    actions: ['read', 'publish'],
    note: 'Conta profissional via Graph API oficial, com sua autorização a cada publicação.',
  }),
  def({
    id: 'kwai',
    name: 'Kwai',
    category: 'video',
    auth: 'oauth',
    credentialEnvVars: ['KWAI_CLIENT_ID', 'KWAI_CLIENT_SECRET'],
    allowedAgents: CONTENT,
    actions: ['read', 'publish'],
    note: 'Adaptador pronto pra ligar quando houver credencial/API oficial; publicar pede autorização.',
  }),
  def({
    id: 'tiktok',
    name: 'TikTok',
    category: 'video',
    auth: 'oauth',
    credentialEnvVars: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
    allowedAgents: CONTENT,
    actions: ['read', 'publish'],
    note: 'Content Posting API oficial, com sua autorização a cada vídeo.',
  }),
  def({
    id: 'youtube',
    name: 'YouTube',
    category: 'video',
    auth: 'oauth',
    credentialEnvVars: ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'],
    allowedAgents: CONTENT,
    actions: ['read', 'publish'],
    note: 'YouTube Data API oficial (OAuth), com sua autorização a cada upload.',
  }),
  // Mensageria
  def({
    id: 'whatsapp',
    name: 'WhatsApp',
    category: 'mensageria',
    auth: 'env',
    credentialEnvVars: ['WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'],
    allowedAgents: CONTENT,
    actions: ['read', 'publish'],
    note: 'WhatsApp Business Platform (API oficial da Meta). Enviar mensagem pede sua autorização.',
  }),
  def({
    id: 'telegram',
    name: 'Telegram',
    category: 'mensageria',
    auth: 'env',
    credentialEnvVars: ['TELEGRAM_BOT_TOKEN'],
    allowedAgents: CONTENT,
    actions: ['read', 'publish'],
    note: 'Bot oficial do Telegram. Enviar pede sua autorização.',
  }),
  def({
    id: 'discord',
    name: 'Discord',
    category: 'mensageria',
    auth: 'env',
    credentialEnvVars: ['DISCORD_BOT_TOKEN'],
    allowedAgents: CONTENT,
    actions: ['read', 'publish'],
    note: 'Bot oficial do Discord. Enviar pede sua autorização.',
  }),
  def({
    id: 'slack',
    name: 'Slack',
    category: 'mensageria',
    auth: 'env',
    credentialEnvVars: ['SLACK_BOT_TOKEN'],
    allowedAgents: CONTENT,
    actions: ['read', 'publish'],
    note: 'App oficial do Slack. Enviar pede sua autorização.',
  }),
  // Financeiro — pagar SEMPRE com autorização, trava dura
  def({
    id: 'stripe',
    name: 'Stripe (gateway)',
    category: 'financeiro',
    auth: 'env',
    credentialEnvVars: ['STRIPE_SECRET_KEY'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'pay'],
    note: 'Pagamentos/assinaturas via API oficial/MCP. Cobrar, reembolsar ou transferir sempre pede sua autorização.',
  }),
  def({
    id: 'open-finance',
    name: 'Bancos (Open Finance)',
    category: 'financeiro',
    auth: 'oauth',
    credentialEnvVars: ['OPEN_FINANCE_CLIENT_ID', 'OPEN_FINANCE_CLIENT_SECRET'],
    mcpServerNames: ['open-finance', 'bancos'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'pay'],
    note: 'Adaptador genérico pros bancos via Open Finance regulado (consentimento seu no banco). Qualquer pagamento pede sua autorização; sem credencial, fica desligado.',
  }),
  // Bancos de dados
  def({
    id: 'postgresql',
    name: 'PostgreSQL',
    category: 'dados',
    auth: 'env',
    credentialEnvVars: ['DATABASE_URL', 'POSTGRES_URL'],
    mcpServerNames: ['postgresql', 'postgres'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write'],
    note: 'Consulta e escrita via MCP/URL do cofre. Escrita destrutiva passa pelas aprovações existentes.',
  }),
  def({
    id: 'mysql',
    name: 'MySQL',
    category: 'dados',
    auth: 'env',
    credentialEnvVars: ['MYSQL_URL'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write'],
    note: 'Via MCP/URL do cofre.',
  }),
  def({
    id: 'mongodb',
    name: 'MongoDB',
    category: 'dados',
    auth: 'env',
    credentialEnvVars: ['MONGODB_URI', 'MONGO_URI'],
    mcpServerNames: ['mongodb', 'mongo'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write'],
    note: 'Via MCP oficial/URI do cofre.',
  }),
  def({
    id: 'redis',
    name: 'Redis',
    category: 'dados',
    auth: 'env',
    credentialEnvVars: ['REDIS_URL'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write'],
    note: 'Via MCP/URL do cofre.',
  }),
  def({
    id: 'supabase',
    name: 'Supabase',
    category: 'dados',
    auth: 'env',
    credentialEnvVars: ['SUPABASE_ACCESS_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish'],
    note: 'Via MCP oficial. Publicar/migrar pede sua autorização.',
  }),
  def({
    id: 'sqlite',
    name: 'SQLite',
    category: 'dados',
    auth: 'local',
    credentialEnvVars: [],
    mcpServerNames: ['sqlite'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write'],
    note: 'Banco local em arquivo; sem credencial.',
  }),
];

export interface ConnectorDetection {
  /** Ambiente (só presença é consultada, valores nunca expostos). */
  env?: Record<string, string | undefined>;
  /** Nomes de servidores MCP configurados pelo usuário. */
  mcpServerNames?: string[];
  /** Recursos locais disponíveis (ex.: vscode, sqlite). */
  localAvailable?: string[];
}

/**
 * Resolve o estado de cada conector sem expor segredo algum:
 * conectado só com credencial presente, MCP configurado ou
 * recurso local disponível. Caso contrário, adaptador desligado.
 */
export function resolveConnectorStates(
  detection: ConnectorDetection = {},
): ConnectorState[] {
  const env = detection.env ?? {};
  const mcp = new Set(
    (detection.mcpServerNames ?? []).map((n) => n.toLowerCase()),
  );
  const local = new Set(detection.localAvailable ?? ['vscode', 'sqlite']);
  return CONNECTOR_CATALOG.map((connector) => {
    const configuredCredentials = connector.credentialEnvVars.filter(
      (name) => typeof env[name] === 'string' && env[name]!.length > 0,
    );
    let detectedVia: ConnectorState['detectedVia'] = null;
    if (connector.auth === 'local' && local.has(connector.id)) {
      detectedVia = 'local';
    } else if (
      connector.mcpServerNames.some((name) => mcp.has(name.toLowerCase()))
    ) {
      detectedVia = 'mcp';
    } else if (configuredCredentials.length > 0) {
      detectedVia = 'env';
    }
    return {
      ...connector,
      state: detectedVia ? 'connected' : 'disconnected',
      detectedVia,
      configuredCredentials,
    };
  });
}

export interface ConnectorAuthorization {
  allowed: boolean;
  /** Trava dura: publicar/pagar/escrever fora sempre pede o usuário. */
  requiresUserApproval: boolean;
  reason: string;
}

/**
 * Decide se um agente pode usar um conector. Publicar, pagar e
 * escrever em serviço externo SEMPRE exigem autorização explícita
 * do usuário — nenhuma política desliga isso. Quem revisa/aprova
 * (segurança/supervisor) nunca publica nem paga.
 */
export function authorizeConnectorAction(
  agentId: SpecialistId,
  connector: ConnectorState,
  action: ConnectorActionKind,
): ConnectorAuthorization {
  const external = action !== 'read' && connector.auth !== 'local';
  const requiresUserApproval = external;
  if (connector.state !== 'connected') {
    return {
      allowed: false,
      requiresUserApproval,
      reason: `Conector ${connector.name} desligado: ligue a credencial no cofre/env ou configure o MCP equivalente.`,
    };
  }
  if (!connector.actions.includes(action)) {
    return {
      allowed: false,
      requiresUserApproval,
      reason: `Conector ${connector.name} não oferece a ação ${action}.`,
    };
  }
  if (!connector.allowedAgents.includes(agentId)) {
    return {
      allowed: false,
      requiresUserApproval,
      reason: `Agente ${agentId} sem permissão no conector ${connector.name} (menor privilégio).`,
    };
  }
  if (
    (action === 'publish' || action === 'pay') &&
    (agentId === 'security_reviewer' || agentId === 'supervisor')
  ) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason: 'Quem revisa/aprova não publica nem paga.',
    };
  }
  return {
    allowed: true,
    requiresUserApproval,
    reason: requiresUserApproval
      ? 'Permitido somente com autorização explícita do usuário.'
      : 'Permitido.',
  };
}
