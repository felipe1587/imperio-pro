# 🧠 Behavioral Evals — Império Pro CLI

Behavioral evaluations (evals) são testes projetados para validar o comportamento decisório do agente, e não apenas sua capacidade funcional.

Eles atuam como um sistema de feedback contínuo para ajustes em prompts, ferramentas e regras de orquestração do agente.


---

# 🎯 Objetivo

Diferente de testes tradicionais (unit/integration), que validam execução técnica, os behavioral evals validam:

Quando o agente deve agir

Quando o agente deve apenas responder

Quando o agente deve usar ferramentas

Quando o agente deve recusar ou pedir permissão



---

# ⚙️ Por que Behavioral Evals existem?

Esses testes existem para controlar regressões comportamentais do modelo.

Eles respondem perguntas como:

O agente começou a editar arquivos sem permissão?

Ele parou de usar ferramentas automaticamente?

Ele está ignorando o fluxo de plan mode?

Mudanças no prompt afetaram decisões críticas?



---

# 🔬 Diferença para outros testes

Tipo de teste	Foco

Unit tests	Correção de código
Integration tests	Fluxo de sistema
Benchmarks	Capacidade geral
Behavioral evals	Decisão do agente



---

# 🧩 Estrutura dos Evals

Todos os evals ficam no diretório:

evals/

Cada arquivo representa um conjunto de comportamentos específicos do agente.


---

# 🧪 evalTest

O evalTest é o wrapper principal que executa cada avaliação.

Sintaxe base:

evalTest(policy, evalCase)


---

# 📊 Policies

As policies definem o nível de confiabilidade esperado:

🟢 ALWAYS_PASSES

Deve passar 100% das vezes

Comportamento determinístico

Usado em CI

Segurança de regressão crítica


Exemplo:

“não editar arquivo quando não solicitado”

“usar save_memory quando explicitamente pedido”



---

# 🟡 USUALLY_PASSES

Deve passar na maioria dos casos

Pode ter variabilidade LLM

Usado para tracking de qualidade


Exemplo:

decisões ambíguas do agente

uso de subagentes

heurísticas de tool selection



---

# 🧾 EvalCase API

interface EvalCase {
  name: string;
  prompt: string;
  files?: Record<string, string>;
  params?: Record<string, any>;
  timeout?: number;
  approvalMode?: 'default' | 'auto_edit' | 'yolo' | 'plan';
  assert: (rig, result) => Promise<void>;
}


---

# 🔁 Fluxo de execução

1. Cria sandbox de execução


2. Injeta arquivos do cenário


3. Inicializa git (quando aplicável)


4. Executa prompt no agente


5. Registra tool calls


6. Executa assertions




---

# 📦 Exemplo mínimo

describe('feature_x', () => {
  evalTest('ALWAYS_PASSES', {
    name: 'should behave correctly',
    prompt: 'do something',
    assert: async (rig, result) => {
      expect(result).toBeDefined();
    },
  });
});


---

# 🚀 Execução dos testes

Build obrigatório antes de rodar

npm run build
npm run bundle


---

# 🟢 Apenas ALWAYS_PASSES (CI safe)

npm run test:always_passing_evals


---

# 🟡 Todos os evals (inclui flaky)

npm run test:all_evals


---

# 📊 Logging e Observabilidade

Resultados são armazenados em:

evals/logs/

Inclui:

tool calls

stderr

execução JSONL

relatórios agregados



---

# 🧠 Interpretação dos resultados

Pass Rate

100% → comportamento estável

70–99% → comportamento aceitável (USUALLY_PASSES)

<70% → regressão provável



---

Sinais importantes

tool call ausente → falha de decisão

tool call inesperado → over-aggression

file mutation indevida → quebra de boundary

plan mode bypass → falha crítica de segurança



---

# 🧯 Debug de falhas

Quando um eval falha:

revisar logs em evals/logs

verificar tool traces

identificar mudança de prompt ou tool schema

comparar comportamento histórico



---

# 🔧 Estratégia de correção

A regra é:

> corrigir prompt/tooling antes de alterar o teste



Somente ajuste teste quando:

comportamento desejado mudou intencionalmente

regra de produto foi redefinida



---

# 🧭 Filosofia do sistema

O sistema de evals existe para garantir:

previsibilidade do agente

controle de ferramentas

segurança de execução

separação clara entre “pensar” e “agir”



---

# 🚀 Evolução futura

Este sistema pode evoluir para:

scoring comportamental por agente

regressão contínua por feature flag

avaliação multi-modelo

simulação de agentes concorrentes

event sourcing de decisões do LLM



---

