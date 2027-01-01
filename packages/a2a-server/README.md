# Imperio Pro A2A Server

## All code in this package is experimental and under active development

This package contains the A2A server implementation for the Imperio Pro.

## Authentication

The server fails closed: it refuses to start unless `CODER_AGENT_AUTH_TOKEN` is
set in the server process environment to a token of at least 16 characters.
There is no default or example token, because this server can create tasks and
execute agent commands.

Generate a token and export it before starting the server:

```sh
export CODER_AGENT_AUTH_TOKEN="$(openssl rand -hex 32)"
npm run start:a2a-server
```

The token is read from the server environment only, not from a workspace `.env`
file, so a checked-out repository cannot define the credential that protects the
agent running against it.

Clients must send the token on every request except the public agent card
(`GET /.well-known/agent-card.json`):

```sh
curl -H "Authorization: Bearer $CODER_AGENT_AUTH_TOKEN" \
  http://localhost:41242/listCommands
```

Requests without a valid token receive `401 Unauthorized`. The server still
listens on `localhost` only; keep it that way unless you put it behind a proper
authenticated, TLS-terminating proxy.

## Painel Unificado (Unified Panel)

Com o servidor no ar, abra `http://localhost:41242/panel` no navegador e informe
o mesmo token (`CODER_AGENT_AUTH_TOKEN`). O painel mostra, numa tela só e
atualizando a cada 3 segundos: agentes ativos, tarefas em execução, histórico de
operações, modelos conectados (inclui sondagem do servidor local compatível com
Ollama em `IMPERIO_LOCAL_BASE_URL`, padrão `http://127.0.0.1:11434`), consumo de
recursos, ferramentas disponíveis, aprovações pendentes (tarefas aguardando o
usuário) e estado do ambiente — sem precisar acompanhar tudo pelo terminal.

O estado também está disponível como JSON autenticado em `GET /panel/state`, sob
o mesmo rate limit das demais rotas. A página atualiza em tempo real via SSE
(`GET /panel/events`, lido com `fetch` para enviar o mesmo token; se o stream
cair, volta para polling a cada 3 segundos) e mostra gráficos de consumo
(memória do processo, memória do sistema e carga) a partir de um histórico leve
em memória.

Aprovações pendentes podem ser aprovadas/rejeitadas direto no painel
(`POST /panel/approvals`): a decisão passa pelo mesmo caminho de uma mensagem de
confirmação de cliente A2A (`{ callId, outcome }`), sob o mesmo token e rate
limit. Por segurança, o painel só aceita `proceed_once` (aprovar uma vez) e
`cancel` (rejeitar) — nada de "aprovar sempre" pela interface web.

### Central de agentes especializados

O painel também mostra a central de agentes especializados do core (arquiteto,
programador, segurança, testes, documentação, otimização e supervisor) em cards
ligados pelo fluxo do pipeline, com status e progresso de cada um. Os
especialistas são definições locais registradas no mesmo `AgentRegistry` dos
agentes embutidos (invocáveis pela sessão principal via `invoke_agent`), com
ferramentas por responsabilidade — quem revisa/aprova é somente leitura. O
coordenador (`SpecialistCoordinator`) distribui o objetivo pelo pipeline e só
libera o supervisor depois de segurança + testes; trust, sandbox, policies e
aprovações do usuário continuam valendo, sem atalho pelo painel.

#### Catraca girando (heartbeat e apoio em tempo real)

A central tem uma **catraca girando**: cada especialista reporta heartbeat com o
módulo/arquivo/atividade onde está trabalhando, e o painel confirma o giro
(último heartbeat, agentes ativos/travados/ aguardando) com a energia fluindo
entre os cards — handoff do pipeline em verde, apoio em roxo. Se um agente ficar
sem heartbeat além do limite (5 min), ele é marcado travado e o coordenador
chama automaticamente outro especialista para apoiar: o pedido entra na agenda
compartilhada e na memória dos dois, aparece no histórico de operações e, ao
resolver, vira lição aprendida de quem travou e a catraca volta a girar. Quem
apoia não aprova o próprio apoio nem contorna aprovações do usuário.

### Império Project Intelligence

O painel mostra o mapa arquitetural persistente do workspace: grafo de
dependências entre módulos, mapa de módulos, funcionalidade → arquivos, riscos
(ciclos, arquivos gigantes, acoplamento, código morto), duplicações, histórico
de decisões (da memória dos agentes) e saúde arquitetural (score/nota). O índice
(`project-intelligence.json` na pasta global) sobrevive entre sessões e atualiza
de forma incremental — só relê arquivo que mudou. O briefing de cada
especialista inclui esse conhecimento antes de tarefa pesada, para o agente
conhecer a arquitetura antes de mexer nela.

### Fluxo autônomo sob políticas (executor)

O painel mostra o pipeline executor: **identificar → analisar → preparar →
alterar → verificar → revisar → publicar**, com atividade dos agentes e output
ao vivo. Etapas automáticas rodam em sequência sob a política definida; etapa
marcada como `approval` para e pede autorização do usuário no painel.
**Publicar/merge sempre pede autorização** — nenhuma política desliga isso, e
negar cancela o fluxo sem contorno.

API autenticada (mesmo token e rate limit): `POST /panel/flow/start`
(`{ objective, policy? }`), `POST /panel/flow/complete` (`{ evidence }` — o
executor conclui a etapa atual, só fecha com evidência) e
`POST /panel/flow/authorize` (`{ step, approved }`). Cada etapa entra na agenda
compartilhada e na memória do especialista dono; falha registra erro pra não
repetir e permite nova tentativa. O motor (`AutonomousFlow` no core) aceita
handlers por etapa e checkpoint/retomada para quem executa pela sessão
principal.
