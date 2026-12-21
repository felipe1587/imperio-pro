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
  noticeText = fs.readFileSync(noticeFilePath, 'utf-8');
} catch {
  errors.push(`NOTICES.txt not found at ${noticeFilePath}`);
}

const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
const directDependencies = packageJson.dependencies ?? {};

const entries = [
  ...noticeText.matchAll(/^([a-z@][\w@./-]*)@([\d][\w.-]*)\n\(([^)]*)\)/gm),
].map((match) => ({
  name: match[1],
  version: match[2],
  repository: match[3],
}));

if (noticeText && entries.length === 0) {
  errors.push('NOTICES.txt contains no dependency entries');
}

if (noticeText.includes('License text not found')) {
  errors.push(
    'NOTICES.txt contains "License text not found" placeholder entries',
  );
}

const seen = new Set();
for (const entry of entries) {
  const key = `${entry.name}@${entry.version}`;
  if (seen.has(key)) {
    errors.push(`Duplicate NOTICES.txt entry: ${key}`);
  }
  seen.add(key);
  if (!entry.repository || entry.repository === 'No repository found') {
    errors.push(`NOTICES.txt entry without repository: ${key}`);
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
