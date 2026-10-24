# IMPERIO.md

## Project context

Imperio PRO is a local-first, terminal-first developer agent. The active root build is the Rust Cargo workspace. TypeScript sources remain under `packages/`, but the npm workspace metadata is incomplete on `main`.

## Active Rust workspace

The workspace is defined in the root `Cargo.toml` and includes:

- `rust-crates/imperio-core`: runtime, agents, commands, services, and shared functionality.
- `rust-crates/imperio-cli`: CLI entry point and command handling.
- `rust-crates/imperio-a2a-server`: Agent-to-Agent server.
- `rust-crates/imperio-test-utils`: shared test fixtures and helpers.
- `rust-crates/imperio-pro`: main library crate.

## Build and run

Run from the repository root:

```sh
cargo build --workspace
cargo run -p imperio-cli -- --help
cargo run -p imperio-cli -- /help
cargo run -p imperio-a2a-server
```

## Validation

```sh
cargo fmt --all -- --check
cargo check --workspace
cargo test --workspace
cargo clippy --workspace --all-targets
```

For focused validation:

```sh
cargo test -p imperio-core
cargo test -p imperio-cli
```

## TypeScript compatibility tree

The `packages/` directory contains a substantial TypeScript code tree, but `main` does not currently have a root `package.json` and several package manifests/configurations were explicitly removed. Therefore, do not describe it as a working npm monorepo or claim that npm build/test commands pass. Restoring that workspace is a separate migration decision and must include dependency metadata, lockfile generation, and actual validation.

## Development conventions

1. Keep changes scoped to the crate and behavior being modified.
2. Prefer existing helpers, services, and crate boundaries over ad hoc wiring.
3. Use typed APIs and structured parsing where available.
4. Use snake_case for Rust module filenames.
5. Preserve real dependency imports until a replacement exists.
6. Keep documentation aligned with the active Rust workspace and clearly label legacy TypeScript paths.
7. Preserve Git history and avoid destructive cleanup of source files without a reviewed migration plan.
