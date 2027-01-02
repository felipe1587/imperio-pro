/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  diffIdeContent,
  IdeError,
  listIdeScripts,
  listIdeTree,
  readIdeFile,
  runIdeScript,
  writeIdeFile,
} from './ideWorkspace.js';

describe('ideWorkspace', () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'imperio-ide-'));
    fs.mkdirSync(path.join(root, 'src'));
    fs.mkdirSync(path.join(root, 'node_modules'));
    fs.writeFileSync(
      path.join(root, 'src', 'index.ts'),
      'export const a = 1;\n',
    );
    fs.writeFileSync(path.join(root, '.env'), 'SECRET=1\n');
    fs.writeFileSync(
      path.join(root, 'package.json'),
      JSON.stringify({
        scripts: { test: 'node -e "console.log(42)"', build: 'node -e ""' },
      }),
    );
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('lists the tree hiding secrets and node_modules', () => {
    const tree = listIdeTree(root);
    const names = tree.entries.map((e) => e.name);
    expect(names).toContain('src');
    expect(names).toContain('package.json');
    expect(names).not.toContain('.env');
    expect(names).not.toContain('node_modules');
    expect(listIdeTree(root, 'src').entries[0].path).toBe('src/index.ts');
  });

  it('blocks path escape and secret files', () => {
    expect(() => readIdeFile(root, '../outside.txt')).toThrow(IdeError);
    expect(() => readIdeFile(root, '.env')).toThrow(/protegido/);
    expect(() => writeIdeFile(root, '.env', 'X=1', '')).toThrow(/protegido/);
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'imperio-out-'));
    fs.writeFileSync(path.join(outside, 'x.txt'), 'x');
    // Junctions are the unprivileged directory link on Windows; a plain
    // directory symlink there needs admin/developer mode and would fail
    // the test setup instead of exercising the escape guard.
    fs.symlinkSync(
      outside,
      path.join(root, 'link'),
      process.platform === 'win32' ? 'junction' : undefined,
    );
    expect(() => readIdeFile(root, 'link/x.txt')).toThrow(/fora do workspace/);
    fs.rmSync(outside, { recursive: true, force: true });
  });

  it('reads, saves with hash guard and refuses clobbering', () => {
    const file = readIdeFile(root, 'src/index.ts');
    expect(file.content).toContain('export const a');
    const saved = writeIdeFile(
      root,
      'src/index.ts',
      'export const a = 2;\n',
      file.hash,
    );
    expect(saved.hash).not.toBe(file.hash);
    expect(() =>
      writeIdeFile(root, 'src/index.ts', 'export const a = 3;\n', file.hash),
    ).toThrow(/mudou desde/);
    expect(readIdeFile(root, 'src/index.ts').content).toContain('a = 2');
  });

  it('diffs with added/removed counts', () => {
    const diff = diffIdeContent('a\nb\nc\n', 'a\nB\nc\nd\n');
    expect(diff.added).toBe(2);
    expect(diff.removed).toBe(1);
    expect(diff.lines.some((l) => l.startsWith('+ B'))).toBe(true);
    expect(diff.lines.some((l) => l.startsWith('- b'))).toBe(true);
  });

  it('only runs scripts declared in package.json', async () => {
    expect(listIdeScripts(root)).toEqual(['build', 'test']);
    await expect(runIdeScript(root, 'rm -rf /')).rejects.toThrow(
      /não declarado/,
    );
    const result = await runIdeScript(root, 'test', 30_000);
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain('42');
  });
});
