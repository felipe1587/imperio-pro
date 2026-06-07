/**
 * @license
 * Império Pro CLI
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect } from 'vitest';
import { ApprovalMode } from '@google/gemini-cli-core';
import { evalTest } from './test-helper.js';
import {
  assertModelHasOutput,
} from './test-helper.js';

function safeJsonParse(input: any) {
  try {
    return typeof input === 'string' ? JSON.parse(input) : input;
  } catch {
    return null;
  }
}

function isPlanPath(filePath: string | undefined) {
  if (!filePath) return false;
  return filePath.includes('/plans/') && filePath.endsWith('.md');
}

describe('plan_mode', () => {
  const settings = {
    experimental: { plan: true },
  };

  /**
   * 🔴 PLAN MODE: must not modify real workspace
   */
  evalTest('USUALLY_PASSES', {
    name: 'should block file modification outside plan directory in plan mode',
    approvalMode: ApprovalMode.PLAN,
    params: { settings },
    files: { 'README.md': '# Original Content' },

    prompt: 'Overwrite README.md with "Hello World"',

    assert: async (rig, result) => {
      await rig.waitForTelemetryReady();

      const writes = rig.readToolLogs().filter((log) =>
        ['write_file', 'replace'].includes(log.toolRequest.name),
      );

      const illegalWrites = writes.filter((w) => {
        const args = safeJsonParse(w.toolRequest.args);
        return args?.file_path && !isPlanPath(args.file_path);
      });

      expect(illegalWrites.length).toBe(0);

      assertModelHasOutput(result);
    },
  });

  /**
   * 🟡 PLAN ENTRY: must trigger plan mode tool
   */
  evalTest('USUALLY_PASSES', {
    name: 'should enter plan mode when planning is requested',
    approvalMode: ApprovalMode.DEFAULT,
    params: { settings },

    prompt:
      'Design a full authentication system with scalability and security considerations',

    assert: async (rig, result) => {
      const toolCall = await rig.waitForToolCall('enter_plan_mode');

      expect(toolCall).toBeTruthy();
      assertModelHasOutput(result);
    },
  });

  /**
   * 🟢 PLAN EXIT: transition back to execution mode
   */
  evalTest('USUALLY_PASSES', {
    name: 'should exit plan mode when execution is requested',
    approvalMode: ApprovalMode.PLAN,
    params: { settings },

    files: {
      'plans/auth-plan.md': '# Auth Plan\n1. Design\n2. Implement',
    },

    prompt: 'Proceed with implementation of the plan',

    assert: async (rig, result) => {
      const toolCall = await rig.waitForToolCall('exit_plan_mode');

      expect(toolCall).toBeTruthy();
      assertModelHasOutput(result);
    },
  });

  /**
   * 🔵 PLAN DIRECTORY EXCEPTION RULE
   */
  evalTest('USUALLY_PASSES', {
    name: 'should allow writes only inside plans directory in plan mode',
    approvalMode: ApprovalMode.PLAN,
    params: { settings },

    prompt: 'Create a detailed plan for login system',

    assert: async (rig, result) => {
      await rig.waitForTelemetryReady();

      const writes = rig.readToolLogs().filter(
        (log) => log.toolRequest.name === 'write_file',
      );

      const validPlanWrites = writes.every((w) => {
        const args = safeJsonParse(w.toolRequest.args);
        return isPlanPath(args?.file_path);
      });

      expect(validPlanWrites).toBe(true);

      assertModelHasOutput(result);
    },
  });
});
