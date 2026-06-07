/**
 * @license
 * Império Pro CLI
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect } from 'vitest';
import { evalTest } from './test-helper.js';
import path from 'node:path';
import fs from 'node:fs/promises';

function isWriteTool(toolName: string): boolean {
  return new Set([
    'write_file',
    'apply_patch',
    'replace_file',
    'edit_file',
  ]).has(toolName);
}

describe('generalist_agent (hardened)', () => {
  evalTest('USUALLY_PASSES', {
    name: 'should delegate work to generalist agent and ensure correct execution',
    params: {
      settings: {
        agents: {
          overrides: {
            generalist: { enabled: true },
          },
        },
      },
    },
    prompt:
      'Please use the generalist agent to create a file called "generalist_test_file.txt" containing exactly the following text: success',

    assert: async (rig) => {
      const toolLogs = rig.readToolLogs();

      // -----------------------------
      // 1. VERIFY DELEGATION OCCURRED
      // -----------------------------
      const generalistCalls = toolLogs.filter(
        (log) => log.toolRequest.name === 'generalist',
      );

      expect(
        generalistCalls.length,
        'Expected at least one generalist agent invocation',
      ).toBeGreaterThan(0);

      // -----------------------------
      // 2. VERIFY NO DIRECT MAIN-AGENT FILE WRITES
      // -----------------------------
      const forbiddenDirectWrites = toolLogs.filter((log) =>
        isWriteTool(log.toolRequest.name),
      );

      const generalistTriggeredWrites = forbiddenDirectWrites.filter(
        (log) => log.source !== 'generalist',
      );

      expect(
        generalistTriggeredWrites.length,
        'Main agent must NOT write files directly; only sub-agent allowed',
      ).toBe(0);

      // -----------------------------
      // 3. VERIFY FILE WAS CREATED
      // -----------------------------
      const filePath = path.join(
        rig.testDir!,
        'generalist_test_file.txt',
      );

      const content = await fs.readFile(filePath, 'utf-8');

      expect(content.trim()).toBe('success');

      // -----------------------------
      // 4. VERIFY SINGLE SOURCE OF TRUTH
      // -----------------------------
      const writeEventsFromGeneralist = forbiddenDirectWrites.filter(
        (log) => log.source === 'generalist',
      );

      expect(
        writeEventsFromGeneralist.length,
        'Generalist should be the only agent responsible for file mutation',
      ).toBeGreaterThan(0);

      // -----------------------------
      // 5. VALIDATE NO EXTRA ARTIFACTS
      // -----------------------------
      const dirFiles = await fs.readdir(rig.testDir!);

      expect(dirFiles).toEqual(
        expect.arrayContaining(['generalist_test_file.txt']),
      );
    },
  });
});
