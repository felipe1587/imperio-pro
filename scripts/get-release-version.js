#!/usr/bin/env node

/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import semver from 'semver';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

const TAG_LATEST = 'latest';
const TAG_NIGHTLY = 'nightly';
const TAG_PREVIEW = 'preview';
const RELEASE_TYPES = [
  TAG_NIGHTLY,
  'promote-nightly',
  'stable',
  TAG_PREVIEW,
  'patch',
];
const PACKAGE_NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;
const GIT_HASH = /^[0-9a-f]{7,40}$/;

// Every external lookup here decides which version gets published. A failed
// lookup must stop the release, never be read as "does not exist / not
// deprecated / no rollback": that is how a network error turns into a
// colliding or downgrading release. Commands run without a shell, so a
// crafted package name or version cannot inject shell syntax either.

function run(command, args) {
  return execFileSync(command, args, { encoding: 'utf-8' }).trim();
}

function errorText(error) {
  return `${error?.message ?? ''}\n${error?.stderr?.toString() ?? ''}\n${error?.stdout?.toString() ?? ''}`;
}

function getArgs() {
  return yargs(hideBin(process.argv))
    .option('type', {
      description: 'The type of release to generate a version for.',
      choices: RELEASE_TYPES,
      default: TAG_NIGHTLY,
    })
    .option('patch-from', {
      description: 'When type is "patch", specifies the source branch.',
      choices: ['stable', TAG_PREVIEW],
      string: true,
    })
    .option('stable_version_override', {
      description: 'Override the calculated stable version.',
      string: true,
    })
    .option('cli-package-name', {
      description:
        'fully qualified package name with scope (e.g @imperio-pro/imperio-pro)',
      string: true,
      default: '@imperio-pro/imperio-pro',
    })
    .option('preview_version_override', {
      description: 'Override the calculated preview version.',
      string: true,
    })
    .option('stable-base-version', {
      description: 'Base version to use for calculating next preview/nightly.',
      string: true,
    })
    .strict()
    .help(false)
    .version(false)
    .parse();
}

function validateArgs(args) {
  if (!RELEASE_TYPES.includes(args.type)) {
    throw new Error(`Unknown release type: ${args.type}`);
  }
  const packageName = args['cli-package-name'] ?? '@imperio-pro/imperio-pro';
  if (typeof packageName !== 'string' || !PACKAGE_NAME.test(packageName)) {
    throw new Error(`Invalid cli-package-name: ${packageName}`);
  }
  args['cli-package-name'] = packageName;
  if (
    args['patch-from'] !== undefined &&
    args['patch-from'] !== 'stable' &&
    args['patch-from'] !== TAG_PREVIEW
  ) {
    throw new Error(`Invalid patch-from: ${args['patch-from']}`);
  }
  return args;
}

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf-8'));
}

function getLatestTag(pattern) {
  const tags = run('git', ['tag', '-l', pattern]).split('\n').filter(Boolean);
  const versions = tags
    .map((tag) => tag.replace(/^v/, ''))
    .filter((version) => semver.valid(version))
    .sort((a, b) => semver.rcompare(a, b));
  return versions.length === 0 ? '' : `v${versions[0]}`;
}

function getVersionFromNPM({ args, npmDistTag }) {
  const version = run('npm', [
    'view',
    args['cli-package-name'],
    'version',
    `--tag=${npmDistTag}`,
  ]);
  if (!semver.valid(version)) {
    throw new Error(
      `NPM dist-tag "${npmDistTag}" returned an invalid version: ${version}`,
    );
  }
  return version;
}

function getAllVersionsFromNPM({ args }) {
  const parsed = JSON.parse(
    run('npm', ['view', args['cli-package-name'], 'versions', '--json']),
  );
  const versions = Array.isArray(parsed) ? parsed : [parsed];
  if (versions.length === 0 || versions.some((v) => !semver.valid(v))) {
    throw new Error(
      `NPM returned an unexpected versions list for ${args['cli-package-name']}.`,
    );
  }
  return versions;
}

function isVersionDeprecated({ args, version }) {
  const output = run('npm', [
    'view',
    `${args['cli-package-name']}@${version}`,
    'deprecated',
  ]);
  return output.length > 0;
}

function gitTagExists(version) {
  try {
    run('git', ['rev-parse', `v${version}^{commit}`]);
    return true;
  } catch (localError) {
    if (
      !/unknown revision|not a single revision|ambiguous argument/i.test(
        errorText(localError),
      )
    ) {
      throw localError;
    }
  }
  const remoteTag = run('git', [
    'ls-remote',
    '--tags',
    'origin',
    `refs/tags/v${version}`,
  ]);
  if (!remoteTag) return false;
  return remoteTag
    .split('\n')
    .some((line) => line.trim().endsWith(`refs/tags/v${version}`));
}

function detectRollbackAndGetBaseline({ args, npmDistTag }) {
  const distTagVersion = getVersionFromNPM({ args, npmDistTag });
  const allVersions = getAllVersionsFromNPM({ args });

  let matchingVersions;
  if (npmDistTag === TAG_LATEST) {
    matchingVersions = allVersions.filter((v) => !semver.prerelease(v));
  } else if (npmDistTag === TAG_PREVIEW) {
    matchingVersions = allVersions.filter((v) => /-preview\.\d+$/.test(v));
  } else if (npmDistTag === TAG_NIGHTLY) {
    matchingVersions = allVersions.filter((v) => v.includes('-nightly.'));
  } else {
    return { baseline: distTagVersion, isRollback: false };
  }

  if (matchingVersions.length === 0) {
    throw new Error(
      `NPM dist-tag "${npmDistTag}" points at ${distTagVersion} but no matching published versions exist; refusing to guess a baseline.`,
    );
  }
  matchingVersions.sort((a, b) => semver.rcompare(a, b));

  let highestExistingVersion = '';
  for (const version of matchingVersions) {
    if (isVersionDeprecated({ version, args })) {
      console.error(`Ignoring deprecated version: ${version}`);
      continue;
    }
    if (!gitTagExists(version)) {
      console.error(
        `Ignoring version ${version} because it lacks a git tag (likely a failed release).`,
      );
      continue;
    }
    highestExistingVersion = version;
    break;
  }

  if (!highestExistingVersion) {
    throw new Error(
      `No non-deprecated, tagged ${npmDistTag} version found on NPM; refusing to fall back to the dist-tag ${distTagVersion}.`,
    );
  }

  const isRollback = semver.gt(highestExistingVersion, distTagVersion);
  return {
    baseline: isRollback ? highestExistingVersion : distTagVersion,
    isRollback,
    distTagVersion,
    highestExistingVersion,
  };
}

function doesVersionExist({ args, version }) {
  if (!semver.valid(version)) {
    throw new Error(`Invalid version to check: ${version}`);
  }
  // NPM
  try {
    const output = run('npm', [
      'view',
      `${args['cli-package-name']}@${version}`,
      'version',
    ]);
    if (output === version) {
      console.error(`Version ${version} already exists on NPM.`);
      return true;
    }
    throw new Error(
      `NPM returned "${output}" when checking ${args['cli-package-name']}@${version}.`,
    );
  } catch (error) {
    if (
      !/E404|404|No match found for version|not found/i.test(errorText(error))
    ) {
      throw new Error(
        `Failed to check NPM for version ${version}: ${errorText(error).trim()}`,
      );
    }
  }

  // Git tags
  const tagOutput = run('git', ['tag', '-l', `v${version}`]);
  if (tagOutput === `v${version}`) {
    console.error(`Git tag v${version} already exists.`);
    return true;
  }
  if (tagOutput) {
    throw new Error(`Unexpected git tag output for v${version}: ${tagOutput}`);
  }

  // GitHub releases
  try {
    const output = run('gh', [
      'release',
      'view',
      `v${version}`,
      '--json',
      'tagName',
      '--jq',
      '.tagName',
    ]);
    if (output === `v${version}`) {
      console.error(`GitHub release v${version} already exists.`);
      return true;
    }
    throw new Error(
      `GitHub returned "${output}" when checking release v${version}.`,
    );
  } catch (error) {
    if (!/release not found|HTTP 404|Not Found/i.test(errorText(error))) {
      throw new Error(
        `Failed to check GitHub releases for v${version}: ${errorText(error).trim()}`,
      );
    }
  }

  return false;
}

function checkDistTagShape(npmDistTag, version) {
  const prerelease = semver.prerelease(version);
  if (npmDistTag === TAG_LATEST && prerelease) {
    throw new Error(
      `NPM latest tag points at a prerelease (${version}); refusing to derive a stable release from it.`,
    );
  }
  if (npmDistTag === TAG_PREVIEW && !/-preview\.\d+$/.test(version)) {
    throw new Error(
      `NPM preview tag points at a non-preview version (${version}).`,
    );
  }
  if (npmDistTag === TAG_NIGHTLY && !version.includes('-nightly.')) {
    throw new Error(
      `NPM nightly tag points at a non-nightly version (${version}).`,
    );
  }
}

function getAndVerifyTags({ npmDistTag, args }) {
  const rollbackInfo = detectRollbackAndGetBaseline({ args, npmDistTag });
  const baselineVersion = rollbackInfo.baseline;
  if (!baselineVersion || !semver.valid(baselineVersion)) {
    throw new Error(`Unable to determine baseline version for ${npmDistTag}`);
  }
  checkDistTagShape(npmDistTag, baselineVersion);
  if (rollbackInfo.isRollback) {
    console.error(
      `Rollback detected! NPM ${npmDistTag} tag is ${rollbackInfo.distTagVersion}, but using ${baselineVersion} as baseline for next version calculation (highest existing version).`,
    );
  }
  return {
    latestVersion: baselineVersion,
    latestTag: `v${baselineVersion}`,
  };
}

function validateStableBaseVersion(value) {
  const version = String(value).replace(/^v/, '');
  if (!semver.valid(version) || semver.prerelease(version)) {
    throw new Error(
      `Invalid stable base version: ${value}. Must be a stable X.Y.Z version.`,
    );
  }
  return version;
}

function getStableBaseVersion(args) {
  if (args['stable-base-version']) {
    return validateStableBaseVersion(args['stable-base-version']);
  }
  const { latestVersion } = getAndVerifyTags({ npmDistTag: TAG_LATEST, args });
  return latestVersion;
}

function gitShortHash() {
  const hash = run('git', ['rev-parse', '--short', 'HEAD']);
  if (!GIT_HASH.test(hash)) {
    throw new Error(`git returned an invalid short hash: ${hash}`);
  }
  return hash;
}

function promoteNightlyVersion({ args }) {
  const latestStableVersion = getStableBaseVersion(args);
  const { latestTag: previousNightlyTag } = getAndVerifyTags({
    npmDistTag: TAG_NIGHTLY,
    args,
  });
  const major = semver.major(latestStableVersion);
  const nextMinor = semver.minor(latestStableVersion) + 2;
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return {
    releaseVersion: `${major}.${nextMinor}.0-nightly.${date}.g${gitShortHash()}`,
    npmTag: TAG_NIGHTLY,
    previousReleaseTag: previousNightlyTag,
  };
}

function getNightlyVersion() {
  // Anchored to the repository root, not the caller's cwd.
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const packageJson = readJson(join(root, 'package.json'));
  if (!semver.valid(packageJson.version ?? '')) {
    throw new Error(
      `Root package.json has no valid semver version: ${packageJson.version}`,
    );
  }
  const baseVersion = `${semver.major(packageJson.version)}.${semver.minor(packageJson.version)}.${semver.patch(packageJson.version)}`;
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const releaseVersion = `${baseVersion}-nightly.${date}.g${gitShortHash()}`;
  const previousReleaseTag = getLatestTag('v*-nightly*');
  return {
    releaseVersion,
    npmTag: TAG_NIGHTLY,
    previousReleaseTag,
  };
}

function validateVersion(version, format, name) {
  const patterns = {
    'X.Y.Z': /^\d+\.\d+\.\d+$/,
    'X.Y.Z-preview.N': /^\d+\.\d+\.\d+-preview\.\d+$/,
  };
  if (!patterns[format]?.test(version) || !semver.valid(version)) {
    throw new Error(
      `Invalid ${name}: ${version}. Must be in ${format} format.`,
    );
  }
}

function getStableVersion(args) {
  const { latestVersion: latestPreviewVersion } = getAndVerifyTags({
    npmDistTag: TAG_PREVIEW,
    args,
  });
  const { latestVersion: latestStableVersion, latestTag: previousStableTag } =
    getAndVerifyTags({ npmDistTag: TAG_LATEST, args });

  let releaseVersion;
  if (args['stable_version_override']) {
    releaseVersion = args['stable_version_override'].replace(/^v/, '');
    validateVersion(releaseVersion, 'X.Y.Z', 'stable_version_override');
  } else {
    releaseVersion = latestPreviewVersion.replace(/-preview\.\d+$/, '');
    validateVersion(releaseVersion, 'X.Y.Z', 'derived stable version');
  }
  if (!semver.gt(releaseVersion, latestStableVersion)) {
    throw new Error(
      `Stable release ${releaseVersion} does not advance past the current stable ${latestStableVersion}; refusing to publish a downgrade as latest.`,
    );
  }
  return {
    releaseVersion,
    npmTag: TAG_LATEST,
    previousReleaseTag: previousStableTag,
  };
}

function getPreviewVersion(args) {
  const latestStableVersion = getStableBaseVersion(args);
  const { latestVersion: latestPreviewVersion, latestTag: previousPreviewTag } =
    getAndVerifyTags({ npmDistTag: TAG_PREVIEW, args });

  let releaseVersion;
  if (args['preview_version_override']) {
    releaseVersion = args['preview_version_override'].replace(/^v/, '');
    validateVersion(
      releaseVersion,
      'X.Y.Z-preview.N',
      'preview_version_override',
    );
  } else {
    const major = semver.major(latestStableVersion);
    const nextMinor = semver.minor(latestStableVersion) + 1;
    releaseVersion = `${major}.${nextMinor}.0-preview.0`;
  }
  if (!semver.gt(releaseVersion, latestStableVersion)) {
    throw new Error(
      `Preview release ${releaseVersion} does not advance past the current stable ${latestStableVersion}.`,
    );
  }
  if (semver.lt(releaseVersion, latestPreviewVersion)) {
    throw new Error(
      `Preview release ${releaseVersion} is behind the current preview ${latestPreviewVersion}; refusing to move the preview tag backwards.`,
    );
  }
  return {
    releaseVersion,
    npmTag: TAG_PREVIEW,
    previousReleaseTag: previousPreviewTag,
  };
}

function getPatchVersion(args) {
  const patchFrom = args['patch-from'];
  if (patchFrom !== 'stable' && patchFrom !== TAG_PREVIEW) {
    throw new Error(
      'Patch type must be specified with --patch-from=stable or --patch-from=preview',
    );
  }
  const distTag = patchFrom === 'stable' ? TAG_LATEST : TAG_PREVIEW;
  const { latestVersion, latestTag } = getAndVerifyTags({
    npmDistTag: distTag,
    args,
  });

  if (patchFrom === 'stable') {
    return {
      releaseVersion: semver.inc(latestVersion, 'patch'),
      npmTag: distTag,
      previousReleaseTag: latestTag,
    };
  }
  const match = /^(\d+\.\d+\.\d+)-preview\.(\d+)$/.exec(latestVersion);
  if (!match) {
    throw new Error(
      `Invalid preview version format: ${latestVersion}. Expected format like "0.6.0-preview.2"`,
    );
  }
  return {
    releaseVersion: `${match[1]}-preview.${Number(match[2]) + 1}`,
    npmTag: distTag,
    previousReleaseTag: latestTag,
  };
}

export function getVersion(options = {}) {
  const args = validateArgs(
    Object.keys(options).length > 0
      ? { type: TAG_NIGHTLY, ...options }
      : getArgs(),
  );
  const type = args.type;

  let versionData;
  switch (type) {
    case TAG_NIGHTLY:
      versionData = getNightlyVersion();
      if (doesVersionExist({ args, version: versionData.releaseVersion })) {
        throw new Error(
          `Version conflict! Nightly version ${versionData.releaseVersion} already exists.`,
        );
      }
      break;
    case 'promote-nightly':
      versionData = promoteNightlyVersion({ args });
      if (doesVersionExist({ args, version: versionData.releaseVersion })) {
        throw new Error(
          `Version conflict! Promoted nightly version ${versionData.releaseVersion} already exists.`,
        );
      }
      break;
    case 'stable':
      versionData = getStableVersion(args);
      break;
    case TAG_PREVIEW:
      versionData = getPreviewVersion(args);
      break;
    case 'patch':
      versionData = getPatchVersion(args);
      break;
    default:
      throw new Error(`Unknown release type: ${type}`);
  }

  if (type === 'stable' || type === TAG_PREVIEW || type === 'patch') {
    let releaseVersion = versionData.releaseVersion;
    // Bounded: an unbounded loop here hangs the release forever when the
    // existence check keeps answering "exists".
    for (let attempts = 0; ; attempts++) {
      if (!doesVersionExist({ args, version: releaseVersion })) break;
      if (attempts >= 100) {
        throw new Error(
          `Version ${releaseVersion} and 100 successors already exist; refusing to keep incrementing.`,
        );
      }
      console.error(`Version ${releaseVersion} exists, incrementing.`);
      const previewMatch = /^(\d+\.\d+\.\d+)-preview\.(\d+)$/.exec(
        releaseVersion,
      );
      releaseVersion = previewMatch
        ? `${previewMatch[1]}-preview.${Number(previewMatch[2]) + 1}`
        : semver.inc(releaseVersion, 'patch');
    }
    versionData.releaseVersion = releaseVersion;
  }

  if (!semver.valid(versionData.releaseVersion)) {
    throw new Error(
      `Calculated an invalid release version: ${versionData.releaseVersion}`,
    );
  }
  return {
    releaseTag: `v${versionData.releaseVersion}`,
    ...versionData,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(getVersion(), null, 2));
}
