# Império Pro — Enterprise Runtime Release Notes (v0.27.0)

Released: February 3, 2026
Latest stable release: v0.27.0
Recommended for production deployments


---

Install (Stable Runtime)

npm install -g @imperio/imperio-pro


---

# Highlights

Event-Driven Architecture (Core Evolution)

O runtime do Império Pro agora opera com um scheduler totalmente orientado a eventos, melhorando throughput, previsibilidade e isolamento de execução.

Inclui:

Migração completa de fluxos não-interativos para scheduler event-driven

Sub-agentes operando sob execução coordenada por eventos

Redução de latência em pipelines de tool execution



---

## Enhanced Execution Experience

Melhorias significativas na camada de interface e execução:

Sistema de fila de confirmações de execução

Suporte a expansão e colapso de payloads grandes

Melhor estabilidade em diálogos de configuração

Redução de jitter em estados de UI e input handling



---

Agent System Stabilization

O sistema de agentes foi consolidado em produção:

Agent Skills promovidos para estabilidade full production

Sub-agentes agora utilizam JSON Schema strict validation

Introdução do AgentRegistry global

Rastreabilidade completa de execução por agente



---

New /rewind Command

Novo comando de runtime:

/rewind

Permite:

Navegação reversa no histórico de execução

Reconstituição de estado anterior via event replay

Auditoria temporal de decisões do sistema



---

# Shell & File System Improvements

Melhorias na camada de execução local:

Output de shell otimizado para streaming incremental

Tratamento robusto de erros de disco cheio

Correções no tracking de paths já registrados

Redução de falhas em ambientes containerizados



---

# Linux / Cross-Platform Input Layer

Suporte aprimorado para clipboard em Wayland e X11

Pipeline de entrada de imagem e texto unificado

Normalização de eventos de input em múltiplos ambientes



---

# Core System Changes

Scheduler (Event-Driven Core)

Substituição completa do executor legado

Execução baseada em eventos imutáveis

Garantia de ordem determinística por stream de eventos

Prevenção de re-publicação de eventos obsoletos



---

# Hook System (Security & Extensibility)

Hooks migrados para sistema unificado de execução

Contexto isolado por invocação

Validação estrutural de payloads de entrada

Proteção contra injeção de contexto



---

# Agent Registry

Registro centralizado de todos os agentes ativos

Descoberta dinâmica de sub-agentes

Integração com sistema de extensões

Suporte a lifecycle completo (init → execute → terminate)



---

# Plan & Workflow Engine

Suporte a workflows recursivos e multi-stage

IDs de execução rastreáveis por cadeia de eventos

Sistema de aprovação configurável (approval modes)

Persistência de planos em storage externo



---

## Security & Policy Layer

Zero Trust Execution Model

Nenhum componente executa sem validação explícita.

Políticas aplicadas antes, durante e após execução

Isolamento total entre agentes

Controle de fluxo de dados sensíveis



---

## Policy Engine Enhancements

ABAC + RBAC híbrido

Controle de recursos (CPU, memória, tempo)

Auditoria completa baseada em eventos

Enforcement determinístico



---

# Observability

Sistema totalmente observável por design:

Event tracing completo (end-to-end)

Logs estruturados baseados em JSON events

Replay de execução (time-travel debugging)

Métricas de performance por agente



---

# Failure Handling

Retry determinístico baseado em política

Circuit breakers para loops de falha

Fallback automático de agentes

Recuperação via replay de eventos



---

# Scalability Improvements

Runtime stateless → horizontal scaling ilimitado

Partitionamento de event streams por domínio

Execução efêmera de agentes sob demanda

Isolamento completo de workloads concorrentes



---

## Full Changelog (v0.26 → v0.27)

Migração para scheduler event-driven

Agent Skills estabilizados em produção

AgentRegistry implementado e integrado ao runtime

Sub-agents com schema validation obrigatório

Hooks system unificado e reforçado

Otimização de shell output streaming

Correções em detecção de paths duplicados

Melhorias em UX de confirmação de tools

Suporte expandido a clipboard Linux (Wayland/X11)

Implementação do /rewind command

Refatoração completa de execução não-interativa

Correções de estabilidade em scheduler e UI state

Persistência de planos de execução

Melhoria em error handling de storage e runtime



---

## Summary

Império Pro v0.27.0 consolida o sistema como:

Runtime 100% event-driven

Arquitetura de agentes determinística e rastreável

Sistema de execução policy-first e sandboxed

Plataforma pronta para escala enterprise distribuída


