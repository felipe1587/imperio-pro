# IMPERIO.md

## Imperio Project Context
Imperio is a terminal-first AI coding agent focused on local control, extensible automation, and a clean developer workflow.

## Project Overview
**Purpose**: provide a seamless terminal interface for coding assistance, codebase understanding, automation, MCP integrations, extension workflows, and Agent-to-Agent orchestration.

**Main technologies**:
- Runtime: Rust 1.75+
- Workspace: Cargo with crates in `rust-crates/`
- CLI: `imperio-cli`
- Core: `imperio-core` - runtime, model clients, prompt construction, tools, policy, storage
- Server: `imperio-a2a-server` - Agent-to-Agent server surface
- Test: `imperio-test-utils` - shared test fixtures and helpers
- Web: `axum` for server, `serde` for serialization
- Quality: `cargo fmt`, `cargo clippy`, `cargo test`

## Workspace Layout
