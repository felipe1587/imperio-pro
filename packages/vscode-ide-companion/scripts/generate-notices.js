/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs/promises';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(
  path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..'),
);
const packagePath = path.join(projectRoot, 'packages', 'vscode-ide-companion');
const noticeFilePath = path.join(packagePath, 'NOTICES.txt');

// Fail closed: a missing package, license text or repository aborts
// generation and leaves the existing NOTICES.txt untouched, instead of
// silently overwriting it with placeholder entries at packaging time.
function normalizeRepository(repository, depName) {
  const raw = (
    typeof repository === 'string' ? repository : repository?.url
  )?.trim();
  if (!raw) {
    throw new Error(`No repository found for ${depName}`);
  }
  // Strip the git+ prefix first so git+git@host:path reaches the
  // scp-like handling below instead of failing to parse.
  let url = raw.replace(/^git\+/, '');
  // npm shorthand: "owner/repo", "github:owner/repo",
  // "gitlab:owner/repo" and "bitbucket:owner/repo".
  const shorthand = /^(?:(github|gitlab|bitbucket):)?([\w.-]+\/[\w.-]+)$/.exec(
    url,
  );
  if (shorthand) {
    const host = {
      github: 'github.com',
      gitlab: 'gitlab.com',
      bitbucket: 'bitbucket.org',
    }[shorthand[1] ?? 'github'];
    return `https://${host}/${shorthand[2]}`;
  }
  // SSH forms: git@github.com:owner/repo(.git), ssh://git@host/path.
  const scpLike = /^[\w.-]+@([\w.-]+):(.+)$/.exec(url);
  if (scpLike) {
    url = `https://${scpLike[1]}/${scpLike[2]}`;
  } else if (url.startsWith('ssh://')) {
    // ssh://git@host/owner/repo and ssh://git@host:owner/repo
    // (scp-like path separator after the host).
    url = `https://${url
      .slice('ssh://'.length)
      .replace(/^[\w.-]+@/, '')
      .replace(/^([\w.-]+):/, '$1/')}`;
  } else if (url.startsWith('git://')) {
    url = `https://${url.slice('git://'.length)}`;
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(
      `Unparseable repository for ${depName}: ${JSON.stringify(raw)}`,
    );
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(
      `Repository for ${depName} is not an http(s) URL: ${JSON.stringify(raw)}`,
    );
  }
  // Never ship embedded credentials (https://user:token@host/...) in
  // the packaged NOTICES.txt.
  parsed.username = '';
  parsed.password = '';
  parsed.pathname = parsed.pathname.replace(/\.git$/, '');
  parsed.search = '';
  parsed.hash = '';
  return parsed.toString().replace(/\/$/, '');
}

async function getDependencyLicense(entry) {
  const { name: depName, version: depVersion, lockPath, optional } = entry;
  // The lockfile path is the installed location (including nested
  // node_modules), so the license text read here is the one for the
  // exact copy that gets bundled, not a same-named hoisted copy.
  const depPackageJsonPath = path.join(
    projectRoot,
    ...lockPath.split('/'),
    'package.json',
  );

  if (!(await fs.stat(depPackageJsonPath).catch(() => false))) {
    if (optional) {
      // Optional dependency not installed on this platform: it is not
      // bundled, so it needs no notice. If it is installed, it is
      // collected and must produce a real entry below.
      return null;
    }
    throw new Error(
      `Package ${depName}@${depVersion} not found at ${lockPath}; ` +
        'refusing to generate an incomplete NOTICES.txt',
    );
  }

  const depPackageJson = JSON.parse(
    await fs.readFile(depPackageJsonPath, 'utf-8'),
  );
  if (depPackageJson.version !== depVersion) {
    throw new Error(
      `Installed ${depName}@${depPackageJson.version} does not match ` +
        `package-lock.json version ${depVersion}; refusing to generate ` +
        'NOTICES.txt from a different version',
    );
  }
  const repositoryUrl = normalizeRepository(depPackageJson.repository, depName);

  const packageDir = path.dirname(depPackageJsonPath);
  const licenseFileCandidates = [
    depPackageJson.licenseFile,
    'LICENSE',
    'LICENSE.md',
    'LICENSE.txt',
    'LICENSE-MIT',
    'LICENSE-MIT.txt',
    'MIT-LICENSE.txt',
    'LICENCE',
    'LICENCE.md',
    'LICENCE.txt',
    'COPYING',
    'COPYING.md',
    'license.md',
    'license',
  ].filter(Boolean);

  let licenseContent;
  for (const candidate of licenseFileCandidates) {
    const potentialFile = path.resolve(packageDir, candidate);
    // A licenseFile pointing outside the package (../../secret.txt)
    // must never be read into the shipped NOTICES.txt.
    const relative = path.relative(packageDir, potentialFile);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new Error(
        `License file for ${depName}@${depVersion} escapes its package ` +
          `directory: ${JSON.stringify(candidate)}`,
      );
    }
    const stat = await fs.stat(potentialFile).catch(() => false);
    if (stat && stat.isFile()) {
      // Lexical confinement is not enough: a LICENSE symlink inside
      // the package can point outside it and leak that file into the
      // shipped NOTICES.txt. Compare real paths.
      const realFile = realpathSync(potentialFile);
      const realRelative = path.relative(realpathSync(packageDir), realFile);
      if (realRelative.startsWith('..') || path.isAbsolute(realRelative)) {
        throw new Error(
          `License file for ${depName}@${depVersion} escapes its package ` +
            `directory: ${JSON.stringify(candidate)}`,
        );
      }
      const content = (await fs.readFile(potentialFile, 'utf-8')).replace(
        /\r\n/g,
        '\n',
      );
      if (content.trim().length > 0) {
        licenseContent = content;
        break;
      }
    }
  }
  if (!licenseContent) {
    throw new Error(
      `License text not found for ${depName}@${depVersion}; refusing ` +
        'to generate an incomplete NOTICES.txt',
    );
  }

  return {
    name: depName,
    version: depVersion,
    repository: repositoryUrl,
    license: licenseContent,
  };
}

// npm resolution from a dependent's lockfile path: the dependency may
// be nested under the dependent, hoisted to an ancestor's
// node_modules, or at the root. Checking only the workspace and root
// copies silently attributes the wrong version's license when a
// nested copy exists.
function resolveLockPath(packageName, fromLockPath, packageLock) {
  let current = fromLockPath;
  for (;;) {
    const candidate = current
      ? `${current}/node_modules/${packageName}`
      : `node_modules/${packageName}`;
    if (packageLock.packages[candidate]) {
      return candidate;
    }
    const nestedAt = current.lastIndexOf('/node_modules/');
    if (nestedAt >= 0) {
      current = current.slice(0, nestedAt);
    } else if (current) {
      current = '';
    } else {
      return undefined;
    }
  }
}

function isInstalled(lockPath) {
  return existsSync(
    path.join(projectRoot, ...lockPath.split('/'), 'package.json'),
  );
}

function collectChildren(packageInfo, lockPath, packageLock, dependenciesMap) {
  for (const depName of Object.keys(packageInfo.dependencies ?? {})) {
    collectDependencies(depName, lockPath, packageLock, dependenciesMap);
  }
  for (const depName of Object.keys(packageInfo.optionalDependencies ?? {})) {
    collectDependencies(depName, lockPath, packageLock, dependenciesMap, true);
  }
  // Peer dependencies are not in `dependencies`, but esbuild bundles
  // an installed peer that the dependent imports, so its license must
  // be noticed too. An absent peer is not bundled: collect as optional.
  for (const depName of Object.keys(packageInfo.peerDependencies ?? {})) {
    collectDependencies(depName, lockPath, packageLock, dependenciesMap, true);
  }
}

function collectDependencies(
  packageName,
  fromLockPath,
  packageLock,
  dependenciesMap,
  optional = false,
) {
  const lockPath = resolveLockPath(packageName, fromLockPath, packageLock);
  if (!lockPath) {
    if (optional) {
      return;
    }
    throw new Error(
      `Package ${packageName} (required by ${fromLockPath || 'root'}) not ` +
        'found in package-lock.json; refusing to generate an ' +
        'incomplete NOTICES.txt',
    );
  }
  const packageInfo = packageLock.packages[lockPath];
  if (packageInfo.link) {
    // Internal workspace package (e.g. @imperio-pro/imperio-pro-core):
    // not third-party software, so it gets no notice of its own. Its
    // lockfile subtree is not collected either: only the modules the
    // bundler actually reaches are shipped, and collecting every
    // dependency of the workspace would notice packages that are not
    // in the extension (and abort on their license layout).
    if (!packageLock.packages[packageInfo.resolved]) {
      throw new Error(
        `Workspace package ${packageName} at ${lockPath} resolves to ` +
          `${packageInfo.resolved}, which is missing from ` +
          'package-lock.json; refusing to generate NOTICES.txt',
      );
    }
    return;
  }
  if (!packageInfo.version) {
    throw new Error(
      `Package ${packageName} at ${lockPath} has no version in ` +
        'package-lock.json; refusing to generate NOTICES.txt',
    );
  }

  // Keyed by name@version: two installed versions of the same package
  // (nested copies) each get their own notice instead of aborting
  // generation or silently keeping only the first.
  const key = `${packageName}@${packageInfo.version}`;
  const existing = dependenciesMap.get(key);
  if (existing) {
    // First seen through an optional edge while absent, now required:
    // upgrade it (a missing required package must abort, not be
    // silently omitted) and collect the subtree that was skipped.
    if (existing.optional && !optional) {
      existing.optional = false;
      collectChildren(packageInfo, lockPath, packageLock, dependenciesMap);
    }
    return;
  }
  const absentOptional = optional && !isInstalled(lockPath);
  dependenciesMap.set(key, {
    name: packageName,
    version: packageInfo.version,
    lockPath,
    optional: absentOptional,
  });

  // An absent optional package is not bundled, so neither is its
  // subtree: collecting its children as required would abort
  // generation on packages that were never installed. If a required
  // edge reaches it later, the upgrade above collects them then.
  if (absentOptional) {
    return;
  }
  collectChildren(packageInfo, lockPath, packageLock, dependenciesMap);
}

async function main() {
  const packageJsonPath = path.join(packagePath, 'package.json');
  const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf-8'));

  const packageLockJsonPath = path.join(projectRoot, 'package-lock.json');
  const packageLockJson = JSON.parse(
    await fs.readFile(packageLockJsonPath, 'utf-8'),
  );
  if (!packageLockJson.packages) {
    throw new Error(
      'package-lock.json has no "packages" map; refusing to generate ' +
        'NOTICES.txt from an unsupported lockfile',
    );
  }

  const directDependencies = Object.keys(packageJson.dependencies ?? {});
  if (directDependencies.length === 0) {
    throw new Error(
      'No direct dependencies declared; refusing to generate an ' +
        'empty NOTICES.txt',
    );
  }

  // Lockfile keys always use forward slashes, including on Windows
  // where path.relative returns backslashes.
  const workspaceRelativePath = path
    .relative(projectRoot, packagePath)
    .split(path.sep)
    .join('/');
  const allDependencies = new Map();

  for (const depName of directDependencies) {
    collectDependencies(
      depName,
      workspaceRelativePath,
      packageLockJson,
      allDependencies,
    );
  }

  const dependencyLicenses = (
    await Promise.all(
      Array.from(allDependencies.values()).map((entry) =>
        getDependencyLicense(entry),
      ),
    )
  ).filter(Boolean);

  let noticeText =
    'This file contains third-party software notices and license terms.\n\n';

  for (const dep of dependencyLicenses) {
    noticeText +=
      '============================================================\n';
    noticeText += `${dep.name}@${dep.version}\n`;
    noticeText += `(${dep.repository})\n\n`;
    noticeText += `${dep.license}\n\n`;
  }

  // Only reached when every dependency resolved with a real license
  // text, so a failure above never overwrites the existing file.
  // Write via a temp file + rename so an interrupted run cannot
  // leave a truncated NOTICES.txt behind.
  const tempNoticePath = `${noticeFilePath}.tmp-${process.pid}`;
  await fs.writeFile(tempNoticePath, noticeText);
  await fs.rename(tempNoticePath, noticeFilePath);
  console.log(
    `NOTICES.txt generated at ${noticeFilePath} ` +
      `(${dependencyLicenses.length} dependencies)`,
  );
}

main().catch((error) => {
  console.error('Error generating NOTICES.txt:', error.message);
  process.exit(1);
});
