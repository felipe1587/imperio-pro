# Imperio PRO

Imperio PRO is a local-first AI coding agent for developers who want a terminal workflow with strong project control, extensible tools, and clean automation paths.

The project is a TypeScript monorepo built around an Ink-based CLI, a reusable core runtime, an Agent-to-Agent server, and IDE companion integration. The current fork is being aligned around the Imperio PRO identity, package names, documentation, and release workflow.

## Highlights

- Local-first developer workflow with terminal UI and non-interactive automation.
- Monorepo packages for CLI, core runtime, test utilities, A2A server, and VS Code companion.
- MCP and extension support for custom tools, commands, skills, and integrations.
- Workspace-aware file operations, shell execution, prompt processing, checkpoints, and policy controls.
- Apache-2.0 licensing.

## Requirements

- Node.js 20 or newer.
- npm workspaces.
- macOS, Linux, or Windows.

## Install

For local development:

```sh
npm install
npm run build
npm run start
```

Run the CLI after build:

```sh
npm run start --workspace @felipe1587/imperio-pro
```

When published, the intended binaries are:

```sh
imperio
imperio-pro
```

## Common Commands

```sh
npm run build
npm run typecheck
npm run test
npm run lint
npm run build:vscode
npm run start:a2a-server
```

Use `npm run preflight` before release branches when you need the full clean install, formatting, build, lint, typecheck, and test pass.

## Packages

- `packages/pro`: user-facing Imperio PRO CLI.
- `packages/core`: shared runtime, model orchestration, tools, storage, policy, telemetry, and services.
- `packages/a2a-server`: Agent-to-Agent server integration.
- `packages/vscode-ide-companion`: VS Code companion extension.
- `packages/test-utils`: shared test helpers.

## Configuration

Project settings, trusted folders, MCP servers, extension storage, and runtime policies are handled through the core configuration layer. Existing compatibility constants may still expose legacy names while the migration is completed, but user-facing documentation and package metadata should use Imperio PRO naming.

## Documentation

- [Project context](./IMPERIO.md)
- [Roadmap](./ROADMAP.md)
- [Contributing](./CONTRIBUTING.md)
- [Security](./SECURITY.md)
- [CLI preview notes](./docs/pro/imperio-pro-cli-v0.28.0-preview.0.md)
- [Authentication setup](./docs/pro/auth/imperio-pro-authentication-setup.md)

## Repository

Canonical repository target:

```text
https://github.com/felipe1587/imperio-pro
```

## License

Apache License 2.0. See [LICENSE](./LICENSE).
