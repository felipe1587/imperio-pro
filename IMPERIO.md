# Imperio PRO Project Context

Imperio PRO is a terminal-first AI coding agent focused on local control,
extensible automation, and a clean developer workflow.

## Project Overview

Purpose: provide a seamless terminal interface for coding assistance, codebase
understanding, automation, MCP integrations, extension workflows, and
Agent-to-Agent orchestration.

Main technologies:

- Runtime: Node.js 20 or newer.
- Language: TypeScript.
- UI: React with Ink for terminal rendering.
- Tests: Vitest.
- Bundling: esbuild.
- Quality: ESLint and Prettier.
- Architecture: npm workspaces monorepo.

## Workspace Layout

- `packages/pro`: Imperio PRO CLI, command handling, terminal UI, auth flows,
  and user interaction.
- `packages/core`: shared runtime, model clients, prompt construction, tools,
  policy, storage, telemetry, and services.
- `packages/core/src/tools`: file system, shell, web, MCP, memory, and workflow
  tools.
- `packages/a2a-server`: Agent-to-Agent server surface.
- `packages/vscode-ide-companion`: VS Code companion extension.
- `packages/test-utils`: shared test fixtures and helpers.
- `docs`: product, architecture, release, and setup documentation.
- `scripts`: build, release, docs generation, telemetry, and maintenance
  scripts.

## Build And Run

```sh
npm install
npm run build
npm run start
npm run build:vscode
npm run start:a2a-server
```

## Validation

```sh
npm run test
npm run typecheck
npm run lint
npm run preflight
```

Use package-specific commands for narrower checks:

```sh
npm test -w @imperio-pro/core -- src/routing/modelRouterService.test.ts
npm run typecheck --workspace @felipe1587/imperio-pro
```

## Development Conventions

- Keep changes scoped to the package and behavior being modified.
- Prefer existing helpers, services, and package boundaries over new ad hoc
  wiring.
- Use structured parsers and typed APIs where available.
- Preserve technical imports for real dependencies until a replacement exists.
- Keep user-facing names, docs, package metadata, commands, and examples aligned
  to Imperio PRO.

## Documentation Rules

- Keep Markdown in `docs/` and root project files current when code changes
  affect setup, usage, release, or architecture.
- Use `Imperio PRO`, `imperio`, and `imperio-pro` for user-facing names.
- Do not add new Imperio Team/Imperio branding unless documenting a required
  third-party dependency or compatibility bridge.
