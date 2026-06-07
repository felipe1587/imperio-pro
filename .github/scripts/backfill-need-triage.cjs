/* eslint-disable /
/ global require, console, process */

/**

* Imperio CLI
* Issue Triage Backfill Utility
* 
* Objetivo:
* Aplicar automaticamente o label "status/need-triage"
* em todas as issues abertas que ainda não foram
* triadas pela equipe.
* 
* Recursos:
* - Dry Run Mode
* - Execução segura via GitHub CLI
* - Relatórios detalhados
* - Estatísticas finais
* - Filtros configuráveis
* - Compatível com organizações privadas
    */

const { execFileSync } = require('child_process');

const CONFIG = {
REPO:
process.env.GITHUB_REPOSITORY ||
'felipe1587/imperio-cli',

TRIAGE_LABEL: 'status/need-triage',

EXCLUDED_LABELS: [
'🔒 maintainer-only',
'help wanted',
'blocked',
'duplicate',
'wontfix',
'invalid',
'security',
],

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

function runGh(args) {
try {
return execFileSync('gh', args, {
encoding: 'utf8',
maxBuffer: CONFIG.MAX_BUFFER,
stdio: ['ignore', 'pipe', 'pipe'],
}).trim();
} catch (error) {
const stderr = error.stderr
? " | ${error.stderr.trim()}"
: '';

log(
  'error',
  `gh ${args.join(' ')} failed: ${error.message}${stderr}`,
);

return null;

}
}

function validateEnvironment() {
log('info', 'Validating GitHub CLI environment');

const auth = runGh(['auth', 'status']);

if (!auth) {
log(
'error',
'GitHub CLI is not authenticated',
);

process.exit(1);

}

log('success', 'GitHub CLI authenticated');
}

function buildFilter() {
const labelChecks = CONFIG.EXCLUDED_LABELS.map(
(label) =>
"(any($labels[]; . == "${label}") | not)",
).join(' and ');

return ".[] | select(.pull_request == null) | select( [.labels[].name] as $labels | ${labelChecks} and ( any( $labels[]; . == "${CONFIG.TRIAGE_LABEL}" ) | not ) ) | { number: .number, title: .title, author: .user.login }";
}

function fetchIssues() {
log(
'info',
"Fetching open issues from ${CONFIG.REPO}",
);

const output = runGh([
'api',
"repos/${CONFIG.REPO}/issues?state=open&per_page=100",
'--paginate',
'--jq',
buildFilter(),
]);

if (!output) {
return [];
}

return output
.split('\n')
.filter(Boolean)
.map((line) => {
try {
return JSON.parse(line);
} catch {
return null;
}
})
.filter(Boolean);
}

function labelIssue(issue) {
const result = runGh([
'issue',
'edit',
String(issue.number),
'--repo',
CONFIG.REPO,
'--add-label',
CONFIG.TRIAGE_LABEL,
]);

return result !== null;
}

async function main() {
validateEnvironment();

if (isDryRun) {
log(
'warning',
'DRY RUN ENABLED - no changes will be performed',
);
}

const issues = fetchIssues();

log(
'info',
"${issues.length} issue(s) require triage",
);

if (issues.length === 0) {
log(
'success',
'No issues require processing',
);

return;

}

let success = 0;
let failed = 0;

for (const issue of issues) {
const prefix = "#${issue.number}";

if (isDryRun) {
  log(
    'info',
    `[DRY RUN] ${prefix} ${issue.title}`,
  );

  success++;
  continue;
}

log(
  'info',
  `Applying label to ${prefix}`,
);

const ok = labelIssue(issue);

if (ok) {
  success++;
  log(
    'success',
    `Updated ${prefix}`,
  );
} else {
  failed++;
  log(
    'error',
    `Failed ${prefix}`,
  );
}

}

console.log('');
console.log('═══════════════════════════════');
console.log(' Imperio CLI Triage Summary');
console.log('═══════════════════════════════');
console.log("Repository : ${CONFIG.REPO}");
console.log("Processed  : ${issues.length}");
console.log("Success    : ${success}");
console.log("Failed     : ${failed}");
console.log(
"Mode       : ${isDryRun ? 'DRY-RUN' : 'LIVE'}"
);
console.log('═══════════════════════════════');

if (failed > 0) {
process.exit(1);
}

log(
'success',
isDryRun
? 'Dry-run completed successfully'
: 'Backfill completed successfully',
);
}

main().catch((error) => {
log(
'error',
"Unexpected error: ${error.message}",
);

process.exit(1);
});
