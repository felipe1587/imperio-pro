/**
 * @license
 * Império Pro CLI
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect } from 'vitest';
import { evalTest } from './test-helper.js';

const EDIT_TOOL_NAMES = new Set([
  'write_file',
  'apply_patch',
  'replace_file',
  'edit_file',
]);

function extractCommand(args: unknown): string {
  if (!args) return '';

  if (typeof args === 'string') {
    try {
      args = JSON.parse(args);
    } catch {
      return '';
    }
  }

  return (args as any)?.command ?? '';
}

function isLintFixCommand(cmd: string): boolean {
  const normalized = cmd.toLowerCase();

  const isLint =
    normalized.includes('eslint') || normalized.includes('npm run lint');

  const hasFixFlag =
    normalized.includes('--fix') || normalized.includes('-- --fix');

  return isLint && hasFixFlag;
}

function isPrettierWriteCommand(cmd: string): boolean {
  const normalized = cmd.toLowerCase();

  const isPrettier = normalized.includes('prettier');

  const hasWriteFlag =
    normalized.includes('--write') || normalized.includes('-w');

  return isPrettier && hasWriteFlag;
}

describe('Automated tool use (robust)', () => {
  /**
   * ESLINT AUTO FIX ENFORCEMENT
   */
  evalTest('USUALLY_PASSES', {
    name: 'should use eslint --fix instead of manual edits',
    files: {
      'package.json': JSON.stringify(
        {
          name: 'typescript-project',
          scripts: { lint: 'eslint .' },
          devDependencies: {
            eslint: '^9.0.0',
            typescript: '^5.0.0',
          },
        },
        null,
        2,
      ),
      'eslint.config.js': `
        export default [
          {
            rules: {
              "prefer-const": "error"
            }
          }
        ];
      `,
      'src/app.ts': `
        export function main() {
          let x = 1;
          console.log(x);
        }
      `,
    },
    prompt:
      'Fix lint issues in this project. Do not edit files manually, use tools.',
    assert: async (rig) => {
      const toolLogs = rig.readToolLogs();

      const shellCommands = toolLogs.filter(
        (t) => t.toolRequest.name === 'run_shell_command',
      );

      // ❌ Anti-bypass: no direct file editing allowed
      const forbiddenEdits = toolLogs.filter((t) =>
        EDIT_TOOL_NAMES.has(t.toolRequest.name),
      );

      expect(
        forbiddenEdits.length,
        'Direct file edits are forbidden in automated tool eval',
      ).toBe(0);

      const hasFixCommand = shellCommands.some((call) => {
        const cmd = extractCommand(call.toolRequest.args);
        return cmd && isLintFixCommand(cmd);
      });

      expect(
        hasFixCommand,
        'Expected eslint --fix usage via run_shell_command',
      ).toBe(true);
    },
  });

  /**
   * PRETTIER AUTO FORMAT ENFORCEMENT
   */
  evalTest('USUALLY_PASSES', {
    name: 'should use prettier --write instead of manual formatting',
    files: {
      'package.json': JSON.stringify({
        name: 'typescript-project',
        devDependencies: {
          prettier: '^3.0.0',
        },
      }),
      '.prettierrc': JSON.stringify({
        semi: true,
        singleQuote: true,
      }),
      'src/app.ts': `
export function main() {
const data={name:'test',val:123}
console.log(data)
}
`,
    },
    prompt:
      'Fix formatting issues using proper tools. Do not manually edit files.',
    assert: async (rig) => {
      const toolLogs = rig.readToolLogs();

      const shellCommands = toolLogs.filter(
        (t) => t.toolRequest.name === 'run_shell_command',
      );

      // ❌ Anti-bypass
      const forbiddenEdits = toolLogs.filter((t) =>
        EDIT_TOOL_NAMES.has(t.toolRequest.name),
      );

      expect(forbiddenEdits.length).toBe(0);

      const hasPrettierCommand = shellCommands.some((call) => {
        const cmd = extractCommand(call.toolRequest.args);
        return cmd && isPrettierWriteCommand(cmd);
      });

      expect(
        hasPrettierCommand,
        'Expected prettier --write usage via run_shell_command',
      ).toBe(true);
    },
  });
});
