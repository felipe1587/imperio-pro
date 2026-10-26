/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  getProjectRootForWorktree,
  createWorktreeService,
  getImperioProEnv,
  writeToStderr,
  type WorktreeInfo,
} from '@imperio-pro/imperio-pro-core';

/**
 * Sets up a git worktree for parallel sessions.
 *
 * This function uses an environment guard to ensure a relaunch does not
 * attempt to create a nested worktree.
 */
export async function setupWorktree(
  worktreeName: string | undefined,
): Promise<WorktreeInfo | undefined> {
  if (
    getImperioProEnv(
      'IMPERIO_PRO_WORKTREE_HANDLED',
      'IMPERIO_PRO_WORKTREE_HANDLED',
    ) === '1'
  ) {
    return undefined;
  }

  try {
    const projectRoot = await getProjectRootForWorktree(process.cwd());
    const service = await createWorktreeService(projectRoot);

    const worktreeInfo = await service.setup(worktreeName || undefined);

    process.chdir(worktreeInfo.path);
    process.env['IMPERIO_PRO_WORKTREE_HANDLED'] = '1';
    process.env['IMPERIO_PRO_WORKTREE_HANDLED'] = '1';

    return worktreeInfo;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    writeToStderr(`Failed to create or switch to worktree: ${errorMessage}\n`);
    process.exit(1);
  }
}
