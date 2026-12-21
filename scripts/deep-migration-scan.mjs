#!/usr/bin/env node
/**
 * Deep, read-only Imperio Pro migration scan.
 * Scans tracked and non-ignored untracked files; never installs, builds, edits, or invokes CI.
 *
 * Usage:
 *   node scripts/deep-migration-scan.mjs
 *   node scripts/deep-migration-scan.mjs --details
 *   node scripts/deep-migration-scan.mjs --json
 *   node scripts/deep-migration-scan.mjs --strict
 *   node scripts/deep-migration-scan.mjs --self-test
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Anchor at the repository root (this script's parent directory), not
// the caller's cwd: run from a subdirectory, git ls-files would list
// only that subtree and --strict would pass having scanned a fraction
// of the repository.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const selfTest = args.has('--self-test');
const jsonOutput = args.has('--json');
const details = args.has('--details');
const strict = args.has('--strict');

const rules = [
  {
    id: 'old-product-brand',
    level: 'FAIL',
    label: 'Old product branding "Empire Pro"',
    regex: /\bEmpire Pro\b/gi,
    rationale:
      'Replace old product branding with Imperio Pro when it refers to this product.',
  },
  {
    id: 'invalid-action-ref',
    level: 'FAIL',
    label: 'Invalid external run-imperio-pro action reference',
    regex: /google-github-actions\/run-imperio-pro/g,
    rationale:
      'Use the repository-local action or a verified published action.',
  },
  {
    id: 'old-cli-package',
    level: 'WARN',
    label: 'Legacy published CLI package ID',
    regex: /@google\/gemini-cli/g,
    rationale:
      'Review context; keep only where documenting migration or genuine upstream compatibility.',
  },
  {
    id: 'old-repository',
    level: 'WARN',
    label: 'Legacy upstream repository identity',
    regex: /google-gemini\/gemini-cli/g,
    rationale:
      'Review links and automation targets; upstream attribution may be intentional.',
  },
  {
    id: 'old-source-install',
    level: 'WARN',
    label: 'GitHub source URL used as an npx package target',
    regex: /npx\s+https:\/\/github\.com\/imperio-pro\/imperio-pro/g,
    rationale:
      'Prefer the published CLI package for installation instructions.',
  },
  {
    id: 'shared-builder',
    level: 'WARN',
    label: 'Shared upstream Gemini builder image',
    regex: /gemini-code-dev\/gemini-code-containers\/gemini-code-builder/g,
    rationale:
      'Confirm access or migrate to the provisioned Imperio Pro builder.',
  },
  {
    id: 'legacy-registry',
    level: 'WARN',
    label: 'Legacy Wombat package registry',
    regex: /wombat-dressing-room\.appspot\.com/gi,
    rationale:
      'Confirm this registry is no longer required before removing configuration.',
  },
  {
    id: 'legacy-secret-fallback',
    level: 'WARN',
    label: 'Legacy GitHub robot secret fallback',
    regex: /GEMINI_CLI_ROBOT_GITHUB_PAT/g,
    rationale:
      'Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in repository secrets.',
  },
];

const compatibilityRules = [
  /@google\/genai|GEMINI_API_KEY|GEMINI_MODEL|GOOGLE_GENAI_USE_VERTEXAI|GoogleGenAI|Gemini API/i,
  /google-auth-library|@google-cloud\/|Vertex AI|GOOGLE_CLOUD_PROJECT|GOOGLE_CLOUD_LOCATION/i,
  /\.gemini|GEMINI\.md|gemini-extension\.json|geminiignore|GEMINI_CLI_/i,
  /GeminiSpinner|GeminiMessage|GeminiRespondingSpinner/i,
];

function classifyText(text, file) {
  // Scanner/audit implementation files contain the patterns they are designed to detect.
  // Exclude those rule definitions to prevent self-generated false positives.
  if (
    [
      'scripts/deep-migration-scan.mjs',
      'scripts/audit-imperio-migration.mjs',
      'scripts/scan-provider-references.mjs',
    ].includes(file)
  )
    return [];
  const findings = [];
  for (const rule of rules) {
    if (
      rule.id === 'legacy-secret-fallback' &&
      !/^\.github\/workflows\/.*\.ya?ml$/i.test(file)
    )
      continue;
    rule.regex.lastIndex = 0;
    for (const match of text.matchAll(rule.regex)) {
      const before = text.slice(0, match.index);
      const line = before.split('\n').length;
      const lineText = text.split(/\r?\n/)[line - 1]?.trim() ?? '';
      findings.push({
        level: rule.level,
        id: rule.id,
        label: rule.label,
        file,
        line,
        excerpt: lineText.slice(0, 240),
        rationale: rule.rationale,
      });
    }
  }
  return findings;
}

function runSelfTest() {
  const cases = [
    { text: 'Empire Pro', expected: 'old-product-brand', shouldFind: true },
    { text: 'EMPIRE PRO', expected: 'old-product-brand', shouldFind: true },
    { text: 'eMpIrE pRo', expected: 'old-product-brand', shouldFind: true },
    {
      text: 'google-github-actions/run-imperio-pro',
      expected: 'invalid-action-ref',
      shouldFind: true,
    },
    {
      text: 'GEMINI_CLI_ROBOT_GITHUB_PAT',
      file: '.github/workflows/fixture.yml',
      expected: 'legacy-secret-fallback',
      shouldFind: true,
    },
    {
      text: 'Gemini API uses @google/genai and GEMINI_API_KEY',
      expected: 'old-product-brand',
      shouldFind: false,
    },
    {
      text: 'Keep .gemini/settings.json and gemini-extension.json for compatibility',
      expected: 'old-product-brand',
      shouldFind: false,
    },
    {
      text: 'Imperio Pro uses the selected Gemini model',
      expected: 'old-product-brand',
      shouldFind: false,
    },
  ];
  const failures = [];
  for (const test of cases) {
    const actual = classifyText(test.text, test.file ?? 'fixture.md');
    const found = actual.some((item) => item.id === test.expected);
    if (found !== test.shouldFind)
      failures.push({
        input: test.text,
        expected: test.shouldFind,
        actual: found,
      });
  }
  const result = {
    mode: 'self-test',
    cases: cases.length,
    passed: cases.length - failures.length,
    failed: failures.length,
    failures,
    safety:
      'Synthetic fixtures only; no repository files changed and no commands/builds were executed.',
  };
  process.stdout.write(
    jsonOutput
      ? JSON.stringify(result, null, 2) + '\n'
      : [
          'Deep migration scanner — self-test',
          ...cases.map(
            (test, index) =>
              `${failures.some((item) => item.input === test.text) ? 'FAIL' : 'PASS'} ${index + 1}: ${test.expected} ${test.shouldFind ? 'detected' : 'not falsely detected'}`,
          ),
          `Result: ${result.passed}/${result.cases} passed; ${result.failed} failed.`,
          result.safety,
        ].join('\n') + '\n',
  );
  if (failures.length) process.exitCode = 1;
}

if (selfTest) {
  runSelfTest();
} else {
  let files;
  try {
    files = execFileSync(
      'git',
      ['ls-files', '-co', '--exclude-standard', '-z'],
      {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
      },
    )
      .split('\0')
      .filter(Boolean);
  } catch (error) {
    process.stderr.write(
      `FAIL: could not enumerate repository files with git ls-files: ${error.message}\n`,
    );
    process.exit(2);
  }

  const skippedDirs = new Set([
    '.git',
    'node_modules',
    'vendor',
    'dist',
    'build',
    'coverage',
    '.next',
  ]);
  const scanned = [];
  const findings = [];
  let binary = 0;
  let oversizedScanned = 0;
  let unreadable = 0;
  let compatibilityFiles = 0;
  let compatibilityLines = 0;

  for (const file of files) {
    const normalized = file.replaceAll(path.sep, '/');
    if (normalized.split('/').some((part) => skippedDirs.has(part))) continue;
    if (
      normalized === 'docs/migration/IMPERIO_PRO_MIGRATION_AUDIT_2026-10-27.md'
    )
      continue;
    if (normalized === 'scripts/generate-migration-audit-report.mjs') continue;
    let buffer;
    try {
      buffer = fs.readFileSync(path.join(root, file));
    } catch {
      unreadable += 1;
      continue;
    }
    // Oversized text files are scanned, never skipped: skipping them
    // would let --strict pass with unscanned files in the repository.
    if (buffer.length > 5 * 1024 * 1024) {
      oversizedScanned += 1;
    }
    if (buffer.includes(0)) {
      binary += 1;
      continue;
    }
    let text;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch {
      binary += 1;
      continue;
    }
    scanned.push(normalized);
    findings.push(...classifyText(text, normalized));
    const matches = text
      .split(/\r?\n/)
      .filter((line) =>
        compatibilityRules.some((pattern) => pattern.test(line)),
      );
    if (matches.length) {
      compatibilityFiles += 1;
      compatibilityLines += matches.length;
    }
  }

  const workflowFiles = scanned.filter((file) =>
    /^\.github\/workflows\/.*\.ya?ml$/i.test(file),
  );
  const fallbackWorkflows = workflowFiles.filter((file) => {
    try {
      return fs
        .readFileSync(path.join(root, file), 'utf8')
        .includes('GEMINI_CLI_ROBOT_GITHUB_PAT');
    } catch {
      return false;
    }
  });
  const counts = Object.fromEntries(
    ['FAIL', 'WARN'].map((level) => [
      level,
      findings.filter((item) => item.level === level).length,
    ]),
  );
  const result = {
    mode: 'read-only-deep-scan',
    generatedAt: new Date().toISOString(),
    files: {
      discovered: files.length,
      scannedText: scanned.length,
      binarySkipped: binary,
      oversizedScanned,
      unreadable,
    },
    compatibilityInventory: {
      files: compatibilityFiles,
      matchingLines: compatibilityLines,
      status:
        'informational; provider APIs and compatibility identifiers are not failures',
    },
    legacySecretFallback: {
      workflowCount: fallbackWorkflows.length,
      workflows: fallbackWorkflows,
    },
    counts,
    findings,
    exitPolicy: strict
      ? 'strict: exit 1 when FAIL findings or unreadable files exist; exit 2 when repository enumeration fails'
      : 'advisory: exit 2 when repository enumeration fails; unreadable files are reported',
  };
  if (jsonOutput) {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } else {
    process.stdout.write('Imperio Pro — deep migration scan (read-only)\n');
    process.stdout.write(
      `Files: ${files.length} discovered; ${scanned.length} text scanned (${oversizedScanned} oversized, scanned anyway); ${binary} binary skipped; ${unreadable} unreadable.\n`,
    );
    process.stdout.write(
      `Compatibility inventory: ${compatibilityFiles} files / ${compatibilityLines} matching lines (informational, not failures).\n`,
    );
    process.stdout.write(
      `Legacy secret fallback: ${fallbackWorkflows.length} workflow(s) — ${fallbackWorkflows.join(', ') || 'none'}.\n`,
    );
    process.stdout.write(
      `Findings: ${counts.FAIL} FAIL; ${counts.WARN} WARN.\n`,
    );
    if (details || findings.some((item) => item.level === 'FAIL')) {
      for (const finding of findings) {
        if (details || finding.level === 'FAIL') {
          process.stdout.write(
            `[${finding.level}] ${finding.file}:${finding.line} — ${finding.label}\n  ${finding.excerpt}\n  ${finding.rationale}\n`,
          );
        }
      }
    }
    if (!findings.length)
      process.stdout.write('No actionable legacy identity patterns found.\n');
  }
  if (strict && (counts.FAIL > 0 || unreadable > 0)) {
    process.stderr.write(
      `Strict scan blocked: ${counts.FAIL} FAIL finding(s), ${unreadable} unreadable file(s).\n`,
    );
    process.exitCode = 1;
  }
}
