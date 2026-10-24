# Imperio PRO — Module Map

## Active workspace: Rust

The root `Cargo.toml` defines the active workspace. Package manifests are under `rust-crates/`.

| Crate | Path | Responsibility |
|---|---|---|
| `imperio-core` | `rust-crates/imperio-core` | Shared runtime, agents, commands, and services |
| `imperio-cli` | `rust-crates/imperio-cli` | CLI entry point |
| `imperio-a2a-server` | `rust-crates/imperio-a2a-server` | Agent-to-Agent server |
| `imperio-test-utils` | `rust-crates/imperio-test-utils` | Shared test fixtures and helpers |
| `imperio-pro` | `rust-crates/imperio-pro` | Main library crate |

## Standard validation

Run from the repository root:

```sh
cargo fmt --all -- --check
cargo check --workspace
cargo test --workspace
cargo clippy --workspace --all-targets
```

## TypeScript compatibility tree

There is also a TypeScript tree under `packages/`. It is not currently a complete npm workspace on `main`: the root `package.json` and some package manifests/configuration files are absent, while the root `package-lock.json` contains no dependency entries.

Consequences:

- Historical `npm run` and `npm run preflight` instructions are not valid for the current root state.
- Package-level TypeScript source should not be treated as validated by the Rust workspace checks.
- Dependency PRs targeting those packages need a compatibility review before merging.
- Do not restore or delete large parts of the TypeScript tree without first deciding whether it remains supported.

## Repository hygiene

- Preserve the existing Git history.
- Do not close or merge pull requests without reviewing their diffs and relevance to the active architecture.
- Do not introduce new GitHub Actions workflows as a substitute for local validation.
