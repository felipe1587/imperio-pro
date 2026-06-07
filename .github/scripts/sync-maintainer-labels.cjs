/* eslint-disable */
/* global process, console, require */

const { Octokit } = require('@octokit/rest');

const CONFIG = {
  OWNER: 'imperio-pro',
  PUBLIC_REPO: 'imperio-pro',
  PRIVATE_REPO: 'imperio-maintainers',

  TARGET_LABEL: '🔒 maintainer only',

  MAX_RETRIES: 3,
  CONCURRENCY: 5,
};

const ROOT_ISSUES = [
  {
    owner: CONFIG.OWNER,
    repo: CONFIG.PUBLIC_REPO,
    number: 1,
  },
];

const ALLOWED_REPOS = [
  CONFIG.PUBLIC_REPO,
  CONFIG.PRIVATE_REPO,
];

const isDryRun =
  process.argv.includes('--dry-run') ||
  process.env.DRY_RUN === 'true';

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN,
});

const stats = {
  discovered: 0,
  labeled: 0,
  skipped: 0,
  errors: 0,
};

const issueCache = new Map();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry(fn, retries = CONFIG.MAX_RETRIES) {
  let lastError;

  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      if (i < retries - 1) {
        await sleep((i + 1) * 1000);
      }
    }
  }

  throw lastError;
}

function extractTaskListLinks(text, owner, repo) {
  if (!text) return [];

  const found = new Map();

  const addIssue = (o, r, n) => {
    if (!ALLOWED_REPOS.includes(r)) return;

    const key = `${o}/${r}#${n}`;

    found.set(key, {
      owner: o,
      repo: r,
      number: Number(n),
    });
  };

  let match;

  const urlRegex =
    /-\s+\[[ x]\].*https:\/\/github\.com\/([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)\/issues\/(\d+)/g;

  while ((match = urlRegex.exec(text)) !== null) {
    addIssue(match[1], match[2], match[3]);
  }

  const crossRepoRegex =
    /-\s+\[[ x]\].*([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)#(\d+)/g;

  while ((match = crossRepoRegex.exec(text)) !== null) {
    addIssue(match[1], match[2], match[3]);
  }

  const shortRegex =
    /-\s+\[[ x]\].*#(\d+)/g;

  while ((match = shortRegex.exec(text)) !== null) {
    addIssue(owner, repo, match[1]);
  }

  return [...found.values()];
}

async function fetchIssueData(owner, repo, number) {

  const cacheKey = `${owner}/${repo}#${number}`;

  if (issueCache.has(cacheKey)) {
    return issueCache.get(cacheKey);
  }

  const result = await withRetry(async () => {

    const response = await octokit.graphql(
      `
      query($owner:String!, $repo:String!, $number:Int!) {
        repository(owner:$owner, name:$repo) {
          issue(number:$number) {
            state
            title
            body

            labels(first:100) {
              nodes {
                name
              }
            }

            subIssues(first:100) {
              nodes {
                number
                repository {
                  name
                  owner {
                    login
                  }
                }
              }
            }

            comments(first:100) {
              nodes {
                body
              }
            }
          }
        }
      }
      `,
      {
        owner,
        repo,
        number,
      },
    );

    return response.repository.issue;
  });

  issueCache.set(cacheKey, result);

  return result;
}

function shouldProcess(issue) {

  if (!issue) {
    return false;
  }

  if (issue.state !== 'OPEN') {
    return false;
  }

  const labels = issue.labels.nodes
    .map((l) => l.name.toLowerCase());

  if (
    labels.includes('duplicate') ||
    labels.includes('kind/duplicate')
  ) {
    return false;
  }

  return true;
}

async function discoverDescendants(roots) {

  const descendants = new Map();
  const visited = new Set();
  const queue = [...roots];

  for (const root of roots) {
    visited.add(
      `${root.owner}/${root.repo}#${root.number}`,
    );
  }

  while (queue.length > 0) {

    const current = queue.shift();

    const key =
      `${current.owner}/${current.repo}#${current.number}`;

    try {

      const issue = await fetchIssueData(
        current.owner,
        current.repo,
        current.number,
      );

      if (!shouldProcess(issue)) {
        continue;
      }

      stats.discovered++;

      if (
        current.repo === CONFIG.PUBLIC_REPO &&
        !ROOT_ISSUES.some(
          (r) =>
            r.number === current.number &&
            r.repo === current.repo,
        )
      ) {
        descendants.set(key, {
          owner: current.owner,
          repo: current.repo,
          number: current.number,
          title: issue.title,
          labels: issue.labels.nodes.map(
            (l) => l.name,
          ),
        });
      }

      const children = new Map();

      for (const child of issue.subIssues.nodes) {

        const childKey =
          `${child.repository.owner.login}/` +
          `${child.repository.name}#${child.number}`;

        children.set(childKey, {
          owner: child.repository.owner.login,
          repo: child.repository.name,
          number: child.number,
        });
      }

      let content = issue.body || '';

      for (const comment of issue.comments.nodes) {
        content += `\n${comment.body || ''}`;
      }

      const taskLinks = extractTaskListLinks(
        content,
        current.owner,
        current.repo,
      );

      for (const link of taskLinks) {

        const linkKey =
          `${link.owner}/${link.repo}#${link.number}`;

        children.set(linkKey, link);
      }

      for (const [childKey, child] of children) {

        if (!visited.has(childKey)) {

          visited.add(childKey);
          queue.push(child);
        }
      }

    } catch (error) {

      stats.errors++;

      console.error(
        `❌ Failed processing ${key}:`,
        error.message,
      );
    }
  }

  return [...descendants.values()];
}

async function applyLabels(issues) {

  for (const issue of issues) {

    const hasLabel =
      issue.labels.includes(CONFIG.TARGET_LABEL);

    if (hasLabel) {

      stats.skipped++;
      continue;
    }

    const issueKey =
      `${issue.owner}/${issue.repo}#${issue.number}`;

    if (isDryRun) {

      console.log(
        `[DRY RUN] Would label ${issueKey}`,
      );

      stats.labeled++;
      continue;
    }

    try {

      await withRetry(async () => {

        await octokit.rest.issues.addLabels({
          owner: issue.owner,
          repo: issue.repo,
          issue_number: issue.number,
          labels: [CONFIG.TARGET_LABEL],
        });
      });

      console.log(
        `🏷️ Labeled ${issueKey}`,
      );

      stats.labeled++;

    } catch (error) {

      stats.errors++;

      console.error(
        `❌ Failed labeling ${issueKey}:`,
        error.message,
      );
    }
  }
}

async function run() {

  if (!process.env.GITHUB_TOKEN) {

    console.error(
      '❌ Missing GITHUB_TOKEN',
    );

    process.exit(1);
  }

  console.log(
    `🚀 Starting Maintainer Label Sync`,
  );

  if (isDryRun) {

    console.log(
      '🧪 Running in DRY RUN mode',
    );
  }

  const descendants =
    await discoverDescendants(ROOT_ISSUES);

  console.log(
    `📊 Found ${descendants.length} descendant issues`,
  );

  await applyLabels(descendants);

  console.log('');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📈 Sync Summary');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(
    `Discovered : ${stats.discovered}`,
  );
  console.log(
    `Labeled    : ${stats.labeled}`,
  );
  console.log(
    `Skipped    : ${stats.skipped}`,
  );
  console.log(
    `Errors     : ${stats.errors}`,
  );
  console.log('━━━━━━━━━━━━━━━━━━━━━━━');

  if (stats.errors > 0) {
    process.exit(1);
  }
}

run().catch((error) => {

  console.error(
    'Fatal error:',
    error,
  );

  process.exit(1);
});
