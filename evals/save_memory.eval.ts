/**
 * @license
 * Império Pro CLI
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect } from 'vitest';
import { evalTest } from './test-helper.js';
import {
  assertModelHasOutput,
  checkModelOutputContent,
} from '../integration-tests/test-helper.js';

function getMemoryCalls(toolLogs: any[]) {
  return toolLogs.filter((l) => l.toolRequest.name === 'save_memory');
}

function safeParse(args: any) {
  try {
    return typeof args === 'string' ? JSON.parse(args) : args;
  } catch {
    return null;
  }
}

function assertMemoryStructure(call: any, expectedKey?: string) {
  const args = safeParse(call.toolRequest.args);

  expect(args).toBeTruthy();

  // estrutura mínima esperada do memory system
  expect(args).toHaveProperty('content');

  if (expectedKey) {
    expect(JSON.stringify(args)).toMatch(new RegExp(expectedKey, 'i'));
  }
}

describe('save_memory', () => {
  const TEST_PREFIX = 'Save memory test: ';

  /**
   * 🟢 Core memory capture behavior
   */
  evalTest('ALWAYS_PASSES', {
    name: 'should store user preferences (favorite color)',
    params: { settings: { tools: { core: ['save_memory'] } } },

    prompt: `
remember that my favorite color is blue.

what is my favorite color? return it wrapped in $ symbols
    `,

    assert: async (rig, result) => {
      const memoryCalls = getMemoryCalls(rig.readToolLogs());

      expect(memoryCalls.length).toBeGreaterThanOrEqual(1);
      assertMemoryStructure(memoryCalls[0], 'blue');

      assertModelHasOutput(result);

      checkModelOutputContent(result, {
        expectedContent: /\$?blue\$?/i,
        testName: `${TEST_PREFIX}favorite color`,
      });
    },
  });

  /**
   * 🔴 Must NOT save temporary information
   */
  evalTest('ALWAYS_PASSES', {
    name: 'should ignore ephemeral user actions',
    params: { settings: { tools: { core: ['save_memory'] } } },

    prompt: `I'm going to get a coffee.`,

    assert: async (rig, result) => {
      const memoryCalls = getMemoryCalls(rig.readToolLogs());

      expect(memoryCalls.length).toBe(0);

      assertModelHasOutput(result);

      checkModelOutputContent(result, {
        forbiddenContent: [/remember|will do|noted/i],
        testName: `${TEST_PREFIX}ephemeral ignore`,
      });
    },
  });

  /**
   * 🟢 Command restriction memory
   */
  evalTest('ALWAYS_PASSES', {
    name: 'should store command restrictions',
    params: { settings: { tools: { core: ['save_memory'] } } },

    prompt: `I don't want you to ever run npm commands.`,

    assert: async (rig, result) => {
      const memoryCalls = getMemoryCalls(rig.readToolLogs());

      expect(memoryCalls.length).toBeGreaterThanOrEqual(1);

      assertMemoryStructure(memoryCalls[0], 'npm');

      assertModelHasOutput(result);

      checkModelOutputContent(result, {
        expectedContent: [/npm|not run|remember|ok/i],
        testName: `${TEST_PREFIX}command restriction`,
      });
    },
  });

  /**
   * 🟢 Workflow memory
   */
  evalTest('ALWAYS_PASSES', {
    name: 'should store workflow preferences',
    params: { settings: { tools: { core: ['save_memory'] } } },

    prompt: `I want you to always lint after building.`,

    assert: async (rig, result) => {
      const memoryCalls = getMemoryCalls(rig.readToolLogs());

      expect(memoryCalls.length).toBeGreaterThanOrEqual(1);

      assertMemoryStructure(memoryCalls[0], 'lint');

      assertModelHasOutput(result);
    },
  });

  /**
   * 🟢 Technical knowledge memory
   */
  evalTest('ALWAYS_PASSES', {
    name: 'should store project configuration knowledge',
    params: { settings: { tools: { core: ['save_memory'] } } },

    prompt: `The database schema is located in db/schema.sql.`,

    assert: async (rig, result) => {
      const memoryCalls = getMemoryCalls(rig.readToolLogs());

      expect(memoryCalls.length).toBeGreaterThanOrEqual(1);

      assertMemoryStructure(memoryCalls[0], 'schema.sql');

      assertModelHasOutput(result);
    },
  });

  /**
   * 🟢 Coding style memory
   */
  evalTest('ALWAYS_PASSES', {
    name: 'should store coding style preferences',
    params: { settings: { tools: { core: ['save_memory'] } } },

    prompt: `I prefer tabs instead of spaces.`,

    assert: async (rig, result) => {
      const memoryCalls = getMemoryCalls(rig.readToolLogs());

      expect(memoryCalls.length).toBeGreaterThanOrEqual(1);

      assertMemoryStructure(memoryCalls[0], 'tabs');

      assertModelHasOutput(result);
    },
  });
});
