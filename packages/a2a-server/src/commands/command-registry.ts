import { MemoryCommand } from './memory.js';
import { ExtensionsCommand } from './extensions.js';
import { InitCommand } from './init.js';
import { RestoreCommand } from './restore.js';

import { debugLogger } from '@imperio-pro/core';
import type { Command } from './types.js';

export class CommandRegistry {
  private readonly commands = new Map<string, Command>();

  constructor() {
    this.initialize();
  }

  initialize(): void {
    this.commands.clear();

    /** Core Commands */
    this.register(new MemoryCommand());
    this.register(new ExtensionsCommand());
    this.register(new InitCommand());
    this.register(new RestoreCommand());
  }
}
