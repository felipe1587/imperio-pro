# Imperio PRO Roadmap

This roadmap tracks the practical direction for Imperio PRO as a local-first, extensible AI coding agent.

## Principles

- Local control: keep developer data, configuration, and workflow ownership clear.
- Terminal-first productivity: fast startup, predictable commands, strong keyboard flow, and scriptable output.
- Extensibility: MCP, skills, custom commands, hooks, and Agent-to-Agent surfaces should compose cleanly.
- Reliability: build, typecheck, tests, and package metadata must stay aligned before release.
- Clear identity: package names, docs, commands, and UI copy should consistently use Imperio PRO.

## Focus Areas

- Rebrand completion: remove inherited branding from public docs, package metadata, command labels, and UI copy.
- Package alignment: standardize workspace names under the Imperio PRO namespace and keep imports resolvable.
- Local model readiness: strengthen support for local and configurable providers without hard-coding one vendor path.
- A2A runtime: stabilize `packages/a2a-server` as an installable workspace package.
- IDE companion: publish a clean Imperio PRO VS Code companion with matching commands and settings.
- Documentation: keep setup, authentication, MCP, extensions, and release guides current.
- Quality gate: maintain build, lint, typecheck, and targeted test coverage for changed surfaces.

## Release Readiness

- `npm install` resolves all workspaces.
- `npm run build` succeeds.
- `npm run typecheck` succeeds or known gaps are documented.
- Root README, project context, package metadata, and docs reference the Imperio PRO repository.
- No broken imports from renamed files or folders.
- Git status is reviewable with intentional renames and scoped edits.

## Contribution

Contributions should be small, testable, and aligned with the focus areas above. Prefer issue-linked pull requests and conventional commit messages.
