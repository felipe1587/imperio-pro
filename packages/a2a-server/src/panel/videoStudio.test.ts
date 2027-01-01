/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  addVideoCharacter,
  editVideoStoryboard,
  getVideoStudioState,
  queueVideoRender,
  resolveVideoMedia,
  setVideoSceneApproval,
} from './videoStudio.js';

let root: string;

function write(rel: string, data: unknown): void {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(
    abs,
    typeof data === 'string' ? data : JSON.stringify(data, null, 2),
  );
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'imperio-video-studio-'));
  write('producao/clipe1.mp4', 'fake-mp4-bytes');
  write('producao/filme.json', {
    version: 1,
    title: 'Felipe Pupo — O Império',
    targetDurationSeconds: 20,
    width: 1080,
    height: 1920,
    fps: 30,
    characters: [
      {
        id: 'felipe',
        name: 'Felipe Pupo',
        description: 'Líder da família',
        wardrobe: 'Terno preto, corrente de ouro',
        references: [{ path: 'producao/ref.png' }],
      },
    ],
    scenes: [
      {
        id: 'scene-001',
        location: 'Escritório',
        action: 'Felipe entra e assume o comando',
        durationSeconds: 10,
        characterIds: ['felipe'],
        dialogue: [{ characterId: 'felipe', text: 'Quem manda aqui sou eu.' }],
        visual: { kind: 'video', path: 'producao/clipe1.mp4' },
      },
      {
        id: 'scene-002',
        location: 'Terraço à noite',
        action: 'Ligação de ameaça',
        durationSeconds: 10,
        characterIds: ['felipe', 'fantasma'],
        dialogue: [],
        visual: { kind: 'image', path: 'producao/clipe1.mp4' },
      },
    ],
  });
  write('producao/production-library.json', {
    version: 1,
    characters: [
      {
        id: 'conselheiro',
        name: 'Conselheiro',
        description: 'Braço direito',
        references: [],
        voice: { engine: 'kokoro', voiceId: 'pm_alex' },
      },
    ],
    settings: [
      {
        id: 'escritorio',
        name: 'Escritório',
        description: 'Sede',
        references: [],
      },
    ],
    wardrobes: [
      {
        id: 'terno',
        name: 'Terno preto',
        description: 'Oficial',
        characterId: 'felipe',
      },
    ],
    episodes: [],
    continuity: {
      facts: ['Felipe sempre de corrente de ouro'],
      characterState: { felipe: 'no escritório' },
      updatedAt: '2027-01-01T00:00:00.000Z',
    },
    approvals: { 'Felipe Pupo — O Império::scene-001': 'approved' },
  });
  write('modelos/wan.gguf', 'weights');
  write('producao/models.json', {
    version: 1,
    models: [
      {
        id: 'wan-local',
        kind: 'video',
        command: 'wan-run',
        weights: [{ path: 'modelos/wan.gguf' }],
        minVramMiB: 8192,
      },
      {
        id: 'faltando',
        kind: 'voice',
        command: 'voz',
        weights: [{ path: 'modelos/nao-existe.bin' }],
      },
    ],
  });
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('video studio', () => {
  it('discovers project, library, models and merges characters', () => {
    const state = getVideoStudioState(root);
    expect(state.projects).toHaveLength(1);
    expect(state.libraryPath).toBe('producao/production-library.json');
    expect(state.selected?.title).toContain('Felipe Pupo');
    expect(state.selected?.characters.map((c) => c.id)).toEqual([
      'felipe',
      'conselheiro',
    ]);
    expect(state.selected?.settings).toHaveLength(1);
    expect(state.selected?.wardrobes).toHaveLength(1);
    expect(state.selected?.scenes[0].approval).toBe('approved');
    expect(state.selected?.scenes[1].startSeconds).toBe(10);
    expect(state.models.find((m) => m.id === 'wan-local')?.usable).toBe(true);
    expect(state.models.find((m) => m.id === 'faltando')?.usable).toBe(false);
    // Model command (potentially sensitive) never reaches the panel.
    expect(JSON.stringify(state)).not.toContain('wan-run');
  });

  it('reports continuity issues: unknown character and still image', () => {
    const issues = getVideoStudioState(root).selected?.continuity.issues ?? [];
    expect(issues.some((i) => i.includes('fantasma'))).toBe(true);
    expect(issues.some((i) => i.includes('imagem parada'))).toBe(true);
  });

  it('approval writes the engine library map and unlocks render', () => {
    expect(() => queueVideoRender(root, 'producao/filme.json', true)).toThrow(
      /sem aprovação/,
    );
    setVideoSceneApproval(root, 'producao/filme.json', 'scene-002', 'approved');
    const library = JSON.parse(
      fs.readFileSync(
        path.join(root, 'producao/production-library.json'),
        'utf8',
      ),
    ) as { approvals: Record<string, string> };
    expect(library.approvals['Felipe Pupo — O Império::scene-002']).toBe(
      'approved',
    );
    expect(() => queueVideoRender(root, 'producao/filme.json', false)).toThrow(
      /confirmação/,
    );
    const queued = queueVideoRender(root, 'producao/filme.json', true);
    expect(queued.status).toBe('queued');
    const jobs = JSON.parse(
      fs.readFileSync(path.join(root, 'producao/jobs.json'), 'utf8'),
    ) as { jobs: Array<{ kind: string; status: string }> };
    expect(jobs.jobs).toEqual([
      expect.objectContaining({ kind: 'render', status: 'queued' }),
    ]);
    // Second queue for the same project is refused, not duplicated.
    expect(() => queueVideoRender(root, 'producao/filme.json', true)).toThrow(
      /já existe/i,
    );
  });

  it('storyboard move/add/remove and character dedup', () => {
    editVideoStoryboard(root, 'producao/filme.json', {
      kind: 'move',
      sceneId: 'scene-002',
      direction: 'up',
    });
    expect(getVideoStudioState(root).selected?.scenes.map((s) => s.id)).toEqual(
      ['scene-002', 'scene-001'],
    );
    editVideoStoryboard(root, 'producao/filme.json', {
      kind: 'add',
      location: 'Garagem',
      action: 'Saída com seguranças',
      durationSeconds: 10,
      characterIds: ['felipe'],
    });
    expect(getVideoStudioState(root).selected?.scenes).toHaveLength(3);
    editVideoStoryboard(root, 'producao/filme.json', {
      kind: 'remove',
      sceneId: 'scene-003',
    });
    expect(getVideoStudioState(root).selected?.scenes).toHaveLength(2);
    const added = addVideoCharacter(root, 'producao/filme.json', {
      name: 'Mãe do Felipe',
      description: 'Matriarca',
    });
    expect(added.id).toBe('mae-do-felipe');
    expect(() =>
      addVideoCharacter(root, 'producao/filme.json', {
        name: 'Mãe do Felipe',
        description: 'de novo',
      }),
    ).toThrow(/já existe/i);
  });

  it('media is confined to the workspace and whitelisted', () => {
    const media = resolveVideoMedia(root, 'producao/clipe1.mp4');
    expect(media.contentType).toBe('video/mp4');
    expect(() => resolveVideoMedia(root, '../fora.mp4')).toThrow();
    expect(() => resolveVideoMedia(root, 'producao/filme.json')).toThrow();
    expect(() => resolveVideoMedia(root, '.env')).toThrow();
  });

  it('empty workspace reports no project instead of faking one', () => {
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'imperio-vazio-'));
    try {
      const state = getVideoStudioState(empty);
      expect(state.projects).toEqual([]);
      expect(state.selected).toBeNull();
    } finally {
      fs.rmSync(empty, { recursive: true, force: true });
    }
  });
});
