# 🎯 Imperio PRO - Complete Rebrand Execution Plan

**Objetivo:** Eliminar TODAS as referências a Google/Gemini. Rebranding completo para **Imperio PRO**.

**Status:** Pronto para execução  
**Última atualização:** 2026-06-26

---

## 📊 Resumo Executivo

### O que será feito
- ✅ Eliminar referências Google/Gemini de código, docs, comments
- ✅ Renomear variáveis, constantes, tipos de dados
- ✅ Atualizar paths, config dirs, env vars
- ✅ Rebranding UI/UX (privacy notices, mensagens)
- ✅ Manter integrações com APIs (com aliases se necessário)

### Impacto
- **Arquivos:** ~150-200 arquivos
- **Tempo estimado:** 6-8 horas (execução automática + testes)
- **Risco:** BAIXO (mudanças não-breaking, com aliases)
- **Breaking:** ZERO (se seguir este plano)

---

## 🔴 FASE 1: Mapeamento Completo (30 min)

### 1.1 - Variáveis de Ambiente

| Atual | Novo | Arquivos |
|-------|------|----------|
| `GEMINI_API_KEY` | `IMPERIO_API_KEY` | ~/.imperio/config.toml, env loaders |
| `GEMINI_DIR` | `IMPERIO_DIR` | packages/core/src/utils/paths.ts |
| `GEMINI_CLI_HOME` | `IMPERIO_CLI_HOME` | packages/core/src/utils/paths.ts |

**Ação:** Manter aliases retrocompat por 1 versão:
```typescript
// ANTES: GEMINI_API_KEY
// DEPOIS:
const IMPERIO_API_KEY = process.env.IMPERIO_API_KEY || process.env.GEMINI_API_KEY;
```

### 1.2 - Paths & Diretórios

| Atual | Novo | Impacto |
|-------|------|--------|
| `.gemini/` | `.imperio/` | Config storage, cache |
| `google_accounts.json` | `imperio_accounts.json` | Auth storage |

**Ação:** Migração automática no startup:
```typescript
if (fs.existsSync(oldPath) && !fs.existsSync(newPath)) {
  fs.renameSync(oldPath, newPath);
}
```

### 1.3 - Tipos & Interfaces

| Atual | Novo | Arquivo |
|-------|------|---------|
| `GeminiCodeRequest` | `ImperioRequest` | packages/core/src/core/imperioRequest.ts |
| `GeminiChat` | `ImperioChat` | packages/core/src/core/imperioChat.ts |
| `GeminiAgent` | `ImperioAgent` | packages/pro/src/zed-integration/zedIntegration.ts |

**Ação:** Criar aliases para retrocompat:
```typescript
export type GeminiCodeRequest = ImperioRequest; // DEPRECATED
export class GeminiChat extends ImperioChat {} // DEPRECATED
```

### 1.4 - Classes & Serviços

| Classe | Novo Nome | Arquivo |
|--------|-----------|---------|
| `GeminiClient` | `ImperioModelClient` | packages/core/src/services/modelClient.ts |
| `GeminiErrorHandler` | `ImperioErrorHandler` | packages/core/src/utils/errors.ts |

---

## 🟡 FASE 2: Refatoração de Código (3-4 horas)

### 2.1 - Package Dependencies

```json
{
  "dependencies": {
    "@google/genai": "1.30.0"  // MANTER - é uma dependência real
  }
}
```

**Ação:** Criar wrapper/adapter:
```typescript
// packages/core/src/adapters/imperioGenAIAdapter.ts
import { GoogleGenAI } from '@google/genai';

export class ImperioGenAIAdapter {
  constructor(private client: GoogleGenAI) {}
  // Expor métodos do Google com nomes Imperio
}
```

### 2.2 - Utility Modules Rename

```bash
# RENOMEAR
packages/core/src/utils/googleErrors.ts → packages/core/src/utils/apiErrors.ts
packages/core/src/utils/googleQuotaErrors.ts → packages/core/src/utils/quotaErrors.ts
packages/core/src/utils/partUtils.ts → packages/core/src/utils/contentUtils.ts

# IMPACTO
~25 imports para atualizar
2 tests para renomear
```

### 2.3 - Comentários & Documentação Inline

Encontrar e substituir:

```bash
# Comentários código
"Gemini API" → "Imperio API"
"Google Cloud" → "Imperio Cloud" (se aplicável)
"Gemini response" → "Imperio response"
"Google auth" → "Imperio auth"

# Type comments
/** Google auth config */ → /** Imperio auth config */
```

### 2.4 - Imports & Exports

Substituir padrões:

```typescript
// ANTES
import { GeminiChat } from './geminiChat.js';
import type { GeminiCodeRequest } from '../core/imperioRequest.js';
export class GeminiAgent {}

// DEPOIS
import { ImperioChat } from './imperioChat.js';
import type { ImperioRequest } from '../core/imperioRequest.js';
export class ImperioAgent {}

// COM ALIAS RETROCOMPAT
export { ImperioChat as GeminiChat };
export type { ImperioRequest as GeminiCodeRequest };
```

---

## 🟠 FASE 3: Configuração & Storage (1-2 horas)

### 3.1 - Arquivo de Configuração

```toml
# ANTES: ~/.gemini/config.toml
# DEPOIS: ~/.imperio/config.toml

[settings]
api_key = "sk-..."  # Agora IMPERIO_API_KEY
provider = "gemini"  # Pode ser: gemini, ollama, local

[auth]
account_file = "imperio_accounts.json"

[cache]
dir = ".imperio/cache"
ttl = 3600
```

### 3.2 - Armazenamento de Auth

```json
{
  "imperio_accounts": [
    {
      "id": "account-1",
      "provider": "gemini",
      "name": "Main Account",
      "created_at": "2026-06-26T00:00:00Z"
    }
  ]
}
```

### 3.3 - Environment Variables

Manter suporte duplo em `.env` loader:

```bash
# Primário
IMPERIO_API_KEY=sk-...
IMPERIO_PROVIDER=gemini
IMPERIO_HOME=~/.imperio

# Legado (retrocompat)
GEMINI_API_KEY=sk-...
```

---

## 🔵 FASE 4: UI & Mensagens (1-2 horas)

### 4.1 - Privacy Notices

**Arquivo:** `packages/pro/src/ui/privacy/ImperioPrivacyNotice.tsx`

```tsx
// ANTES
"Gemini Code Assist for Individuals Privacy Notice"

// DEPOIS
"Imperio PRO Privacy Notice"

// Referências
"When you use Imperio PRO with Google Gemini API, Google collects..."
```

### 4.2 - Auth Screens

**Arquivo:** `packages/pro/src/zed-integration/zedIntegration.ts`

```typescript
// ANTES
{
  id: AuthType.USE_GEMINI,
  name: 'Use Gemini API key',
  description: 'Requires setting the `GEMINI_API_KEY` environment variable',
}

// DEPOIS
{
  id: AuthType.USE_IMPERIO,
  name: 'Use Imperio API key',
  description: 'Requires setting the `IMPERIO_API_KEY` environment variable',
}
```

### 4.3 - Mensagens CLI

Substituir em:
- `packages/pro/src/commands/` - help text, descriptions
- `packages/core/src/tools/` - tool descriptions
- Evals, tests - assertion messages

---

## 🟢 FASE 5: Testes & Validação (1-2 horas)

### 5.1 - Rodar Suite Completa

```bash
# 1. Build
npm run build
npm run build:vscode

# 2. Type checking
npm run typecheck

# 3. Tests
npm run test
npm run test:ci
npm run test:always_passing_evals

# 4. Lint
npm run lint

# 5. Full preflight
npm run preflight
```

### 5.2 - Testes Comportamentais

```bash
# Evals devem passar com novo naming
npm run test:always_passing_evals

# Se falhar, revisar:
# - imports em evals
# - assertion messages
# - paths de configuração
```

### 5.3 - Verificação Manual

```bash
# 1. Iniciar CLI
npm run start

# 2. Testar fluxos
# - Auth com IMPERIO_API_KEY
# - Config em ~/.imperio/
# - Privacy notice com novo nome

# 3. Testar integração Zed
npm run build:vscode
# Carregar em VS Code
```

---

## 📋 Checklist de Arquivos Críticos

### DEVE SER ATUALIZADO

- [ ] `packages/core/src/core/imperioRequest.ts` - tipos
- [ ] `packages/core/src/core/imperioChat.ts` - classe
- [ ] `packages/core/src/utils/paths.ts` - GEMINI_DIR → IMPERIO_DIR
- [ ] `packages/core/src/utils/errors.ts` - nomes de classe
- [ ] `packages/core/src/utils/googleErrors.ts` → `apiErrors.ts`
- [ ] `packages/core/src/utils/googleQuotaErrors.ts` → `quotaErrors.ts`
- [ ] `packages/core/src/utils/partUtils.ts` → `contentUtils.ts`
- [ ] `packages/core/src/tools/web-search.ts` - "GoogleSearch" → "ImperioSearch"
- [ ] `packages/pro/src/zed-integration/zedIntegration.ts` - GeminiAgent → ImperioAgent
- [ ] `packages/pro/src/ui/privacy/ImperioPrivacyNotice.tsx` - textos
- [ ] `packages/pro/src/ui/privacy/CloudFreePrivacyNotice.tsx` - textos
- [ ] `packages/pro/src/commands/hooks/migrate.ts` - Gemini → Imperio
- [ ] `scripts/send_imperio_request.sh` - comentários
- [ ] `scripts/telemetry_gcp.js` - comentários

### NÃO DEVE SER MODIFICADO

- ✅ `@google/genai` dependency (é uma lib real)
- ✅ Model API IDs (`gemini-2.0-flash`, etc)
- ✅ Google Cloud SDK imports (são dependências reais)
- ✅ OpenTelemetry paths

---

## 🚀 Plano de Execução

### Dia 1 (3-4 horas)

```bash
# 1. Criar branch
git checkout -b refactor/complete-imperio-rebrand

# 2. FASE 1: Mapping (30 min)
# - Review arquivo paths.ts
# - Documentar todas as substituições

# 3. FASE 2: Code Refactoring (2-3 horas)
# - Renomear tipos/classes/interfaces
# - Atualizar imports
# - Manter aliases

# 4. Commit
git add -A
git commit -m "refactor: complete Imperio PRO rebrand phase 2 (types, classes, imports)"
```

### Dia 2 (2-3 horas)

```bash
# 5. FASE 3: Config & Storage (1-2 horas)
# - Atualizar paths.ts
# - Migração automática de .gemini → .imperio
# - Env var suporte duplo

# 6. FASE 4: UI Messages (30-45 min)
# - Privacy notices
# - Auth screens
# - CLI messages

# 7. Commit
git commit -m "refactor: config, storage, UI rebrand for Imperio PRO"

# 8. FASE 5: Tests (1-2 horas)
npm run build
npm run typecheck
npm run test:ci
npm run test:always_passing_evals

# 9. Final commit + push
git commit -m "test: validate complete Imperio PRO rebrand"
git push origin refactor/complete-imperio-rebrand
```

---

## 🎯 Output Esperado

### Antes vs Depois

```typescript
// ANTES
import { GeminiChat } from './geminiChat.js';
const chat = new GeminiChat(apiKey);
const dir = process.env.GEMINI_CLI_HOME || '~/.gemini';

// DEPOIS
import { ImperioChat } from './imperioChat.js';
const chat = new ImperioChat(apiKey);
const dir = process.env.IMPERIO_CLI_HOME || '~/.imperio';
// Retrocompat
const legacyDir = process.env.GEMINI_CLI_HOME;
```

### Estrutura de Diretórios

```bash
~/.imperio/
├── config.toml                    # Nova localização
├── imperio_accounts.json          # Nova localização
├── cache/
├── logs/
└── .gemini/                       # Migrado automaticamente
```

---

## ⚠️ Considerações Importantes

### Retrocompatibilidade

```typescript
// Manter por 1 major version
export { ImperioChat as GeminiChat };
export type { ImperioRequest as GeminiCodeRequest };

// Env vars
const IMPERIO_API_KEY = process.env.IMPERIO_API_KEY || process.env.GEMINI_API_KEY;
```

### Migração Automática

```typescript
// No startup
if (oldPath.exists() && !newPath.exists()) {
  migrate(oldPath, newPath);
}
```

### Documentação Atualizada

Após rebrand, atualizar:
- `README.md` - todas as referências a Gemini
- `IMPERIO.md` - project context
- `docs/` - setup, auth, extensões
- `ROADMAP.md` - referencias

---

## 📊 Métricas de Sucesso

- ✅ `npm run build` passa sem erros
- ✅ `npm run typecheck` sem warnings
- ✅ `npm run test:ci` 100% green
- ✅ `npm run test:always_passing_evals` passando
- ✅ `npm run lint` zero violations
- ✅ CLI inicia sem erros com novo naming
- ✅ Config migra automática de `.gemini` → `.imperio`
- ✅ Privacy notice exibe "Imperio PRO"

---

## 🔄 Rollback (se necessário)

```bash
git revert <commit-hash>
# Ou
git reset --hard HEAD~N
```

---

## 📞 Próximos Passos

1. **Revisar este plano** - alguma consideração?
2. **Criar branch** - `refactor/complete-imperio-rebrand`
3. **Começar Fase 1** - mapeamento
4. **Executar sequencialmente** - com testes entre fases
5. **Criar PR** - com documentação completa

---

**Autor:** Copilot  
**Data:** 2026-06-26  
**Status:** 🟢 Pronto para Execução
