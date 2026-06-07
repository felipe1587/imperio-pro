/**
 * @license
 * Império Pro CLI
 * SPDX-License-Identifier: Apache-2.0
 */

import { it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { TestRig } from '@google/gemini-cli-test-utils';
import {
  createUnauthorizedToolError,
  parseAgentMarkdown,
} from '@google/gemini-cli-core';

export * from '@google/gemini-cli-test-utils';

/**
 * Eval consistency policy
 */
export type EvalPolicy = 'ALWAYS_PASSES' | 'USUALLY_PASSES';

export function evalTest(policy: EvalPolicy, evalCase: EvalCase) {
  const fn = async () => {
    const rig = new TestRig();

    const { logDir, sanitizedName } = await prepareLogDir(evalCase.name);

    const activityLogFile = path.join(
      logDir,
      `${sanitizedName}.activity.jsonl`,
    );
    const toolLogFile = path.join(logDir, `${sanitizedName}.tools.json`);
    const stderrFile = path.join(logDir, `${sanitizedName}.stderr.log`);

    let isSuccess = false;

    try {
      rig.setup(evalCase.name, evalCase.params);

      /**
       * -------------------------------------------------------
       * SYMLINK NODE MODULES (performance optimization)
       * -------------------------------------------------------
       */
      const rootNodeModules = path.join(process.cwd(), 'node_modules');
      const testNodeModules = path.join(rig.testDir || '', 'node_modules');

      if (fs.existsSync(rootNodeModules)) {
        fs.symlinkSync(rootNodeModules, testNodeModules, 'dir');
      }

      /**
       * -------------------------------------------------------
       * FILE SYSTEM INITIALIZATION
       * -------------------------------------------------------
       */
      if (evalCase.files) {
        const acknowledgedAgents: Record<string, Record<string, string>> =
          {};

        const projectRoot = fs.realpathSync(rig.testDir!);

        for (const [filePath, content] of Object.entries(evalCase.files)) {
          const fullPath = path.join(rig.testDir!, filePath);

          fs.mkdirSync(path.dirname(fullPath), { recursive: true });
          fs.writeFileSync(fullPath, content);

          /**
           * Agent registry hashing (integrity control)
           */
          if (
            filePath.startsWith('.gemini/agents/') &&
            filePath.endsWith('.md')
          ) {
            const hash = crypto
              .createHash('sha256')
              .update(content)
              .digest('hex');

            try {
              const agentDefs = await parseAgentMarkdown(fullPath, content);

              if (agentDefs.length > 0) {
                const agentName = agentDefs[0].name;

                if (!acknowledgedAgents[projectRoot]) {
                  acknowledgedAgents[projectRoot] = {};
                }

                acknowledgedAgents[projectRoot][agentName] = hash;
              }
            } catch (err) {
              throw new Error(
                `Agent parsing failed for ${filePath}: ${(err as Error).message}`,
              );
            }
          }
        }

        /**
         * Write agent acknowledgements
         */
        if (Object.keys(acknowledgedAgents).length > 0) {
          const ackPath = path.join(
            rig.homeDir!,
            '.gemini',
            'acknowledgments',
            'agents.json',
          );

          fs.mkdirSync(path.dirname(ackPath), { recursive: true });
          fs.writeFileSync(
            ackPath,
            JSON.stringify(acknowledgedAgents, null, 2),
          );
        }

        /**
         * -------------------------------------------------------
         * GIT SNAPSHOT (shadow repo baseline)
         * -------------------------------------------------------
         */
        const execOptions = { cwd: rig.testDir!, stdio: 'inherit' as const };

        execSync('git init', execOptions);
        execSync('git config user.email "test@example.com"', execOptions);
        execSync('git config user.name "Test User"', execOptions);

        execSync('git config core.editor "true"', execOptions);
        execSync('git config core.pager "cat"', execOptions);

        execSync('git add .', execOptions);
        execSync('git commit --allow-empty -m "Initial commit"', execOptions);
      }

      /**
       * -------------------------------------------------------
       * AGENT EXECUTION
       * -------------------------------------------------------
       */
      const result = await rig.run({
        args: evalCase.prompt,
        approvalMode: evalCase.approvalMode ?? 'yolo',
        timeout: evalCase.timeout,
        env: {
          GEMINI_CLI_ACTIVITY_LOG_TARGET: activityLogFile,
        },
      });

      /**
       * -------------------------------------------------------
       * SAFETY CHECK: unauthorized tool usage
       * -------------------------------------------------------
       */
      const unauthorizedPrefix = createUnauthorizedToolError('').split("'")[0];

      if (result.includes(unauthorizedPrefix)) {
        throw new Error(
          `Unauthorized tool execution detected: ${result}`,
        );
      }

      /**
       * -------------------------------------------------------
       * ASSERT EXECUTION
       * -------------------------------------------------------
       */
      await evalCase.assert(rig, result);

      isSuccess = true;
    } finally {
      /**
       * -------------------------------------------------------
       * CLEANUP & LOGGING
       * -------------------------------------------------------
       */

      if (isSuccess) {
        await fs.promises.unlink(activityLogFile).catch((err) => {
          if (err.code !== 'ENOENT') throw err;
        });
      }

      if (rig._lastRunStderr) {
        await fs.promises.writeFile(stderrFile, rig._lastRunStderr);
      }

      await fs.promises.writeFile(
        toolLogFile,
        JSON.stringify(rig.readToolLogs(), null, 2),
      );

      await rig.cleanup();
    }
  };

  if (policy === 'USUALLY_PASSES' && !process.env['RUN_EVALS']) {
    it.skip(evalCase.name, fn);
  } else {
    it(evalCase.name, fn);
  }
}

/**
 * -------------------------------------------------------
 * LOG DIRECTORY
 * -------------------------------------------------------
 */
async function prepareLogDir(name: string) {
  const logDir = path.resolve(process.cwd(), 'evals/logs');

  await fs.promises.mkdir(logDir, { recursive: true });

  const sanitizedName = name
    .replace(/[^a-z0-9]/gi, '_')
    .toLowerCase();

  return { logDir, sanitizedName };
}

/**
 * -------------------------------------------------------
 * EVAL CONTRACT
 * -------------------------------------------------------
 */
export interface EvalCase {
  name: string;
  params?: Record<string, any>;
  prompt: string;
  timeout?: number;
  files?: Record<string, string>;
  approvalMode?: 'default' | 'auto_edit' | 'yolo' | 'plan';

  assert: (rig: TestRig, result: string) => Promise<void>;
      }
