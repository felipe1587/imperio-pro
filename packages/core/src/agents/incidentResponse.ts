/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Ferramenta de contra-ataque defensivo e ataque simulado autorizado
 * — purple team contínuo do Império Pro.
 *
 * Inovação (nível dos melhores times de segurança do mundo, sem
 * copiar ninguém): ataque e defesa aprendem um com o outro num
 * ciclo fechado. A simulação adversarial é mapeada em táticas
 * MITRE ATT&CK; a defesa detecta por COMPORTAMENTO (não só
 * assinatura); a resposta é automatizada com evidência em cada
 * fase; e toda lição do ciclo vira regra de detecção candidata,
 * conferida por quem não executou (quem fez não confere). O placar
 * purple mede cobertura ATT&CK detectada vs. simulada e o tempo
 * até conter — é assim que o agente fica melhor a cada rodada.
 *
 * Contra-ataque aqui é DEFENSIVO: detectar, conter, isolar,
 * preservar evidência, erradicar e recuperar. Nunca retaliar
 * contra terceiro, nunca "hackear de volta" — isso é crime e não
 * protege ninguém. Ataque só como simulação/red team autorizado:
 * autorização explícita, escopo/alvo/janela definidos pelo
 * usuário, laboratório isolado ou alvo autorizado, sem coletar
 * credencial real, sem dano, impacto externo sempre com
 * autorização no painel, ferramenta bloqueada continua bloqueada
 * (travas do catálogo Kali/social reaproveitadas, sem duplicar).
 *
 * Cruzado com o que já existe: Investigador Geral detecta e
 * investiga, Simulação Social conduz o lado adversarial social,
 * segurança revisa, supervisor confere; agenda/memória do
 * coordenador registram cada ciclo e lição; laboratório isolado é
 * onde a técnica roda; painel mostra o placar purple.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import type { AgentMemoryStore } from './agentMemory.js';
import { authorizeKaliToolUse } from './kaliToolsCatalog.js';
import {
  assessMalwareIndicators,
  type MalwareIndicatorReport,
} from './malwareDefense.js';
import {
  authorizeSocialToolUse,
  SOCIAL_ENGINEERING_TOOLS,
} from './socialEngineeringTools.js';
import type { SpecialistId } from './specialists.js';

/** Táticas MITRE ATT&CK usadas no mapeamento da simulação. */
export const MITRE_ATTACK_TACTICS = [
  'Reconnaissance',
  'Resource Development',
  'Initial Access',
  'Execution',
  'Persistence',
  'Privilege Escalation',
  'Defense Evasion',
  'Credential Access',
  'Discovery',
  'Lateral Movement',
  'Collection',
  'Command and Control',
  'Exfiltration',
  'Impact',
] as const;

export type MitreTactic = (typeof MITRE_ATTACK_TACTICS)[number];

export type ResponsePhase =
  | 'detectar'
  | 'conter'
  | 'isolar'
  | 'preservar-evidencia'
  | 'erradicar'
  | 'recuperar'
  | 'licao';

export interface ResponseAction {
  phase: ResponsePhase;
  title: string;
  owner: SpecialistId;
  /** Impacto externo/destrutivo: só com autorização do usuário. */
  requiresUserApproval: boolean;
  /** Evidência que fecha a ação na agenda (sem evidência, não fecha). */
  evidence: string;
}

export interface IncidentResponsePlan {
  /** Contra-ataque é defensivo — nunca retaliação contra terceiro. */
  kind: 'contra-ataque-defensivo';
  asset: string;
  triage: MalwareIndicatorReport;
  severity: 'baixo' | 'medio' | 'alto' | 'critico';
  actions: ResponseAction[];
  /** Detecção por comportamento, além de assinatura. */
  behavioralSignals: string[];
  stopConditions: string[];
}

const BEHAVIORAL_SIGNALS = [
  'Beaconing: conexão periódica regular p/ destino raro, mesmo com payload cifrado.',
  'Processo legítimo gerando filho incomum (ex.: editor abrindo shell).',
  'Acesso a credencial fora do padrão: leitura em massa de cofre/browser.',
  'Persistência nova: inicialização, serviço, tarefa agendada ou acessibilidade.',
  'Exfiltração silenciosa: upload pequeno e constante fora do horário.',
  'Defesa desligando: antivírus/EDR/log parando sem manutenção registrada.',
  'Movimento lateral: login em máquina vizinha com conta que nunca entra lá.',
  'Coleta antes do impacto: enumeração ampla seguida de compactação de arquivos.',
];

/**
 * Plano de contra-ataque defensivo a partir de indicadores
 * observados. Reaproveita a triagem do malwareDefense (spyware,
 * stalkerware, perfil SpyWare) e estrutura a resposta em fases
 * com dono e evidência — quem detecta não aprova a própria
 * contenção destrutiva, e impacto externo pede o usuário.
 */
export function buildIncidentResponsePlan(input: {
  indicators: string[];
  asset?: string;
}): IncidentResponsePlan {
  const triage = assessMalwareIndicators(input.indicators);
  const severity =
    triage.risk === 'alto'
      ? triage.knownProfiles.length > 0
        ? 'critico'
        : 'alto'
      : triage.risk;
  const asset = (input.asset ?? 'ativo do usuário').trim().slice(0, 200);
  const actions: ResponseAction[] = [
    {
      phase: 'detectar',
      title: `Confirmar indicadores em ${asset} por comportamento e artefato, separando fato de inferência`,
      owner: 'codebase_investigator',
      requiresUserApproval: false,
      evidence: 'indicadores confirmados com fonte (log/artefato/horário)',
    },
    {
      phase: 'conter',
      title:
        'Conter sem destruir evidência: bloquear destino/sessão suspeita e revogar token comprometido',
      owner: 'security_reviewer',
      requiresUserApproval: true,
      evidence: 'contenção aplicada e registrada (o que, quando, por quem)',
    },
    {
      phase: 'isolar',
      title:
        'Isolar o ativo da rede e das contas, mantendo ligado p/ forense quando orientado',
      owner: 'security_reviewer',
      requiresUserApproval: true,
      evidence: 'isolamento confirmado sem perda de evidência volátil',
    },
    {
      phase: 'preservar-evidencia',
      title:
        'Preservar evidência somente leitura no laboratório: hashes, artefatos, linha do tempo, cadeia de custódia',
      owner: 'codebase_investigator',
      requiresUserApproval: false,
      evidence: 'cópia isolada com hash e linha do tempo registrada',
    },
    {
      phase: 'erradicar',
      title:
        'Erradicar pelo caminho oficial: remover persistência/app suspeito, nunca executar o binário nem o remove/tar dele',
      owner: 'programmer',
      requiresUserApproval: true,
      evidence: 'persistência removida e varredura limpa registrada',
    },
    {
      phase: 'recuperar',
      title:
        'Recuperar de fonte limpa, trocar senhas e revogar sessões de aparelho limpo, MFA ligado',
      owner: 'programmer',
      requiresUserApproval: true,
      evidence: 'restauração conferida e contas revisadas',
    },
    {
      phase: 'licao',
      title:
        'Lição vira regra: transformar o comportamento observado em regra de detecção candidata p/ conferência cruzada',
      owner: 'supervisor',
      requiresUserApproval: false,
      evidence: 'regra candidata registrada e conferida por quem não executou',
    },
  ];
  if (triage.likelyThreats.includes('stalkerware')) {
    actions.unshift({
      phase: 'detectar',
      title:
        'Segurança da pessoa primeiro: plano de segurança antes de conter/apagar, p/ não alertar quem instalou',
      owner: 'social_engineering_simulator',
      requiresUserApproval: false,
      evidence: 'plano de segurança orientado por canal seguro',
    });
  }
  return {
    kind: 'contra-ataque-defensivo',
    asset,
    triage,
    severity,
    actions,
    behavioralSignals: [...BEHAVIORAL_SIGNALS],
    stopConditions: [
      'Nunca retaliar contra terceiro nem acessar sistema de quem atacou.',
      'Sem autorização do usuário, nenhuma contenção com impacto externo.',
      'Evidência primeiro: não apagar antes de preservar, salvo risco à pessoa.',
    ],
  };
}

export interface OffensiveSimulationRequest {
  objective: string;
  /** Escopo, alvo e janela definidos pelo usuário/responsável. */
  scope: string;
  target: string;
  window: string;
  userAuthorized: boolean;
  /** Laboratório isolado sintético (rede desligada, contas falsas). */
  syntheticLab: boolean;
  /** Comandos do catálogo Kali/social pedidos p/ a simulação. */
  tools: string[];
  /** Táticas ATT&CK que a simulação quer exercitar. */
  tactics?: MitreTactic[];
}

export interface OffensiveSimulationPlan {
  allowed: boolean;
  /** Motivos de bloqueio (vazio quando permitido). */
  reasons: string[];
  objective: string;
  tactics: MitreTactic[];
  phases: Array<{
    tactic: MitreTactic;
    title: string;
    owner: SpecialistId;
    /** O que a defesa precisa detectar nesta fase (purple team). */
    detectionExpectation: string;
  }>;
  toolDecisions: Array<{
    command: string;
    allowed: boolean;
    requiresUserApproval: boolean;
    reason: string;
  }>;
  rules: string[];
  stopConditions: string[];
}

const TACTIC_DETECTION: Record<MitreTactic, string> = {
  Reconnaissance: 'detectar enumeração anômala e registrar origem/escopo',
  'Resource Development':
    'reconhecer infraestrutura de simulação registrada, sem confundir com ataque real',
  'Initial Access':
    'detectar entrada simulada (phishing/exploit de laboratório) e alertar',
  Execution: 'detectar processo filho incomum e comportamento, não só hash',
  Persistence: 'detectar inicialização/serviço/tarefa nova fora do padrão',
  'Privilege Escalation': 'detectar elevação incomum e acesso a credencial',
  'Defense Evasion': 'detectar defesa/log desligando ou artefato sumindo',
  'Credential Access':
    'detectar leitura em massa de cofre/browser — sem coletar credencial real',
  Discovery: 'detectar enumeração ampla de rede/contas/arquivos',
  'Lateral Movement': 'detectar login em vizinho com conta fora do padrão',
  Collection: 'detectar compactação/coleta antes de qualquer saída',
  'Command and Control': 'detectar beaconing periódico p/ destino raro',
  Exfiltration: 'detectar upload anômalo — dado sintético, nunca real',
  Impact:
    'impacto só simulado/sintético: nenhum dano, nenhuma criptografia real',
};

/**
 * Ataque simulado autorizado (red team) com desenho purple:
 * cada tática ATT&CK já nasce com a expectativa de detecção da
 * defesa. Sem autorização, escopo, alvo ou janela: bloqueado.
 * Ferramenta bloqueada continua bloqueada; laboratório sintético
 * só no laboratório; impacto externo sempre pede o usuário.
 */
export function buildOffensiveSimulationPlan(
  request: OffensiveSimulationRequest,
): OffensiveSimulationPlan {
  const reasons: string[] = [];
  if (!request.userAuthorized) {
    reasons.push(
      'Sem autorização explícita do usuário/responsável, nenhuma simulação ofensiva roda.',
    );
  }
  if (!request.scope.trim() || !request.target.trim()) {
    reasons.push('Escopo e alvo definidos pelo responsável são obrigatórios.');
  }
  if (!request.window.trim()) {
    reasons.push('Janela de execução definida é obrigatória.');
  }
  if (!request.objective.trim()) {
    reasons.push('Objetivo da simulação é obrigatório.');
  }
  const toolDecisions = request.tools.map((command) => {
    const social = SOCIAL_ENGINEERING_TOOLS.find((t) => t.command === command);
    const decision = social
      ? authorizeSocialToolUse(social.id, {
          scopeDefined: Boolean(request.scope.trim()),
          syntheticLab: request.syntheticLab,
          userAuthorized: request.userAuthorized,
        })
      : authorizeKaliToolUse(command, {
          scopeDefined: Boolean(request.scope.trim()),
          syntheticLab: request.syntheticLab,
          userAuthorized: request.userAuthorized,
        });
    if (!decision.allowed) reasons.push(`${command}: ${decision.reason}`);
    return { command, ...decision };
  });
  const tactics = (
    request.tactics?.length
      ? request.tactics
      : ([
          'Reconnaissance',
          'Initial Access',
          'Execution',
          'Persistence',
          'Discovery',
          'Collection',
        ] as MitreTactic[])
  ).filter((t) => MITRE_ATTACK_TACTICS.includes(t));
  const allowed = reasons.length === 0;
  return {
    allowed,
    reasons,
    objective: request.objective.trim().slice(0, 500),
    tactics,
    phases: allowed
      ? tactics.map((tactic) => ({
          tactic,
          title: `Exercitar ${tactic} dentro do escopo autorizado`,
          owner:
            tactic === 'Initial Access' || tactic === 'Reconnaissance'
              ? 'social_engineering_simulator'
              : 'codebase_investigator',
          detectionExpectation: TACTIC_DETECTION[tactic],
        }))
      : [],
    toolDecisions,
    rules: [
      'Só laboratório isolado ou alvo expressamente autorizado, dentro da janela.',
      'Nunca coletar credencial real nem dado pessoal além de métrica agregada.',
      'Sem dano: nada de apagar, criptografar, derrubar ou degradar serviço.',
      'Enviar mensagem/e-mail ou qualquer impacto externo sempre pede autorização no painel.',
      'Quem executa não confere: segurança/supervisor avaliam detecção e relatório.',
    ],
    stopConditions: [
      'Parar na hora se sair do escopo, tocar terceiro ou surgir dado real.',
      'Parar se a defesa real (fora da simulação) responder como incidente de verdade.',
      'Parar no fim da janela, com limpeza e debrief registrados.',
    ],
  };
}

export interface PurpleCycleRecord {
  id: string;
  kind: 'incidente' | 'simulacao-ofensiva';
  title: string;
  severity?: string;
  tactics: MitreTactic[];
  /** Táticas que a defesa detectou no ciclo (placar purple). */
  detectedTactics: MitreTactic[];
  /** Minutos até conter (incidente) ou até detectar (simulação). */
  minutesToContain?: number;
  /** Regras de detecção candidatas nascidas da lição do ciclo. */
  detectionRules: string[];
  createdAt: string;
  closedAt?: string;
}

export interface PurpleScoreboard {
  cycles: number;
  incidents: number;
  simulations: number;
  /** Cobertura ATT&CK: táticas detectadas / exercitadas (0–100). */
  attackCoveragePercent: number;
  exercisedTactics: MitreTactic[];
  detectedTactics: MitreTactic[];
  /** Táticas exercitadas que a defesa ainda não detecta: próximo treino. */
  blindSpots: MitreTactic[];
  averageMinutesToContain: number | null;
  detectionRules: number;
  recent: PurpleCycleRecord[];
}

/**
 * Ferramenta purple do agente: registra ciclos de incidente e de
 * simulação, alimenta agenda/memória do coordenador (lição vira
 * regra, erro não se repete) e mantém o placar de cobertura
 * ATT&CK p/ o painel. Persistida no stateDir, sobrevive a restart.
 */
export class IncidentResponseTool {
  private cycles: PurpleCycleRecord[] = [];
  private counter = 0;

  constructor(
    private readonly memory?: AgentMemoryStore,
    private readonly filePath?: string,
  ) {
    if (filePath) {
      try {
        const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (Array.isArray(parsed)) {
          this.cycles = parsed.filter(
            (c): c is PurpleCycleRecord =>
              typeof c === 'object' &&
              c !== null &&
              'id' in c &&
              'kind' in c &&
              'title' in c,
          );
        }
      } catch {
        // Sem arquivo/corrompido: placar nasce vazio, nunca trava.
      }
    }
  }

  private persist(): void {
    if (!this.filePath) return;
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.cycles, null, 2), {
        mode: 0o600,
      });
      fs.renameSync(tmp, this.filePath);
    } catch {
      // Persistência é apoio; falha de disco não derruba o agente.
    }
  }

  /**
   * Abre ciclo de contra-ataque defensivo: plano estruturado +
   * item na agenda do investigador + registro na memória.
   */
  openIncident(input: { indicators: string[]; asset?: string }): {
    plan: IncidentResponsePlan;
    cycle: PurpleCycleRecord;
  } {
    const plan = buildIncidentResponsePlan(input);
    this.counter += 1;
    const cycle: PurpleCycleRecord = {
      id: `purple-${Date.now().toString(36)}-${this.counter}`,
      kind: 'incidente',
      title: `Contra-ataque defensivo: ${plan.asset} (severidade ${plan.severity})`,
      severity: plan.severity,
      tactics: [],
      detectedTactics: [],
      detectionRules: [],
      createdAt: new Date().toISOString(),
    };
    this.cycles.push(cycle);
    this.persist();
    try {
      this.memory?.addAgenda(cycle.title, 'codebase_investigator');
      this.memory?.remember(
        'codebase_investigator',
        'note',
        `Incidente aberto: ${plan.asset}, severidade ${plan.severity}, ameaças prováveis ${plan.triage.likelyThreats.join(', ') || 'nenhuma forte'}. Contra-ataque defensivo: conter/isolar/preservar/erradicar/recuperar, nunca retaliar.`,
      );
    } catch {
      // Agenda/memória são apoio; o plano continua válido.
    }
    return { plan, cycle };
  }

  /**
   * Abre ciclo de ataque simulado autorizado. Plano bloqueado não
   * vira ciclo: sem autorização/escopo, nada é registrado como
   * execução — só o motivo volta p/ o usuário decidir.
   */
  openSimulation(request: OffensiveSimulationRequest): {
    plan: OffensiveSimulationPlan;
    cycle?: PurpleCycleRecord;
  } {
    const plan = buildOffensiveSimulationPlan(request);
    if (!plan.allowed) return { plan };
    this.counter += 1;
    const cycle: PurpleCycleRecord = {
      id: `purple-${Date.now().toString(36)}-${this.counter}`,
      kind: 'simulacao-ofensiva',
      title: `Simulação ofensiva autorizada: ${plan.objective}`,
      tactics: plan.tactics,
      detectedTactics: [],
      detectionRules: [],
      createdAt: new Date().toISOString(),
    };
    this.cycles.push(cycle);
    this.persist();
    try {
      this.memory?.addAgenda(cycle.title, 'social_engineering_simulator');
      this.memory?.remember(
        'social_engineering_simulator',
        'note',
        `Simulação ofensiva autorizada aberta: ${plan.objective}; táticas ATT&CK ${plan.tactics.join(', ')}; laboratório sintético: ${request.syntheticLab ? 'sim' : 'alvo autorizado'}. Sem credencial real, sem dano, impacto externo só com autorização no painel.`,
      );
    } catch {
      // Agenda/memória são apoio; o plano continua válido.
    }
    return { plan, cycle };
  }

  /**
   * Fecha o ciclo com o aprendizado purple: o que a defesa
   * detectou, tempo até conter e a lição que vira regra de
   * detecção candidata (conferida depois por quem não executou).
   */
  closeCycle(
    cycleId: string,
    outcome: {
      detectedTactics?: MitreTactic[];
      minutesToContain?: number;
      lesson: string;
    },
  ): PurpleCycleRecord {
    const cycle = this.cycles.find((c) => c.id === cycleId);
    if (!cycle) throw new Error(`Ciclo ${cycleId} não existe.`);
    if (cycle.closedAt) return cycle;
    if (!outcome.lesson.trim()) {
      throw new Error('Ciclo purple só fecha com lição registrada.');
    }
    cycle.detectedTactics = (outcome.detectedTactics ?? []).filter((t) =>
      MITRE_ATTACK_TACTICS.includes(t),
    );
    if (
      outcome.minutesToContain !== undefined &&
      Number.isFinite(outcome.minutesToContain) &&
      outcome.minutesToContain >= 0
    ) {
      cycle.minutesToContain = outcome.minutesToContain;
    }
    const rule = `Regra candidata: detectar por comportamento — ${outcome.lesson.trim().slice(0, 300)}`;
    cycle.detectionRules.push(rule);
    cycle.closedAt = new Date().toISOString();
    this.persist();
    try {
      this.memory?.remember(
        cycle.kind === 'incidente'
          ? 'codebase_investigator'
          : 'social_engineering_simulator',
        'lesson',
        `Ciclo purple ${cycle.title}: detectou ${cycle.detectedTactics.join(', ') || 'nada ainda'}; lição que vira regra: ${outcome.lesson.trim()}`,
      );
    } catch {
      // Memória é apoio; o fechamento continua válido.
    }
    return cycle;
  }

  /** Placar purple p/ painel: cobertura ATT&CK e pontos cegos. */
  scoreboard(): PurpleScoreboard {
    const exercised = [...new Set(this.cycles.flatMap((c) => c.tactics))];
    const detected = [
      ...new Set(this.cycles.flatMap((c) => c.detectedTactics)),
    ];
    const blindSpots = exercised.filter((t) => !detected.includes(t));
    const containTimes = this.cycles
      .map((c) => c.minutesToContain)
      .filter((m): m is number => m !== undefined);
    return {
      cycles: this.cycles.length,
      incidents: this.cycles.filter((c) => c.kind === 'incidente').length,
      simulations: this.cycles.filter((c) => c.kind === 'simulacao-ofensiva')
        .length,
      attackCoveragePercent: exercised.length
        ? Math.round(
            (exercised.filter((t) => detected.includes(t)).length /
              exercised.length) *
              100,
          )
        : 0,
      exercisedTactics: exercised,
      detectedTactics: detected,
      blindSpots,
      averageMinutesToContain: containTimes.length
        ? Math.round(
            containTimes.reduce((sum, m) => sum + m, 0) / containTimes.length,
          )
        : null,
      detectionRules: this.cycles.reduce(
        (sum, c) => sum + c.detectionRules.length,
        0,
      ),
      recent: this.cycles.slice(-10).map((c) => ({ ...c })),
    };
  }
}

/** Resumo da ferramenta purple p/ prompt do investigador/social. */
export function incidentResponseBriefing(): string {
  return [
    'Ferramenta de contra-ataque e ataque simulado (purple team contínuo): ataque e defesa aprendem um com o outro. Contra-ataque é DEFENSIVO — detectar por comportamento, conter, isolar, preservar evidência, erradicar e recuperar, com dono e evidência por fase; nunca retaliar contra terceiro nem hackear de volta.',
    `Ataque só como simulação/red team autorizado, mapeado em MITRE ATT&CK (${MITRE_ATTACK_TACTICS.join(', ')}): autorização explícita, escopo/alvo/janela definidos pelo usuário, laboratório isolado ou alvo autorizado, sem coletar credencial real, sem dano, impacto externo sempre com autorização no painel, ferramenta bloqueada continua bloqueada. Cada tática exercitada já nasce com a expectativa de detecção da defesa.`,
    'Todo ciclo fecha com lição que vira regra de detecção candidata, conferida por quem não executou; o placar purple mede cobertura ATT&CK detectada, pontos cegos e tempo até conter. Ponto cego vira próximo treino autorizado, não motivo p/ sair do escopo.',
  ].join('\n');
}
