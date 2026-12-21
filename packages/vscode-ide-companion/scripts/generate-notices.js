/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs/promises';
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
  const raw =
    typeof repository === 'string' ? repository : repository?.url;
  if (!raw) {
    throw new Error(`No repository found for ${depName}`);
  }
  // npm shorthand: "owner/repo" means a GitHub repository.
  if (/^[\w.-]+\/[\w.-]+$/.test(raw)) {
    return `https://github.com/${raw}`;
  }
  return raw;
}

async function getDependencyLicense(depName, depVersion) {
  const localDepPath = path.join(
    packagePath,
    'node_modules',
    depName,
    'package.json',
  );
  const rootDepPath = path.join(
    projectRoot,
    'node_modules',
    depName,
    'package.json',
  );

  let depPackageJsonPath;
  if (await fs.stat(localDepPath).catch(() => false)) {
    depPackageJsonPath = localDepPath;
  } else if (await fs.stat(rootDepPath).catch(() => false)) {
    depPackageJsonPath = rootDepPath;
  } else {
    throw new Error(
      `Package ${depName}@${depVersion} not found in node_modules; ` +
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
  const repositoryUrl = normalizeRepository(
    depPackageJson.repository,
    depName,
  );

  const packageDir = path.dirname(depPackageJsonPath);
  const licenseFileCandidates = [
    depPackageJson.licenseFile,
    'LICENSE',
    'LICENSE.md',
    'LICENSE.txt',
    'LICENSE-MIT.txt',
    'license.md',
    'license',
  ].filter(Boolean);

  let licenseContent;
  for (const candidate of licenseFileCandidates) {
    const potentialFile = path.join(packageDir, candidate);
    if (await fs.stat(potentialFile).catch(() => false)) {
      licenseContent = (await fs.readFile(potentialFile, 'utf-8')).replace(
        /\r\n/g,
        '\n',
      );
      break;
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

function collectDependencies(
  packageName,
  packageLock,
  dependenciesMap,
  workspaceRelativePath,
) {
  let packageInfo =
    packageLock.packages[
      `${workspaceRelativePath}/node_modules/${packageName}`
    ];
  if (!packageInfo) {
    packageInfo = packageLock.packages[`node_modules/${packageName}`];
  }

  if (!packageInfo) {
    throw new Error(
      `Package ${packageName} not found in package-lock.json; refusing ` +
        'to generate an incomplete NOTICES.txt',
    );
  }

  const knownVersion = dependenciesMap.get(packageName);
  if (knownVersion !== undefined) {
    if (knownVersion !== packageInfo.version) {
      throw new Error(
        `Conflicting versions for ${packageName}: ${knownVersion} and ` +
          `${packageInfo.version}; NOTICES.txt must list both, refusing ` +
          'to silently keep only one',
      );
    }
    return;
  }

  dependenciesMap.set(packageName, packageInfo.version);

  if (packageInfo.dependencies) {
    for (const depName of Object.keys(packageInfo.dependencies)) {
      collectDependencies(
        depName,
        packageLock,
        dependenciesMap,
        workspaceRelativePath,
      );
    }
  }
}

async function main() {
  const packageJsonPath = path.join(packagePath, 'package.json');
  const packageJson = JSON.parse(
    await fs.readFile(packageJsonPath, 'utf-8'),
  );

  const packageLockJsonPath = path.join(projectRoot, 'package-lock.json');
  const packageLockJson = JSON.parse(
    await fs.readFile(packageLockJsonPath, 'utf-8'),
  );

  const workspaceRelativePath = path.relative(projectRoot, packagePath);
  const allDependencies = new Map();
  const directDependencies = Object.keys(packageJson.dependencies);

  for (const depName of directDependencies) {
    collectDependencies(
      depName,
      packageLockJson,
      allDependencies,
      workspaceRelativePath,
    );
  }

  const dependencyEntries = Array.from(allDependencies.entries());

  const dependencyLicenses = await Promise.all(
    dependencyEntries.map(([depName, depVersion]) =>
      getDependencyLicense(depName, depVersion),
    ),
  );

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
  await fs.writeFile(noticeFilePath, noticeText);
  console.log(
    `NOTICES.txt generated at ${noticeFilePath} ` +
      `(${dependencyLicenses.length} dependencies)`,
  );
}

main().catch((error) => {
  console.error('Error generating NOTICES.txt:', error.message);
  process.exit(1);
});
