/**

* @license
* Copyright 2026 Imperio Labs
* SPDX-License-Identifier: Apache-2.0
  */

/* eslint-disable /
/ global require, console, process */

/**

* Imperio CLI
* Pull Request Governance Notification Backfill
* 
* Objetivo:
* Notificar Pull Requests abertos que ainda não seguem
* o fluxo oficial de contribuição do projeto.
* 
* Recursos:
* - Dry Run
* - Execução idempotente
* - Cache de membros
* - Compatível com GitHub Enterprise
* - Auditoria detalhada
* - Comentários automáticos
    */

const { execFileSync } = require('child_process');

const CONFIG = {
REPO:
process.env.GITHUB_REPOSITORY ||
'felipe1587/imperio-cli',

ORG:
process.env.GITHUB_ORG ||
'imperio-labs',

TEAM_SLUG:
process.env.MAINTAINERS_TEAM ||
'maintainers',

DISCUSSION_URL:
process.env.GOVERNANCE_DISCUSSION_URL ||
'https://github.com/felipe1587/imperio-cli/discussions',

MAX_BUFFER: 20 * 1024 * 1024,
};

const isDryRun =
process.argv.includes('--dry-run') ||
process.env.DRY_RUN === 'true';

function log(level, message) {
const timestamp = new Date().toISOString();

console.log(
"[${timestamp}] [${level.toUpperCase()}] ${message}",
);
}

function runGh(args, options = {}) {
const { silent = false } = options;

try {
return execFileSync('gh', args, {
encoding: 'utf8',
maxBuffer: CONFIG.MAX_BUFFER,
stdio: ['ignore', 'pipe', 'pipe'],
}).trim();
} catch (error) {
if (!silent) {
const stderr = error.stderr
? " | ${error.stderr.trim()}"
: '';

  log(
    'error',
    `gh ${args.join(' ')} failed: ${error.message}${stderr}`,
  );
}

return null;

}
}

const membershipCache = new Map();

function isMaintainer(username) {
if (membershipCache.has(username)) {
return membershipCache.get(username);
}

const result = runGh(
[
'api',
"orgs/${CONFIG.ORG}/teams/${CONFIG.TEAM_SLUG}/memberships/${username}",
],
{ silent: true },
);

const member = result !== null;

membershipCache.set(username, member);

return member;
}

function validateEnvironment() {
log('info', 'Validating GitHub authentication');

const auth = runGh(['auth', 'status']);

if (!auth) {
log(
'error',
'GitHub CLI authentication not found',
);

process.exit(1);

}

log('success', 'GitHub CLI authenticated');
}

function getNotificationTemplate(author) {
return `
👋 Hello @${author}

Thank you for contributing to Imperio CLI.

To improve review quality, traceability, and project governance,
all Pull Requests must be linked to an existing issue.

Before review begins, please verify that:

- The PR is associated with an issue.
- The issue clearly describes the objective.
- Acceptance criteria are documented.
- Tests and validation steps are included.

Contribution Guidelines:
${CONFIG.DISCUSSION_URL}

Thank you for helping build a better project.
`.trim();
}

async function main() {
validateEnvironment();

if (isDryRun) {
log(
'warning',
'DRY RUN MODE ENABLED',
);
}

log(
'info',
"Fetching open PRs from ${CONFIG.REPO}",
);

const prsJson = runGh([
'pr',
'list',
'--repo',
CONFIG.REPO,
'--state',
'open',
'--limit',
'1000',
'--json',
'number,author,closingIssuesReferences',
]);

if (!prsJson) {
process.exit(1);
}

const prs = JSON.parse(prsJson);

log(
'info',
"${prs.length} open PR(s) found",
);

const targetPrs = [];

for (const pr of prs) {
const author = pr.author?.login;

if (!author) {
  continue;
}

const linkedIssues =
  pr.closingIssuesReferences?.length || 0;

if (linkedIssues > 0) {
  continue;
}

if (!isMaintainer(author)) {
  targetPrs.push(pr);
}

}

log(
'info',
"${targetPrs.length} PR(s) require notification",
);

let notified = 0;
let skipped = 0;
let failed = 0;

for (const pr of targetPrs) {
const prNumber = String(pr.number);
const author = pr.author.login;

const existingComments = runGh(
  [
    'pr',
    'view',
    prNumber,
    '--repo',
    CONFIG.REPO,
    '--json',
    'comments',
    '--jq',
    `.comments[].body | contains("${CONFIG.DISCUSSION_URL}")`,
  ],
  { silent: true },
);

if (
  existingComments &&
  existingComments.includes('true')
) {
  log(
    'info',
    `PR #${prNumber} already notified`,
  );

  skipped++;
  continue;
}

if (isDryRun) {
  log(
    'info',
    `[DRY RUN] Would notify @${author} on PR #${prNumber}`,
  );

  notified++;
  continue;
}

log(
  'info',
  `Posting notification on PR #${prNumber}`,
);

const result = runGh([
  'pr',
  'comment',
  prNumber,
  '--repo',
  CONFIG.REPO,
  '--body',
  getNotificationTemplate(author),
]);

if (result) {
  notified++;
} else {
  failed++;
}

}

console.log('');
console.log('══════════════════════════════════');
console.log(' Imperio PR Governance Summary');
console.log('══════════════════════════════════');
console.log("Repository : ${CONFIG.REPO}");
console.log("Notified   : ${notified}");
console.log("Skipped    : ${skipped}");
console.log("Failed     : ${failed}");
console.log(
"Mode       : ${isDryRun ? 'DRY-RUN' : 'LIVE'}"
);
console.log('══════════════════════════════════');

if (failed > 0) {
process.exit(1);
}

log(
'success',
'Notification process completed',
);
}

main().catch((error) => {
log(
'error',
"Unexpected failure: ${error.message}",
);

process.exit(1);
});
