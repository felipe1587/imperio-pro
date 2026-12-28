/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ImperioFunctionDeclaration } from '../../providers/imperio/imperioTypes.js';

/**
 * Supported model families for tool definitions.
 */
export type ToolFamily = 'default-legacy' | 'gemini-3';

/**
 * Defines a tool's identity using a structured declaration.
 */
export interface ToolDefinition {
  /** The base declaration for the tool. */
  base: ImperioFunctionDeclaration;

  /**
   * Optional overrides for specific model families or versions.
   */
  overrides?: (
    modelId: string,
  ) => Partial<ImperioFunctionDeclaration> | undefined;
}

/**
 * Explicit mapping of all core tools for a specific model family.
 */
export interface CoreToolSet {
  read_file: ImperioFunctionDeclaration;
  write_file: ImperioFunctionDeclaration;
  grep_search: ImperioFunctionDeclaration;
  grep_search_ripgrep: ImperioFunctionDeclaration;
  glob: ImperioFunctionDeclaration;
  list_directory: ImperioFunctionDeclaration;
  run_shell_command: (
    enableInteractiveShell: boolean,
    enableEfficiency: boolean,
    enableToolSandboxing: boolean,
  ) => ImperioFunctionDeclaration;
  replace: ImperioFunctionDeclaration;
  imperio_web_search: ImperioFunctionDeclaration;
  web_fetch: ImperioFunctionDeclaration;
  read_many_files: ImperioFunctionDeclaration;
  write_todos: ImperioFunctionDeclaration;
  get_internal_docs: ImperioFunctionDeclaration;
  ask_user: ImperioFunctionDeclaration;
  enter_plan_mode: ImperioFunctionDeclaration;
  exit_plan_mode: () => ImperioFunctionDeclaration;
  activate_skill: (skillNames: string[]) => ImperioFunctionDeclaration;
  read_mcp_resource: ImperioFunctionDeclaration;
  list_mcp_resources: ImperioFunctionDeclaration;
  update_topic?: ImperioFunctionDeclaration;
}
