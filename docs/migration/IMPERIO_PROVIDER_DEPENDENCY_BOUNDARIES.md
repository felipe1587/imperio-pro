# Império Pro migration: Google provider and compatibility boundary

## Dependency decision
No Google SDK was removed. The repository still contains active Google/Gemini provider, auth, Vertex AI, telemetry, and storage integration points. Removing dependencies at this stage would break supported provider paths.

## Keep as provider-owned dependencies
- `@google/genai`: legacy Google content generator and provider-specific API contracts.
- `google-auth-library`: Google OAuth and Application Default Credentials.
- `@google-cloud/*`: cloud logging, monitoring, trace, and storage integrations where referenced.
- `@grpc/grpc-js`: transport required by cloud integration packages.

## Compatibility identifiers that are not product branding
Keep model IDs such as `gemini-*`, provider names, OAuth scopes, Vertex AI configuration, extension manifest names such as `gemini-extension.json`, and existing `.gemini` settings/state directories until their respective provider or persisted-data migrations have an explicit replacement and compatibility tests.

## Secret migration gate
Keep `GEMINI_CLI_ROBOT_GITHUB_PAT` fallbacks. The repository migration action plan explicitly requires confirming `IMPERIO_PRO_ROBOT_GITHUB_PAT` is configured and validating dependent workflows before removal. Repository secret values are not exposed to this audit, so configuration cannot be asserted.

## Safe dependency extraction sequence
1. Inventory imports and runtime entrypoints per Google SDK.
2. Move implementation into provider-owned adapter packages.
3. Make Core depend only on provider-neutral contracts/registries.
4. Declare SDKs only in adapter packages with correct peer/optional semantics.
5. Regenerate lockfile and validate auth, streaming, tool calls, telemetry, and extensions.
6. Remove a dependency only after no import or runtime consumer remains.

## Status
Static source/manifest review only. No claim of executed tests, typecheck, workflow runs, or runtime migration validation.
