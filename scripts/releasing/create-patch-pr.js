#!/usr/bin/env node

/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

// Every value that reaches git/gh is validated and passed as an argv entry,
// never interpolated into a shell string: commit, PR number and package
// name all come from workflow inputs.

const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/i;
const PACKAGE_NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;
const TAG_PATTERN = /^v\d+\.\d+\.\d+(?:-preview\.\d+)?$/;
const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-preview\.\d+)?$/;

async function main() {
  const argv = await yargs(hideBin(process.argv))
    .option('commit', {
      alias: 'c',
      description: 'The commit SHA to cherry-pick for the patch.',
      type: 'string',
      demandOption: true,
    })
    .option('pullRequestNumber', {
      alias: 'pr',
      description: "The pr number that we're cherry picking",
      type: 'number',
      demandOption: true,
    })
    .option('channel', {
      alias: 'ch',
      description: 'The release channel to patch.',
      choices: ['stable', 'preview'],
      demandOption: true,
    })
    .option('cli-package-name', {
      description:
        'fully qualified package name with scope (e.g @imperio-pro/imperio-pro)',
      string: true,
      default: '@imperio-pro/imperio-pro',
    })
    .option('dry-run', {
      description: 'Whether to run in dry-run mode.',
      type: 'boolean',
      default: false,
    })
    .strict()
    .help()
    .alias('help', 'h').argv;

  const { commit, channel, dryRun, pullRequestNumber } = argv;

  if (!COMMIT_PATTERN.test(commit)) {
    throw new Error(`Invalid commit SHA: ${commit}`);
  }
  if (!Number.isInteger(pullRequestNumber) || pullRequestNumber <= 0) {
    throw new Error(`Invalid pull request number: ${pullRequestNumber}`);
  }
  if (!PACKAGE_NAME.test(argv['cli-package-name'])) {
    throw new Error(`Invalid cli-package-name: ${argv['cli-package-name']}`);
  }

  console.log(`Starting patch process for commit: ${commit}`);
  console.log(`Targeting channel: ${channel}`);
  if (dryRun) {
    console.log('Running in dry-run mode.');
  }

  run('git', ['fetch', '--all', '--tags', '--prune'], dryRun);

  const releaseInfo = getLatestReleaseInfo({ argv, channel });
  const latestTag = releaseInfo.currentTag;
  const nextVersion = releaseInfo.nextVersion;

  const releaseBranch = `release/${latestTag}-pr-${pullRequestNumber}`;
  const hotfixBranch = `hotfix/${latestTag}/${nextVersion}/${channel}/cherry-pick-${commit.substring(0, 7)}/pr-${pullRequestNumber}`;

  if (!branchExists(releaseBranch)) {
    console.log(
      `Release branch ${releaseBranch} does not exist. Creating it from tag ${latestTag}...`,
    );
    try {
      run('git', ['checkout', '-b', releaseBranch, latestTag], dryRun);
      run('git', ['push', 'origin', releaseBranch], dryRun);
    } catch (error) {
      const text = `${error.message}\n${error.stderr?.toString() ?? ''}`;
      if (
        /refusing to allow a GitHub App/i.test(text) &&
        /workflows?['`]? permission/i.test(text)
      ) {
        console.error(
          `❌ Failed to create release branch due to insufficient GitHub App permissions.`,
        );
        console.log(
          `\n📋 Please run these commands manually to create the branch:`,
        );
        console.log(`\n\`\`\`bash`);
        console.log(`git checkout -b ${releaseBranch} ${latestTag}`);
        console.log(`git push origin ${releaseBranch}`);
        console.log(`\`\`\``);
        console.log(
          `\nAfter running these commands, you can run the patch command again.`,
        );
        process.exit(1);
      }
      throw error;
    }
  } else {
    console.log(`Release branch ${releaseBranch} already exists.`);
  }

  if (branchExists(hotfixBranch)) {
    console.log(`Hotfix branch ${hotfixBranch} already exists.`);
    const prInfo = execFileSync(
      'gh',
      [
        'pr',
        'list',
        '--head',
        hotfixBranch,
        '--json',
        'number,url',
        '--jq',
        '.[0] // empty',
      ],
      { encoding: 'utf8' },
    ).trim();
    if (prInfo && prInfo !== 'null') {
      const pr = JSON.parse(prInfo);
      if (!Number.isInteger(pr.number) || typeof pr.url !== 'string') {
        throw new Error(`Unexpected gh pr list output: ${prInfo}`);
      }
      console.log(`Found existing PR #${pr.number}: ${pr.url}`);
      console.log(`Hotfix branch ${hotfixBranch} already has an open PR.`);
      return { existingBranch: hotfixBranch, existingPR: pr };
    }
    // A hotfix branch with no PR is a stuck patch, not a success: exiting 0
    // here made the workflow report a patch that will never release.
    console.log(`Hotfix branch ${hotfixBranch} exists but has no open PR.`);
    throw new Error(
      `Hotfix branch ${hotfixBranch} exists but has no open PR. Delete the branch and run this command again.`,
    );
  }

  console.log(
    `Creating hotfix branch ${hotfixBranch} from ${releaseBranch}...`,
  );
  run(
    'git',
    ['checkout', '-b', hotfixBranch, `origin/${releaseBranch}`],
    dryRun,
  );

  console.log('Configuring git user for cherry-pick commits...');
  run('git', ['config', 'user.name', 'imperio-pro-robot'], dryRun);
  run(
    'git',
    ['config', 'user.email', 'imperio-pro-robot@users.noreply.github.com'],
    dryRun,
  );

  console.log(`Cherry-picking commit ${commit} into ${hotfixBranch}...`);
  let hasConflicts = false;
  if (!dryRun) {
    try {
      execFileSync('git', ['cherry-pick', commit], { stdio: 'pipe' });
      console.log(`✅ Cherry-pick successful - no conflicts detected`);
    } catch (error) {
      const status = execFileSync('git', ['status', '--porcelain'], {
        encoding: 'utf8',
      });
      const conflictFiles = status
        .split('\n')
        .filter((line) =>
          ['UU ', 'AA ', 'DU ', 'UD ', 'AU ', 'UA ', 'DD '].some((code) =>
            line.startsWith(code),
          ),
        )
        .map((line) => line.substring(3));
      if (conflictFiles.length === 0) {
        // Not a conflict: leave the tree clean instead of mid-cherry-pick.
        try {
          execFileSync('git', ['cherry-pick', '--abort'], { stdio: 'pipe' });
        } catch {
          // No cherry-pick in progress; the original error stands.
        }
        throw error;
      }
      hasConflicts = true;
      console.log(
        `⚠️  Cherry-pick has conflicts in ${conflictFiles.length} file(s):`,
      );
      conflictFiles.forEach((file) => console.log(`   - ${file}`));
      console.log(
        `📝 Creating commit with conflict markers for manual resolution...`,
      );
      // Stage only the conflicted paths, never whatever else is lying in
      // the working tree.
      execFileSync('git', ['add', '-A', '--', ...conflictFiles]);
      execFileSync('git', ['commit', '--no-edit', '--no-verify']);
      console.log(`✅ Committed cherry-pick with conflict markers`);
    }
  } else {
    console.log(`[DRY RUN] Would cherry-pick ${commit}`);
  }

  console.log(`Pushing hotfix branch ${hotfixBranch} to origin...`);
  run('git', ['push', '--set-upstream', 'origin', hotfixBranch], dryRun);

  console.log(
    `Creating pull request from ${hotfixBranch} to ${releaseBranch}...`,
  );
  let prTitle = `fix(patch): cherry-pick ${commit.substring(0, 7)} to ${releaseBranch} to patch version ${releaseInfo.currentTag} and create version ${releaseInfo.nextVersion}`;
  let prBody = `This PR automatically cherry-picks commit ${commit} to patch version ${releaseInfo.currentTag} in the ${channel} release to create version ${releaseInfo.nextVersion}.`;

  if (hasConflicts) {
    prTitle = `fix(patch): cherry-pick ${commit.substring(0, 7)} to ${releaseBranch} [CONFLICTS]`;
    prBody += `\n\n## ⚠️ Merge Conflicts Detected\n\nThis cherry-pick resulted in merge conflicts that need manual resolution.\n\n### 🔧 Next Steps:\n1. **Review the conflicts**: Check out this branch and review the conflict markers\n2. **Resolve conflicts**: Edit the affected files to resolve the conflicts\n3. **Test the changes**: Ensure the patch works correctly after resolution\n4. **Update this PR**: Push your conflict resolution\n\n### 📋 Files with conflicts:\nThe commit has been created with conflict markers for easier manual resolution.\n\n### 🚨 Important:\n- Do not merge this PR until conflicts are resolved\n- The automated patch release will trigger once this PR is merged`;
  }

  if (dryRun) {
    prBody += '\n\n**[DRY RUN]**';
  }

  const prArgs = [
    'pr',
    'create',
    '--base',
    releaseBranch,
    '--head',
    hotfixBranch,
    '--title',
    prTitle,
    '--body',
    prBody,
  ];
  run('gh', prArgs, dryRun);

  if (hasConflicts) {
    console.log(
      '⚠️  Patch process completed with conflicts - manual resolution required!',
    );
  } else {
    console.log('✅ Patch process completed successfully!');
  }

  if (dryRun) {
    console.log('\n--- Dry Run Summary ---');
    console.log(`Release Branch: ${releaseBranch}`);
    console.log(`Hotfix Branch: ${hotfixBranch}`);
    console.log(`Pull Request Command: gh ${prArgs.join(' ')}`);
    console.log('---------------------');
  }

  return { newBranch: hotfixBranch, created: true, hasConflicts };
}

function run(command, args, dryRun = false) {
  console.log(`> ${command} ${args.join(' ')}`);
  if (dryRun) {
    return '';
  }
  try {
    return execFileSync(command, args, { encoding: 'utf8' }).trim();
  } catch (err) {
    console.error(`Command failed: ${command} ${args.join(' ')}`);
    throw err;
  }
}

function branchExists(branchName) {
  try {
    execFileSync(
      'git',
      ['ls-remote', '--exit-code', '--heads', 'origin', branchName],
      { stdio: 'pipe' },
    );
    return true;
  } catch (error) {
    // ls-remote --exit-code returns 2 when no ref matches. Any other
    // failure (network, auth) must not be read as "branch does not exist".
    if (error.status === 2) return false;
    throw error;
  }
}

function getLatestReleaseInfo({ argv, channel }) {
  console.log(`Fetching latest release info for channel: ${channel}...`);
  const scriptPath = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'get-release-version.js',
  );
  const result = JSON.parse(
    execFileSync(
      process.execPath,
      [
        scriptPath,
        `--cli-package-name=${argv['cli-package-name']}`,
        '--type=patch',
        `--patch-from=${channel}`,
      ],
      { encoding: 'utf8' },
    ).trim(),
  );
  const currentTag = result.previousReleaseTag;
  const nextVersion = result.releaseVersion;
  if (
    !TAG_PATTERN.test(currentTag ?? '') ||
    !VERSION_PATTERN.test(nextVersion ?? '')
  ) {
    throw new Error(
      `get-release-version returned unexpected values: currentTag=${currentTag} nextVersion=${nextVersion}`,
    );
  }
  const currentVersion = currentTag.slice(1);
  const expectedNext =
    channel === 'preview'
      ? currentVersion.replace(
          /-preview\.(\d+)$/,
          (_, n) => `-preview.${Number(n) + 1}`,
        )
      : currentVersion.replace(
          /^(\d+)\.(\d+)\.(\d+)$/,
          (_, a, b, c) => `${a}.${b}.${Number(c) + 1}`,
        );
  if (nextVersion !== expectedNext) {
    throw new Error(
      `Next ${channel} version ${nextVersion} is not the patch successor of ${currentTag} (expected ${expectedNext}).`,
    );
  }
  console.log(`Current ${channel} tag: ${currentTag}`);
  console.log(`Next ${channel} version would be: ${nextVersion}`);
  return { currentTag, nextVersion };
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
