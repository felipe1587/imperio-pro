# IMPERIO.md

## Imperio Project Context
Imperio is a terminal-first AI coding agent focused on local control, extensible automation, and a clean developer workflow.

## Project Overview
**Purpose**: provide a seamless terminal interface for coding assistance, codebase understanding, automation, MCP integrations, extension workflows, and Agent-to-Agent orchestration.

## Main technologies
- Runtime: Rust 1.75+
- Workspace: Cargo with crates in rust-crates/
- CLI: imperio-cli v0.29.0
- Core: imperio-core - runtime, model clients, prompt construction, tools, policy, storage, telemetry
- Server: imperio-a2a-server - Agent-to-Agent server surface
- Test: imperio-test-utils - shared test fixtures and helpers
- Web: axum for server, serde for serialization
- Quality: cargo fmt, cargo clippy, cargo test

## Workspace Layout
imperio-pro/  
├── rust-crates/  
│   ├── imperio-cli/          # CLI entrypoint, command handling, terminal UI, auth flows  
│   ├── imperio-core/         # shared runtime, model clients, agents, commands, services  
│   │   └── src/  
│   │       ├── agents/       # All agents in snake_case. Ex: code_agent.rs  
│   │       ├── commands/     # CLI commands like init.rs, new.rs  
│   │       └── services/  
│   ├── imperio-a2a-server/   # Agent-to-Agent server surface  
│   ├── imperio-test-utils/   # test fixtures and helpers  
│   └── imperio-pro/          # main lib crate  
├── IMPERIO.md  
└── Cargo.toml

## Build And Run
cargo build  
cargo run -p imperio-cli  
cargo run -p imperio-cli /init  
cargo run -p imperio-a2a-server  
cargo run -p imperio-cli /help

## Validation
cargo test  
cargo fmt  
cargo clippy  
cargo check  
Use package-specific commands for narrower checks:  
cargo test -p imperio-core  
cargo test -p imperio-cli  
cargo run -p imperio-cli /init

## Development Conventions
1. Keep changes scoped to the crate and behavior being modified.
2. Prefer existing helpers, services, and crate boundaries over new ad hoc wiring.
3. Use structured parsers and typed APIs where available.
4. All new agents must use snake_case file naming in imperio-core/src/agents/
5. Preserve technical imports for real dependencies until a replacement exists.
6. Keep user-facing names, docs, crate metadata, commands, and examples aligned to Imperio.
7. CLI version is managed in Cargo.toml as 0.29.0

## Documentation Rules
Keep Markdown in root project files current when code changes affect setup, usage, release, or architecture.  
Use Imperio, imperio, and imperio-pro for user-facing names.  
Do not add Google/Gemini references. This project is LLM-agnostic and runs locally.  
Do not add new Imperio Team/Imperio branding unless documenting a required third-party dependency or compatibility bridge.
