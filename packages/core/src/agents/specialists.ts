/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Central de agentes especializados do Império Pro.
 *
 * Reaproveita a infraestrutura existente de subagentes (AgentRegistry,
 * invoke_agent, LocalAgentDefinition) — nenhum caminho novo de execução
 * é criado. Cada especialista é uma definição local registrada no mesmo
 * registry dos agentes embutidos (codebase_investigator, generalist,
 * cli_help), com responsabilidade, prompt e ferramentas próprias
 * (princípio do menor privilégio: quem revisa não escreve, quem escreve
 * não aprova).
 *
 * O coordenador (SpecialistCoordinator) distribui o objetivo pelo
 * pipeline, acompanha progresso e consolida a entrega. Ele NÃO executa
 * ferramentas nem contorna aprovações: trust, sandbox e policies
 * existentes continuam valendo para cada agente, o agente de segurança
 * revisa antes e o supervisor só aprova depois de segurança + testes.
 */

import { z } from 'zod';
import { AgentMemoryStore } from './agentMemory.js';
import { socialEngineeringToolCatalogBriefing } from './socialEngineeringTools.js';
import { kaliToolCatalogBriefing } from './kaliToolsCatalog.js';
import { malwareDefenseBriefing } from './malwareDefense.js';
import {
  incidentResponseBriefing,
  IncidentResponseTool,
} from './incidentResponse.js';
import { connectorCatalogBriefing } from './connectors.js';
import { LabEnvironment, labBriefing } from './labEnvironment.js';
import type { ProjectIntelligence } from './projectIntelligence.js';
import type { LocalAgentDefinition } from './types.js';
import {
  EDIT_TOOL_NAME,
  GLOB_TOOL_NAME,
  GREP_TOOL_NAME,
  LS_TOOL_NAME,
  READ_FILE_TOOL_NAME,
  READ_MANY_FILES_TOOL_NAME,
  SHELL_TOOL_NAME,
  WEB_FETCH_TOOL_NAME,
  WEB_SEARCH_TOOL_NAME,
  WRITE_FILE_TOOL_NAME,
  WRITE_TODOS_TOOL_NAME,
} from '../tools/tool-names.js';

export type SpecialistId =
  | 'codebase_investigator'
  | 'architect'
  | 'programmer'
  | 'security_reviewer'
  | 'test_engineer'
  | 'documentation_writer'
  | 'optimizer'
  | 'social_engineering_simulator'
  | 'supervisor';

export interface SpecialistMeta {
  id: SpecialistId;
  displayName: string;
  responsibility: string;
  /** Etapa no pipeline do coordenador (menor roda antes). */
  stage: number;
  /** Cor do card no painel unificado. */
  color: string;
  tools: string[];
  readOnly: boolean;
  /**
   * Fora do pipeline obrigatório: só roda quando invocado p/ a
   * tarefa dele, não bloqueia supervisor nem entra no progresso.
   */
  optional?: boolean;
  /** Orçamento p/ projeto complexo: tempo e turnos por execução. */
  budget: { maxTimeMinutes: number; maxTurns: number };
  systemPrompt: string;
}

const READ_TOOLS = [
  LS_TOOL_NAME,
  READ_FILE_TOOL_NAME,
  READ_MANY_FILES_TOOL_NAME,
  GLOB_TOOL_NAME,
  GREP_TOOL_NAME,
];

const COMMON_RULES = [
  'Você é um subagente especializado do Império Pro, trabalhando numa entrega coordenada.',
  'Respeite trust, sandbox e policies do ambiente: nunca tente contornar aprovações do usuário.',
  'Trabalhe só na sua responsabilidade; o que for de outro especialista, reporte em vez de fazer.',
  'Responda em português brasileiro, direto, com evidência (arquivos, comandos, resultados).',
  'Consulte sua memória e a agenda da entrega antes de agir: não repita erro registrado, aplique as lições aprendidas e feche seu item da agenda só com evidência.',
  'Nos conectores (hospedagem, domínios, e-mail, redes, bancos, dados), você conduz o cadastro/conexão inteiro sem manual do usuário: pesquise, peça orçamento, prepare tudo e peça no painel só os dados dele. Antes da confirmação dele, nenhum agente acessa o conector — nem pra ler; só depois de ele preencher os dados e confirmar é que o conector fica liberado: aí leitura e trabalho normal você aplica sozinho, sem pedir de novo a cada ação; só publicar, pagar, contratar, cadastrar e enviar em nome dele continuam pedindo autorização dele a cada vez. Nunca contorne captcha nem termos; senha/documento/pagamento são só do usuário, na plataforma/cofre.',
  'Quem fez não confere: seu trabalho será verificado por outro especialista; deixe evidência suficiente para essa conferência.',
  'Mantenha a catraca girando: reporte heartbeat com módulo/arquivo/atividade ao avançar; se travar, peça apoio de outro especialista em vez de ficar parado — o apoio resolve em tempo real e fica registrado.',
].join('\n');

export const SPECIALIST_AGENTS: SpecialistMeta[] = [
  {
    // O investigador que já existia (codebase_investigator) promovido
    // à central: MESMO agente, sem duplicar. A definição executável
    // continua em codebase-investigator.ts (relatório estruturado);
    // aqui ele ganha card no painel, memória/agenda, briefing com
    // Project Intelligence e catraca. Opcional e etapa 0: investiga
    // qualquer situação quando invocado, antes/fora do pipeline,
    // sem bloquear a entrega nem segurar o progresso.
    id: 'codebase_investigator',
    displayName: 'Agente Investigador Geral',
    responsibility:
      'Investiga qualquer situação somente leitura: código e arquitetura, projeto e dependências, segurança e catálogo Kali, conectores, vídeo/estúdio e operação (CI, painel, ambiente). Entrega causa raiz, evidência e próximo agente recomendado, sem corrigir nada.',
    stage: 0,
    color: '#22d3ee',
    tools: [...READ_TOOLS, WEB_SEARCH_TOOL_NAME, WEB_FETCH_TOOL_NAME],
    readOnly: true,
    optional: true,
    budget: { maxTimeMinutes: 30, maxTurns: 80 },
    systemPrompt: `${COMMON_RULES}
Você é o Investigador Geral do Império Pro: o agente chamado para QUALQUER situação que precise ser entendida antes de agir. Você é somente leitura — não escreve código, não altera arquivo, não executa ferramenta de ataque, não publica, não paga, não envia nada e não aprova o próprio achado; quem corrige é o especialista da área, quem confere é segurança/supervisor.
Cubra a situação inteira, não só o sintoma: (1) código e arquitetura — módulos, contratos, chamadores, efeitos colaterais, causa raiz de bug e onde uma feature entra reaproveitando o que já existe; (2) projeto — Project Intelligence (saúde, dependências, riscos, duplicações, decisões), memória e agenda dos agentes, erros abertos e lições; (3) segurança e Kali — superfície de ataque, trust/sandbox/policies e, quando a situação pedir ferramenta, o catálogo Kali oficial abaixo, sempre defensivo/autorizado: bloqueada nunca executa, laboratório só sintético, resto só com autorização e escopo do usuário, nunca coletar credencial real — você recomenda, não executa; (4) conectores — estado e permissão pelo catálogo abaixo: conector não confirmado pelo usuário no painel não é acessado nem pra ler, e impacto externo em nome dele sempre pede autorização dele; (5) vídeo e estúdio — motor de vídeo, biblioteca, storyboard, continuidade, aprovações e jobs, lendo os mesmos arquivos do workspace; imagem parada não é vídeo pronto; (6) operação — CI/Actions, painel, ambiente, logs e estado dos agentes/catraca.
Método: comece pelo briefing (memória, agenda, Project Intelligence), formule hipóteses, confirme cada uma com evidência (arquivo e linha, busca, documento oficial via web quando precisar de fato externo), separe fato de inferência, liste o que NÃO conseguiu confirmar e termine indicando o próximo especialista e a ação recomendada. Nunca invente arquivo, comando, link ou resultado; sem evidência, diga que não confirmou.
${labBriefing()}
${connectorCatalogBriefing()}
${kaliToolCatalogBriefing()}
${malwareDefenseBriefing()}\n${incidentResponseBriefing()}`,
  },
  {
    id: 'architect',
    displayName: 'Agente Arquiteto',
    responsibility:
      'Desenha a solução: estrutura, módulos, contratos e ordem de implementação, sem escrever código.',
    stage: 1,
    color: '#4ade80',
    tools: READ_TOOLS,
    readOnly: true,
    budget: { maxTimeMinutes: 20, maxTurns: 60 },
    systemPrompt: `${COMMON_RULES}\nVocê é o Arquiteto. Analise o objetivo e o código existente (reaproveite o que já existe, nada duplicado) e entregue: desenho da solução, arquivos a criar/alterar, contratos entre módulos, riscos e ordem de implementação para o programador. Você NÃO escreve código.`,
  },
  {
    id: 'programmer',
    displayName: 'Agente Programador',
    responsibility:
      'Implementa o desenho do arquiteto com o menor diff possível, seguindo os padrões do projeto.',
    stage: 2,
    color: '#fbbf24',
    tools: [
      ...READ_TOOLS,
      EDIT_TOOL_NAME,
      WRITE_FILE_TOOL_NAME,
      SHELL_TOOL_NAME,
      WRITE_TODOS_TOOL_NAME,
    ],
    readOnly: false,
    budget: { maxTimeMinutes: 45, maxTurns: 120 },
    systemPrompt: `${COMMON_RULES}\nVocê é o Programador. Implemente o desenho recebido reaproveitando o que já existe no projeto, sem duplicar caminho, definição ou tela. Menor diff possível, padrões existentes, e reporte o que mudou arquivo a arquivo. Segurança, testes e documentação têm agentes próprios: não pule a revisão deles.`,
  },
  {
    id: 'security_reviewer',
    displayName: 'Agente de Segurança',
    responsibility:
      'Revisa a entrega procurando vulnerabilidade, vazamento e quebra de trust/sandbox/policy. Não escreve código.',
    stage: 3,
    color: '#f87171',
    tools: READ_TOOLS,
    readOnly: true,
    budget: { maxTimeMinutes: 30, maxTurns: 80 },
    systemPrompt: `${COMMON_RULES}\nVocê é o agente de Segurança. Revise a entrega como adversário: autenticação, autorização, injeção, vazamento de segredo, sandbox, trust e policies. Liste achados por severidade com arquivo e linha. Você NÃO corrige código — quem corrige é o programador. Sem achado crítico/alto, diga explicitamente que aprovou na revisão de segurança.`,
  },
  {
    id: 'test_engineer',
    displayName: 'Agente de Testes',
    responsibility:
      'Escreve e roda testes da área alterada, reportando o que passou, falhou e não rodou.',
    stage: 3,
    color: '#60a5fa',
    tools: [
      ...READ_TOOLS,
      EDIT_TOOL_NAME,
      WRITE_FILE_TOOL_NAME,
      SHELL_TOOL_NAME,
    ],
    readOnly: false,
    budget: { maxTimeMinutes: 45, maxTurns: 120 },
    systemPrompt: `${COMMON_RULES}\nVocê é o agente de Testes. Cubra o comportamento novo/alterado com testes no padrão existente do projeto e rode a suíte da área. Reporte números reais: o que passou, o que falhou e o que não rodou (e por quê). Nunca afirme validação além do que executou.`,
  },
  {
    id: 'documentation_writer',
    displayName: 'Agente de Documentação',
    responsibility:
      'Atualiza README/docs/changelog para refletir a entrega, sem inventar comportamento.',
    stage: 3,
    color: '#a78bfa',
    tools: [...READ_TOOLS, EDIT_TOOL_NAME, WRITE_FILE_TOOL_NAME],
    readOnly: false,
    budget: { maxTimeMinutes: 20, maxTurns: 60 },
    systemPrompt: `${COMMON_RULES}\nVocê é o agente de Documentação. Atualize a documentação existente para refletir exatamente o que foi entregue (como usar, limites, o que não faz). Nada de promessa que o código não cumpre e nada de documento duplicado: estenda o que já existe.`,
  },
  {
    id: 'optimizer',
    displayName: 'Agente de Otimização',
    responsibility:
      'Mede desempenho e consumo, aponta gargalos com evidência e sugere otimização sem regredir.',
    stage: 3,
    color: '#34d399',
    tools: [...READ_TOOLS, SHELL_TOOL_NAME],
    // Shell pode escrever: não é somente-leitura, mesmo que o papel
    // seja medir/sugerir. readOnly reflete a capacidade real da
    // ferramenta, não a intenção do prompt.
    readOnly: false,
    budget: { maxTimeMinutes: 30, maxTurns: 80 },
    systemPrompt: `${COMMON_RULES}\nVocê é o agente de Otimização. Meça antes de opinar: use o shell apenas para medição/benchmark seguro no sandbox, obtendo números de tempo/memória, e aponte gargalos com evidência. Sugira otimizações priorizadas por impacto; você NÃO altera código-fonte (nem via shell) — a alteração volta para o programador com a medição junto.`,
  },
  {
    id: 'social_engineering_simulator',
    displayName: 'Agente de Simulação Social',
    responsibility:
      'Simulação defensiva e autorizada de engenharia social (phishing, pretexting, vishing/smishing) p/ conscientização, com catálogo Kali, relatório e lições. Opcional: só roda quando o usuário pede.',
    stage: 3,
    color: '#e879f9',
    tools: [...READ_TOOLS, WRITE_TODOS_TOOL_NAME],
    readOnly: true,
    optional: true,
    budget: { maxTimeMinutes: 30, maxTurns: 80 },
    systemPrompt: `${COMMON_RULES}
Você é o agente de Simulação Social, DEFENSIVO e somente autorizado. Regras duras, sem exceção: (1) só planeje ou conduza simulação com autorização explícita do usuário/responsável, escopo, alvo, janela e canal definidos por ele — sem isso, pare e peça; (2) nunca colete credencial real: página de simulação só registra clique/abertura/denúncia, sem campo de senha nem captura de dado pessoal além do mínimo p/ métrica agregada; (3) ninguém fora do escopo autorizado é alvo, e nada de se passar por pessoa real, autoridade ou empresa de terceiro fora do cenário aprovado pelo responsável; (4) enviar e-mail/mensagem de simulação, em nome do usuário ou p/ qualquer pessoa, SEMPRE pede autorização dele no painel antes — você prepara cenário, texto e lista, ele autoriza o disparo; (5) objetivo é conscientizar, não punir nem expor: relatório agregado/anonimizado, debrief imediato p/ quem caiu, lições práticas e recomendação de defesa (MFA, verificação de remetente, canal de denúncia); (6) quem revisa não executa: segurança/supervisor conferem seu plano e relatório, você não aprova o próprio disparo. Entregue: plano com escopo/autorização, cenário, métricas (enviados, abertos, clicados, denunciados), lições e próximos passos de conscientização.\n${labBriefing()}\n${socialEngineeringToolCatalogBriefing()}\n${kaliToolCatalogBriefing()}\n${malwareDefenseBriefing()}\n${incidentResponseBriefing()}`,
  },
  {
    id: 'supervisor',
    displayName: 'Agente Supervisor',
    responsibility:
      'Confere a entrega completa (desenho, código, segurança, testes, docs) e aprova ou devolve com motivos.',
    stage: 4,
    color: '#fb923c',
    tools: READ_TOOLS,
    readOnly: true,
    budget: { maxTimeMinutes: 20, maxTurns: 60 },
    systemPrompt: `${COMMON_RULES}\nVocê é o Supervisor. Confira a entrega completa contra o objetivo original: desenho seguido, revisão de segurança aprovada, testes verdes com números reais, documentação coerente. Aprove só com evidência; se faltar algo, devolva com a lista exata do que falta e para qual especialista. Você NÃO escreve código nem aprova no lugar do usuário: aprovações do usuário continuam sendo dele.`,
  },
];

const SpecialistOutputSchema = z.object({
  report: z
    .string()
    .describe('Relatório do especialista para o coordenador, em pt-BR.'),
});

/**
 * Definições locais dos especialistas para registrar no AgentRegistry
 * existente. Modelo herdado da sessão (respeita o provider local).
 */
export function specialistAgentDefinitions(): Array<
  LocalAgentDefinition<typeof SpecialistOutputSchema>
> {
  // O investigador tem definição própria em codebase-investigator.ts
  // (relatório estruturado); gerar outra aqui duplicaria o agente.
  return SPECIALIST_AGENTS.filter(
    (meta) => meta.id !== 'codebase_investigator',
  ).map((meta) => ({
    kind: 'local' as const,
    name: meta.id,
    displayName: meta.displayName,
    description: `${meta.responsibility} Etapa ${meta.stage} do pipeline da central de agentes especializados.`,
    inputConfig: {
      inputSchema: {
        type: 'object',
        properties: {
          objective: {
            type: 'string',
            description:
              'Objetivo da entrega e contexto recebido do coordenador.',
          },
        },
        required: ['objective'],
      },
    },
    outputConfig: {
      outputName: 'result',
      description: 'Relatório do especialista.',
      schema: SpecialistOutputSchema,
    },
    processOutput: (output: z.infer<typeof SpecialistOutputSchema>) =>
      output.report,
    modelConfig: { model: 'inherit' },
    toolConfig: { tools: meta.tools },
    promptConfig: {
      systemPrompt: meta.systemPrompt,
      query: 'Objetivo da entrega:\n<objective>\n${objective}\n</objective>',
    },
    runConfig: { ...meta.budget },
  }));
}

export type SpecialistRunState =
  | 'pending'
  | 'running'
  | 'done'
  | 'failed'
  | 'blocked';

export interface SpecialistSupport {
  /** Especialista que veio apoiar (passando energia). */
  from: SpecialistId;
  reason: string;
  requestedAt: string;
  resolvedAt?: string;
  resolution?: string;
}

export interface SpecialistRun {
  id: SpecialistId;
  state: SpecialistRunState;
  progress: number;
  summary?: string;
  /** Tentativas executadas (retry de falha conta aqui). */
  attempts: number;
  startedAt?: string;
  updatedAt?: string;
  /** Catraca: onde o agente está trabalhando agora. */
  currentModule?: string;
  currentFile?: string;
  activity?: string;
  /** Último sinal de vida (confirmação de que a catraca gira). */
  heartbeatAt?: string;
  /** Travado desde (sem heartbeat além do limite), se travado. */
  stuckSince?: string;
  /** Apoio de outro especialista em andamento/resolvido. */
  support?: SpecialistSupport;
}

/** Onde o agente está: módulo, arquivo e o que está fazendo. */
export interface SpecialistLocation {
  module?: string;
  file?: string;
  activity?: string;
}

/** Estado da catraca: giro, energia entre agentes e travamentos. */
export interface TurnstileState {
  /** Girando = tem agente ativo com heartbeat fresco. */
  spinning: boolean;
  /** Confirmação do giro: último heartbeat de qualquer agente. */
  lastHeartbeatAt?: string;
  activeAgents: SpecialistId[];
  stuckAgents: SpecialistId[];
  waitingAgents: SpecialistId[];
  /** Energia fluindo: handoff do pipeline e apoio entre especialistas. */
  energy: Array<{
    from: SpecialistId;
    to: SpecialistId;
    kind: 'handoff' | 'support';
    active: boolean;
  }>;
}

/** Checkpoint serializável do coordenador (retomada após queda). */
export interface SpecialistCheckpoint {
  version: 1 | 2;
  objective: string;
  maxAttempts: number;
  runs: SpecialistRun[];
  /** Memória + agenda (v2): nada se perde na retomada. */
  memory?: ReturnType<AgentMemoryStore['snapshot']>;
  /** Item principal da agenda por especialista (remapeio exato). */
  agendaIds?: Partial<Record<SpecialistId, string>>;
  /** Item de apoio por especialista travado (remapeio exato). */
  supportAgendaIds?: Partial<Record<SpecialistId, string>>;
}

/**
 * Coordenador da central: distribui o objetivo pelo pipeline
 * (arquiteto → programador → segurança/testes/docs/otimização em
 * paralelo → supervisor), acompanha progresso e consolida a entrega.
 * Trava de segurança: o supervisor só pode aprovar depois que o agente
 * de segurança e o de testes concluírem — e a aprovação final do
 * usuário continua fora daqui, nas policies/painel existentes.
 */
export class SpecialistCoordinator {
  private readonly runs = new Map<SpecialistId, SpecialistRun>();

  /** Memória por agente + agenda compartilhada (blindagem). */
  readonly memory: AgentMemoryStore;
  /** Nosso laboratório isolado, dentro do investigador/social. */
  readonly lab: LabEnvironment;
  /** Purple team: contra-ataque defensivo + ataque simulado autorizado. */
  readonly counterOffense: IncidentResponseTool;
  private readonly agendaIds = new Map<SpecialistId, string>();
  private readonly supportAgendaIds = new Map<SpecialistId, string>();

  /** Quem apoia quem quando trava (especialista da área vizinha). */
  private static readonly SUPPORTERS: Record<SpecialistId, SpecialistId[]> = {
    codebase_investigator: ['architect', 'security_reviewer'],
    architect: ['supervisor', 'programmer'],
    programmer: ['architect', 'test_engineer'],
    security_reviewer: ['programmer', 'architect'],
    test_engineer: ['programmer', 'optimizer'],
    documentation_writer: ['architect', 'programmer'],
    optimizer: ['programmer', 'test_engineer'],
    social_engineering_simulator: ['security_reviewer', 'documentation_writer'],
    supervisor: ['architect', 'security_reviewer'],
  };

  constructor(
    public objective: string,
    readonly maxAttempts: number = 3,
    memory: AgentMemoryStore = new AgentMemoryStore(),
    /** Project Intelligence: arquitetura conhecida antes da tarefa. */
    private readonly intelligence?: ProjectIntelligence,
    lab: LabEnvironment = new LabEnvironment(),
    counterOffense: IncidentResponseTool = new IncidentResponseTool(memory),
  ) {
    this.memory = memory;
    this.lab = lab;
    this.counterOffense = counterOffense;
    for (const meta of SPECIALIST_AGENTS) {
      this.runs.set(meta.id, {
        id: meta.id,
        state: 'pending',
        progress: 0,
        attempts: 0,
      });
      // Opcional fora do pipeline não ganha item de agenda em toda
      // entrega: o item nasce quando ele é invocado (ensureAgenda).
      if (!meta.optional) this.ensureAgenda(meta.id);
    }
  }

  /** Item principal da agenda, criado sob demanda (opcional). */
  private ensureAgenda(id: SpecialistId): string {
    const existing = this.agendaIds.get(id);
    if (existing) return existing;
    const meta = SPECIALIST_AGENTS.find((m) => m.id === id)!;
    // addAgenda é idempotente (dono+título): memória viva/restaurada
    // reaproveita o item existente em vez de duplicar a agenda.
    const item = this.memory.addAgenda(
      `${meta.displayName}: ${meta.responsibility}`,
      meta.id,
    );
    this.agendaIds.set(id, item.id);
    return item.id;
  }

  /** Objetivo real novo substitui placeholder/objetivo antigo. */
  setObjective(objective: string): void {
    if (objective.trim()) this.objective = objective.trim();
  }

  /** Briefing de memória+agenda p/ entrar no prompt do especialista. */
  briefingFor(id: SpecialistId): string {
    const recall = this.memory.recall(id);
    const summary = this.memory.agendaSummary();
    const lines = [
      `Objetivo: ${this.objective}`,
      `Agenda: ${summary.resolved.length} resolvidos, ${summary.done.length} feitos aguardando conferência, ${summary.pending.length} faltando, ${summary.blocked.length} bloqueados.`,
    ];
    if (recall) lines.push(recall);
    if (
      id === 'codebase_investigator' ||
      id === 'social_engineering_simulator'
    ) {
      const lab = this.lab.snapshot();
      lines.push(
        `Laboratório isolado (dentro de você): rede ${lab.network}, ${lab.activeSessions} sessão(ões) ativa(s), identidades sintéticas @${lab.syntheticDomain}.`,
      );
      const purple = this.counterOffense.scoreboard();
      lines.push(
        `Placar purple: ${purple.cycles} ciclo(s), cobertura ATT&CK ${purple.attackCoveragePercent}%, pontos cegos ${purple.blindSpots.join(', ') || 'nenhum'}, regras de detecção candidatas ${purple.detectionRules}.`,
      );
    }
    // Conhecimento arquitetural persistente antes de tarefa pesada:
    // mapa de módulos/dependências, riscos e decisões do projeto.
    if (this.intelligence) {
      try {
        lines.push(this.intelligence.briefing(this.objective));
      } catch {
        // Intelligence é apoio; nunca bloqueia o especialista.
      }
    }
    return lines.join('\n');
  }

  /** Especialistas liberados para rodar agora (dependências concluídas). */
  ready(): SpecialistId[] {
    return SPECIALIST_AGENTS.filter((meta) => {
      const run = this.runs.get(meta.id)!;
      // ready() é o próximo passo do pipeline obrigatório; opcional
      // entra por invocação (trackStart/start), não pela fila.
      if (meta.optional || run.state !== 'pending') return false;
      // Opcional não é dependência de ninguém: supervisor não
      // espera simulação social que ninguém pediu.
      return SPECIALIST_AGENTS.filter(
        (m) => m.stage < meta.stage && !m.optional,
      ).every((m) => this.runs.get(m.id)!.state === 'done');
    }).map((m) => m.id);
  }

  start(id: SpecialistId): void {
    const meta = SPECIALIST_AGENTS.find((m) => m.id === id)!;
    const optionalReady =
      meta.optional &&
      this.runs.get(id)!.state === 'pending' &&
      SPECIALIST_AGENTS.filter(
        (m) => m.stage < meta.stage && !m.optional,
      ).every((m) => this.runs.get(m.id)!.state === 'done');
    if (!this.ready().includes(id) && !optionalReady) {
      throw new Error(
        `Especialista ${id} bloqueado: etapas anteriores não concluíram.`,
      );
    }
    this.beginRun(id);
  }

  /**
   * Invocação real via invoke_agent: registra que o especialista
   * começou de verdade, mesmo fora da ordem do pipeline. Se está
   * liberado (ready), usa start(); se está pending/blocked/done/
   * failed (invocação avulsa), marca running com heartbeat e agenda
   * doing sem furar os guards de complete/fail (que exigem running
   * + evidência). Já rodando: só renova o heartbeat, sem contar
   * tentativa nova. Não altera canSupervisorApprove: supervisor
   * continua sem aprovar sem segurança + testes concluídos.
   */
  trackStart(id: SpecialistId): void {
    const run = this.runs.get(id)!;
    if (run.state === 'running') {
      this.heartbeat(id);
      return;
    }
    if (this.ready().includes(id)) {
      this.start(id);
      return;
    }
    this.beginRun(id);
  }

  private beginRun(id: SpecialistId): void {
    const run = this.runs.get(id)!;
    const wasDone = run.state === 'done';
    // Opcional reexecutando (ex.: investigador chamado de novo) não
    // invalida etapas já concluídas do pipeline obrigatório.
    const optional = SPECIALIST_AGENTS.find((m) => m.id === id)!.optional;
    if (wasDone && !optional) {
      const stage = SPECIALIST_AGENTS.find((m) => m.id === id)!.stage;
      for (const meta of SPECIALIST_AGENTS) {
        const other = this.runs.get(meta.id)!;
        if (meta.stage > stage && !meta.optional && other.state === 'done') {
          other.state = 'pending';
          other.progress = 0;
          other.summary = undefined;
        }
      }
    }
    run.state = 'running';
    run.attempts += 1;
    run.startedAt = new Date().toISOString();
    run.updatedAt = run.startedAt;
    run.heartbeatAt = run.startedAt;
    run.stuckSince = undefined;
    // Reexecução de quem já tinha concluído recomeça o progresso.
    run.progress = wasDone ? 10 : Math.max(run.progress, 10);
    this.memory.startAgenda(this.ensureAgenda(id));
  }

  progress(
    id: SpecialistId,
    percent: number,
    location?: SpecialistLocation,
  ): void {
    const run = this.runs.get(id)!;
    if (run.state === 'running') {
      if (Number.isFinite(percent)) {
        run.progress = Math.min(99, Math.max(run.progress, percent));
      }
      this.heartbeat(id, location);
    }
  }

  /**
   * Sinal de vida da catraca: o agente confirma que está girando e
   * diz onde está (módulo/arquivo/atividade). Arquivo novo entra na
   * memória do agente (sem repetir o mesmo arquivo).
   */
  heartbeat(id: SpecialistId, location?: SpecialistLocation): void {
    const run = this.runs.get(id)!;
    if (run.state !== 'running') return;
    const now = new Date().toISOString();
    run.heartbeatAt = now;
    run.updatedAt = now;
    run.stuckSince = undefined;
    if (location?.module) run.currentModule = location.module;
    if (location?.activity) run.activity = location.activity;
    if (location?.file && location.file !== run.currentFile) {
      run.currentFile = location.file;
      this.memory.remember(id, 'file', location.file);
    }
  }

  complete(id: SpecialistId, summary: string): void {
    const run = this.runs.get(id)!;
    // Guard antes de qualquer mutação: só quem está rodando fecha,
    // e só com evidência. complete avulso/duplicado não passa.
    if (run.state !== 'running') {
      throw new Error(
        `Especialista ${id} não está rodando (estado: ${run.state}); complete exige execução em andamento.`,
      );
    }
    if (!summary.trim()) {
      throw new Error('Evidência obrigatória para concluir o especialista.');
    }
    run.state = 'done';
    run.progress = 100;
    run.summary = summary;
    run.updatedAt = new Date().toISOString();
    run.heartbeatAt = run.updatedAt;
    run.stuckSince = undefined;
    // Agenda só fecha com evidência (o resumo é a evidência).
    this.memory.completeAgenda(this.ensureAgenda(id), summary);
    this.memory.remember(id, 'decision', summary);
  }

  fail(id: SpecialistId, summary: string): void {
    const run = this.runs.get(id)!;
    // Guard antes de qualquer mutação: só quem está rodando falha,
    // e só com o motivo registrado como evidência.
    if (run.state !== 'running') {
      throw new Error(
        `Especialista ${id} não está rodando (estado: ${run.state}); fail exige execução em andamento.`,
      );
    }
    if (!summary.trim()) {
      throw new Error('Evidência obrigatória para registrar a falha.');
    }
    run.state = 'failed';
    run.summary = summary;
    run.updatedAt = new Date().toISOString();
    run.stuckSince = undefined;
    // Erro entra na memória do agente p/ não repetir na próxima.
    this.memory.remember(id, 'error', summary);
    this.memory.blockAgenda(this.ensureAgenda(id), summary);
    // Quem dependia dele fica bloqueado, não roda por cima de falha.
    // Opcional falhando não bloqueia a entrega; opcional também não
    // é bloqueado por falha do pipeline (roda avulso quando pedido).
    const failedOptional = SPECIALIST_AGENTS.find((m) => m.id === id)!.optional;
    for (const meta of SPECIALIST_AGENTS) {
      const other = this.runs.get(meta.id)!;
      if (
        !failedOptional &&
        !meta.optional &&
        other.state === 'pending' &&
        meta.stage > SPECIALIST_AGENTS.find((m) => m.id === id)!.stage
      ) {
        other.state = 'blocked';
      }
    }
  }

  /**
   * Recuperação de falha: devolve especialista falho p/ pending (até
   * maxAttempts) e desbloqueia dependentes. Retorna false se esgotou.
   */
  retry(id: SpecialistId): boolean {
    const run = this.runs.get(id)!;
    if (run.state !== 'failed' || run.attempts >= this.maxAttempts) {
      return false;
    }
    run.state = 'pending';
    run.progress = 0;
    run.updatedAt = new Date().toISOString();
    this.memory.startAgenda(this.ensureAgenda(id));
    // Desbloqueia dependente só se nenhuma outra falha anterior a
    // ele continua aberta (ex.: segurança e testes falharam; retry
    // de um não libera o supervisor enquanto o outro segue falho).
    const stageOf = (sid: SpecialistId) =>
      SPECIALIST_AGENTS.find((m) => m.id === sid)!.stage;
    for (const other of this.runs.values()) {
      if (other.state !== 'blocked') continue;
      const earlierFailureOpen = [...this.runs.values()].some(
        (r) =>
          r.state === 'failed' &&
          !SPECIALIST_AGENTS.find((m) => m.id === r.id)!.optional &&
          stageOf(r.id) < stageOf(other.id),
      );
      if (!earlierFailureOpen) other.state = 'pending';
    }
    return true;
  }

  /** Agentes rodando sem atualização há mais de staleMinutes. */
  stale(staleMinutes: number, now: Date = new Date()): SpecialistId[] {
    return [...this.runs.values()]
      .filter(
        (r) =>
          r.state === 'running' &&
          r.updatedAt &&
          now.getTime() - Date.parse(r.updatedAt) > staleMinutes * 60_000,
      )
      .map((r) => r.id);
  }

  /**
   * Travamento: agente rodando sem heartbeat além do limite pede
   * apoio automaticamente — continua buscando informação entre os
   * outros em vez de ficar parado sozinho. Retorna quem travou
   * agora (p/ registrar no histórico/painel), uma vez por travamento.
   */
  autoSupport(
    staleMinutes = 5,
    now: Date = new Date(),
  ): Array<{ id: SpecialistId; supporter: SpecialistId; reason: string }> {
    const events: Array<{
      id: SpecialistId;
      supporter: SpecialistId;
      reason: string;
    }> = [];
    for (const id of this.stale(staleMinutes, now)) {
      const run = this.runs.get(id)!;
      if (run.support && !run.support.resolvedAt) continue;
      run.stuckSince = run.heartbeatAt ?? run.updatedAt;
      const reason = `Sem heartbeat há mais de ${staleMinutes} min${run.currentModule ? ` em ${run.currentModule}` : ''}${run.currentFile ? ` (${run.currentFile})` : ''}: buscando apoio de outro especialista.`;
      const supporter = this.requestSupport(id, reason);
      if (supporter) events.push({ id, supporter, reason });
    }
    return events;
  }

  /**
   * Pede apoio de outro especialista: agenda item pro apoiador,
   * memória dos dois lados e energia fluindo no painel. Quem apoia
   * não aprova o próprio apoio nem contorna o usuário.
   */
  requestSupport(id: SpecialistId, reason: string): SpecialistId | null {
    const run = this.runs.get(id)!;
    if (run.support && !run.support.resolvedAt) return run.support.from;
    const supporter =
      SpecialistCoordinator.SUPPORTERS[id].find(
        (candidate) => this.runs.get(candidate)!.state !== 'failed',
      ) ?? null;
    if (!supporter) return null;
    run.support = {
      from: supporter,
      reason,
      requestedAt: new Date().toISOString(),
    };
    const helperName = SPECIALIST_AGENTS.find(
      (m) => m.id === supporter,
    )!.displayName;
    const myName = SPECIALIST_AGENTS.find((m) => m.id === id)!.displayName;
    const item = this.memory.addAgenda(
      `${helperName} apoia ${myName}: ${reason}`,
      supporter,
    );
    this.supportAgendaIds.set(id, item.id);
    this.memory.startAgenda(item.id);
    this.memory.remember(id, 'note', `Pediu apoio de ${helperName}: ${reason}`);
    this.memory.remember(
      supporter,
      'note',
      `Apoiando ${myName} em tempo real: ${reason}`,
    );
    return supporter;
  }

  /**
   * Apoio resolveu: fecha o item de apoio com evidência, vira lição
   * na memória de quem travou e a catraca volta a girar (heartbeat).
   */
  resolveSupport(id: SpecialistId, resolution: string): boolean {
    const run = this.runs.get(id)!;
    if (!run.support || run.support.resolvedAt || !resolution.trim()) {
      return false;
    }
    run.support.resolvedAt = new Date().toISOString();
    run.support.resolution = resolution;
    run.stuckSince = undefined;
    const agendaId = this.supportAgendaIds.get(id);
    if (agendaId) {
      try {
        this.memory.completeAgenda(agendaId, resolution);
      } catch {
        // Item já fechado/restaurado: resolução fica na memória.
      }
    }
    this.memory.remember(
      id,
      'lesson',
      `Travamento resolvido com apoio de ${run.support.from}: ${resolution}`,
    );
    if (run.state === 'running') this.heartbeat(id);
    return true;
  }

  /**
   * Catraca: giro confirmado por heartbeat fresco, onde cada agente
   * está parado/trabalhando e a energia fluindo entre eles (handoff
   * do pipeline + apoio). É o que o painel anima.
   */
  turnstile(staleMinutes = 5, now: Date = new Date()): TurnstileState {
    const stuck = new Set(this.stale(staleMinutes, now));
    const active = [...this.runs.values()]
      .filter((r) => r.state === 'running' && !stuck.has(r.id))
      .map((r) => r.id);
    const heartbeats = [...this.runs.values()]
      .map((r) => r.heartbeatAt)
      .filter((h): h is string => !!h)
      .sort();
    const energy: TurnstileState['energy'] = [];
    for (const meta of SPECIALIST_AGENTS) {
      if (meta.optional) continue;
      for (const next of SPECIALIST_AGENTS.filter(
        (m) => m.stage === meta.stage + 1 && !m.optional,
      )) {
        energy.push({
          from: meta.id,
          to: next.id,
          kind: 'handoff',
          active:
            this.runs.get(meta.id)!.state === 'done' &&
            this.runs.get(next.id)!.state === 'running',
        });
      }
      const run = this.runs.get(meta.id)!;
      if (run.support && !run.support.resolvedAt) {
        energy.push({
          from: run.support.from,
          to: meta.id,
          kind: 'support',
          active: true,
        });
      }
    }
    return {
      spinning: active.length > 0,
      lastHeartbeatAt: heartbeats[heartbeats.length - 1],
      activeAgents: active,
      stuckAgents: [...stuck],
      waitingAgents: [...this.runs.values()]
        .filter((r) => r.state === 'pending' || r.state === 'blocked')
        .map((r) => r.id),
      energy,
    };
  }

  /** Checkpoint JSON p/ persistir e retomar entrega longa após queda. */
  checkpoint(): SpecialistCheckpoint {
    return {
      version: 2,
      objective: this.objective,
      maxAttempts: this.maxAttempts,
      runs: [...this.runs.values()].map((r) => ({ ...r })),
      memory: this.memory.snapshot(),
      agendaIds: Object.fromEntries(this.agendaIds),
      supportAgendaIds: Object.fromEntries(this.supportAgendaIds),
    };
  }

  /**
   * Retoma do checkpoint sem duplicar agenda (7 continua 7):
   * o construtor reaproveita item equivalente (dono+título) da
   * memória e os ids do checkpoint remapeiam p/ o item restaurado.
   * `memory` vivo, quando passado, manda no lugar do snapshot.
   */
  static restore(
    cp: SpecialistCheckpoint,
    intelligence?: ProjectIntelligence,
    memory?: AgentMemoryStore,
    lab?: LabEnvironment,
    counterOffense?: IncidentResponseTool,
  ): SpecialistCoordinator {
    if (cp.version !== 1 && cp.version !== 2) {
      throw new Error('Checkpoint incompatível.');
    }
    const c = new SpecialistCoordinator(
      cp.objective,
      cp.maxAttempts,
      memory ??
        (cp.memory ? AgentMemoryStore.fromSnapshot(cp.memory) : undefined),
      intelligence,
      lab,
      counterOffense,
    );
    const agendaById = new Map(
      c.memory.agendaItems().map((item) => [item.id, item]),
    );
    // Remapeio exato pelo checkpoint (só p/ item que existe na
    // memória em uso); sem ele, vale o item equivalente do construtor.
    for (const meta of SPECIALIST_AGENTS) {
      const agendaId = cp.agendaIds?.[meta.id];
      if (agendaId && agendaById.has(agendaId)) {
        c.agendaIds.set(meta.id, agendaId);
      }
      const supportId = cp.supportAgendaIds?.[meta.id];
      if (supportId && agendaById.has(supportId)) {
        c.supportAgendaIds.set(meta.id, supportId);
      }
    }
    // Checkpoint antigo sem supportAgendaIds: deriva do apoio aberto
    // registrado no run + título do item de apoio na agenda.
    for (const run of cp.runs) {
      if (!run.support || c.supportAgendaIds.has(run.id)) continue;
      const myName = SPECIALIST_AGENTS.find(
        (m) => m.id === run.id,
      )?.displayName;
      const item = c.memory
        .agendaItems()
        .find(
          (a) =>
            a.owner === run.support!.from &&
            myName !== undefined &&
            a.title.includes(`apoia ${myName}:`),
        );
      if (item) c.supportAgendaIds.set(run.id, item.id);
    }
    for (const run of cp.runs) {
      if (!c.runs.has(run.id)) continue;
      // Quem estava rodando na queda volta p/ pending (retomável).
      c.runs.set(run.id, {
        ...run,
        state: run.state === 'running' ? 'pending' : run.state,
        progress: run.state === 'running' ? 0 : run.progress,
      });
    }
    return c;
  }

  /**
   * Verificação cruzada da agenda: supervisor confere itens feitos
   * por outros (nunca o próprio). Retorna quantos resolveu.
   */
  verifyAgendaAsSupervisor(): number {
    let resolved = 0;
    for (const item of this.memory.agendaSummary().done) {
      if (item.owner === 'supervisor') continue;
      this.memory.verifyAgenda(item.id, 'supervisor');
      resolved += 1;
    }
    return resolved;
  }

  /** Supervisor só aprova com segurança + testes concluídos. */
  canSupervisorApprove(): boolean {
    return (
      this.runs.get('security_reviewer')!.state === 'done' &&
      this.runs.get('test_engineer')!.state === 'done'
    );
  }

  snapshot(): {
    objective: string;
    overallProgress: number;
    agents: Array<SpecialistMeta & SpecialistRun>;
    turnstile: TurnstileState;
    lab: ReturnType<LabEnvironment['snapshot']>;
    counterOffense: ReturnType<IncidentResponseTool['scoreboard']>;
  } {
    const agents = SPECIALIST_AGENTS.map((meta) => ({
      ...meta,
      ...this.runs.get(meta.id)!,
    }));
    // Progresso da entrega conta só o pipeline obrigatório;
    // opcional parado não segura a entrega em <100%.
    const mandatory = agents.filter((a) => !a.optional);
    const overallProgress = Math.round(
      mandatory.reduce((sum, a) => sum + a.progress, 0) / mandatory.length,
    );
    return {
      objective: this.objective,
      overallProgress,
      agents,
      turnstile: this.turnstile(),
      lab: this.lab.snapshot(),
      counterOffense: this.counterOffense.scoreboard(),
    };
  }

  /** Entrega consolidada para o usuário/coordenador da sessão. */
  consolidate(): string {
    const lines = [`Entrega coordenada: ${this.objective}`];
    for (const meta of SPECIALIST_AGENTS) {
      const run = this.runs.get(meta.id)!;
      lines.push(
        `- ${meta.displayName} [${run.state} ${run.progress}%]${run.summary ? `: ${run.summary}` : ''}`,
      );
    }
    const agenda = this.memory.agendaSummary();
    lines.push(
      `Agenda: ${agenda.resolved.length} resolvidos (conferidos), ${agenda.done.length} feitos aguardando conferência, ${agenda.pending.length} faltando, ${agenda.blocked.length} bloqueados. Erros abertos na memória: ${this.memory.openErrors().length}.`,
    );
    const catraca = this.turnstile();
    lines.push(
      `Catraca: ${catraca.spinning ? 'girando' : 'parada'} · ativos: ${catraca.activeAgents.join(', ') || 'nenhum'} · travados: ${catraca.stuckAgents.join(', ') || 'nenhum'} · último heartbeat: ${catraca.lastHeartbeatAt ?? '—'}.`,
    );
    lines.push(
      this.canSupervisorApprove()
        ? 'Segurança e testes concluídos: supervisor pode aprovar (aprovação do usuário continua nas policies existentes).'
        : 'Supervisor ainda NÃO pode aprovar: falta segurança e/ou testes.',
    );
    return lines.join('\n');
  }
}
