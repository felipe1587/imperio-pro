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
(`GET /.well-known/agent-card.json`) and the panel's static HTML shell
(`GET /panel`, which carries no data — the page asks for the token and every
panel data route still requires it):

```sh
curl -H "Authorization: Bearer $CODER_AGENT_AUTH_TOKEN" \
  http://localhost:41242/listCommands
```

Requests without a valid token receive `401 Unauthorized`. The server still
listens on `localhost` only; keep it that way unless you put it behind a proper
authenticated, TLS-terminating proxy.

## Painel Unificado (Unified Panel)

Com o servidor no ar, abra `http://localhost:41242/panel` no navegador e informe
o mesmo token (`CODER_AGENT_AUTH_TOKEN`). Só o HTML estático do painel abre sem
token (ele não carrega dado nenhum; a página pede o token e guarda na sessão do
navegador) — `GET /panel/state`, `GET /panel/events`, `POST /panel/approvals` e
`POST /panel/flow/*` exigem o mesmo Bearer das demais rotas, sob rate limit
(global antes do parser JSON e limite menor, 60/min, nos POSTs do painel). O
HTML sai com CSP/`nosniff`/`frame-ancestors 'none'` e o estado com
`Cache-Control: no-store`. O painel mostra, numa tela só e atualizando a cada 3
segundos: agentes ativos, tarefas em execução, histórico de operações, modelos
conectados (inclui sondagem do servidor local compatível com Ollama em
`IMPERIO_LOCAL_BASE_URL`, padrão `http://127.0.0.1:11434`), consumo de recursos,
ferramentas disponíveis, aprovações pendentes (tarefas aguardando o usuário) e
estado do ambiente — sem precisar acompanhar tudo pelo terminal.

O estado também está disponível como JSON autenticado em `GET /panel/state`, sob
o mesmo rate limit das demais rotas (construção memoizada por ~1,5s e
compartilhada entre abas; agenda/decisões/módulos/issues vêm cortados nos
últimos itens com as contagens totais, sem payload infinito). A página atualiza
em tempo real via SSE (`GET /panel/events`, lido com `fetch` para enviar o mesmo
token, teto de conexões simultâneas; se o stream cair, volta para polling) e
mostra gráficos de consumo (memória do processo, memória do sistema e carga, com
mínimo/média/máximo) a partir de um histórico leve em memória, além de donut de
saúde arquitetural, barra da agenda, grafo de módulos e timeline do estúdio de
vídeo. A mesma tela traz a visão IDE (arquivos, editor com diff, terminal de
scripts do projeto, agentes e resultados) e o estúdio de vídeo (personagens,
storyboard, continuidade, aprovação de cenas e renderização), sem duplicar
estado: tudo lê o mesmo `GET /panel/state`/SSE autenticado. Conectores só
liberam acesso aos agentes depois da confirmação do usuário
(`POST /panel/connectors/confirm`, revogável); antes disso nenhum agente acessa,
nem para ler. O provider do agente do servidor segue o contrato explícito:
`IMPERIO_PROVIDER=imperio-local` ou `legacy-google` — sem seleção, o servidor
não cai no Google por chave ambiente, e a telemetria nasce desligada (opt-in
explícito).

Aprovações pendentes podem ser aprovadas/rejeitadas direto no painel
(`POST /panel/approvals`), sempre com um resumo seguro do que será aprovado
(comando, arquivo + prévia do diff ou ferramenta MCP + argumentos resumidos e
com segredos redigidos) — nunca aprovar no escuro, e aprovar+rejeitar
concorrentes na mesma chamada são travados (segunda decisão recebe `409`). A
decisão passa pelo mesmo caminho de uma mensagem de confirmação de cliente A2A
(`{ callId, outcome }`), sob o mesmo token e rate limit. Por segurança, o painel
só aceita `proceed_once` (aprovar uma vez) e `cancel` (rejeitar) — nada de
"aprovar sempre" pela interface web.

### Central de agentes especializados

O painel também mostra a central de agentes especializados do core (investigador
geral somente leitura p/ qualquer situação — código, projeto, segurança/Kali,
conectores, vídeo e operação —, arquiteto, programador, segurança, testes,
documentação, otimização, simulação social opcional e supervisor) em cards. O
investigador e o agente social têm **nosso laboratório** dentro deles mesmos,
isolado: rede desligada pelo sandbox existente, identidades sintéticas
`@lab.invalid`, sessão com prazo e limpeza registrada; ferramenta
só-de-laboratório do catálogo Kali só roda dentro dele, com autorização do
usuário, e bloqueada nunca roda. O estado do laboratório aparece no
`/panel/state` junto dos especialistas. ligados pelo fluxo do pipeline, com
status e progresso de cada um. O coordenador exibido é o compartilhado da sessão
principal (`getSharedCoordinator`), com estado por workspace na pasta temporária
do projeto (`config.storage.getProjectTempDir()`): checkpoint do coordenador e
do fluxo persistem em disco a cada transição (escrita atômica tmp+rename) e são
restaurados no boot, então entrega longa sobrevive a restart do servidor. Os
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
(`project-intelligence.json` no stateDir do projeto) sobrevive entre sessões e
atualiza de forma incremental — só relê arquivo que mudou. O briefing de cada
especialista inclui esse conhecimento antes de tarefa pesada, para o agente
conhecer a arquitetura antes de mexer nela.

### Fluxo autônomo sob políticas (executor)

O painel mostra o pipeline executor: **identificar → analisar → preparar →
alterar → verificar → revisar → publicar**, com atividade dos agentes e output
ao vivo. Etapas automáticas rodam em sequência sob a política definida; etapa
marcada como `approval` para e pede autorização do usuário no painel.
**Publicar/merge sempre pede autorização** — nenhuma política desliga isso, e
negar cancela o fluxo sem contorno.

Cada etapa **invoca o especialista dono de verdade** no servidor, pelo mesmo
caminho da sessão principal (`invoke_agent` agendado numa task dedicada, com
briefing de memória/agenda/arquitetura, catraca girando e aprovações de
ferramentas passando pelo usuário no painel — trust/sandbox/policies sem
contorno). A etapa de verificação roda testes **e** segurança em sequência (quem
fez não confere). A execução roda em segundo plano: os endpoints respondem na
hora e o painel acompanha pelo estado/SSE até o gate de publicação; autorizar
publicar invoca o supervisor para executar e reportar a evidência. Checkpoint em
disco a cada transição: se o servidor cair no meio, o fluxo retoma sozinho no
boot até o próximo gate.

Pelo painel dá para iniciar o fluxo (objetivo), tentar de novo uma etapa falha e
autorizar/negar nos pontos de política. API autenticada (mesmo token, limite
menor nos POSTs): `POST /panel/flow/start` (`{ objective, policy? }` — objetivo
com teto de 500 caracteres, `policy` só aceita etapas do pipeline com valores
`auto|approval`, e iniciar com outro fluxo ativo recebe `409`),
`POST /panel/flow/complete` (`{ evidence }` — fallback manual para concluir uma
etapa estacionada aguardando executor, só fecha com evidência não vazia de até
2000 caracteres), `POST /panel/flow/retry` (nova tentativa da etapa falha, até o
teto do motor) e `POST /panel/flow/authorize` (`{ step, approved }`). Cada etapa
entra na agenda compartilhada e na memória do especialista dono; falha registra
erro pra não repetir e permite nova tentativa.

### Conectores

O painel mostra o sistema de conectores do core
(`packages/core/src/agents/connectors.ts`): catálogo único de serviços que os
agentes podem cuidar — GitHub, VS Code (companion local já existente), Microsoft
365, Google Workspace, Notion, Canva, LinkedIn, Facebook, Instagram, Kwai,
TikTok, YouTube, WhatsApp, Telegram, Discord, Slack, Stripe, bancos via Open
Finance, bancos de dados (PostgreSQL, MySQL, MongoDB, Redis, Supabase, SQLite),
nuvem/hospedagem (AWS S3, AWS, Google Cloud, Azure, Cloudflare, Hostinger,
Vercel, Netlify, Railway, Render, DigitalOcean, Firebase), domínios
(Registro.br, Cloudflare Registrar, Namecheap, GoDaddy), WordPress e e-mail
(Gmail, Outlook). Cada conector tem categoria, estado (conectado/desligado),
agentes permitidos por menor privilégio e ações
(ler/escrever/publicar/pagar/cadastrar/contratar/enviar mensagem).

**Sem trabalho manual:** na seção Conectores do painel você pede o objetivo
(ex.: "contratar hospedagem e registrar domínio") e o agente prepara tudo —
pesquisa disponibilidade, pede orçamento, monta o formulário de cadastro e o
rascunho da mensagem/e-mail. O painel mostra orçamento/rascunho/formulário e
você só autoriza; aí o agente executa e registra a evidência na agenda/memória.
API autenticada: `POST /panel/connectors/task/start`
(`{ connectorId, agentId, kind, objective }`),
`POST /panel/connectors/task/authorize` (`{ id, approved }`) e
`POST /panel/connectors/task/retry` (`{ id }`). Checkpoint em disco
(`panel-connector-tasks.json`); autorização não sobrevive a restart como
execução liberada — volta a pedir o usuário.

Credencial só vive no cofre/variável de ambiente ou no servidor MCP que o
usuário configurar — o catálogo conhece apenas o nome da variável, e o painel
mostra só o estado, nunca valor de segredo. Conector sem credencial é adaptador
pronto pra ligar, sem fingir conexão. **Cadastrar conta, contratar, pagar,
publicar, enviar mensagem/e-mail e escrever em serviço externo sempre pedem
autorização explícita do usuário** (trava dura, nenhuma política desliga), quem
revisa/aprova nunca executa essas ações, campo sensível
(senha/documento/captcha/pagamento) é só do usuário, e a integração é só por API
oficial/MCP do usuário, sem contornar captcha nem termos das plataformas — se a
plataforma exigir passo humano, a tarefa para e reporta esse passo em vez de
fingir conclusão.

O painel também tem o **estúdio de vídeo** (produção audiovisual na mesma
plataforma dos agentes): roteiro, preview do clipe, biblioteca de
personagens/cenários/figurinos, storyboard interativo (mover/adicionar/ remover
cena), linha do tempo com trilha de falas, controle de continuidade, aprovação
de cenas, renderização e modelos locais. Ele lê e escreve os mesmos arquivos
JSON do Video Engine no workspace (projeto, biblioteca de produção, registro de
modelos e fila de jobs) — CLI, MCP, agentes e painel veem um estado só, sem
duplicar o motor. Vídeo é vídeo em movimento: cena só com imagem parada é
sinalizada, nunca tratada como pronta. Renderizar exige todas as cenas aprovadas
e confirmação explícita, e só **enfileira** o job pro motor/agente executar
(nunca finge render); publicar continua pedindo autorização nos conectores. API
autenticada: `GET /panel/video/state`, `GET /panel/video/media`,
`POST /panel/video/approval`, `POST /panel/video/storyboard`,
`POST /panel/video/character` e `POST /panel/video/render`, tudo confinado ao
workspace.
