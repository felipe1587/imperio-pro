IMPÉRIO PRO CLI — Documentação v0.28.0-preview.0

📦 Authentication Setup

O sistema de autenticação do Império Pro CLI permite integração segura com APIs, serviços remotos e ambientes corporativos.

Configuração básica

Crie ou edite o arquivo de configuração:

~/.imperio/config.json

Exemplo:

{
  "auth": {
    "method": "oauth",
    "clientId": "YOUR_CLIENT_ID",
    "clientSecret": "YOUR_CLIENT_SECRET",
    "tokenEndpoint": "https://auth.imperio.local/token"
  }
}

Variáveis de ambiente (alternativa)

Você também pode configurar via ambiente:

export IMPERIO_AUTH_METHOD=oauth
export IMPERIO_CLIENT_ID=your_client_id
export IMPERIO_CLIENT_SECRET=your_client_secret
export IMPERIO_TOKEN_ENDPOINT=https://auth.imperio.local/token

Verificação

Execute:

imperio auth status


---

🧠 Agent Skills (Sistema de Especialistas)

Os Agent Skills permitem extender o Império Pro CLI com módulos especializados.


---

1. Criando um Skill

Estrutura padrão:

mkdir -p .imperio/skills/api-auditor/scripts


---

2. Arquivo SKILL.md

Crie:

.imperio/skills/api-auditor/SKILL.md

Conteúdo:

---
name: api-auditor
description:
  Especialista em auditoria e validação de APIs. Ativa quando o usuário
  solicita testar, verificar ou auditar endpoints HTTP/HTTPS.
---

# API Auditor Skill

Você atua como engenheiro de QA focado em confiabilidade de APIs.

Quando ativado, você deve:

1. AUDITAR o endpoint usando o script fornecido.
2. ANALISAR status HTTP, latência e falhas.
3. REPORTAR em linguagem clara e objetiva.
4. ALERTAR caso o endpoint não use HTTPS.


---

3. Script de auditoria

Crie:

.imperio/skills/api-auditor/scripts/audit.js

Código:

const url = process.argv[2];

if (!url) {
  console.error("Usage: node audit.js <url>");
  process.exit(1);
}

console.log(`Império Auditando: ${url}...`);

fetch(url, { method: "HEAD" })
  .then((res) => {
    console.log(`Resultado: OK`);
    console.log(`Status: ${res.status}`);
  })
  .catch((err) => {
    console.error(`Falha na auditoria: ${err.message}`);
  });


---

4. Verificar Skills disponíveis

imperio skills list


---

5. Uso em sessão

Exemplo de interação:

Usuário: "auditar http://example.com/api"

O sistema irá:

detectar skill compatível

solicitar permissão

executar:


node .imperio/skills/api-auditor/scripts/audit.js http://example.com/api


---

🧩 Checkpointing (Sistema de Snapshots)

O sistema de checkpoint do Império Pro CLI salva automaticamente o estado do projeto antes de alterações feitas por ferramentas inteligentes.


---

Como funciona

Antes de qualquer modificação de arquivos:

é criado um snapshot Git oculto

histórico da conversa é salvo

a tool-call é registrada



---

Armazenamento interno

~/.imperio/history/<project_hash>
~/.imperio/tmp/<project_hash>/checkpoints


---

Restore (reversão)

Listar checkpoints

/restore


---

Restaurar checkpoint específico

/restore <checkpoint_file>

Exemplo:

/restore 2026-02-03T10-00-00Z-main-write_file


---

O que acontece ao restaurar

arquivos voltam ao estado anterior

histórico da conversa é restaurado

tool-call original reaparece para reexecução



---

Ativação no settings.json

Checkpointing vem desativado por padrão.

Ative em:

~/.imperio/settings.json

{
  "general": {
    "checkpointing": {
      "enabled": true
    }
  }
}


---

🚀 Resumo Arquitetural

Auth → ~/.imperio/config.json

Skills → .imperio/skills/

Checkpoints → ~/.imperio/history/

Temp state → ~/.imperio/tmp/



---

Se
