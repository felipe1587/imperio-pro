/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFileSync } from 'node:child_process';

const PROJECT_ID = 36;
const ORG = 'imperio-pro';
const REPO = 'imperio-pro/imperio-pro';
const MAINTAINERS_REPO = 'imperio-pro/maintainers-imperio-pro';

// Parent issues to recursively traverse
const PARENT_ISSUES = [15374, 15456, 15324];

// Labels to Exclude
const EXCLUDED_LABELS = [
  'help wanted',
  'status/need-triage',
  'status/need-info',
  'area/unknown',
];

// Labels that force inclusion (override exclusions)
const FORCE_INCLUDE_LABELS = ['🔒 maintainer only'];

// Every gh invocation is an argument array (no shell): issue URLs, project
// item ids and repo names come from API responses and issue bodies, so they
// must never be interpolated into a command line. Failures throw: treating a
// failed fetch as "no issues" would plan the removal of every project item.
const LIST_LIMIT = 3000;

function runGhRaw(args) {
  return execFileSync('gh', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 10 * 1024 * 1024,
  });
}

function runGh(args) {
  return JSON.parse(runGhRaw(args));
}

function assertIssueList(value, repo) {
  if (!Array.isArray(value)) {
    throw new Error(`Unexpected gh issue list output for ${repo}`);
  }
  for (const issue of value) {
    if (
      !Number.isInteger(issue?.number) ||
      typeof issue?.url !== 'string' ||
      !Array.isArray(issue?.labels) ||
      issue.labels.some((label) => typeof label?.name !== 'string')
    ) {
      throw new Error(`Malformed issue entry from ${repo}`);
    }
  }
  if (value.length >= LIST_LIMIT) {
    // A full page may be truncated: issues past the limit would look
    // "not allowed" and their project items would be planned for removal.
    throw new Error(
      `Issue list for ${repo} hit the --limit ${LIST_LIMIT} cap; ` +
        'refusing to plan removals from a possibly truncated list.',
    );
  }
  return value;
}

function getIssues(repo) {
  console.log(`Fetching open issues from ${repo}...`);
  return assertIssueList(
    runGh([
      'issue',
      'list',
      '--repo',
      repo,
      '--state',
      'open',
      '--limit',
      String(LIST_LIMIT),
      '--json',
      'number,title,url,labels',
    ]),
    repo,
  );
}

function getIssueBody(repo, number) {
  if (!Number.isInteger(number) || number <= 0 || number > 999999999) {
    throw new Error(`Invalid issue number: ${number}`);
  }
  const issue = runGh([
    'issue',
    'view',
    String(number),
    '--repo',
    repo,
    '--json',
    'body,title,url,number',
  ]);
  if (
    !issue ||
    issue.number !== number ||
    (issue.body !== null && typeof issue.body !== 'string') ||
    issue.url !== `https://github.com/${repo}/issues/${number}`
  ) {
    throw new Error(`Malformed issue view output for ${repo}#${number}`);
  }
  return issue;
}

function getProjectItems() {
  console.log(`Fetching items from Project ${PROJECT_ID}...`);
  const result = runGh([
    'project',
    'item-list',
    String(PROJECT_ID),
    '--owner',
    ORG,
    '--format',
    'json',
    '--limit',
    String(LIST_LIMIT),
  ]);
  if (!Array.isArray(result?.items)) {
    throw new Error('Unexpected gh project item-list output');
  }
  for (const item of result.items) {
    if (
      typeof item?.id !== 'string' ||
      typeof item?.content?.url !== 'string'
    ) {
      throw new Error('Malformed project item entry');
    }
  }
  if (result.items.length >= LIST_LIMIT) {
    throw new Error(
      `Project item list hit the --limit ${LIST_LIMIT} cap; ` +
        'refusing to plan changes from a possibly truncated list.',
    );
  }
  return result.items;
}

function shouldInclude(issue) {
  const labels = issue.labels.map((l) => l.name);

  // Check Force Include first
  if (labels.some((l) => FORCE_INCLUDE_LABELS.includes(l))) {
    return true;
  }

  // Check Exclude
  if (labels.some((l) => EXCLUDED_LABELS.includes(l))) {
    return false;
  }

  return true;
}

// Recursive function to find children
const visitedParents = new Set();
let hierarchyTruncated = false;
async function findChildren(repo, number, depth = 0) {
  const key = `${repo}/${number}`;
  if (visitedParents.has(key)) {
    return []; // Avoid cycles
  }
  if (depth > 3) {
    // Descendants past the depth cap never become "allowed", so their
    // project items would be planned for removal. Remember the truncation
    // and refuse to execute (see run()).
    hierarchyTruncated = true;
    return [];
  }
  visitedParents.add(key);

  process.stdout.write('.'); // progress indicator
  const issue = getIssueBody(repo, number);

  const children = [];
  const body = issue.body || '';

  // Regex to find #1234 (local repo) and https://github.com/.../issues/1234 (cross repo)
  // 1. Local references: #1234
  const localMatches = [
    ...body.matchAll(
      /(?<!issue\s)(?<!issues\/)(?<!pull\/)(?<!#)#(\d{1,9})(?!\d)/g,
    ),
  ];
  for (const match of localMatches) {
    children.push({ repo, number: parseInt(match[1]) });
  }

  // 2. Full URL references
  const urlMatches = [
    ...body.matchAll(
      /https:\/\/github\.com\/([^/]+\/[^/]+)\/issues\/(\d{1,9})(?!\d)/g,
    ),
  ];
  for (const match of urlMatches) {
    children.push({ repo: match[1], number: parseInt(match[2]) });
  }

  // Recursively find children of these children
  const allDescendants = [];
  for (const child of children) {
    // Only recurse if it's one of our interesting repos
    if (child.repo !== REPO && child.repo !== MAINTAINERS_REPO) {
      continue;
    }

    // Fetch details
    const childDetails = getIssueBody(child.repo, child.number);
    allDescendants.push({ ...childDetails, repo: child.repo });

    // Recurse
    const grandChildren = await findChildren(
      child.repo,
      child.number,
      depth + 1,
    );
    allDescendants.push(...grandChildren);
  }

  return allDescendants;
}

async function run() {
  const unknownArgs = process.argv
    .slice(2)
    .filter((arg) => arg !== '--execute');
  if (unknownArgs.length > 0) {
    console.error(`Unknown argument(s): ${unknownArgs.join(', ')}`);
    process.exit(1);
  }
  const execute = process.argv.includes('--execute');

  const issues = getIssues(REPO);
  const currentItems = getProjectItems();

  console.log(`
Total Open Imperio Pro Issues: ${issues.length}`);
  console.log(`Total Current Project Items: ${currentItems.length}`);

  const currentUrlMap = new Set(currentItems.map((i) => i.content.url));
  const toAddMap = new Map();
  const allowedUrls = new Set(); // URLs that are safe to stay/be added

  // 1. Label Logic
  for (const issue of issues) {
    if (shouldInclude(issue)) {
      allowedUrls.add(issue.url);
      if (!currentUrlMap.has(issue.url)) {
        toAddMap.set(issue.url, issue);
      }
    }
  }

  // 2. Hierarchy Logic
  console.log('\n--- SCANNING HIERARCHY ---');
  console.log(`Fetching recursive children of: ${PARENT_ISSUES.join(', ')}`);
  for (const parentId of PARENT_ISSUES) {
    const descendants = await findChildren(REPO, parentId);
    for (const item of descendants) {
      if (item.repo === REPO || item.repo === MAINTAINERS_REPO) {
        allowedUrls.add(item.url); // Mark as allowed
        if (!currentUrlMap.has(item.url) && !toAddMap.has(item.url)) {
          toAddMap.set(item.url, item);
        }
      }
    }
  }
  console.log('\nScanning complete.');

  // 3. Removal Logic
  const toRemove = [];
  for (const item of currentItems) {
    // Protect Maintainers Repo: exact repository match only. A substring
    // test would also protect items from any foreign repo whose name merely
    // contains the maintainers repo name.
    const urlRepo = item.content.url.match(
      /^https:\/\/github\.com\/([^/]+\/[^/]+)\/issues\/\d+$/,
    )?.[1];
    if (
      item.content.repository === MAINTAINERS_REPO ||
      urlRepo === MAINTAINERS_REPO
    ) {
      continue;
    }

    // If not allowed by Labels OR Hierarchy, remove
    if (!allowedUrls.has(item.content.url)) {
      toRemove.push(item);
    }
  }

  const toAdd = Array.from(toAddMap.values());

  console.log('\n--- ANALYSIS ---');
  console.log(`Items to ADD:    ${toAdd.length}`);
  console.log(`Items to REMOVE: ${toRemove.length}`);

  if (toAdd.length > 0) {
    console.log('\n--- EXAMPLES TO ADD ---');
    toAdd
      .slice(0, 5)
      .forEach((i) => console.log(`[+] #${i.number} ${i.title}`));
  }

  if (toRemove.length > 0) {
    console.log('\n--- EXAMPLES TO REMOVE ---');
    toRemove
      .slice(0, 5)
      .forEach((i) => console.log(`[-] ${i.content.title} (${i.status})`));
  }

  if (hierarchyTruncated) {
    console.error(
      '\nWARNING: issue hierarchy exceeded the traversal depth cap; ' +
        'the plan above may wrongly remove deep descendants.',
    );
    if (execute) {
      console.error('Refusing to execute with a truncated hierarchy scan.');
      process.exit(1);
    }
  }

  if (execute) {
    console.log('\n--- EXECUTING CHANGES ---');
    let failures = 0;

    for (const issue of toAdd) {
      process.stdout.write(`Adding ${issue.url}... `);
      if (
        !/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/issues\/\d+$/.test(
          issue.url,
        )
      ) {
        console.log('REFUSED (unexpected issue URL)');
        failures++;
        continue;
      }
      try {
        runGh([
          'project',
          'item-add',
          String(PROJECT_ID),
          '--owner',
          ORG,
          '--url',
          issue.url,
          '--format',
          'json',
        ]);
        process.stdout.write('OK\n');
      } catch {
        process.stdout.write('FAILED\n');
        failures++;
      }
    }

    for (const item of toRemove) {
      process.stdout.write(`Removing ${item.id}... `);
      if (!/^[A-Za-z0-9_-]+$/.test(item.id)) {
        console.log('REFUSED (unexpected item id)');
        failures++;
        continue;
      }
      try {
        // `gh project item-delete` prints nothing on success; requiring
        // JSON here reported FAILED (and exit 1) after a real deletion.
        runGhRaw([
          'project',
          'item-delete',
          String(PROJECT_ID),
          '--owner',
          ORG,
          '--id',
          item.id,
        ]);
        process.stdout.write('OK\n');
      } catch {
        process.stdout.write('FAILED\n');
        failures++;
      }
    }
    if (failures > 0) {
      console.error(`Done with ${failures} failure(s).`);
      process.exit(1);
    }
    console.log('Done.');
  } else {
    console.log('\nRun with --execute to apply.');
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
