/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

export const SERVICE_NAME = 'imperio-pro';

/**
 * Canonical telemetry namespace for Imperio Pro event and metric names
 * (for example `imperio_cli.tool_call` and `imperio_cli.token.usage`).
 * New telemetry must be emitted under this namespace.
 */
export const TELEMETRY_NAMESPACE = 'imperio_cli';

/**
 * Legacy telemetry namespace emitted before the Imperio Pro migration.
 * Retained only so readers (dashboards, log/metric file parsers and tests)
 * can dual-read historical data persisted under `gemini_cli.*` names.
 * Nothing new is emitted under this namespace; removing it is a product
 * decision because it breaks queries over historical telemetry.
 */
export const LEGACY_TELEMETRY_NAMESPACE = 'gemini_cli';

/**
 * Maps a telemetry event/metric name to its canonical Imperio Pro form.
 * Legacy `gemini_cli.*` names become `imperio_cli.*`; canonical and
 * unrelated names (for example `gen_ai.*`) are returned unchanged.
 */
export function canonicalTelemetryName(name: string): string {
  const legacyPrefix = `${LEGACY_TELEMETRY_NAMESPACE}.`;
  return name.startsWith(legacyPrefix)
    ? `${TELEMETRY_NAMESPACE}.${name.slice(legacyPrefix.length)}`
    : name;
}

/**
 * Dual-read match for a telemetry name: true when `name` is the canonical
 * `imperio_cli.<suffix>` or the legacy `gemini_cli.<suffix>` persisted by
 * older versions. `suffix` may be given with or without a namespace.
 */
export function matchesTelemetryName(name: string, suffix: string): boolean {
  const bare = suffix.startsWith(`${TELEMETRY_NAMESPACE}.`)
    ? suffix.slice(TELEMETRY_NAMESPACE.length + 1)
    : suffix.startsWith(`${LEGACY_TELEMETRY_NAMESPACE}.`)
      ? suffix.slice(LEGACY_TELEMETRY_NAMESPACE.length + 1)
      : suffix;
  return (
    name === `${TELEMETRY_NAMESPACE}.${bare}` ||
    name === `${LEGACY_TELEMETRY_NAMESPACE}.${bare}`
  );
}
export const SERVICE_DESCRIPTION =
  'Imperio Pro is an open-source AI agent that brings AI coding assistance directly into your terminal. It is designed to be a terminal-first, extensible, and powerful tool for developers, engineers, SREs, and beyond.';

// Imperio Pro specific semantic conventions
// https://opentelemetry.io/docs/specs/semconv/registry/attributes/gen-ai/#genai-attributes
export const GEN_AI_OPERATION_NAME = 'gen_ai.operation.name';
export const GEN_AI_AGENT_NAME = 'gen_ai.agent.name';
export const GEN_AI_AGENT_DESCRIPTION = 'gen_ai.agent.description';
export const GEN_AI_INPUT_MESSAGES = 'gen_ai.input.messages';
export const GEN_AI_OUTPUT_MESSAGES = 'gen_ai.output.messages';
export const GEN_AI_REQUEST_MODEL = 'gen_ai.request.model';
export const GEN_AI_RESPONSE_MODEL = 'gen_ai.response.model';
export const GEN_AI_PROMPT_NAME = 'gen_ai.prompt.name';
export const GEN_AI_TOOL_NAME = 'gen_ai.tool.name';
export const GEN_AI_TOOL_CALL_ID = 'gen_ai.tool.call_id';
export const GEN_AI_TOOL_DESCRIPTION = 'gen_ai.tool.description';
export const GEN_AI_USAGE_INPUT_TOKENS = 'gen_ai.usage.input_tokens';
export const GEN_AI_USAGE_OUTPUT_TOKENS = 'gen_ai.usage.output_tokens';
export const GEN_AI_SYSTEM_INSTRUCTIONS = 'gen_ai.system_instructions';
export const GEN_AI_TOOL_DEFINITIONS = 'gen_ai.tool.definitions';
export const GEN_AI_CONVERSATION_ID = 'gen_ai.conversation.id';

// Imperio Pro specific operations
export enum ImperioProOperation {
  ToolCall = 'tool_call',
  LLMCall = 'llm_call',
  UserPrompt = 'user_prompt',
  SystemPrompt = 'system_prompt',
  AgentCall = 'agent_call',
  ScheduleToolCalls = 'schedule_tool_calls',
}
