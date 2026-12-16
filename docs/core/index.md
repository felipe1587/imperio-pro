# Imperio Pro core

Imperio Pro's core package (`packages/core`) coordinates model requests,
conversation state, tools, policies, and local workspace operations for
`packages/cli`. Model access is provider-backed rather than defined by the
product name.

## Provider architecture

The Império local provider connects to an Ollama-compatible local model server.
It is selected explicitly with `IMPERIO_PROVIDER=imperio-local` and uses the
`IMPERIO_LOCAL_*` settings documented in the
[authentication guide](../get-started/authentication.mdx) and
[configuration reference](../reference/configuration.md).

Google OAuth, Gemini API keys, and Vertex AI remain in the isolated
`providers/legacy-google` compatibility adapter while existing consumers are
migrated. They are not required by the local provider. An unavailable local
server does not trigger a silent cloud fallback.

## Responsibilities

The core is responsible for:

- **Provider orchestration:** selecting the configured provider and translating
  requests at the provider boundary.
- **Prompt and conversation management:** assembling instructions, history,
  tool definitions, and project context.
- **Tool management:** registering tools, validating calls, executing approved
  operations, and returning results to the model.
- **Session and state management:** preserving conversation state and durable
  history.
- **Configuration and policy:** applying model, workspace, safety, and tool
  execution settings.

## Security considerations

- The local provider does not read Google/Gemini credentials.
- Legacy Google credentials are consumed only by the legacy compatibility
  path.
- Provider selection fails closed for unknown explicit values; an invalid
  provider must not silently route a request to a cloud service.
- Tool execution can affect the local machine and must remain subject to the
  configured approval and policy controls.

## Model capabilities and limits

Capabilities depend on the selected provider and configured model. The local
provider currently rejects unsupported request content rather than silently
dropping it. Exact token counting is not yet implemented by that provider, so
it refuses the operation instead of returning an estimate.

Legacy model fallback and quota behavior apply only to the corresponding legacy
Google path; they must not be assumed for the local provider.

## Related documentation

- [Authentication and provider selection](../get-started/authentication.mdx)
- [Configuration reference](../reference/configuration.md)
- [Core tools reference](../reference/tools.md)
- [Policy Engine](../reference/policy-engine.md)
- [Sub-agents](./subagents.md)
