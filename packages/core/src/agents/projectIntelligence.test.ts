/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ProjectIntelligence } from './projectIntelligence.js';

describe('ProjectIntelligence', () => {
  let root: string;

  const write = (rel: string, text: string) => {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  };

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'imperio-intel-'));
    write('packages/core/package.json', '{"name":"@x/core"}');
    write(
      'packages/core/src/agents/a.ts',
      "import { b } from './b.js';\nexport function a() { return b(); }\n",
    );
    write(
      'packages/core/src/agents/b.ts',
      'export function b() { return 1; }\n',
    );
    write(
      'packages/cli/src/main.ts',
      "import { a } from '@x/core';\nconsole.log(a);\n",
    );
    write('packages/core/src/index.ts', "export * from './agents/a.js';\n");
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('mapeia módulos, dependências, funcionalidades e saúde', () => {
    const intel = new ProjectIntelligence(root, undefined, () => [
      'usar provider local',
    ]);
    const snap = intel.scan();
    expect(snap.totals.files).toBe(4);
    expect(snap.totals.links).toBeGreaterThanOrEqual(3);
    const cli = snap.modules.find((m) => m.name === 'packages/cli');
    expect(cli?.dependsOn).toContain('packages/core');
    expect(snap.features.some((f) => f.name === 'packages/core/agents')).toBe(
      true,
    );
    expect(snap.health.score).toBeGreaterThan(0);
    expect(snap.decisions).toContain('usar provider local');
    expect(intel.briefing('mexer nos agents')).toContain(
      'Project Intelligence',
    );
  });

  it('persiste o índice e reaproveita entre sessões (incremental)', () => {
    const indexPath = path.join(root, 'intel.json');
    const first = new ProjectIntelligence(root, indexPath).scan();
    expect(fs.existsSync(indexPath)).toBe(true);
    const second = new ProjectIntelligence(root, indexPath).scan();
    expect(second.totals.files).toBe(first.totals.files);
    // Arquivo novo entra no próximo scan.
    write('packages/core/src/agents/c.ts', 'export const c = 3;\n');
    expect(new ProjectIntelligence(root, indexPath).scan().totals.files).toBe(
      first.totals.files + 1,
    );
  });

  it('detecta duplicação de conteúdo e arquivo gigante', () => {
    const body = Array.from(
      { length: 30 },
      (_, i) => `export const v${i} = ${i};`,
    ).join('\n');
    write('packages/core/src/agents/dup1.ts', body);
    write('packages/cli/src/dup2.ts', body);
    write(
      'packages/core/src/agents/huge.ts',
      Array.from({ length: 1600 }, (_, i) => `// linha ${i}`).join('\n'),
    );
    const snap = new ProjectIntelligence(root).scan();
    expect(snap.issues.some((i) => i.kind === 'duplicate-content')).toBe(true);
    expect(snap.issues.some((i) => i.kind === 'huge-file')).toBe(true);
  });
});
