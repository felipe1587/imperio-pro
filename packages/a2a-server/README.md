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

Com o servidor no ar, abra `http://localhost:41242/panel` no navegador e
informe o mesmo token (`CODER_AGENT_AUTH_TOKEN`). O painel mostra, numa
tela só e atualizando a cada 3 segundos: agentes ativos, tarefas em
execução, histórico de operações, modelos conectados (inclui sondagem do
servidor local compatível com Ollama em `IMPERIO_LOCAL_BASE_URL`, padrão
`http://127.0.0.1:11434`), consumo de recursos, ferramentas
disponíveis, aprovações pendentes (tarefas aguardando o usuário) e
estado do ambiente — sem precisar acompanhar tudo pelo terminal.

O estado também está disponível como JSON autenticado em
`GET /panel/state`, sob o mesmo rate limit das demais rotas.
