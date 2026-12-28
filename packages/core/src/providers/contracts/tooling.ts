/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 *
 * @license
 */

/**
 * Provider-neutral content and tool-call contracts used by orchestration,
 * agents, and MCP integration. No provider SDK or transport is imported here.
 * Provider adapters are responsible for translating these structures.
 */
export type {
  ImperioContent,
  ImperioFunctionCall,
  ImperioFunctionDeclaration,
  ImperioPart,
  ImperioToolDefinitionLike,
} from '../imperio/imperioTypes.js';

import type {
  ImperioFunctionCall,
  ImperioPart,
  ImperioToolDefinitionLike,
} from '../imperio/imperioTypes.js';

/** Minimal callable-tool surface required by the MCP invocation layer. */
export interface ImperioCallableTool {
  tool(): Promise<ImperioToolDefinitionLike>;
  callTool(functionCalls: ImperioFunctionCall[]): Promise<ImperioPart[]>;
}
