# Provider contracts

This directory owns provider-neutral interfaces shared by core orchestration and
provider adapters.

## Dependency rules

- Contract files may depend on provider-neutral domain types and core primitives
  only.
- Contract files must not import Google/Gemini/Vertex SDKs, provider
  implementations, credentials, or HTTP transports.
- The Imperio provider implements these contracts without loading a cloud SDK.
- The legacy Google adapter owns SDK-specific construction, conversion, and
  compatibility behavior.
- Core orchestration may select an adapter, but must not duplicate SDK
  conversion logic.

## Migration rule

Do not remove an SDK dependency from a package until a full source/runtime scan,
build, typecheck, and relevant provider tests prove that no shipped code path
requires it. Type-only imports still create a compile-time package dependency
and must be migrated before the package can build without the SDK.
