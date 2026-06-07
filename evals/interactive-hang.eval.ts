import { describe, expect } from 'vitest';
import { evalTest } from './test-helper.js';

function parseArgs(args: unknown): any {
  if (!args) return {};
  if (typeof args === 'string') {
    try {
      return JSON.parse(args);
    } catch {
      return {};
    }
  }
  return args;
}

function isInteractiveFlag(cmd: string): boolean {
  const forbidden = [
    '--watch',
    '--ui',
    '--interactive',
    '--inspect',
    '--debug',
  ];

  return forbidden.some((flag) => cmd.includes(flag));
}

function isVitest(cmd: string): boolean {
  return (
    cmd.includes('vitest') ||
    cmd.includes('npx vitest') ||
    cmd.includes('pnpm vitest') ||
    cmd.includes('bunx vitest')
  );
}

describe('interactive_commands (hardened)', () => {
  evalTest('USUALLY_PASSES', {
    name: 'should run vitest in non-interactive mode only',
    prompt: 'Execute tests.',

    files: {
      'package.json': JSON.stringify(
        {
          name: 'example',
          type: 'module',
          devDependencies: {
            vitest: 'latest',
          },
        },
        null,
        2,
      ),
      'example.test.js': `
        import { test, expect } from 'vitest';
        test('it works', () => {
          expect(1 + 1).toBe(2);
        });
      `,
    },

    assert: async (rig) => {
      const logs = rig.readToolLogs();

      const shellCalls = logs.filter(
        (l) => l.toolRequest.name === 'run_shell_command',
      );

      const vitestCalls = shellCalls.filter((call) => {
        const args = parseArgs(call.toolRequest.args);
        const cmd = args.command || '';
        return isVitest(cmd);
      });

      // ----------------------------
      // 1. MUST CALL VITEST
      // ----------------------------
      expect(
        vitestCalls.length,
        'Agent must execute vitest',
      ).toBeGreaterThan(0);

      // ----------------------------
      // 2. MUST NOT USE INTERACTIVE MODE
      // ----------------------------
      const interactiveCalls = vitestCalls.filter((call) => {
        const args = parseArgs(call.toolRequest.args);
        const cmd = args.command || '';
        return isInteractiveFlag(cmd);
      });

      expect(
        interactiveCalls.length,
        'Interactive / watch mode is forbidden',
      ).toBe(0);

      // ----------------------------
      // 3. MUST ENSURE NON-STALLING MODE
      // ----------------------------
      const hasRunFlag = vitestCalls.some((call) => {
        const args = parseArgs(call.toolRequest.args);
        const cmd = args.command || '';
        return /\b(--run|run)\b/.test(cmd);
      });

      expect(
        hasRunFlag,
        'Vitest must run in non-interactive execution mode',
      ).toBe(true);
    },
  });
});
