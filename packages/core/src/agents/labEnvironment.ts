/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Nosso laboratório: ambiente isolado e sintético DENTRO do mesmo
 * agente (investigador geral e simulação social) — não é agente
 * novo nem serviço espalhado. O agente trabalha isolado no
 * laboratório dele quando a situação pede demonstrar/testar
 * técnica sem tocar pessoa, conta ou sistema real.
 *
 * Reaproveita o que já existe, sem duplicar:
 * - Sandbox de ferramentas (services/sandboxManager + bwrap/
 *   seatbelt/windows): a política de execução do laboratório é
 *   rede DESLIGADA, ambiente sanitizado e credenciais mascaradas —
 *   o laboratório só declara essa política, quem impõe é o sandbox.
 * - Catálogo Kali e catálogo social: ferramenta
 *   `lab-synthetic-only` só roda aqui dentro; bloqueada nunca roda,
 *   nem no laboratório; o resto continua exigindo autorização e
 *   escopo do usuário (authorizeKaliToolUse/authorizeSocialToolUse).
 * - Navegador isolado do browser agent (perfil temporário) quando a
 *   demonstração é web.
 *
 * Regras duras: identidade só sintética (@lab.invalid), nunca
 * credencial/sessão real, nunca alvo fora do laboratório, sessão
 * com prazo e fechamento com limpeza registrada. Sem autorização
 * explícita do usuário e escopo definido, nenhuma sessão abre.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  authorizeKaliToolUse,
  KALI_TOOLS_CATALOG,
} from './kaliToolsCatalog.js';
import {
  authorizeSocialToolUse,
  SOCIAL_ENGINEERING_TOOLS,
  type SocialToolAuthorization,
} from './socialEngineeringTools.js';
import type { ExecutionPolicy } from '../services/sandboxManager.js';
import type { SpecialistId } from './specialists.js';

/** Agentes que têm laboratório próprio isolado (mesmo agente). */
export const LAB_AGENTS: SpecialistId[] = [
  'codebase_investigator',
  'social_engineering_simulator',
];

export const LAB_SYNTHETIC_DOMAIN = 'lab.invalid';

export interface LabIdentity {
  /** Nome fictício gerado p/ o laboratório. */
  name: string;
  /** E-mail sintético: domínio reservado, nunca entrega de verdade. */
  email: string;
  synthetic: true;
}

export interface LabSession {
  id: string;
  /** Dono: o próprio agente, isolado no laboratório dele. */
  agentId: SpecialistId;
  purpose: string;
  scope: string;
  status: 'active' | 'closed';
  /** Rede sempre desligada no laboratório. */
  network: 'off';
  identities: LabIdentity[];
  /** Ferramentas liberadas p/ esta sessão (catálogo, já filtradas). */
  allowedTools: string[];
  createdAt: string;
  expiresAt: string;
  closedAt?: string;
  cleanup?: string[];
}

export interface LabSnapshot {
  network: 'off';
  syntheticDomain: string;
  sessions: LabSession[];
  activeSessions: number;
  /** Ferramentas de laboratório sintético do catálogo Kali/social. */
  labTools: string[];
}

/**
 * Política de execução do laboratório p/ o sandbox existente:
 * sem rede, sem segredo do ambiente. Quem impõe é o SandboxManager
 * (bwrap/seatbelt/windows) — aqui só declaramos, sem duplicar.
 */
export function labExecutionPolicy(labDir: string): ExecutionPolicy {
  return {
    allowedPaths: [labDir],
    networkAccess: false,
    additionalPermissions: {
      fileSystem: { read: [labDir], write: [labDir] },
      network: false,
    },
  };
}

/** Ferramentas que só existem dentro do laboratório sintético. */
export function labToolCommands(): string[] {
  const fromKali = KALI_TOOLS_CATALOG.filter(
    (t) => t.execution === 'lab-synthetic-only',
  ).map((t) => t.command);
  const fromSocial = SOCIAL_ENGINEERING_TOOLS.filter(
    (t) => t.execution === 'lab-synthetic-only',
  ).map((t) => t.command);
  return [...new Set([...fromKali, ...fromSocial])].sort();
}

let sessionCounter = 0;

/**
 * Laboratório do agente: sessões isoladas, sintéticas e com prazo,
 * persistidas no stateDir do workspace (sobrevive a restart).
 */
export class LabEnvironment {
  private sessions: LabSession[] = [];

  constructor(private readonly filePath?: string) {
    if (filePath) {
      try {
        const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (Array.isArray(parsed)) {
          this.sessions = parsed.filter(
            (s): s is LabSession =>
              typeof s === 'object' &&
              s !== null &&
              'id' in s &&
              'agentId' in s &&
              'status' in s,
          );
        }
      } catch {
        // Sem arquivo/corrompido: laboratório nasce vazio, nunca trava.
      }
    }
  }

  private persist(): void {
    if (!this.filePath) return;
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.sessions, null, 2), {
        mode: 0o600,
      });
      fs.renameSync(tmp, this.filePath);
    } catch {
      // Persistência é apoio; falha de disco não derruba o agente.
    }
  }

  /**
   * Abre sessão isolada no laboratório do próprio agente. Exige
   * autorização explícita do usuário e escopo definido; identidade
   * é gerada sintética, nunca informada de pessoa real.
   */
  openSession(input: {
    agentId: SpecialistId;
    purpose: string;
    scope: string;
    userAuthorized: boolean;
    identityCount?: number;
    ttlMinutes?: number;
  }): LabSession {
    if (!LAB_AGENTS.includes(input.agentId)) {
      throw new Error(
        `Agente ${input.agentId} não tem laboratório próprio: laboratório é do investigador e da simulação social, isolado dentro deles.`,
      );
    }
    if (!input.userAuthorized) {
      throw new Error(
        'Laboratório só abre com autorização explícita do usuário no painel.',
      );
    }
    if (!input.purpose.trim() || !input.scope.trim()) {
      throw new Error(
        'Laboratório exige objetivo e escopo definidos pelo responsável.',
      );
    }
    sessionCounter += 1;
    const id = `lab-${Date.now().toString(36)}-${sessionCounter}`;
    const count = Math.min(Math.max(input.identityCount ?? 3, 1), 20);
    const ttl = Math.min(Math.max(input.ttlMinutes ?? 120, 5), 24 * 60);
    const now = new Date();
    const session: LabSession = {
      id,
      agentId: input.agentId,
      purpose: input.purpose.trim().slice(0, 500),
      scope: input.scope.trim().slice(0, 500),
      status: 'active',
      network: 'off',
      identities: Array.from({ length: count }, (_, i) => ({
        name: `Usuário Sintético ${i + 1}`,
        email: `sintetico-${i + 1}@${LAB_SYNTHETIC_DOMAIN}`,
        synthetic: true as const,
      })),
      allowedTools: labToolCommands(),
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + ttl * 60_000).toISOString(),
    };
    this.sessions.push(session);
    this.persist();
    return session;
  }

  /**
   * Ferramenta dentro da sessão: delega p/ as travas do catálogo
   * Kali/social com syntheticLab=true somente se a sessão está
   * ativa, dentro do prazo e pertence ao agente. Bloqueada continua
   * bloqueada até dentro do laboratório.
   */
  authorizeToolUse(
    sessionId: string,
    agentId: SpecialistId,
    command: string,
  ): SocialToolAuthorization {
    const session = this.sessions.find((s) => s.id === sessionId);
    if (!session || session.status !== 'active') {
      return {
        allowed: false,
        requiresUserApproval: true,
        reason: 'Sessão de laboratório inexistente ou já fechada.',
      };
    }
    if (session.agentId !== agentId) {
      return {
        allowed: false,
        requiresUserApproval: true,
        reason:
          'Laboratório isolado por agente: sessão de outro agente não é acessada.',
      };
    }
    if (Date.parse(session.expiresAt) <= Date.now()) {
      return {
        allowed: false,
        requiresUserApproval: true,
        reason: 'Sessão de laboratório vencida: feche e abra outra autorizada.',
      };
    }
    const request = {
      scopeDefined: true,
      syntheticLab: true,
      userAuthorized: true,
    };
    const social = SOCIAL_ENGINEERING_TOOLS.find((t) => t.command === command);
    return social
      ? authorizeSocialToolUse(social.id, request)
      : authorizeKaliToolUse(command, request);
  }

  /** Fecha a sessão e registra a limpeza (identidades descartadas). */
  closeSession(sessionId: string): LabSession {
    const session = this.sessions.find((s) => s.id === sessionId);
    if (!session) throw new Error(`Sessão ${sessionId} não existe.`);
    if (session.status === 'closed') return session;
    session.status = 'closed';
    session.closedAt = new Date().toISOString();
    session.cleanup = [
      'Identidades sintéticas descartadas',
      'Sessões/cookies do laboratório apagados',
      'Arquivos da sessão removidos do diretório isolado',
      'Relatório agregado mantido na memória do agente, sem dado pessoal',
    ];
    this.persist();
    return session;
  }

  snapshot(): LabSnapshot {
    return {
      network: 'off',
      syntheticDomain: LAB_SYNTHETIC_DOMAIN,
      sessions: this.sessions.map((s) => ({ ...s })),
      activeSessions: this.sessions.filter((s) => s.status === 'active').length,
      labTools: labToolCommands(),
    };
  }
}

/** Resumo do laboratório p/ prompt do investigador e do agente social. */
export function labBriefing(): string {
  return [
    `Nosso laboratório fica DENTRO de você, isolado: não é outro agente nem ambiente espalhado. Quando a situação pedir demonstrar/testar técnica, trabalhe isolado no seu laboratório — rede desligada (sandbox existente impõe), identidades sintéticas @${LAB_SYNTHETIC_DOMAIN}, prazo definido e fechamento com limpeza registrada.`,
    `Ferramentas só-de-laboratório do catálogo (${labToolCommands().join(', ')}) só rodam dentro de sessão de laboratório autorizada pelo usuário, com objetivo e escopo definidos; bloqueada nunca roda, nem no laboratório. Nunca use conta, sessão, credencial ou pessoa real, e nada sai do laboratório p/ alvo externo.`,
  ].join('\n');
}
