# 📚 Imperio PRO - Mapeamento de Módulos

## Status dos Packages

| Pacote | Status | package.json | Descrição |
|--------|--------|------------|-----------|
| `@imperio-pro/cli` | ✅ ROOT | `✅ Existe` | CLI principal e orquestrador |
| `@imperio-pro/a2a-server` | ✅ OK | `✅ Existe` | A2A Server (Agent-to-Agent) |
| `@imperio-pro/core` | ❌ CRÍTICO | `❌ FALTANDO` | Core do sistema (imperium motor) |
| `@imperio-pro/pro` | ❌ CRÍTICO | `❌ FALTANDO` | Módulo PRO |
| `@imperio-pro/test-utils` | ❌ CRÍTICO | `❌ FALTANDO` | Utilitários de teste |
| `@imperio-pro/vscode-ide-companion` | ❌ CRÍTICO | `❌ FALTANDO` | Extensão VS Code |

## 🎯 Arquitetura Esperada

```
imperio-pro/
├── 📄 package.json (root - workspace)
├── 📄 tsconfig.json
├── 📄 eslint.config.js
├── 📁 packages/
│   ├── 📁 core/
│   │   ├── 📄 package.json ⚠️ FALTANDO
│   │   ├── 📁 src/
│   │   │   ├── index.ts
│   │   │   ├── handlers/
│   │   │   ├── models/
│   │   │   ├── providers/
│   │   │   └── utils/
│   │   ├── 📄 tsconfig.json
│   │   └── 📄 vitest.config.ts
│   │
│   ├── 📁 a2a-server/
│   │   ├── 📄 package.json ✅
│   │   ├── 📁 src/
│   │   │   ├── 📁 http/
│   │   │   │   └── server.ts
│   │   │   ├── 📁 services/
│   │   │   ├── index.ts
│   │   │   └── a2a-server.mjs
│   │   └── 📄 tsconfig.json
│   │
│   ├── 📁 pro/
│   │   ├── 📄 package.json ⚠️ FALTANDO
│   │   ├── 📁 src/
│   │   └── 📄 tsconfig.json
│   │
│   ├── 📁 test-utils/
│   │   ├── 📄 package.json ⚠️ FALTANDO
│   │   ├── 📁 src/
│   │   └── 📄 tsconfig.json
│   │
│   └── 📁 vscode-ide-companion/
│       ├── 📄 package.json ⚠️ FALTANDO
│       ├── 📁 src/
│       └── 📄 tsconfig.json
│
├── 📁 scripts/
│   ├── build.js
│   ├── build_package.js
│   ├── start.js
│   └── ...
│
└── 📁 .github/
    └── 📁 workflows/
```

## 📦 Dependências Críticas (Root)

- Node: >= 20.0.0
- npm workspaces habilitados
- Ferramentas de build: esbuild, tsx, vitest
- Linting: eslint, prettier
- CI/CD: GitHub Actions

## 🚨 Problema Atual

**Causa**: Dependabot executou `git reset --hard` e depois `git clean -fx .` no diretório `/packages/core`, removendo arquivos críticos.

**Efeito**: `package.json` desapareceu, impossibilitando:
- Resolução de dependências
- Build dos packages
- Instalação de módulos
- Continuidade do CI/CD

## ✅ Ações Necessárias

### Fase 1: Restaurar package.json (URGENTE)
- [ ] Restaurar `packages/core/package.json`
- [ ] Restaurar `packages/pro/package.json`
- [ ] Restaurar `packages/test-utils/package.json`
- [ ] Restaurar `packages/vscode-ide-companion/package.json`

### Fase 2: Validar Builds
- [ ] `npm ci` (instalar dependências)
- [ ] `npm run build` (build raiz)
- [ ] `npm run build:packages` (build de cada package)
- [ ] `npm run typecheck` (verificar tipos)
- [ ] `npm run lint` (linting)

### Fase 3: Normalizar Dependabot
- [ ] Desabilitar Dependabot temporariamente
- [ ] Fazer push clean
- [ ] Re-abilitar Dependabot com config correta

---

## 📋 Scripts Principais

```bash
# Build & Test
npm run build              # Build tudo
npm run build:packages     # Build dos packages
npm run typecheck          # Verificar tipos TypeScript
npm run lint               # Linting
npm run test               # Testes

# Development
npm start                  # Start dev
npm run debug              # Debug mode

# Maintenance
npm run clean              # Limpar dist/
npm run format             # Formatar código
npm run preflight          # Full check (clean, ci, format, build, lint, typecheck, test)
```

## 🔧 Configuração Atual

- **Linguagem**: TypeScript (96.7%)
- **Node**: v20+
- **Workspace**: npm workspaces (5 packages)
- **Bundler**: esbuild
- **Tester**: vitest
- **License**: Apache 2.0

---

**Atualizado**: 2026-06-26
**Status**: 🔴 CRÍTICO - Build Travado
