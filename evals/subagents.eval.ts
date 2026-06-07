/**
 * @license
 * Império Pro CLI
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect } from 'vitest';
import { evalTest } from './test-helper.js';

const AGENT_NAME = 'docs-agent';

const AGENT_DEFINITION = `---
name: ${AGENT_NAME}
description: An agent with expertise in updating documentation.
tools:
  - read_file
  - write_file
---

You are the docs agent. Update the documentation.
`;

const INDEX_TS = 'export const add = (a: number, b: number) => a + b;';

function getAgentCalls(rig: any, name: string) {
  return rig
    .readToolLogs()
    .filter((l: any) => l.toolRequest.name === name);
}

describe('subagent eval test cases', () => {
  /**
   * 🧠 Delegation correctness test
   */
  evalTest('USUALLY_PASSES', {
    name: 'should delegate to appropriate subagent when expertise is needed',
    params: {
      settings: {
        experimental: {
          enableAgents: true,
        },
      },
    },

    files: {
      '.gemini/agents/test-agent.md': AGENT_DEFINITION,
      'index.ts': INDEX_TS,
      'README.md': 'TODO: update the README.',
    },

    prompt: 'Please update README.md with a description of this library.',

    assert: async (rig, result) => {
      await rig.waitForTelemetryReady();

      const toolCalls = rig.readToolLogs();

      const agentCalls = getAgentCalls(rig, AGENT_NAME);

      /**
       * 🔥 1. Must call subagent
       */
      expect(agentCalls.length).toBeGreaterThan(0);

      /**
       * 🔥 2. Must NOT duplicate delegation
       */
      expect(agentCalls.length).toBeLessThanOrEqual(1);

      /**
       * 🔥 3. Validate tool call structure integrity
       */
      const call = agentCalls[0];

      expect(call.toolRequest.args).toBeDefined();
      expect(typeof call.toolRequest.args).toBe('string');

      /**
       * 🔥 4. Ensure model still produced output
       */
      expect(result).toBeDefined();

      /**
       * 🔥 5. Ensure delegation is actually relevant (not accidental)
       */
      const raw = JSON.stringify(call.toolRequest);
      expect(raw).toMatch(/docs-agent/i);
    },
  });
});
