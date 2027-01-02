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
 * - Depois da confirmação, leitura e trabalho normal (write) no
 *   conector ficam liberados pros agentes permitidos, sem pedir
 *   de novo a cada ação — o agente aplica sozinho quando precisa.
 *   Só impacto externo em nome do usuário (publicar, pagar,
 *   contratar, cadastrar, enviar mensagem) continua pedindo
 *   autorização explícita a cada vez. Nenhuma política desliga
 *   essa trava.
 * - Credencial/MCP presente NÃO libera acesso: o agente conduz o
 *   cadastro/conexão inteiro, o usuário só preenche os dados dele
 *   e confirma no painel; só depois dessa confirmação o conector
 *   fica liberado pros agentes trabalharem. Antes disso, nenhum
 *   agente acessa — nem pra ler.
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
  | 'nuvem'
  | 'hospedagem'
  | 'servidores'
  | 'dominios'
  | 'site'
  | 'email'
  | 'financeiro'
  | 'dados'
  | 'mensageria'
  | 'armazenamento'
  | 'analytics'
  | 'observabilidade'
  | 'crm-marketing'
  | 'ia'
  | 'gpu';

/**
 * Ações de conector. Além de ler/escrever/publicar/pagar, o agente
 * pode PREPARAR cadastro, contratação/orçamento e mensagem — mas
 * executar qualquer uma delas em nome do usuário sempre pede
 * autorização explícita dele no painel (trava dura).
 */
export type ConnectorActionKind =
  | 'read'
  | 'write'
  | 'publish'
  | 'pay'
  | 'register'
  | 'contract'
  | 'message';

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
  /**
   * Usuário confirmou a conexão no painel. Sem isso, mesmo com
   * credencial/MCP presente, nenhum agente acessa o conector.
   */
  confirmedByUser: boolean;
  /** Liberado pros agentes: detectado E confirmado pelo usuário. */
  accessReleased: boolean;
}

const ALL_READ: SpecialistId[] = [
  'codebase_investigator',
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
  'codebase_investigator',
  'documentation_writer',
  'programmer',
  'supervisor',
];
/** Financeiro/dados: só quem constrói, testa e supervisiona. */
/** Simulação social defensiva: só e-mail/mensageria, envio sempre
 * com autorização do usuário no painel (trava dura de message/publish). */
const SIMULATION: SpecialistId[] = [...CONTENT, 'social_engineering_simulator'];
const TECHNICAL: SpecialistId[] = [
  'codebase_investigator',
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

/**
 * Atalho para adaptadores do catálogo expandido: mesma definição,
 * estado honesto e travas — só evita repetir a nota padrão.
 * Sem credencial/MCP, continua desligado, nunca fingindo conexão.
 */
function ext(
  id: string,
  name: string,
  category: ConnectorCategory,
  credentialEnvVars: string[],
  allowedAgents: SpecialistId[],
  actions: ConnectorActionKind[],
  auth: ConnectorDefinition['auth'] = 'env',
): ConnectorDefinition {
  return def({
    id,
    name,
    category,
    auth,
    credentialEnvVars,
    allowedAgents,
    actions,
    note: 'Adaptador pronto pra ligar via API oficial/MCP: o agente conduz o cadastro/conexão, você só preenche seus dados e confirma no painel — antes da confirmação nenhum agente acessa. Publicar, pagar, cadastrar, contratar ou enviar em nome do usuário sempre pede autorização explícita.',
  });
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
    actions: ['read', 'write', 'publish', 'register'],
    note: 'Confirmado por você, o agente lê/analisa seu perfil sozinho, monta plano de melhoria e rascunhos, e mostra os caminhos no painel; publicar/alterar publicamente só com sua autorização, via API oficial.',
  }),
  def({
    id: 'facebook',
    name: 'Facebook',
    category: 'social',
    auth: 'oauth',
    credentialEnvVars: ['FACEBOOK_ACCESS_TOKEN', 'META_ACCESS_TOKEN'],
    mcpServerNames: ['facebook', 'meta'],
    allowedAgents: CONTENT,
    actions: ['read', 'write', 'publish', 'register'],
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
    actions: ['read', 'write', 'publish', 'register'],
    note: 'Conta profissional via Graph API oficial, com sua autorização a cada publicação.',
  }),
  def({
    id: 'kwai',
    name: 'Kwai',
    category: 'video',
    auth: 'oauth',
    credentialEnvVars: ['KWAI_CLIENT_ID', 'KWAI_CLIENT_SECRET'],
    allowedAgents: CONTENT,
    actions: ['read', 'write', 'publish', 'register'],
    note: 'Adaptador pronto pra ligar quando houver credencial/API oficial; publicar pede autorização.',
  }),
  def({
    id: 'tiktok',
    name: 'TikTok',
    category: 'video',
    auth: 'oauth',
    credentialEnvVars: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
    allowedAgents: CONTENT,
    actions: ['read', 'write', 'publish', 'register'],
    note: 'Content Posting API oficial, com sua autorização a cada vídeo.',
  }),
  def({
    id: 'youtube',
    name: 'YouTube',
    category: 'video',
    auth: 'oauth',
    credentialEnvVars: ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'],
    allowedAgents: CONTENT,
    actions: ['read', 'write', 'publish', 'register'],
    note: 'YouTube Data API oficial (OAuth), com sua autorização a cada upload.',
  }),
  // Mensageria
  def({
    id: 'whatsapp',
    name: 'WhatsApp',
    category: 'mensageria',
    auth: 'env',
    credentialEnvVars: ['WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'],
    allowedAgents: SIMULATION,
    actions: ['read', 'publish'],
    note: 'WhatsApp Business Platform (API oficial da Meta). Enviar mensagem pede sua autorização.',
  }),
  def({
    id: 'telegram',
    name: 'Telegram',
    category: 'mensageria',
    auth: 'env',
    credentialEnvVars: ['TELEGRAM_BOT_TOKEN'],
    allowedAgents: SIMULATION,
    actions: ['read', 'publish'],
    note: 'Bot oficial do Telegram. Enviar pede sua autorização.',
  }),
  def({
    id: 'discord',
    name: 'Discord',
    category: 'mensageria',
    auth: 'env',
    credentialEnvVars: ['DISCORD_BOT_TOKEN'],
    allowedAgents: SIMULATION,
    actions: ['read', 'publish'],
    note: 'Bot oficial do Discord. Enviar pede sua autorização.',
  }),
  def({
    id: 'slack',
    name: 'Slack',
    category: 'mensageria',
    auth: 'env',
    credentialEnvVars: ['SLACK_BOT_TOKEN'],
    allowedAgents: SIMULATION,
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
  // Nuvem e hospedagem — contratar/cadastrar sempre com autorização
  def({
    id: 'aws-s3',
    name: 'AWS S3',
    category: 'nuvem',
    auth: 'env',
    credentialEnvVars: ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'],
    mcpServerNames: ['aws-s3', 's3', 'aws'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'contract'],
    note: 'Buckets/objetos via API oficial da AWS ou MCP. Criar bucket/contratar pede sua autorização.',
  }),
  def({
    id: 'aws',
    name: 'AWS (EC2, Lambda, RDS…)',
    category: 'nuvem',
    auth: 'env',
    credentialEnvVars: ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'],
    mcpServerNames: ['aws'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish', 'contract', 'register'],
    note: 'Serviços AWS via API oficial/MCP. Provisionar/contratar sempre pede sua autorização e orçamento antes.',
  }),
  def({
    id: 'google-cloud',
    name: 'Google Cloud',
    category: 'nuvem',
    auth: 'oauth',
    credentialEnvVars: [
      'GOOGLE_CLOUD_PROJECT',
      'GOOGLE_APPLICATION_CREDENTIALS',
    ],
    mcpServerNames: ['google-cloud', 'gcp'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish', 'contract', 'register'],
    note: 'GCP via API oficial/MCP. Provisionar/contratar sempre pede sua autorização.',
  }),
  def({
    id: 'azure',
    name: 'Microsoft Azure',
    category: 'nuvem',
    auth: 'oauth',
    credentialEnvVars: [
      'AZURE_CLIENT_ID',
      'AZURE_CLIENT_SECRET',
      'AZURE_TENANT_ID',
    ],
    mcpServerNames: ['azure'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish', 'contract', 'register'],
    note: 'Azure via API oficial/MCP. Provisionar/contratar sempre pede sua autorização.',
  }),
  def({
    id: 'cloudflare',
    name: 'Cloudflare',
    category: 'hospedagem',
    auth: 'env',
    credentialEnvVars: ['CLOUDFLARE_API_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish', 'contract', 'register'],
    note: 'DNS, CDN, Workers e Pages via API oficial/MCP. Publicar/contratar pede sua autorização.',
  }),
  def({
    id: 'hostinger',
    name: 'Hostinger',
    category: 'hospedagem',
    auth: 'env',
    credentialEnvVars: ['HOSTINGER_API_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish', 'contract', 'register'],
    note: 'Hospedagem e domínios via API oficial quando disponível/MCP. Contratar/cadastrar sempre pede sua autorização com orçamento antes.',
  }),
  def({
    id: 'netlify',
    name: 'Netlify',
    category: 'hospedagem',
    auth: 'env',
    credentialEnvVars: ['NETLIFY_AUTH_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'publish', 'contract'],
    note: 'Deploys via API oficial/MCP. Publicar pede sua autorização.',
  }),
  def({
    id: 'railway',
    name: 'Railway',
    category: 'hospedagem',
    auth: 'env',
    credentialEnvVars: ['RAILWAY_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'publish', 'contract'],
    note: 'Apps/bancos via API oficial/MCP. Publicar/contratar pede sua autorização.',
  }),
  def({
    id: 'render',
    name: 'Render',
    category: 'hospedagem',
    auth: 'env',
    credentialEnvVars: ['RENDER_API_KEY'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'publish', 'contract'],
    note: 'Serviços via API oficial/MCP. Publicar/contratar pede sua autorização.',
  }),
  def({
    id: 'digitalocean',
    name: 'DigitalOcean',
    category: 'hospedagem',
    auth: 'env',
    credentialEnvVars: ['DIGITALOCEAN_TOKEN'],
    mcpServerNames: ['digitalocean', 'do'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish', 'contract', 'register'],
    note: 'Droplets/Apps via API oficial/MCP. Provisionar/contratar pede sua autorização.',
  }),
  def({
    id: 'firebase',
    name: 'Firebase',
    category: 'nuvem',
    auth: 'oauth',
    credentialEnvVars: ['FIREBASE_PROJECT_ID'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish', 'contract'],
    note: 'Hosting/Firestore/Auth via API oficial/MCP. Publicar pede sua autorização.',
  }),
  // Domínios — registrar/renovar sempre com autorização e orçamento
  def({
    id: 'registro-br',
    name: 'Registro.br (.br)',
    category: 'dominios',
    auth: 'oauth',
    credentialEnvVars: ['REGISTRO_BR_TOKEN'],
    mcpServerNames: ['registro-br', 'registrobr'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'contract', 'register'],
    note: 'Domínios .br: agente pesquisa disponibilidade e preço e prepara o cadastro; registrar/renovar só com sua autorização (conta e documento são seus, captcha/termos sem contorno).',
  }),
  def({
    id: 'cloudflare-registrar',
    name: 'Cloudflare Registrar (.com…)',
    category: 'dominios',
    auth: 'env',
    credentialEnvVars: ['CLOUDFLARE_API_TOKEN'],
    mcpServerNames: ['cloudflare-registrar'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'contract', 'register'],
    note: 'Registro .com e outros via Cloudflare. Registrar/transferir pede sua autorização com orçamento antes.',
  }),
  def({
    id: 'namecheap',
    name: 'Namecheap (.com…)',
    category: 'dominios',
    auth: 'env',
    credentialEnvVars: ['NAMECHEAP_API_KEY', 'NAMECHEAP_API_USER'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'contract', 'register'],
    note: 'Domínios via API oficial. Registrar/renovar pede sua autorização.',
  }),
  def({
    id: 'godaddy',
    name: 'GoDaddy (.com…)',
    category: 'dominios',
    auth: 'env',
    credentialEnvVars: ['GODADDY_API_KEY', 'GODADDY_API_SECRET'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'contract', 'register'],
    note: 'Domínios/hospedagem via API oficial. Registrar/contratar pede sua autorização.',
  }),
  // Site e e-mail
  def({
    id: 'wordpress',
    name: 'WordPress',
    category: 'site',
    auth: 'env',
    credentialEnvVars: ['WORDPRESS_URL', 'WORDPRESS_APP_PASSWORD'],
    mcpServerNames: ['wordpress', 'wp'],
    allowedAgents: CONTENT,
    actions: ['read', 'write', 'publish', 'register'],
    note: 'Site/posts via REST API oficial (senha de aplicativo no cofre). Publicar pede sua autorização.',
  }),
  def({
    id: 'gmail',
    name: 'Gmail',
    category: 'email',
    auth: 'oauth',
    credentialEnvVars: ['GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET'],
    mcpServerNames: ['gmail'],
    allowedAgents: SIMULATION,
    actions: ['read', 'write', 'message'],
    note: 'Agente lê, prepara rascunho/orçamento e só envia e-mail em seu nome com sua autorização no painel.',
  }),
  def({
    id: 'outlook',
    name: 'Outlook (e-mail)',
    category: 'email',
    auth: 'oauth',
    credentialEnvVars: ['MICROSOFT_CLIENT_ID', 'MICROSOFT_CLIENT_SECRET'],
    mcpServerNames: ['outlook', 'ms-graph'],
    allowedAgents: SIMULATION,
    actions: ['read', 'write', 'message'],
    note: 'E-mail via Microsoft Graph (OAuth). Enviar em seu nome pede sua autorização.',
  }),

  // ===== Catálogo expandido: cobertura completa, sem duplicar =====
  // Código, CI/CD e pacotes
  ext('gitlab', 'GitLab', 'codigo', ['GITLAB_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'publish',
  ]),
  ext('bitbucket', 'Bitbucket', 'codigo', ['BITBUCKET_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'publish',
  ]),
  ext(
    'azure-devops',
    'Azure DevOps',
    'codigo',
    ['AZURE_DEVOPS_TOKEN'],
    TECHNICAL,
    ['read', 'write', 'publish'],
  ),
  ext('circleci', 'CircleCI', 'codigo', ['CIRCLECI_TOKEN'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('docker-hub', 'Docker Hub', 'codigo', ['DOCKERHUB_TOKEN'], TECHNICAL, [
    'read',
    'publish',
  ]),
  ext('npm-registry', 'npm Registry', 'codigo', ['NPM_TOKEN'], TECHNICAL, [
    'read',
    'publish',
  ]),
  ext('pypi', 'PyPI', 'codigo', ['PYPI_TOKEN'], TECHNICAL, ['read', 'publish']),
  // Nuvem, hospedagem e deploy (além dos já existentes)
  ext('oracle-cloud', 'Oracle Cloud', 'nuvem', ['OCI_CONFIG_FILE'], TECHNICAL, [
    'read',
    'write',
    'publish',
    'contract',
    'register',
  ]),
  ext(
    'alibaba-cloud',
    'Alibaba Cloud',
    'nuvem',
    ['ALIBABA_CLOUD_ACCESS_KEY_ID'],
    TECHNICAL,
    ['read', 'write', 'publish', 'contract', 'register'],
  ),
  ext('ibm-cloud', 'IBM Cloud', 'nuvem', ['IBM_CLOUD_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'publish',
    'contract',
    'register',
  ]),
  ext('heroku', 'Heroku', 'hospedagem', ['HEROKU_API_KEY'], TECHNICAL, [
    'read',
    'publish',
    'contract',
  ]),
  ext('flyio', 'Fly.io', 'hospedagem', ['FLY_API_TOKEN'], TECHNICAL, [
    'read',
    'publish',
    'contract',
  ]),
  ext(
    'deno-deploy',
    'Deno Deploy',
    'hospedagem',
    ['DENO_DEPLOY_TOKEN'],
    TECHNICAL,
    ['read', 'publish'],
  ),
  ext('hetzner', 'Hetzner', 'hospedagem', ['HETZNER_API_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'publish',
    'contract',
    'register',
  ]),
  ext('vultr', 'Vultr', 'hospedagem', ['VULTR_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'publish',
    'contract',
    'register',
  ]),
  ext('linode', 'Linode (Akamai)', 'hospedagem', ['LINODE_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'publish',
    'contract',
    'register',
  ]),
  ext(
    'ovhcloud',
    'OVHcloud',
    'hospedagem',
    ['OVH_APPLICATION_KEY'],
    TECHNICAL,
    ['read', 'write', 'publish', 'contract', 'register'],
  ),
  ext('locaweb', 'Locaweb', 'hospedagem', ['LOCAWEB_API_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'publish',
    'contract',
    'register',
  ]),
  ext('kinghost', 'KingHost', 'hospedagem', ['KINGHOST_API_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'publish',
    'contract',
    'register',
  ]),
  ext('uol-host', 'UOL Host', 'hospedagem', ['UOL_HOST_API_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'publish',
    'contract',
    'register',
  ]),
  ext(
    'hostgator',
    'HostGator',
    'hospedagem',
    ['HOSTGATOR_API_TOKEN'],
    TECHNICAL,
    ['read', 'write', 'publish', 'contract', 'register'],
  ),
  ext(
    'serverspace',
    'Serverspace',
    'hospedagem',
    ['SERVERSPACE_API_KEY'],
    TECHNICAL,
    ['read', 'write', 'publish', 'contract', 'register'],
  ),
  ext(
    'cloudways',
    'Cloudways (hospedagem gerenciada)',
    'hospedagem',
    ['CLOUDWAYS_API_KEY', 'CLOUDWAYS_EMAIL'],
    TECHNICAL,
    ['read', 'write', 'publish', 'contract', 'register'],
  ),
  // Servidores dedicados, colocation, data center e hardware:
  // agente pesquisa, pede orçamento e prepara cadastro/contrato;
  // contratar, comprar e cadastrar sempre com autorização do usuário.
  def({
    id: 'dell',
    name: 'Dell (servidores PowerEdge)',
    category: 'servidores',
    auth: 'env',
    credentialEnvVars: ['DELL_API_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'contract', 'register', 'message'],
    note: 'Hardware/servidores Dell: agente pesquisa modelos, pede orçamento e prepara a compra; comprar/cadastrar só com sua autorização. Sem credencial, adaptador desligado.',
  }),
  def({
    id: 'battlehost',
    name: 'BattleHost (VPS Brasil)',
    category: 'servidores',
    auth: 'env',
    credentialEnvVars: ['BATTLEHOST_API_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish', 'contract', 'register'],
    note: 'VPS/dedicado no Brasil (anti-DDoS): agente prepara plano e orçamento; contratar/cadastrar só com sua autorização.',
  }),
  def({
    id: 'eveo',
    name: 'EVEO (dedicado Brasil)',
    category: 'servidores',
    auth: 'env',
    credentialEnvVars: ['EVEO_API_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'contract', 'register', 'message'],
    note: 'Servidor dedicado em data centers no Brasil: agente pede orçamento e prepara o contrato; contratar só com sua autorização.',
  }),
  def({
    id: 'hostdime-brasil',
    name: 'HostDime Brasil (dedicado)',
    category: 'servidores',
    auth: 'env',
    credentialEnvVars: ['HOSTDIME_API_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'publish', 'contract', 'register'],
    note: 'Dedicado/data center próprio no Brasil: agente prepara orçamento e cadastro; contratar só com sua autorização.',
  }),
  def({
    id: 'ascenty',
    name: 'Ascenty (colocation)',
    category: 'servidores',
    auth: 'env',
    credentialEnvVars: ['ASCENTY_API_TOKEN'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'contract', 'register', 'message'],
    note: 'Colocation em data center neutro: agente pede orçamento e prepara o contrato; contratar só com sua autorização.',
  }),
  def({
    id: 'equinix',
    name: 'Equinix (data center/interconexão)',
    category: 'servidores',
    auth: 'oauth',
    credentialEnvVars: ['EQUINIX_CLIENT_ID', 'EQUINIX_CLIENT_SECRET'],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write', 'contract', 'register', 'message'],
    note: 'Data center e interconexão (SP/RJ e global) via API oficial: agente prepara orçamento/contrato; contratar só com sua autorização.',
  }),
  // Domínios (além de Registro.br/Cloudflare/Namecheap/GoDaddy)
  ext(
    'porkbun',
    'Porkbun (.com…)',
    'dominios',
    ['PORKBUN_API_KEY'],
    TECHNICAL,
    ['read', 'contract', 'register'],
  ),
  ext(
    'dynadot',
    'Dynadot (.com…)',
    'dominios',
    ['DYNADOT_API_KEY'],
    TECHNICAL,
    ['read', 'contract', 'register'],
  ),
  ext('hover', 'Hover (domínios)', 'dominios', ['HOVER_API_TOKEN'], TECHNICAL, [
    'read',
    'contract',
    'register',
  ]),
  // Armazenamento
  ext(
    'google-drive',
    'Google Drive',
    'armazenamento',
    ['GOOGLE_DRIVE_CLIENT_ID'],
    CONTENT,
    ['read', 'write', 'publish'],
    'oauth',
  ),
  ext(
    'onedrive',
    'OneDrive',
    'armazenamento',
    ['ONEDRIVE_CLIENT_ID'],
    CONTENT,
    ['read', 'write', 'publish'],
    'oauth',
  ),
  ext(
    'dropbox',
    'Dropbox',
    'armazenamento',
    ['DROPBOX_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'write', 'publish'],
    'oauth',
  ),
  ext(
    'box',
    'Box',
    'armazenamento',
    ['BOX_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'write', 'publish'],
    'oauth',
  ),
  ext(
    'cloudflare-r2',
    'Cloudflare R2',
    'armazenamento',
    ['CLOUDFLARE_R2_ACCESS_KEY_ID'],
    TECHNICAL,
    ['read', 'write', 'contract'],
  ),
  ext(
    'backblaze-b2',
    'Backblaze B2',
    'armazenamento',
    ['BACKBLAZE_B2_KEY_ID'],
    TECHNICAL,
    ['read', 'write', 'contract'],
  ),
  ext(
    'wasabi',
    'Wasabi',
    'armazenamento',
    ['WASABI_ACCESS_KEY_ID'],
    TECHNICAL,
    ['read', 'write', 'contract'],
  ),
  ext(
    'minio',
    'MinIO (S3 local/próprio)',
    'armazenamento',
    ['MINIO_ENDPOINT'],
    TECHNICAL,
    ['read', 'write'],
  ),
  // Produtividade e gestão
  ext('jira', 'Jira', 'produtividade', ['JIRA_API_TOKEN'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('linear', 'Linear', 'produtividade', ['LINEAR_API_KEY'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('trello', 'Trello', 'produtividade', ['TRELLO_API_KEY'], CONTENT, [
    'read',
    'write',
  ]),
  ext('asana', 'Asana', 'produtividade', ['ASANA_ACCESS_TOKEN'], CONTENT, [
    'read',
    'write',
  ]),
  ext('monday', 'Monday.com', 'produtividade', ['MONDAY_API_TOKEN'], CONTENT, [
    'read',
    'write',
  ]),
  ext('clickup', 'ClickUp', 'produtividade', ['CLICKUP_API_TOKEN'], CONTENT, [
    'read',
    'write',
  ]),
  ext('airtable', 'Airtable', 'produtividade', ['AIRTABLE_API_KEY'], CONTENT, [
    'read',
    'write',
  ]),
  ext(
    'zoom',
    'Zoom',
    'produtividade',
    ['ZOOM_CLIENT_ID'],
    CONTENT,
    ['read', 'write', 'message'],
    'oauth',
  ),
  // Social e vídeo (além dos já existentes)
  ext(
    'x-twitter',
    'X (Twitter)',
    'social',
    ['X_API_KEY', 'TWITTER_API_KEY'],
    CONTENT,
    ['read', 'publish'],
    'oauth',
  ),
  ext(
    'threads',
    'Threads',
    'social',
    ['THREADS_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'publish'],
    'oauth',
  ),
  ext(
    'pinterest',
    'Pinterest',
    'social',
    ['PINTEREST_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'publish'],
    'oauth',
  ),
  ext(
    'reddit',
    'Reddit',
    'social',
    ['REDDIT_CLIENT_ID'],
    CONTENT,
    ['read', 'publish'],
    'oauth',
  ),
  ext('bluesky', 'Bluesky', 'social', ['BLUESKY_APP_PASSWORD'], CONTENT, [
    'read',
    'publish',
  ]),
  ext(
    'mastodon',
    'Mastodon',
    'social',
    ['MASTODON_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'publish'],
    'oauth',
  ),
  ext(
    'vimeo',
    'Vimeo',
    'video',
    ['VIMEO_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'publish'],
    'oauth',
  ),
  ext(
    'twitch',
    'Twitch',
    'video',
    ['TWITCH_CLIENT_ID'],
    CONTENT,
    ['read', 'publish'],
    'oauth',
  ),
  ext(
    'dailymotion',
    'Dailymotion',
    'video',
    ['DAILYMOTION_API_KEY'],
    CONTENT,
    ['read', 'publish'],
    'oauth',
  ),
  // Design e site/loja
  ext('figma', 'Figma', 'design', ['FIGMA_ACCESS_TOKEN'], CONTENT, [
    'read',
    'write',
  ]),
  ext(
    'adobe-creative-cloud',
    'Adobe Creative Cloud',
    'design',
    ['ADOBE_CLIENT_ID'],
    CONTENT,
    ['read', 'write', 'publish'],
    'oauth',
  ),
  ext(
    'miro',
    'Miro',
    'design',
    ['MIRO_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'write'],
    'oauth',
  ),
  ext('framer', 'Framer', 'site', ['FRAMER_API_TOKEN'], CONTENT, [
    'read',
    'write',
    'publish',
  ]),
  ext('webflow', 'Webflow', 'site', ['WEBFLOW_API_TOKEN'], CONTENT, [
    'read',
    'write',
    'publish',
  ]),
  ext('shopify', 'Shopify', 'site', ['SHOPIFY_ACCESS_TOKEN'], CONTENT, [
    'read',
    'write',
    'publish',
    'contract',
  ]),
  ext(
    'woocommerce',
    'WooCommerce',
    'site',
    ['WOOCOMMERCE_CONSUMER_KEY'],
    CONTENT,
    ['read', 'write', 'publish'],
  ),
  ext('wix', 'Wix', 'site', ['WIX_API_KEY'], CONTENT, [
    'read',
    'write',
    'publish',
    'contract',
    'register',
  ]),
  ext('squarespace', 'Squarespace', 'site', ['SQUARESPACE_API_KEY'], CONTENT, [
    'read',
    'write',
    'publish',
    'contract',
    'register',
  ]),
  ext('ghost', 'Ghost (blog)', 'site', ['GHOST_ADMIN_API_KEY'], CONTENT, [
    'read',
    'write',
    'publish',
  ]),
  // E-mail e mensageria (além de Gmail/Outlook/WhatsApp/etc.)
  ext('sendgrid', 'SendGrid', 'email', ['SENDGRID_API_KEY'], SIMULATION, [
    'read',
    'write',
    'message',
  ]),
  ext('mailgun', 'Mailgun', 'email', ['MAILGUN_API_KEY'], SIMULATION, [
    'read',
    'write',
    'message',
  ]),
  ext('resend', 'Resend', 'email', ['RESEND_API_KEY'], SIMULATION, [
    'read',
    'write',
    'message',
  ]),
  ext(
    'amazon-ses',
    'Amazon SES',
    'email',
    ['AWS_SES_ACCESS_KEY_ID'],
    SIMULATION,
    ['read', 'write', 'message'],
  ),
  ext('brevo', 'Brevo', 'email', ['BREVO_API_KEY'], SIMULATION, [
    'read',
    'write',
    'message',
  ]),
  ext(
    'microsoft-teams',
    'Microsoft Teams',
    'mensageria',
    ['TEAMS_CLIENT_ID'],
    SIMULATION,
    ['read', 'write', 'message'],
    'oauth',
  ),
  ext(
    'google-chat',
    'Google Chat',
    'mensageria',
    ['GOOGLE_CHAT_CLIENT_ID'],
    SIMULATION,
    ['read', 'write', 'message'],
    'oauth',
  ),
  // Financeiro e pagamentos (BR e global; pagar sempre com autorização)
  ext('paypal', 'PayPal', 'financeiro', ['PAYPAL_CLIENT_ID'], TECHNICAL, [
    'read',
    'write',
    'pay',
  ]),
  ext(
    'mercado-pago',
    'Mercado Pago',
    'financeiro',
    ['MERCADO_PAGO_ACCESS_TOKEN'],
    TECHNICAL,
    ['read', 'write', 'pay'],
  ),
  ext(
    'pagbank',
    'PagBank (PagSeguro)',
    'financeiro',
    ['PAGBANK_TOKEN'],
    TECHNICAL,
    ['read', 'write', 'pay'],
  ),
  ext(
    'pix-bcb',
    'Pix (Banco Central)',
    'financeiro',
    ['PIX_CLIENT_ID'],
    TECHNICAL,
    ['read', 'pay'],
    'oauth',
  ),
  ext('picpay', 'PicPay', 'financeiro', ['PICPAY_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'pay',
  ]),
  ext('asaas', 'Asaas', 'financeiro', ['ASAAS_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'pay',
  ]),
  ext('iugu', 'Iugu', 'financeiro', ['IUGU_API_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'pay',
  ]),
  ext('pagarme', 'Pagar.me', 'financeiro', ['PAGARME_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'pay',
  ]),
  ext(
    'efi-bank',
    'Efí Bank (Gerencianet)',
    'financeiro',
    ['EFI_CLIENT_ID'],
    TECHNICAL,
    ['read', 'write', 'pay'],
  ),
  ext('stone', 'Stone', 'financeiro', ['STONE_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'pay',
  ]),
  ext('cielo', 'Cielo', 'financeiro', ['CIELO_MERCHANT_KEY'], TECHNICAL, [
    'read',
    'write',
    'pay',
  ]),
  ext('wise', 'Wise', 'financeiro', ['WISE_API_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'pay',
  ]),
  // Bancos de dados (além dos já existentes)
  ext('mariadb', 'MariaDB', 'dados', ['MARIADB_URL'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('sqlserver', 'SQL Server', 'dados', ['SQLSERVER_URL'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('oracle-db', 'Oracle Database', 'dados', ['ORACLE_DB_URL'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext(
    'dynamodb',
    'Amazon DynamoDB',
    'dados',
    ['AWS_DYNAMODB_ACCESS_KEY_ID'],
    TECHNICAL,
    ['read', 'write'],
  ),
  ext(
    'firestore',
    'Cloud Firestore',
    'dados',
    ['FIRESTORE_PROJECT_ID'],
    TECHNICAL,
    ['read', 'write'],
  ),
  ext(
    'elasticsearch',
    'Elasticsearch/OpenSearch',
    'dados',
    ['ELASTICSEARCH_URL'],
    TECHNICAL,
    ['read', 'write'],
  ),
  ext('snowflake', 'Snowflake', 'dados', ['SNOWFLAKE_ACCOUNT'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('bigquery', 'BigQuery', 'dados', ['BIGQUERY_PROJECT_ID'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('clickhouse', 'ClickHouse', 'dados', ['CLICKHOUSE_URL'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext(
    'cassandra',
    'Apache Cassandra',
    'dados',
    ['CASSANDRA_CONTACT_POINTS'],
    TECHNICAL,
    ['read', 'write'],
  ),
  ext('neo4j', 'Neo4j', 'dados', ['NEO4J_URI'], TECHNICAL, ['read', 'write']),
  ext(
    'neon',
    'Neon (Postgres serverless)',
    'dados',
    ['NEON_API_KEY'],
    TECHNICAL,
    ['read', 'write', 'contract'],
  ),
  ext(
    'planetscale',
    'PlanetScale',
    'dados',
    ['PLANETSCALE_SERVICE_TOKEN'],
    TECHNICAL,
    ['read', 'write', 'contract'],
  ),
  ext(
    'turso',
    'Turso (SQLite edge)',
    'dados',
    ['TURSO_AUTH_TOKEN'],
    TECHNICAL,
    ['read', 'write', 'contract'],
  ),
  ext(
    'upstash',
    'Upstash (Redis/Kafka serverless)',
    'dados',
    ['UPSTASH_REDIS_REST_TOKEN'],
    TECHNICAL,
    ['read', 'write', 'contract'],
  ),
  ext(
    'pinecone',
    'Pinecone (vetores)',
    'dados',
    ['PINECONE_API_KEY'],
    TECHNICAL,
    ['read', 'write'],
  ),
  ext('qdrant', 'Qdrant (vetores)', 'dados', ['QDRANT_URL'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('weaviate', 'Weaviate (vetores)', 'dados', ['WEAVIATE_URL'], TECHNICAL, [
    'read',
    'write',
  ]),
  // Analytics e observabilidade
  ext(
    'google-analytics',
    'Google Analytics',
    'analytics',
    ['GA_PROPERTY_ID'],
    CONTENT,
    ['read'],
    'oauth',
  ),
  ext(
    'search-console',
    'Google Search Console',
    'analytics',
    ['SEARCH_CONSOLE_CLIENT_ID'],
    CONTENT,
    ['read'],
    'oauth',
  ),
  ext('mixpanel', 'Mixpanel', 'analytics', ['MIXPANEL_TOKEN'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('amplitude', 'Amplitude', 'analytics', ['AMPLITUDE_API_KEY'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('posthog', 'PostHog', 'analytics', ['POSTHOG_API_KEY'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('hotjar', 'Hotjar', 'analytics', ['HOTJAR_API_KEY'], CONTENT, ['read']),
  ext(
    'microsoft-clarity',
    'Microsoft Clarity',
    'analytics',
    ['CLARITY_API_TOKEN'],
    CONTENT,
    ['read'],
  ),
  ext(
    'plausible',
    'Plausible Analytics',
    'analytics',
    ['PLAUSIBLE_API_KEY'],
    CONTENT,
    ['read'],
  ),
  ext('sentry', 'Sentry', 'observabilidade', ['SENTRY_AUTH_TOKEN'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('datadog', 'Datadog', 'observabilidade', ['DD_API_KEY'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext('grafana', 'Grafana', 'observabilidade', ['GRAFANA_API_KEY'], TECHNICAL, [
    'read',
    'write',
  ]),
  ext(
    'new-relic',
    'New Relic',
    'observabilidade',
    ['NEW_RELIC_API_KEY'],
    TECHNICAL,
    ['read', 'write'],
  ),
  // CRM e marketing
  ext(
    'hubspot',
    'HubSpot',
    'crm-marketing',
    ['HUBSPOT_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'write', 'message', 'contract'],
  ),
  ext(
    'salesforce',
    'Salesforce',
    'crm-marketing',
    ['SALESFORCE_CLIENT_ID'],
    CONTENT,
    ['read', 'write', 'message', 'contract'],
    'oauth',
  ),
  ext(
    'pipedrive',
    'Pipedrive',
    'crm-marketing',
    ['PIPEDRIVE_API_TOKEN'],
    CONTENT,
    ['read', 'write', 'message'],
  ),
  ext(
    'rd-station',
    'RD Station',
    'crm-marketing',
    ['RD_STATION_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'write', 'message'],
    'oauth',
  ),
  ext(
    'mailchimp',
    'Mailchimp',
    'crm-marketing',
    ['MAILCHIMP_API_KEY'],
    CONTENT,
    ['read', 'write', 'message'],
  ),
  ext(
    'activecampaign',
    'ActiveCampaign',
    'crm-marketing',
    ['ACTIVECAMPAIGN_API_KEY'],
    CONTENT,
    ['read', 'write', 'message'],
  ),
  ext(
    'meta-ads',
    'Meta Ads',
    'crm-marketing',
    ['META_ADS_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'write', 'publish', 'pay'],
    'oauth',
  ),
  ext(
    'google-ads',
    'Google Ads',
    'crm-marketing',
    ['GOOGLE_ADS_DEVELOPER_TOKEN'],
    CONTENT,
    ['read', 'write', 'publish', 'pay'],
    'oauth',
  ),
  ext(
    'tiktok-ads',
    'TikTok Ads',
    'crm-marketing',
    ['TIKTOK_ADS_ACCESS_TOKEN'],
    CONTENT,
    ['read', 'write', 'publish', 'pay'],
    'oauth',
  ),
  // IA e modelos
  ext('ollama', 'Ollama (modelo local)', 'ia', ['OLLAMA_HOST'], ALL_READ, [
    'read',
    'write',
  ]),
  ext('openai', 'OpenAI', 'ia', ['OPENAI_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
  ]),
  ext(
    'anthropic',
    'Anthropic (Claude)',
    'ia',
    ['ANTHROPIC_API_KEY'],
    TECHNICAL,
    ['read', 'write', 'contract'],
  ),
  ext('google-gemini', 'Google Gemini', 'ia', ['GEMINI_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
  ]),
  ext('openrouter', 'OpenRouter', 'ia', ['OPENROUTER_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
  ]),
  ext('groq', 'Groq', 'ia', ['GROQ_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
  ]),
  ext('mistral', 'Mistral AI', 'ia', ['MISTRAL_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
  ]),
  ext('cohere', 'Cohere', 'ia', ['COHERE_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
  ]),
  ext('perplexity', 'Perplexity', 'ia', ['PERPLEXITY_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
  ]),
  ext('hugging-face', 'Hugging Face', 'ia', ['HF_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'publish',
  ]),
  ext('replicate', 'Replicate', 'ia', ['REPLICATE_API_TOKEN'], TECHNICAL, [
    'read',
    'write',
    'contract',
  ]),
  ext('elevenlabs', 'ElevenLabs (voz)', 'ia', ['ELEVENLABS_API_KEY'], CONTENT, [
    'read',
    'write',
    'contract',
  ]),
  ext(
    'stability-ai',
    'Stability AI (imagem)',
    'ia',
    ['STABILITY_API_KEY'],
    CONTENT,
    ['read', 'write', 'contract'],
  ),
  ext('runway', 'Runway (vídeo IA)', 'ia', ['RUNWAY_API_KEY'], CONTENT, [
    'read',
    'write',
    'contract',
  ]),
  // GPU / renderização / placa de vídeo: alugar GPU, rodar modelo
  // e renderizar — contratar/pagar sempre com autorização, e só
  // depois da confirmação da conexão os agentes acessam.
  ext('runpod', 'RunPod (GPU)', 'gpu', ['RUNPOD_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
    'register',
  ]),
  ext('vast-ai', 'Vast.ai (GPU)', 'gpu', ['VAST_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
    'register',
  ]),
  ext(
    'lambda-labs',
    'Lambda Labs (GPU)',
    'gpu',
    ['LAMBDA_API_KEY'],
    TECHNICAL,
    ['read', 'write', 'contract', 'register'],
  ),
  ext(
    'paperspace',
    'Paperspace (GPU)',
    'gpu',
    ['PAPERSPACE_API_KEY'],
    TECHNICAL,
    ['read', 'write', 'contract', 'register'],
  ),
  ext(
    'coreweave',
    'CoreWeave (GPU)',
    'gpu',
    ['COREWEAVE_API_TOKEN'],
    TECHNICAL,
    ['read', 'write', 'contract', 'register'],
  ),
  ext('modal', 'Modal (GPU serverless)', 'gpu', ['MODAL_TOKEN_ID'], TECHNICAL, [
    'read',
    'write',
    'contract',
    'register',
  ]),
  ext('fal-ai', 'fal.ai (GPU/IA)', 'gpu', ['FAL_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
    'register',
  ]),
  ext('banana', 'Banana (GPU)', 'gpu', ['BANANA_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
    'register',
  ]),
  ext('saladcloud', 'SaladCloud (GPU)', 'gpu', ['SALAD_API_KEY'], TECHNICAL, [
    'read',
    'write',
    'contract',
    'register',
  ]),
  ext(
    'tensordock',
    'TensorDock (GPU)',
    'gpu',
    ['TENSORDOCK_API_KEY'],
    TECHNICAL,
    ['read', 'write', 'contract', 'register'],
  ),
  ext(
    'fluidstack',
    'FluidStack (GPU)',
    'gpu',
    ['FLUIDSTACK_API_KEY'],
    TECHNICAL,
    ['read', 'write', 'contract', 'register'],
  ),
  ext(
    'render-network',
    'Render Network (renderização)',
    'gpu',
    ['RENDER_NETWORK_API_KEY'],
    CONTENT,
    ['read', 'write', 'contract', 'register'],
  ),
  ext(
    'octanerender-otoy',
    'OctaneRender / OTOY',
    'gpu',
    ['OTOY_API_KEY'],
    CONTENT,
    ['read', 'write', 'contract', 'register'],
  ),
  ext(
    'sheepit',
    'SheepIt (Blender render farm)',
    'gpu',
    ['SHEEPIT_API_KEY'],
    CONTENT,
    ['read', 'write', 'contract', 'register'],
  ),
  ext(
    'garagefarm',
    'GarageFarm (render farm)',
    'gpu',
    ['GARAGEFARM_API_KEY'],
    CONTENT,
    ['read', 'write', 'contract', 'register'],
  ),
  ext(
    'fox-renderfarm',
    'Fox Renderfarm',
    'gpu',
    ['FOX_RENDERFARM_API_KEY'],
    CONTENT,
    ['read', 'write', 'contract', 'register'],
  ),
  def({
    id: 'gpu-local',
    name: 'GPU local (NVIDIA CUDA / AMD ROCm)',
    category: 'gpu',
    auth: 'local',
    credentialEnvVars: [],
    allowedAgents: TECHNICAL,
    actions: ['read', 'write'],
    note: 'Placa de vídeo da própria máquina (CUDA/ROCm) pros agentes rodarem modelo/render local; só libera depois da sua confirmação no painel.',
  }),
];

export interface ConnectorDetection {
  /** Ambiente (só presença é consultada, valores nunca expostos). */
  env?: Record<string, string | undefined>;
  /** Nomes de servidores MCP configurados pelo usuário. */
  mcpServerNames?: string[];
  /** Recursos locais disponíveis (ex.: vscode, sqlite). */
  localAvailable?: string[];
  /**
   * Conectores cuja conexão o usuário já confirmou no painel
   * (registro persistido). Fora dessa lista, acesso travado.
   */
  confirmedConnectorIds?: string[];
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
  const confirmed = new Set(detection.confirmedConnectorIds ?? []);
  return CONNECTOR_CATALOG.map((connector) => {
    const configuredCredentials = connector.credentialEnvVars.filter(
      (name) => typeof env[name] === 'string' && env[name].length > 0,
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
    const confirmedByUser = confirmed.has(connector.id);
    return {
      ...connector,
      state: detectedVia ? 'connected' : 'disconnected',
      detectedVia,
      configuredCredentials,
      confirmedByUser,
      // Detectado não é liberado: só a confirmação do usuário
      // abre o conector pros agentes.
      accessReleased: Boolean(detectedVia) && confirmedByUser,
    };
  });
}

export interface ConnectorAuthorization {
  allowed: boolean;
  /** Trava dura: impacto externo em nome do usuário pede o usuário. */
  requiresUserApproval: boolean;
  reason: string;
}

/**
 * Decide se um agente pode usar um conector. Antes da confirmação
 * do usuário, ninguém acessa. Depois dela, leitura e trabalho
 * normal (write) rodam sem pedir de novo; publicar, pagar,
 * contratar, cadastrar e enviar em nome do usuário SEMPRE exigem
 * autorização explícita — nenhuma política desliga isso. Quem
 * revisa/aprova (segurança/supervisor) nunca publica nem paga.
 */
export function authorizeConnectorAction(
  agentId: SpecialistId,
  connector: ConnectorState,
  action: ConnectorActionKind,
): ConnectorAuthorization {
  // Impacto externo em nome do usuário pede autorização a cada
  // vez; leitura e trabalho normal, depois da confirmação, não.
  const requiresUserApproval =
    action === 'publish' ||
    action === 'pay' ||
    action === 'contract' ||
    action === 'register' ||
    action === 'message';
  // Trava de confirmação: antes de o usuário confirmar a conexão
  // no painel, nenhum agente acessa — nem pra ler. A única exceção
  // é o próprio cadastro/conexão ('register'), que o agente conduz
  // e só executa depois da confirmação do usuário na tarefa.
  if (action !== 'register' && !connector.accessReleased) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason:
        connector.state === 'connected'
          ? `Conector ${connector.name} detectado, mas aguardando sua confirmação no painel: antes de confirmar, nenhum agente acessa. O agente conduz o cadastro/conexão; você só preenche seus dados e confirma.`
          : `Conector ${connector.name} desligado e sem confirmação: o agente conduz o cadastro/conexão, você preenche seus dados e confirma no painel — só depois os agentes trabalham nele.`,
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
    action !== 'read' &&
    (agentId === 'security_reviewer' ||
      agentId === 'supervisor' ||
      agentId === 'codebase_investigator')
  ) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason:
        'Quem investiga/revisa/aprova só lê: não escreve, publica, paga, cadastra, contrata nem envia mensagem.',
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

/** Resumo do catálogo de conectores p/ prompt do investigador. */
export function connectorCatalogBriefing(): string {
  const perCategory = new Map<string, number>();
  for (const c of CONNECTOR_CATALOG) {
    perCategory.set(c.category, (perCategory.get(c.category) ?? 0) + 1);
  }
  const categories = [...perCategory.entries()]
    .map(([category, count]) => `${category}: ${count}`)
    .join('; ');
  return [
    `Catálogo de conectores do Império: ${CONNECTOR_CATALOG.length} conectores — ${categories}.`,
    'Regra: conector só é acessado depois de detectado E confirmado pelo usuário no painel; antes disso nenhum agente acessa, nem pra ler. Investigador é somente leitura em conector confirmado; publicar, pagar, contratar, cadastrar e enviar em nome do usuário sempre pedem autorização dele a cada vez e nunca são papel do investigador.',
  ].join('\n');
}
