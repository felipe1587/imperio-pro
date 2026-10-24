# Imperio PRO Roadmap

This roadmap tracks the active Rust workspace and the remaining repository-alignment work.

## Principles

- Local control: keep developer data, configuration, and workflow ownership clear.
- Terminal-first productivity: predictable commands and scriptable output.
- Reliability: format, check, lint, and test the workspace before release.
- Maintainability: keep crate boundaries explicit and avoid duplicated implementations.
- Documentation accuracy: describe only build paths that exist and can be validated.

## Priorities

1. **Rust workspace health**
   - Run formatting, workspace checks, Clippy, and all crate tests.
   - Resolve compile errors and test failures before release work.
   - Keep Cargo manifests and `Cargo.lock` consistent.

2. **Repository consistency**
   - Keep README, project context, contribution guidance, and module map aligned with `Cargo.toml`.
   - Identify stale paths and commands that refer to removed workspace layouts.
   - Do not add new GitHub Actions workflows as a substitute for local validation.

3. **TypeScript compatibility tree**
   - Decide whether `packages/` is maintained, archived, or migrated.
   - If it remains supported, restore the root npm workspace and all required package manifests/configuration, regenerate the lockfile, and run the complete npm preflight before describing it as buildable.
   - Until that work is completed, document it as incomplete and do not merge dependency updates blindly.

4. **Open dependency pull requests**
   - Review each open PR against the current target architecture.
   - Treat major-version updates as compatibility work, not automatic upgrades.
   - Merge only changes whose package is still supported and whose validation succeeds.

## Release readiness

- `cargo fmt --all -- --check` passes.
- `cargo check --workspace` passes.
- `cargo test --workspace` passes.
- `cargo clippy --workspace --all-targets` has been reviewed.
- README and contributor documentation match the active build.
- The TypeScript tree's support status is explicit.
- No history rewriting or unrelated branch deletion is required.

## Contribution

Keep changes focused, reviewable, and testable. Prefer conventional commit messages and include validation output with each change.
