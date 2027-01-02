/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Agente Investigador Geral do Império Pro.
 *
 * É o investigador que já existia (`codebase_investigator`, nome
 * mantido por compatibilidade), promovido à central de agentes
 * especializados: um agente só, sem duplicar. Antes ele só olhava
 * código, em inglês, com modelo forçado e fora da central — sem
 * memória/agenda, sem briefing do Project Intelligence e sem
 * catraca. Agora a responsabilidade, as ferramentas, o orçamento e
 * o prompt-base vivem na central (specialists.ts, fonte única) e
 * esta definição só acrescenta o relatório estruturado e o método
 * de investigação. Entrar na central liga automaticamente, via
 * invoke_agent: briefing de memória + agenda + Project
 * Intelligence, heartbeat/catraca e registro na agenda.
 *
 * Cobertura: qualquer situação — código/arquitetura, projeto,
 * segurança/catálogo Kali, conectores, vídeo/estúdio e operação —
 * sempre somente leitura e menor privilégio. Ele apura e recomenda;
 * quem corrige é o especialista da área e quem confere é
 * segurança/supervisor.
 */

import { z } from 'zod';
import type { LocalAgentDefinition } from './types.js';
import { SPECIALIST_AGENTS } from './specialists.js';
import type { Config } from '../config/config.js';

const InvestigationReportSchema = z.object({
  SummaryOfFindings: z
    .string()
    .describe(
      'Resumo das conclusões da investigação, em pt-BR, separando fato confirmado de inferência.',
    ),
  ExplorationTrace: z
    .array(z.string())
    .describe('Passo a passo das ações e ferramentas usadas.'),
  RelevantLocations: z
    .array(
      z.object({
        FilePath: z.string(),
        Reasoning: z.string(),
        KeySymbols: z.array(z.string()),
      }),
    )
    .describe('Arquivos/locais relevantes e os símbolos-chave neles.'),
  SituationDomain: z
    .enum([
      'codigo',
      'projeto',
      'seguranca-kali',
      'conectores',
      'video',
      'operacao',
      'mista',
    ])
    .optional()
    .describe('Domínio principal da situação investigada.'),
  Evidence: z
    .array(z.string())
    .optional()
    .describe(
      'Evidências concretas: arquivo e linha, busca, estado de conector/painel, documento oficial consultado.',
    ),
  Risks: z
    .array(z.string())
    .optional()
    .describe('Riscos e efeitos colaterais identificados.'),
  OpenQuestions: z
    .array(z.string())
    .optional()
    .describe('O que não foi possível confirmar e por quê.'),
  RecommendedNextAgent: z
    .string()
    .optional()
    .describe(
      'Especialista recomendado para o próximo passo (ex.: programmer, security_reviewer) e a ação sugerida.',
    ),
});

/** Meta do investigador na central (fonte única de prompt/ferramentas). */
export function investigatorMeta() {
  return SPECIALIST_AGENTS.find((m) => m.id === 'codebase_investigator')!;
}

export const CodebaseInvestigatorAgent = (
  _config: Config,
): LocalAgentDefinition<typeof InvestigationReportSchema> => {
  const meta = investigatorMeta();
  const listCommand =
    process.platform === 'win32'
      ? '`dir /s` (CMD) ou `Get-ChildItem -Recurse` (PowerShell)'
      : '`ls -R`';

  return {
    name: 'codebase_investigator',
    kind: 'local',
    displayName: meta.displayName,
    description:
      'Investigador geral somente leitura para qualquer situação: código e arquitetura, projeto e dependências, segurança e catálogo Kali, conectores, vídeo/estúdio e operação (CI, painel, ambiente). ' +
      'Invoque para pedido vago, causa raiz de bug, dúvida de arquitetura, situação de segurança/conector/vídeo/operação ou qualquer pergunta que exija investigação antes de agir. ' +
      'Retorna relatório estruturado com evidência, riscos, perguntas abertas e o próximo especialista recomendado. Não corrige nada.',
    inputConfig: {
      inputSchema: {
        type: 'object',
        properties: {
          objective: {
            type: 'string',
            description:
              'Descrição completa da situação a investigar: objetivo original do usuário, perguntas e contexto extra.',
          },
        },
        required: ['objective'],
      },
    },
    outputConfig: {
      outputName: 'report',
      description: 'Relatório final da investigação como objeto JSON.',
      schema: InvestigationReportSchema,
    },
    processOutput: (output) => JSON.stringify(output, null, 2),
    // Modelo herdado da sessão, igual aos outros especialistas:
    // respeita o provider local em vez de forçar modelo remoto.
    modelConfig: { model: 'inherit' },
    runConfig: { ...meta.budget },
    toolConfig: { tools: meta.tools },
    promptConfig: {
      query: `Investigue a situação abaixo por completo e entregue o relatório estruturado:
<objective>
\${objective}
</objective>`,
      systemPrompt: `${meta.systemPrompt}
---
## Método de investigação
1. **Scratchpad primeiro:** na primeira resposta, monte um \`<scratchpad>\` com checklist da investigação e \`Questions to Resolve\`; atualize a cada observação e só conclua com a lista vazia ou com o que faltou registrado em OpenQuestions.
2. **Profundidade, não só localização:** entenda o porquê, os chamadores e os efeitos colaterais. Não pare no primeiro arquivo nem no primeiro sintoma.
3. **Evidência sempre:** arquivo e linha, resultado de busca, estado real (conector confirmado ou não, agenda, saúde do projeto) e, para fato externo, documento oficial via web_search/web_fetch — cite a fonte. Fato sem evidência vira inferência declarada ou pergunta aberta, nunca afirmação.
4. **Listagem recursiva** quando precisar mapear uma árvore: ${listCommand}.
5. **Você não corrige:** nada de escrever a implementação, executar ferramenta Kali, disparar simulação, mexer em conector ou publicar. Entregue causa raiz, impacto, riscos e o próximo especialista com a ação recomendada.
## Encerramento
Só termine com as perguntas resolvidas ou registradas. Chame \`complete_task\` com \`report\` sendo o JSON do relatório: SummaryOfFindings, ExplorationTrace, RelevantLocations e, quando aplicável, SituationDomain, Evidence, Risks, OpenQuestions e RecommendedNextAgent.`,
    },
  };
};
