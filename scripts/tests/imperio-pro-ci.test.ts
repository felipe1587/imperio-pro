/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);
const validatorPath = path.join(root, 'scripts/imperio-pro-ci.mjs');
const source = fs.readFileSync(validatorPath, 'utf8');

describe('Imperio Pro CI v3', () => {
  it('iterates the declared profileSteps array (regression: singular profileStep)', () => {
    expect(source).toMatch(/const profileSteps\s*=\s*\[/);
    expect(source).toMatch(/for\s*\(const step of profileSteps\)\s*\{/);
    expect(source).not.toMatch(/for\s*\(const step of profileStep\)\s*\{/);
  });

  it('keeps profile step labels unique and explicitly declares the local suite', () => {
    const labels = [...source.matchAll(/\{\s*label:\s*'([^']+)'/g)].map(
      (match) => match[1],
    );
    expect(labels.length).toBeGreaterThan(0);
    expect(new Set(labels).size).toBe(labels.length);
    expect(source).toContain(
      "label: 'test-suite', command: 'npm', args: ['run', 'test:ci']",
    );
  });

  it('returns structured JSON and a failing exit code for an unknown selected script', () => {
    const run = spawnSync(
      process.execPath,
      [validatorPath, '--run=__imperio_ci_invalid_test__', '--json'],
      {
        cwd: root,
        encoding: 'utf8',
        timeout: 30000,
        maxBuffer: 10 * 1024 * 1024,
        env: { ...process.env, CI: 'true' },
      },
    );

    expect(run.error).toBeUndefined();
    expect(run.status).toBe(1);
    const result = JSON.parse(run.stdout);
    expect(result.tool).toBe('Imperio Pro CI');
    expect(result.status).toBe('FAIL');
    expect(
      result.findings.some(
        (finding) =>
          finding.check === 'run-allowlist' && finding.level === 'FAIL',
      ),
    ).toBe(true);
  });

  it('streams progress and child output instead of buffering the whole profile', () => {
    expect(source).toContain(
      "process.stderr.write('[CI v3] START ' + step.label",
    );
    expect(source).toContain("stdio: ['inherit', 'pipe', 'pipe']");
    expect(source).toContain(
      "process.stderr.write('[CI v3] PASS ' + step.label",
    );
    expect(source).toContain('process.stdout.write(chunk)');
    expect(source).toContain('process.stderr.write(chunk)');
  });

  it('defines JSON and Markdown diagnostic reports for local profile failures', () => {
    expect(source).toContain(
      "const reportDirArg = args.find((arg) => arg.startsWith('--report-dir='))",
    );
    expect(source).toContain("'ci-report.json'");
    expect(source).toContain("'ci-report.md'");
    expect(source).toContain('function classifyDiagnostics(output)');
    expect(source).toContain(
      'diagnostics: classifyDiagnostics(combinedOutput)',
    );
    expect(source).toContain(
      "process.stderr.write('[CI v3] REPORT ' + markdownPath",
    );
  });

  it('refreshes the structured result when writing a diagnostic report fails', () => {
    // Match the code shape, not Prettier's line wrapping of the validator.
    const reportWrite =
      /report\(\s*'FAIL',\s*'report-write',\s*'Could not write CI diagnostic report: '\s*\+\s*error\.message,?\s*\)/;
    const refresh =
      /Object\.assign\(result,\s*\{\s*status:\s*'FAIL',\s*failures,\s*checks:\s*findings\.length,\s*counts:\s*updatedCounts,\s*findings:\s*\[\.\.\.findings\],?\s*\}\)/;
    expect(source).toMatch(reportWrite);
    expect(source).toMatch(refresh);
    expect(source).toContain('process.exitCode = failures ? 1 : 0');
    const catchIndex = source.search(reportWrite);
    const refreshIndex = source.slice(catchIndex).search(refresh);
    const jsonOutputIndex = source
      .slice(catchIndex)
      .indexOf(
        'if (jsonOutput) process.stdout.write(JSON.stringify(result, null, 2)',
      );
    expect(catchIndex).toBeGreaterThan(-1);
    expect(refreshIndex).toBeGreaterThan(0);
    expect(jsonOutputIndex).toBeGreaterThan(refreshIndex);
  });

  it('streams output while retaining bounded diagnostic excerpts', () => {
    expect(source).toContain("stdio: ['inherit', 'pipe', 'pipe']");
    expect(source).toContain('.slice(-250000)');
    expect(source).toContain('[REDACTED]');
  });
});
