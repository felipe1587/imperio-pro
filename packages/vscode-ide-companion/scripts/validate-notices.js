/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 *
 * @license
 */

// Validates NOTICES.txt before packaging. The `validate:notices` script
// in package.json pointed at this file, which did not exist, so the
// check could never run. Fail closed: any placeholder entry, duplicate,
// missing direct dependency, or entry set that differs from the
// dependency closure in package-lock.json (stale NOTICES.txt: a
// transitive dependency added/removed since the last generation)
// aborts packaging.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packagePath = path.resolve(
  path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
);
const noticeFilePath = path.join(packagePath, 'NOTICES.txt');
const packageJsonPath = path.join(packagePath, 'package.json');

const errors = [];

let noticeText = '';
try {
  // A Windows checkout (autocrlf) may carry CRLF line endings; the
  // entry format below is defined with LF.
  noticeText = fs
    .readFileSync(noticeFilePath, 'utf-8')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
} catch {
  errors.push(`NOTICES.txt not found at ${noticeFilePath}`);
}

const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
const directDependencies = packageJson.dependencies ?? {};

const entryMatches = [
  ...noticeText.matchAll(
    /^(@[\w.-]+\/[\w.-]+|[\w.-]+)@([\d][\w.+-]*)\n\(([^)]*)\)/gm,
  ),
];
const entries = entryMatches.map((match, index) => {
  // License body: everything between this entry's repository line
  // and the next entry separator. An entry with an empty body is a
  // placeholder, not a notice.
  const bodyStart = match.index + match[0].length;
  const bodyEnd =
    index + 1 < entryMatches.length
      ? noticeText.lastIndexOf(
          '============================================================',
          entryMatches[index + 1].index,
        )
      : noticeText.length;
  return {
    name: match[1],
    version: match[2],
    repository: match[3],
    body: noticeText.slice(
      bodyStart,
      bodyEnd < bodyStart ? undefined : bodyEnd,
    ),
  };
});

if (noticeText && entries.length === 0) {
  errors.push('NOTICES.txt contains no dependency entries');
}

for (const placeholder of ['License text not found', 'No repository found']) {
  if (noticeText.includes(placeholder)) {
    errors.push(`NOTICES.txt contains "${placeholder}" placeholder entries`);
  }
}

const seen = new Set();
for (const entry of entries) {
  const key = `${entry.name}@${entry.version}`;
  if (seen.has(key)) {
    errors.push(`Duplicate NOTICES.txt entry: ${key}`);
  }
  seen.add(key);
  let repositoryOk = false;
  try {
    const parsed = new URL(entry.repository);
    repositoryOk =
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !parsed.username &&
      !parsed.password &&
      parsed.hostname.length > 0;
  } catch {
    repositoryOk = false;
  }
  if (!repositoryOk) {
    errors.push(
      `NOTICES.txt entry without a valid repository URL: ${key} ` +
        `(${JSON.stringify(entry.repository)})`,
    );
  }
  if (entry.body.trim().length === 0) {
    errors.push(`NOTICES.txt entry with empty license text: ${key}`);
  }
}

for (const [name, version] of Object.entries(directDependencies)) {
  const found = entries.some(
    (entry) =>
      entry.name === name &&
      // Direct dependencies are pinned exactly in this package; a range
      // would only be checked for presence.
      (/^[\d][\w.-]*$/.test(version) ? entry.version === version : true),
  );
  if (!found) {
    errors.push(
      `Direct dependency ${name}@${version} missing from NOTICES.txt`,
    );
  }
}

// Completeness against the lockfile closure, mirroring
// generate-notices.js resolution: npm ancestor lookup, optional/peer
// edges collected only when installed, absent optional subtrees
// skipped unless a required edge upgrades them.
const projectRoot = path.resolve(path.join(packagePath, '..', '..'));
let packageLock = null;
try {
  packageLock = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'package-lock.json'), 'utf-8'),
  );
  if (!packageLock.packages) {
    errors.push('package-lock.json has no "packages" map');
    packageLock = null;
  }
} catch {
  errors.push('package-lock.json not found at repository root');
}
if (packageLock) {
  const isInstalled = (lockPath) =>
    fs.existsSync(
      path.join(projectRoot, ...lockPath.split('/'), 'package.json'),
    );
  const resolveLockPath = (packageName, fromLockPath) => {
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
  };
  const expected = new Map();
  const collectChildren = (packageInfo, lockPath) => {
    for (const depName of Object.keys(packageInfo.dependencies ?? {})) {
      collect(depName, lockPath, false);
    }
    for (const depName of Object.keys(packageInfo.optionalDependencies ?? {})) {
      collect(depName, lockPath, true);
    }
    for (const depName of Object.keys(packageInfo.peerDependencies ?? {})) {
      collect(depName, lockPath, true);
    }
  };
  const collect = (packageName, fromLockPath, optional) => {
    const lockPath = resolveLockPath(packageName, fromLockPath);
    if (!lockPath) {
      if (!optional) {
        errors.push(
          `Package ${packageName} (required by ${fromLockPath || 'root'}) ` +
            'not found in package-lock.json',
        );
      }
      return;
    }
    const packageInfo = packageLock.packages[lockPath];
    const key = `${packageName}@${packageInfo.version}`;
    const existing = expected.get(key);
    if (existing) {
      if (existing.absentOptional && !optional) {
        existing.absentOptional = false;
        collectChildren(packageInfo, lockPath);
      }
      return;
    }
    const absentOptional = optional && !isInstalled(lockPath);
    expected.set(key, { lockPath, absentOptional });
    if (!absentOptional) {
      collectChildren(packageInfo, lockPath);
    }
  };
  const workspaceRelativePath = path
    .relative(projectRoot, packagePath)
    .split(path.sep)
    .join('/');
  for (const depName of Object.keys(directDependencies)) {
    collect(depName, workspaceRelativePath, false);
  }
  const present = new Set(entries.map((e) => `${e.name}@${e.version}`));
  for (const [key, info] of expected) {
    if (info.absentOptional) {
      continue;
    }
    if (!isInstalled(info.lockPath)) {
      errors.push(
        `Dependency ${key} is in package-lock.json but not installed ` +
          `at ${info.lockPath}; regenerate NOTICES.txt from a full install`,
      );
    } else if (!present.has(key)) {
      errors.push(`Dependency ${key} missing from NOTICES.txt (stale?)`);
    }
  }
  for (const key of present) {
    const info = expected.get(key);
    if (!info || info.absentOptional) {
      errors.push(`NOTICES.txt entry not in dependency closure: ${key}`);
    }
  }
}

if (errors.length > 0) {
  console.error('NOTICES.txt validation failed:');
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(
  `NOTICES.txt valid: ${entries.length} entries, ` +
    `${Object.keys(directDependencies).length} direct dependencies present`,
);
