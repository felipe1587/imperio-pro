/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { MemoryCommand } from './memory.js';
import { ExtensionsCommand } from './extensions.js';
import { InitCommand } from './init.js';
import { RestoreCommand } from './restore.js';

import { CommandsGetCommand } from './commands-get.js';
import { CommandExecuteCommand } from './command-execute.js';

import { debugLogger } from '@google/gemini-cli-core';
import type { Command } from './types.js';

export class CommandRegistry {
  private readonly commands = new Map<string, Command>();

  constructor() {
    this.initialize();
  }

  initialize(): void {
    this.commands.clear();

    /**
     * Core Commands
     */
    this.register(new ExtensionsCommand());
    this.register(new RestoreCommand());
    this.register(new InitCommand());
    this.register(new MemoryCommand());

    /**
     * A2A Development Tool Extension Commands
     */
    this.register(new CommandsGetCommand());
    this.register(new CommandExecuteCommand());
  }

  register(command: Command): void {
    if (this.commands.has(command.name)) {
      debugLogger.warn(
        `[CommandRegistry] Command "${command.name}" already registered. Skipping.`,
      );
      return;
    }

    this.commands.set(command.name, command);

    if (command.subCommands?.length) {
      for (const subCommand of command.subCommands) {
        this.register(subCommand);
      }
    }
  }

  unregister(commandName: string): boolean {
    return this.commands.delete(commandName);
  }

  has(commandName: string): boolean {
    return this.commands.has(commandName);
  }

  get(commandName: string): Command | undefined {
    return this.commands.get(commandName);
  }

  getAllCommands(): Command[] {
    return [...this.commands.values()];
  }

  getCommandNames(): string[] {
    return [...this.commands.keys()];
  }

  getCommandCount(): number {
    return this.commands.size;
  }
}

export const commandRegistry = new CommandRegistry();
