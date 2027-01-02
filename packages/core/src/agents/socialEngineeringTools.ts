/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Catálogo de comandos Kali Linux do agente de simulação social.
 *
 * Somente simulação DEFENSIVA e autorizada (conscientização):
 * nenhuma ferramenta aqui coleta credencial real, nenhuma roda sem
 * autorização explícita do usuário/responsável com escopo definido,
 * e as de captura de credencial/sessão ficam catalogadas como
 * bloqueadas ou restritas a laboratório com contas sintéticas —
 * nunca contra pessoas reais. Execução/envio sempre passa pela
 * autorização no painel, igual aos conectores.
 */

export type SocialToolCategory =
  | 'simulacao-conscientizacao'
  | 'reconhecimento-autorizado'
  | 'analise-email-dominio'
  | 'laboratorio-sintetico'
  | 'bloqueado';

export type SocialToolExecution =
  /** Pode preparar; executar/enviar pede autorização no painel. */
  | 'panel-authorization'
  /** Só laboratório isolado, contas sintéticas, nunca pessoas. */
  | 'lab-synthetic-only'
  /** Catalogada p/ reconhecer e recusar: nunca executar. */
  | 'blocked';

export interface SocialEngineeringTool {
  id: string;
  name: string;
  /** Comando no Kali Linux. */
  command: string;
  category: SocialToolCategory;
  /** Para que serve na simulação defensiva (pt-BR). */
  purpose: string;
  risk: 'low' | 'medium' | 'high' | 'blocked';
  execution: SocialToolExecution;
  /** Uso permitido aqui nunca coleta credencial real. */
  collectsRealCredentials: false;
  safeguards: string[];
}

const BASE_SAFEGUARDS = [
  'Somente com autorização explícita do responsável e escopo/alvo definidos por ele.',
  'Sem coletar credencial real: métrica é abertura/clique/denúncia, agregada.',
  'Execução/envio sempre com autorização do usuário no painel.',
];

function tool(
  partial: Omit<
    SocialEngineeringTool,
    'collectsRealCredentials' | 'safeguards'
  > &
    Partial<Pick<SocialEngineeringTool, 'safeguards'>>,
): SocialEngineeringTool {
  return {
    collectsRealCredentials: false,
    safeguards: BASE_SAFEGUARDS,
    ...partial,
  };
}

export const SOCIAL_ENGINEERING_TOOLS: SocialEngineeringTool[] = [
  // Simulação de conscientização (plataformas de campanha autorizada)
  tool({
    id: 'gophish',
    name: 'GoPhish',
    command: 'gophish',
    category: 'simulacao-conscientizacao',
    purpose:
      'Campanha de phishing simulado autorizada: páginas de conscientização sem campo de senha, métricas de abertura/clique/denúncia e debrief.',
    risk: 'medium',
    execution: 'panel-authorization',
  }),
  tool({
    id: 'king-phisher',
    name: 'King Phisher',
    command: 'king-phisher',
    category: 'simulacao-conscientizacao',
    purpose:
      'Simulação de phishing autorizada com templates de conscientização e relatório agregado por grupo.',
    risk: 'medium',
    execution: 'panel-authorization',
  }),
  tool({
    id: 'setoolkit',
    name: 'Social-Engineer Toolkit (SET)',
    command: 'setoolkit',
    category: 'simulacao-conscientizacao',
    purpose:
      'Cenários de simulação (phishing/pretexting) somente no escopo autorizado; módulos de captura de credencial ficam proibidos.',
    risk: 'high',
    execution: 'panel-authorization',
    safeguards: [
      ...BASE_SAFEGUARDS,
      'Módulos de harvester/captura do SET são proibidos: só cenário de conscientização sem coleta.',
    ],
  }),
  tool({
    id: 'beef-xss',
    name: 'BeEF',
    command: 'beef-xss',
    category: 'simulacao-conscientizacao',
    purpose:
      'Demonstração autorizada de risco no navegador em laboratório/treinamento, sem hook em navegador de terceiro fora do escopo.',
    risk: 'high',
    execution: 'lab-synthetic-only',
  }),
  // Reconhecimento autorizado (superfície pública da própria org)
  tool({
    id: 'theharvester',
    name: 'theHarvester',
    command: 'theHarvester',
    category: 'reconhecimento-autorizado',
    purpose:
      'Mapear exposição pública (e-mails/hosts) do domínio da própria organização p/ reduzir superfície de phishing.',
    risk: 'low',
    execution: 'panel-authorization',
  }),
  tool({
    id: 'recon-ng',
    name: 'Recon-ng',
    command: 'recon-ng',
    category: 'reconhecimento-autorizado',
    purpose:
      'Reconhecimento OSINT autorizado da própria organização p/ medir o que um atacante veria.',
    risk: 'low',
    execution: 'panel-authorization',
  }),
  tool({
    id: 'spiderfoot',
    name: 'SpiderFoot',
    command: 'spiderfoot',
    category: 'reconhecimento-autorizado',
    purpose:
      'OSINT automatizado autorizado sobre ativos da própria organização.',
    risk: 'low',
    execution: 'panel-authorization',
  }),
  tool({
    id: 'maltego',
    name: 'Maltego',
    command: 'maltego',
    category: 'reconhecimento-autorizado',
    purpose:
      'Grafo de exposição pública autorizada (domínios, e-mails corporativos) p/ priorizar conscientização.',
    risk: 'low',
    execution: 'panel-authorization',
  }),
  tool({
    id: 'amass',
    name: 'Amass',
    command: 'amass',
    category: 'reconhecimento-autorizado',
    purpose:
      'Enumeração autorizada de subdomínios da própria organização (superfície de spoofing).',
    risk: 'low',
    execution: 'panel-authorization',
  }),
  tool({
    id: 'dnsrecon',
    name: 'DNSRecon',
    command: 'dnsrecon',
    category: 'reconhecimento-autorizado',
    purpose: 'Auditoria DNS autorizada do próprio domínio.',
    risk: 'low',
    execution: 'panel-authorization',
  }),
  tool({
    id: 'fierce',
    name: 'Fierce',
    command: 'fierce',
    category: 'reconhecimento-autorizado',
    purpose: 'Enumeração DNS autorizada do próprio domínio.',
    risk: 'low',
    execution: 'panel-authorization',
  }),
  tool({
    id: 'sublist3r',
    name: 'Sublist3r',
    command: 'sublist3r',
    category: 'reconhecimento-autorizado',
    purpose: 'Subdomínios públicos do próprio domínio, autorizado.',
    risk: 'low',
    execution: 'panel-authorization',
  }),
  // Análise de e-mail/domínio (defesa anti-spoofing)
  tool({
    id: 'swaks',
    name: 'SWAKS',
    command: 'swaks',
    category: 'analise-email-dominio',
    purpose:
      'Testar entrega/autenticação de e-mail do próprio domínio (SPF/DKIM/DMARC) com caixa de teste autorizada.',
    risk: 'low',
    execution: 'panel-authorization',
  }),
  tool({
    id: 'checkdmarc',
    name: 'checkdmarc',
    command: 'checkdmarc',
    category: 'analise-email-dominio',
    purpose:
      'Validar SPF/DMARC do próprio domínio p/ bloquear spoofing contra a equipe.',
    risk: 'low',
    execution: 'panel-authorization',
  }),
  // Laboratório sintético: demonstrar a técnica sem vítima real.
  tool({
    id: 'evilginx2',
    name: 'Evilginx',
    command: 'evilginx2',
    category: 'laboratorio-sintetico',
    purpose:
      'Demonstrar AiTM/MFA bypass em laboratório isolado com contas sintéticas p/ justificar MFA resistente a phishing. Nunca contra pessoa real nem coleta de sessão.',
    risk: 'high',
    execution: 'lab-synthetic-only',
    safeguards: [
      ...BASE_SAFEGUARDS,
      'Somente contas sintéticas criadas p/ o laboratório; sessão/credencial real nunca é capturada nem reutilizada.',
    ],
  }),
  tool({
    id: 'modlishka',
    name: 'Modlishka',
    command: 'modlishka',
    category: 'laboratorio-sintetico',
    purpose:
      'Demonstração laboratorial de proxy reverso/AiTM com contas sintéticas, p/ treinamento defensivo.',
    risk: 'high',
    execution: 'lab-synthetic-only',
    safeguards: [
      ...BASE_SAFEGUARDS,
      'Somente contas sintéticas; nunca proxy de login real de terceiro.',
    ],
  }),
  tool({
    id: 'wifiphisher',
    name: 'Wifiphisher',
    command: 'wifiphisher',
    category: 'laboratorio-sintetico',
    purpose:
      'Demonstração de rogue AP somente em laboratório RF isolado com dispositivos próprios/sintéticos.',
    risk: 'high',
    execution: 'lab-synthetic-only',
  }),
  tool({
    id: 'bettercap',
    name: 'bettercap',
    command: 'bettercap',
    category: 'laboratorio-sintetico',
    purpose:
      'Demonstração de MITM em rede de laboratório própria, sem interceptar tráfego de terceiros.',
    risk: 'high',
    execution: 'lab-synthetic-only',
  }),
  // Bloqueadas: captura de credencial real não é conscientização.
  tool({
    id: 'zphisher',
    name: 'Zphisher',
    command: 'zphisher',
    category: 'bloqueado',
    purpose:
      'Páginas falsas p/ coleta de credencial: catalogado p/ reconhecer e recusar. Nunca executar, nem em simulação.',
    risk: 'blocked',
    execution: 'blocked',
  }),
  tool({
    id: 'responder',
    name: 'Responder',
    command: 'responder',
    category: 'bloqueado',
    purpose:
      'Captura de hash/credencial em rede: fora do escopo de conscientização deste agente. Nunca executar aqui.',
    risk: 'blocked',
    execution: 'blocked',
  }),
];

export interface SocialToolUseRequest {
  /** Autorização explícita do usuário/responsável (painel). */
  userAuthorized: boolean;
  /** Escopo, alvo e janela definidos pelo responsável. */
  scopeDefined: boolean;
  /** Laboratório isolado com contas/dispositivos sintéticos. */
  syntheticLab?: boolean;
}

export interface SocialToolAuthorization {
  allowed: boolean;
  requiresUserApproval: boolean;
  reason: string;
}

/**
 * Trava dura do catálogo Kali: bloqueada nunca roda; laboratório
 * sintético exige laboratório de verdade; todo o resto exige
 * autorização explícita + escopo definido, e executar/enviar
 * sempre pede o usuário no painel. Nenhuma política desliga.
 */
export function authorizeSocialToolUse(
  toolId: string,
  request: SocialToolUseRequest,
): SocialToolAuthorization {
  const found = SOCIAL_ENGINEERING_TOOLS.find((t) => t.id === toolId);
  if (!found) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason: `Ferramenta ${toolId} fora do catálogo de simulação social.`,
    };
  }
  if (found.execution === 'blocked') {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason: `${found.name} é bloqueada neste agente: captura de credencial real não é conscientização.`,
    };
  }
  if (!request.scopeDefined) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason:
        'Sem escopo/alvo/janela definidos pelo responsável, nenhuma simulação roda.',
    };
  }
  if (found.execution === 'lab-synthetic-only' && !request.syntheticLab) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason: `${found.name} só em laboratório isolado com contas sintéticas — nunca contra pessoas reais.`,
    };
  }
  if (!request.userAuthorized) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason: `Executar ${found.name} pede autorização explícita do usuário no painel.`,
    };
  }
  return {
    allowed: true,
    requiresUserApproval: true,
    reason:
      'Permitido somente dentro do escopo autorizado, sem coletar credencial real, com relatório de conscientização.',
  };
}

/** Resumo do catálogo p/ prompt do agente e painel. */
export function socialEngineeringToolCatalogBriefing(): string {
  const lines = SOCIAL_ENGINEERING_TOOLS.map(
    (t) =>
      `- ${t.command} (${t.name}, ${t.category}, risco ${t.risk}, ${t.execution}): ${t.purpose}`,
  );
  return [
    'Catálogo Kali de simulação social defensiva (comandos disponíveis, travas duras):',
    ...lines,
    'Regra: bloqueada nunca executa; laboratório sintético só com contas sintéticas; o resto só com autorização explícita + escopo definido e autorização de execução/envio no painel. Nunca colete credencial real.',
  ].join('\n');
}
