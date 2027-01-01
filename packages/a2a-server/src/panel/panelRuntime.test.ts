/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  memoizePanelState,
  readJsonSafe,
  summarizeApproval,
  writeJsonAtomic,
} from './panelRuntime.js';

describe('summarizeApproval', () => {
  it('shows the exact command for exec approvals, capped', () => {
    expect(
      summarizeApproval({
        type: 'exec',
        title: 'Confirm',
        command: 'npm test',
      }),
    ).toBe('Comando: npm test');
    const long = summarizeApproval({
      type: 'exec',
      command: 'x'.repeat(5000),
    });
    expect(long.length).toBeLessThanOrEqual(601);
  });

  it('shows edited file and a bounded diff preview', () => {
    const diff = Array.from({ length: 40 }, (_, i) => `+line ${i}`).join('\n');
    const summary = summarizeApproval({
      type: 'edit',
      title: 'Edit',
      filePath: '/ws/src/app.ts',
      fileDiff: diff,
    });
    expect(summary).toContain('/ws/src/app.ts');
    expect(summary).toContain('+line 0');
    expect(summary).toContain('+28 linhas de diff');
    expect(summary).not.toContain('+line 39');
  });

  it('shows MCP tool and args with secrets redacted', () => {
    const summary = summarizeApproval({
      type: 'mcp',
      title: 'MCP',
      serverName: 'srv',
      toolName: 'deploy',
      toolArgs: { target: 'prod', apiToken: 'super-secret-value' },
    });
    expect(summary).toContain('srv/deploy');
    expect(summary).toContain('prod');
    expect(summary).not.toContain('super-secret-value');
    expect(summary).toContain('[redigido]');
  });

  it('falls back to the title for unknown types', () => {
    expect(summarizeApproval({ type: 'other', title: 'Algo' })).toBe('Algo');
  });
});

describe('checkpoint files', () => {
  it('round-trips JSON atomically and tolerates missing/corrupt files', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-test-'));
    const file = path.join(dir, 'nested', 'flow.json');
    expect(writeJsonAtomic(file, { state: 'waiting-executor' })).toBe(true);
    expect(readJsonSafe(file)).toEqual({ state: 'waiting-executor' });
    expect(fs.existsSync(`${file}.tmp`)).toBe(false);
    expect(readJsonSafe(path.join(dir, 'missing.json'))).toBeNull();
    fs.writeFileSync(file, '{corrupt');
    expect(readJsonSafe(file)).toBeNull();
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

describe('memoizePanelState', () => {
  it('shares one build across concurrent callers and caches briefly', async () => {
    let builds = 0;
    let now = 0;
    const memo = memoizePanelState(
      async () => {
        builds += 1;
        return builds;
      },
      1500,
      () => now,
    );
    const [a, b] = await Promise.all([memo.get(), memo.get()]);
    expect([a, b]).toEqual([1, 1]);
    now = 1000;
    expect(await memo.get()).toBe(1);
    now = 2000;
    expect(await memo.get()).toBe(2);
    memo.invalidate();
    expect(await memo.get()).toBe(3);
  });
});
