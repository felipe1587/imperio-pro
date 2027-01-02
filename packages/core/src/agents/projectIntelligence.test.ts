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

  it('índice carregado inicializa lastScanAt (minInterval acerta no restart)', () => {
    const indexPath = path.join(root, 'intel.json');
    const first = new ProjectIntelligence(root, indexPath).scan();
    write('packages/core/src/agents/novo.ts', 'export const novo = 1;\n');
    const restarted = new ProjectIntelligence(root, indexPath);
    // Dentro do intervalo: devolve o snapshot carregado, sem revarrer.
    const cached = restarted.scan(60_000);
    expect(cached.scannedAt).toBe(first.scannedAt);
    expect(cached.totals.files).toBe(first.totals.files);
    // Sem intervalo: varre e enxerga o arquivo novo.
    expect(restarted.scan().totals.files).toBe(first.totals.files + 1);
  });

  it('filtrar import removido não muta o cache (link volta se arquivo voltar)', () => {
    const intel = new ProjectIntelligence(root);
    const aPath = 'packages/core/src/agents/a.ts';
    const bPath = 'packages/core/src/agents/b.ts';
    expect(intel.scan().files.find((f) => f.path === aPath)?.imports).toContain(
      bPath,
    );
    fs.rmSync(path.join(root, bPath));
    expect(
      intel.scan().files.find((f) => f.path === aPath)?.imports,
    ).not.toContain(bPath);
    // b volta idêntico e a não mudou (cache): o link tem que voltar.
    write(bPath, 'export function b() { return 1; }\n');
    expect(intel.scan().files.find((f) => f.path === aPath)?.imports).toContain(
      bPath,
    );
  });

  it('normaliza separador Windows do índice carregado', () => {
    const indexPath = path.join(root, 'intel.json');
    const first = new ProjectIntelligence(root, indexPath).scan();
    const windowsIndex = {
      ...first,
      files: first.files.map((f) => ({
        ...f,
        path: f.path.replace(/\//g, '\\'),
        imports: f.imports.map((i) => i.replace(/\//g, '\\')),
      })),
    };
    fs.writeFileSync(indexPath, JSON.stringify(windowsIndex));
    const snap = new ProjectIntelligence(root, indexPath).scan();
    expect(snap.files.every((f) => !f.path.includes('\\'))).toBe(true);
    expect(
      snap.files.every((f) => f.imports.every((i) => !i.includes('\\'))),
    ).toBe(true);
    expect(snap.modules.some((m) => m.name === 'packages/core')).toBe(true);
    expect(snap.totals.links).toBeGreaterThanOrEqual(3);
  });

  it('snapshot indica truncamento quando o teto de arquivos é atingido', () => {
    write('packages/core/src/agents/c.ts', 'export const c = 3;\n');
    write('packages/core/src/agents/d.ts', 'export const d = 4;\n');
    // 6 arquivos de código no fixture; teto 3 => mapa parcial.
    const truncated = new ProjectIntelligence(root, undefined, undefined, 3);
    const snap = truncated.scan();
    expect(snap.truncated).toBe(true);
    expect(snap.totals.files).toBe(3);
    expect(truncated.briefing('agents')).toContain('truncada');
    // Teto folgado: sem truncamento.
    const full = new ProjectIntelligence(root).scan();
    expect(full.truncated).toBe(false);
    expect(full.totals.files).toBe(6);
  });
});
