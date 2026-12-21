/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Validates NOTICES.txt before packaging. The `validate:notices` script
// in package.json pointed at this file, which did not exist, so the
// check could never run. Fail closed: any placeholder entry, duplicate
// or missing direct dependency aborts packaging.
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
