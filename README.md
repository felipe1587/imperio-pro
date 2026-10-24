# Imperio PRO

Imperio PRO is a local-first developer agent project. The active root workspace on `main` is Rust, managed by Cargo.

## Active workspace

The Cargo workspace is defined in `Cargo.toml` and contains:

- `imperio-core`: shared runtime and core services.
- `imperio-cli`: command-line entry point.
- `imperio-a2a-server`: Agent-to-Agent server.
- `imperio-test-utils`: shared test utilities.
- `imperio-pro`: main library crate.

## Requirements

- Rust toolchain (stable).
- Cargo, installed with Rust.
- Node.js 20+ only if you are inspecting or maintaining the remaining TypeScript sources under `packages/`.

## Build, test, and run

Run these commands from the repository root:

```sh
cargo fmt --all -- --check
cargo check --workspace
cargo test --workspace
cargo clippy --workspace --all-targets
```

Run the CLI:

```sh
cargo run -p imperio-cli -- --help
```

Run the A2A server:

```sh
cargo run -p imperio-a2a-server
```

Use `cargo test -p imperio-core` to run the core crate's tests in isolation.

## TypeScript sources

The repository still contains TypeScript code under `packages/`, along with some package-level manifests. However, the root `package.json` and several workspace manifests are absent from `main`, so the repository is **not currently a complete npm workspace**. Do not rely on the historical npm commands in older documents until that workspace is intentionally restored and validated.

## Documentation

- [Project context](./IMPERIO.md)
- [Roadmap](./ROADMAP.md)
- [Contributing](./CONTRIBUTING.md)
- [Security](./SECURITY.md)
- [Module map](./MODULES_MAP.md)

## Repository

Canonical repository: https://github.com/felipe1587/imperio-pro

## License

Apache License 2.0. See [LICENSE](./LICENSE).
