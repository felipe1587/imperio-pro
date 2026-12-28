# Império Pro migration: Google provider and compatibility boundary

## Dependency decision

Google SDKs are no longer core runtime dependencies: `@google/genai`,
`google-auth-library` (core) and `@google-cloud/storage` (a2a-server) are
optional dependencies loaded only by the legacy Google adapter / GCS task store
(fail-closed when absent). The former core telemetry packages
(`@google-cloud/logging` and the OpenTelemetry cloud monitoring/trace exporters)
had no remaining importer and were removed. They have not been deleted outright
because the repository still contains supported Google/Gemini provider, auth,
Vertex AI, telemetry, and storage integration points; removing the optional
declarations entirely would break those supported provider paths.

## Keep as provider-owned dependencies

- `@google/genai` (optional): legacy Google content generator and
  provider-specific API contracts, adapter-only.
- `google-auth-library` (optional): Google OAuth and Application Default
  Credentials, adapter-only.
- `@google-cloud/storage` (optional, a2a-server only): legacy GCS task store,
  dynamically loaded, fail-closed when absent.
- `@grpc/grpc-js`: transport used by the OTLP gRPC telemetry exporters and the
  A2A client; not a Google SDK.

## Compatibility identifiers that are not product branding

Keep model IDs such as `gemini-*`, provider names, OAuth scopes, Vertex AI
configuration, and existing `.gemini` settings/state directories until their
respective provider or persisted-data migrations have an explicit replacement
and compatibility tests.

Extension loaders now prefer `imperio-extension.json` when present and fall back
to `gemini-extension.json`. New extensions, bundled examples and install
metadata are written with the canonical names; legacy manifests and metadata
from existing installs/registry extensions remain read-only fallbacks.

## Secret migration gate

Keep `GEMINI_CLI_ROBOT_GITHUB_PAT` fallbacks. The repository migration action
plan explicitly requires confirming `IMPERIO_PRO_ROBOT_GITHUB_PAT` is configured
and validating dependent workflows before removal. Repository secret values are
not exposed to this audit, so configuration cannot be asserted.

## Safe dependency extraction sequence

1. Inventory imports and runtime entrypoints per Google SDK.
2. Move implementation into provider-owned adapter packages.
3. Make Core depend only on provider-neutral contracts/registries.
4. Declare SDKs only in adapter packages with correct peer/optional semantics.
5. Regenerate lockfile and validate auth, streaming, tool calls, telemetry, and
   extensions.
6. Remove a dependency only after no import or runtime consumer remains.

## Workflow and extension audit

- The 17 legacy robot-secret fallback occurrences recorded by the migration
  action plan remain intentionally. The secret API is not exposed to this audit,
  so the canonical secret cannot be confirmed.
- `GEMINI_API_KEY` in Google-provider automation remains a provider credential,
  not a product-brand alias.
- Extension loaders prefer `imperio-extension.json` and fall back to
  `gemini-extension.json`; install metadata is written as
  `.imperio-extension-install.json` with the legacy name read as fallback, and
  public registry extensions remain legacy-compatible.

## Status

Static source/manifest review and code changes only. No claim of executed tests,
typecheck, workflow runs, or runtime migration validation.
