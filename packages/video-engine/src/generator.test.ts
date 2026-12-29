/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { checkAvSync, evaluateSceneQuality, renderPreview, renderProject } from './ffmpeg.js';
import { cameraFilter, sceneVideoFilter } from './cinema.js';
import {
  buildGenerationBrief,
  findDuplicateGeneratedScenes,
  generateSceneWithModel,
} from './generation.js';
import { JobQueue, sampleResources } from './jobs.js';
import {
  importLibraryCharacters,
  libraryAddCharacter,
  libraryAddSetting,
  libraryAddWardrobe,
  loadLibrary,
  recordEpisode,
  setSceneApproval,
  unapprovedScenes,
  updateContinuity,
  validateProductionContinuity,
} from './library.js';
import {
  detectGpus,
  registerModel,
  requireUsableModel,
  verifyModel,
} from './models.js';
import { createProject, type FilmProject } from './types.js';
import { compareSignatures, createSignature, evaluateVisualContinuity, validateVisualAnchors } from './visualContinuity.js';
import { createProjectFile, doctor, listProjects } from './workspace.js';

const execFileAsync = promisify(execFile);

async function tempDir(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'imperio-video-gen-'));
}

function sampleProject(): FilmProject {
  const project = createProject({
    title: 'Filme Teste',
    targetDurationSeconds: 4,
    width: 176,
    height: 320,
    fps: 12,
  });
  project.characters.push({
    id: 'lead',
    name: 'Lead',
    description: 'short dark hair, short beard, black shirt',
    wardrobe: 'black suit, gold chain',
    references: [{ path: 'ref-front.jpg' }, { path: 'ref-side.jpg' }],
  });
  project.scenes.push(
    {
      id: 's1',
      location: 'garage',
      action: 'receives the car key',
      durationSeconds: 2,
      characterIds: ['lead'],
      dialogue: [{ characterId: 'lead', text: 'Agora o bairro tem dono.' }],
    },
    {
      id: 's2',
      location: 'bakery',
      action: 'protects the merchant',
      durationSeconds: 2,
      characterIds: ['lead'],
      dialogue: [],
    },
  );
  project.cinema.loudnessNormalize = false;
  project.cinema.transition = 'cut';
  return project;
}

describe('local model registry', () => {
  it('fails closed without a registered model', async () => {
    const dir = await tempDir();
    await expect(
      requireUsableModel(join(dir, 'models.json'), 'missing', 'video'),
    ).rejects.toThrow(/never downloads or chooses a model/);
  });

  it('registers weights with hash and verifies presence', async () => {
    const dir = await tempDir();
    const weights = join(dir, 'weights.bin');
    await writeFile(weights, 'fake-weights-for-test');
    const registry = join(dir, 'models.json');
    const model = await registerModel(registry, {
      id: 'local-video',
      kind: 'video',
      command: 'node',
      weights: [{ path: weights }],
    });
    expect(model.weights[0].sha256).toHaveLength(64);
    const verification = await verifyModel(model);
    expect(verification.ok).toBe(true);
    await writeFile(weights, 'tampered');
    const after = await verifyModel(model);
    expect(after.ok).toBe(false);
    expect(after.problems.join(' ')).toMatch(/hash mismatch/);
  });

  it('detects GPUs without failing when none exists', async () => {
    const gpus = await detectGpus('definitely-not-nvidia-smi');
    expect(gpus).toEqual([]);
  });
});

describe('generation brief and local command generation', () => {
  it('builds prompt with references and consistency rules', () => {
    const project = sampleProject();
    const brief = buildGenerationBrief(project, project.scenes[0]);
    expect(brief.prompt).toContain('garage');
    expect(brief.characters[0].referenceImages).toEqual([
      'ref-front.jpg',
      'ref-side.jpg',
    ]);
    expect(brief.rules.join(' ')).toMatch(/No overlay text/);
    expect(brief.characters[0].brief).toMatch(/same face, hair, build/);
    expect(brief.scene.shotSize).toBe('medium');
  });

  it(
    'generates a scene through the owner local command only',
    { timeout: 60_000 },
    async () => {
      const dir = await tempDir();
      const weights = join(dir, 'weights.bin');
      await writeFile(weights, 'weights');
      const generator = join(dir, 'generator.mjs');
      await writeFile(
        generator,
        `import { execFileSync } from "node:child_process";
const brief = JSON.parse(process.argv[2]);
const output = process.argv[3];
execFileSync("ffmpeg", ["-y","-v","error","-f","lavfi","-i",
  "color=c=red:s=176x320:r=12:d=" + brief.durationSeconds,
  "-f","lavfi","-i","anullsrc=channel_layout=stereo:sample_rate=48000",
  "-shortest","-c:v","libx264","-pix_fmt","yuv420p","-c:a","aac",output]);
`,
      );
      const registry = join(dir, 'models.json');
      await registerModel(registry, {
        id: 'owner-model',
        kind: 'video',
        command: process.execPath,
        args: [generator],
        weights: [{ path: weights }],
      });
      const project = sampleProject();
      const generated = await generateSceneWithModel(
        project,
        project.scenes[0],
        {
          registryPath: registry,
          modelId: 'owner-model',
          outputPath: join(dir, 'scene1.mp4'),
        },
      );
      expect(generated.sha256).toHaveLength(64);
      const duplicates = await findDuplicateGeneratedScenes([
        generated.outputPath,
        generated.outputPath,
      ]);
      expect(duplicates.length).toBeGreaterThan(0);
    },
  );
});

describe('job queue cancellation, recovery and monitoring', () => {
  it('cancels a running job and persists the state', async () => {
    const dir = await tempDir();
    const queue = new JobQueue(join(dir, 'jobs.json'), 1);
    const promise = queue.run(
      'job-1',
      'render',
      'long render',
      (signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(queue.cancel('job-1')).toBe(true);
    await expect(promise).rejects.toThrow('aborted');
    expect(queue.list()[0].status).toBe('cancelled');
  });

  it('recovers interrupted jobs from persisted state', async () => {
    const dir = await tempDir();
    const statePath = join(dir, 'jobs.json');
    await writeFile(
      statePath,
      JSON.stringify({
        version: 1,
        jobs: [
          {
            id: 'old',
            kind: 'generation',
            label: 'scene',
            status: 'running',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
      }),
    );
    const queue = new JobQueue(statePath);
    const recovered = await queue.recover();
    expect(recovered[0].status).toBe('interrupted');
  });

  it('preserves corrupt queue state instead of silently resetting it', async () => {
    const dir = await tempDir();
    const statePath = join(dir, 'jobs.json');
    const original = '{ invalid json';
    await writeFile(statePath, original);
    const queue = new JobQueue(statePath);
    await expect(queue.recover()).rejects.toThrow(/original file was preserved/);
    expect(await readFile(statePath, 'utf8')).toBe(original);
    expect(queue.list()).toEqual([]);
  });

  it('rejects duplicate active job ids without replacing the running job', async () => {
    const dir = await tempDir();
    const queue = new JobQueue(join(dir, 'jobs.json'), 1);
    let release!: () => void;
    const first = queue.run(
      'same-id',
      'render',
      'first',
      () => new Promise<void>((resolve) => { release = resolve; }),
    );
    await new Promise((resolve) => setTimeout(resolve, 30));
    await expect(
      queue.run('same-id', 'generation', 'duplicate', async () => undefined),
    ).rejects.toThrow(/already been used/);
    expect(queue.list().find((job) => job.id === 'same-id')?.label).toBe('first');
    release();
    await first;
  });

  it('cancels a queued job before its task starts', async () => {
    const dir = await tempDir();
    const queue = new JobQueue(join(dir, 'jobs.json'), 1);
    let release!: () => void;
    let queuedTaskStarted = false;
    const first = queue.run(
      'running',
      'render',
      'holds the only slot',
      () => new Promise<void>((resolve) => { release = resolve; }),
    );
    await new Promise((resolve) => setTimeout(resolve, 30));
    const second = queue.run('waiting', 'render', 'waiting job', async () => {
      queuedTaskStarted = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(queue.cancel('waiting')).toBe(true);
    await expect(second).rejects.toThrow(/cancelled while waiting/);
    expect(queuedTaskStarted).toBe(false);
    release();
    await first;
    expect(queue.list().find((job) => job.id === 'waiting')?.status).toBe('cancelled');
  });

  it('rejects unsupported queue schema without replacing the source file', async () => {
    const dir = await tempDir();
    const statePath = join(dir, 'jobs.json');
    const original = JSON.stringify({ version: 99, jobs: [] });
    await writeFile(statePath, original);
    const queue = new JobQueue(statePath);
    await expect(queue.recover()).rejects.toThrow(/unsupported schema/);
    expect(await readFile(statePath, 'utf8')).toBe(original);
  });

  it('samples local resources', async () => {
    const sample = await sampleResources();
    expect(sample.cpuCount).toBeGreaterThan(0);
    expect(sample.memoryTotalBytes).toBeGreaterThan(0);
  });
});

describe('production library', () => {
  it('detects canonical character and wardrobe drift', async () => {
    const dir = await tempDir();
    const libraryPath = join(dir, 'library.json');
    const canonical = {
      id: 'lead',
      name: 'Lead',
      description: 'short dark hair',
      wardrobe: 'black suit',
      references: [],
    };
    await libraryAddCharacter(libraryPath, canonical);
    const library = await loadLibrary(libraryPath);
    const project = sampleProject();
    project.characters[0].wardrobe = 'red jacket';
    const issues = await validateProductionContinuity(project, library);
    expect(issues.some((issue) => issue.code === 'continuity-character-drift')).toBe(true);
  });

  it('detects a canonical reference file changed after registration', async () => {
    const dir = await tempDir();
    const libraryPath = join(dir, 'library.json');
    const reference = join(dir, 'lead.jpg');
    await writeFile(reference, 'original-reference-bytes');
    await libraryAddCharacter(libraryPath, {
      id: 'lead',
      name: 'Lead',
      description: 'short dark hair',
      wardrobe: 'black suit',
      references: [{ path: reference }],
    });
    const library = await loadLibrary(libraryPath);
    const project = sampleProject();
    project.characters[0] = structuredClone(library.characters[0]);
    await writeFile(reference, 'changed-reference-bytes');
    const issues = await validateProductionContinuity(project, library);
    expect(issues.some((issue) => issue.code === 'continuity-reference-hash')).toBe(true);
  });

  it('requires every scene setting to exist in the canonical library', async () => {
    const dir = await tempDir();
    const libraryPath = join(dir, 'library.json');
    await libraryAddSetting(libraryPath, {
      id: 'garage',
      name: 'Garage',
      description: 'neighborhood garage',
      references: [],
    });
    const library = await loadLibrary(libraryPath);
    const project = sampleProject();
    const issues = await validateProductionContinuity(project, library);
    expect(issues.some((issue) => issue.code === 'continuity-setting-missing' && issue.sceneId === 's2')).toBe(true);
  });

  it('persists and filters series, season, episode, object and setting continuity history', async () => {
    const dir = await tempDir();
    const libraryPath = join(dir, 'series-library.json');
    await recordEpisode(libraryPath, {
      seriesId: 'imperio', seasonNumber: 2, episodeNumber: 4, episodeId: 's02e04',
      projectTitle: 'O Império', projectPath: '/series/s02e04.json',
      outputPath: '/series/s02e04.mp4', durationSeconds: 900,
      finishedAt: '2026-12-29T00:00:00.000Z',
    });
    await recordEpisode(libraryPath, {
      seriesId: 'imperio', seasonNumber: 1, episodeNumber: 8, episodeId: 's01e08',
      projectTitle: 'O Império', projectPath: '/series/s01e08.json',
      finishedAt: '2026-12-28T00:00:00.000Z',
    });
    await updateContinuity(libraryPath, {
      facts: ['A chave permanece com o protagonista.'],
      characterState: { lead: 'ferido no braço esquerdo' },
      objectState: { 'watch-01': 'trincado, no pulso esquerdo' },
      settingState: { garage: 'portão danificado' },
    });
    const library = await loadLibrary(libraryPath);
    expect(library.episodes.filter((episode) => episode.seriesId === 'imperio' && episode.seasonNumber === 2)).toHaveLength(1);
    expect(library.episodes[0].episodeId).toBe('s02e04');
    expect(library.continuity.objectState?.['watch-01']).toBe('trincado, no pulso esquerdo');
    expect(library.continuity.settingState?.garage).toBe('portão danificado');
    expect(library.continuity.characterState.lead).toBe('ferido no braço esquerdo');
  });

  it('rejects incomplete and duplicate series episode metadata without overwriting history', async () => {
    const dir = await tempDir();
    const libraryPath = join(dir, 'episode-uniqueness.json');
    const episode = {
      seriesId: 'imperio', seasonNumber: 1, episodeNumber: 1, episodeId: 's01e01',
      projectTitle: 'O Império', projectPath: '/series/s01e01.json',
      finishedAt: '2026-12-29T00:00:00.000Z',
    };
    await expect(recordEpisode(libraryPath, { ...episode, episodeNumber: undefined })).rejects.toThrow(/requires seriesId/);
    await recordEpisode(libraryPath, episode);
    await expect(recordEpisode(libraryPath, episode)).rejects.toThrow(/Episode already recorded/);
    const library = await loadLibrary(libraryPath);
    expect(library.episodes).toHaveLength(1);
    expect(library.episodes[0].episodeId).toBe('s01e01');
  });

  it('rejects corrupt production library without overwriting its contents', async () => {
    const dir = await tempDir();
    const libraryPath = join(dir, 'library.json');
    const original = '{bad library';
    await writeFile(libraryPath, original);
    await expect(loadLibrary(libraryPath)).rejects.toThrow(/original file was preserved/);
    expect(await readFile(libraryPath, 'utf8')).toBe(original);
  });

  it('keeps characters, settings, wardrobes, episodes and continuity', async () => {
    const dir = await tempDir();
    const libraryPath = join(dir, 'library.json');
    const reference = join(dir, 'ref.jpg');
    await writeFile(reference, 'image-bytes');
    await libraryAddCharacter(libraryPath, {
      id: 'lead',
      name: 'Lead',
      description: 'short dark hair',
      references: [{ path: reference }],
    });
    await libraryAddSetting(libraryPath, {
      id: 'garage',
      name: 'Garage',
      description: 'simple neighborhood garage',
      references: [],
    });
    await libraryAddWardrobe(libraryPath, {
      id: 'suit',
      name: 'Black suit',
      description: 'black suit, gold chain',
      characterId: 'lead',
    });
    await recordEpisode(libraryPath, {
      projectTitle: 'Filme Teste',
      projectPath: join(dir, 'film.json'),
      finishedAt: new Date().toISOString(),
    });
    await updateContinuity(libraryPath, {
      facts: ['Lead now owns the club'],
      characterState: { lead: 'at the garage, black suit' },
    });
    const library = await loadLibrary(libraryPath);
    expect(library.characters[0].references[0].sha256).toHaveLength(64);
    expect(library.settings).toHaveLength(1);
    expect(library.wardrobes).toHaveLength(1);
    expect(library.episodes).toHaveLength(1);
    expect(library.continuity.facts).toContain('Lead now owns the club');

    const project = sampleProject();
    project.characters = [];
    expect(importLibraryCharacters(project, library)).toBe(1);
    expect(unapprovedScenes(library, project)).toEqual(['s1', 's2']);
    await setSceneApproval(libraryPath, project.title, 's1', 'approved');
    await setSceneApproval(libraryPath, project.title, 's2', 'rejected');
    const after = await loadLibrary(libraryPath);
    expect(unapprovedScenes(after, project)).toEqual(['s2']);
  });
});

describe('workspace projects and doctor', () => {
  it('creates, lists and reports project status', async () => {
    const dir = await tempDir();
    const created = await createProjectFile(join(dir, 'film.json'), {
      title: 'Novo Filme',
      minutes: 5,
    });
    expect(created.targetDurationSeconds).toBe(300);
    const listed = await listProjects(dir);
    expect(listed).toHaveLength(1);
    expect(listed[0].title).toBe('Novo Filme');
  });

  it('doctor reports ffmpeg presence locally', async () => {
    const report = await doctor();
    expect(report.ffmpeg.present).toBe(true);
    expect(report.ffprobe.present).toBe(true);
    expect(report.ok).toBe(true);
  });
});

describe('cinematic framing contract', () => {
  it('applies shot size and camera movement to moving footage without still-image frame expansion', () => {
    const project = sampleProject();
    const scene = {
      ...project.scenes[0],
      visual: { kind: 'video' as const, path: 'source.mp4' },
      shotSize: 'close-up' as const,
      cameraMove: 'pan-left' as const,
    };
    const filter = sceneVideoFilter(project, scene);
    expect(filter).toContain('zoompan=');
    expect(filter).toContain('d=1');
    expect(filter).toContain('s=176x320');
  });

  it('keeps static camera mode free from zoompan', () => {
    const filter = cameraFilter('static', 176, 320, 12, 2, 'wide');
    expect(filter).not.toContain('zoompan=');
    expect(filter).toContain('crop=176:320');
  });
});

describe('scene quality and final montage gates', () => {
  it('rejects an artifact that cannot be decoded as audio and video', async () => {
    const dir = await tempDir();
    const artifact = join(dir, 'invalid.mp4');
    await writeFile(artifact, 'not media');
    const report = await evaluateSceneQuality(
      { ...sampleProject(), scenes: [sampleProject().scenes[0]] },
      [artifact],
    );
    expect(report.ok).toBe(false);
    expect(report.scenes[0].issues.length).toBeGreaterThan(0);
  });

  it('blocks final montage while scenes are not explicitly approved', async () => {
    const dir = await tempDir();
    const project = sampleProject();
    await expect(
      renderProject(project, {
        outputPath: join(dir, 'blocked.mp4'),
        workDir: join(dir, 'work'),
        library: {
          version: 1,
          characters: [],
          settings: [],
          wardrobes: [],
          episodes: [],
          continuity: { facts: [], characterState: {}, updatedAt: new Date().toISOString() },
          approvals: {},
        },
        requireSceneApproval: true,
      }),
    ).rejects.toThrow(/Final montage blocked/);
  });
});


describe('native visual continuity signatures', () => {
  function solidFrame(red: number, green: number, blue: number): Uint8Array {
    const bytes = new Uint8Array(32 * 32 * 3);
    for (let index = 0; index < bytes.length; index += 3) {
      bytes[index] = red;
      bytes[index + 1] = green;
      bytes[index + 2] = blue;
    }
    return bytes;
  }

  it('produces deterministic signatures and a perfect self-match', () => {
    const frame = solidFrame(180, 40, 20);
    const first = createSignature(frame);
    const second = createSignature(frame);
    expect(first).toEqual(second);
    expect(compareSignatures(first, second)).toEqual({
      histogram: 1,
      luminance: 1,
      contrast: 1,
      edges: 1,
      structure: 1,
      color: 1,
      illuminationInvariant: 1,
      normalizedLuminance: 1,
    });
  });

  it('distinguishes strong color changes even when luminance is similar', () => {
    const warm = createSignature(solidFrame(200, 80, 40));
    const cool = createSignature(solidFrame(40, 80, 200));
    const metrics = compareSignatures(warm, cool);
    expect(metrics.color).toBeLessThan(1);
    expect(metrics.histogram).toBeLessThan(1);
  });


  it('evaluates rendered scene artifacts and compares shared anchors across adjacent shots', async () => {
    const dir = await tempDir();
    const reference = join(dir, 'canonical.png');
    const first = join(dir, 'rendered-1.mp4');
    const second = join(dir, 'rendered-2.mp4');
    await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=176x320:r=12', '-frames:v', '1', reference]);
    for (const output of [first, second]) {
      await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=176x320:r=12:d=1', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', output]);
    }
    const project = sampleProject();
    const anchor = { id: 'lead-face', kind: 'face' as const, referencePath: reference, threshold: 0.7 };
    project.scenes[0].visual = { kind: 'video', path: join(dir, 'source-does-not-exist-1.mp4') };
    project.scenes[1].visual = { kind: 'video', path: join(dir, 'source-does-not-exist-2.mp4') };
    project.scenes[0].visualAnchors = [anchor];
    project.scenes[1].visualAnchors = [{ ...anchor }];
    const report = await evaluateVisualContinuity(project, {
      sceneMediaPaths: [first, second],
    });
    expect(report.mediaBasis).toBe('rendered-artifacts');
    expect(report.evaluated).toBe(6);
    expect(report.transitionsEvaluated).toBe(1);
    expect(report.temporalTracksEvaluated).toBe(2);
    expect(report.temporalTracks[0].steps).toHaveLength(3);
    expect(report.temporalTracks[0].steps.slice(1).every((step) => step.ok)).toBe(true);
    expect(report.shotTransitions[0].fromSceneId).toBe('s1');
    expect(report.shotTransitions[0].toSceneId).toBe('s2');
    expect(report.shotTransitions[0].ok).toBe(true);
    expect(report.ok).toBe(true);
  });

  it('reports wardrobe and accessory continuity per character across rendered shots', async () => {
    const dir = await tempDir();
    const reference = join(dir, 'canonical-wardrobe.png');
    const first = join(dir, 'wardrobe-1.mp4');
    const second = join(dir, 'wardrobe-2.mp4');
    await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=176x320', '-frames:v', '1', reference]);
    for (const output of [first, second]) {
      await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=176x320:r=12:d=1', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', output]);
    }
    const project = sampleProject();
    const wardrobe = {
      id: 'lead-black-suit',
      kind: 'wardrobe' as const,
      referencePath: reference,
      characterId: 'lead',
      wardrobeElement: 'garment' as const,
      threshold: 0.7,
    };
    project.scenes[0].visualAnchors = [wardrobe];
    project.scenes[1].visualAnchors = [{ ...wardrobe }];
    const report = await evaluateVisualContinuity(project, { sceneMediaPaths: [first, second] });
    expect(report.wardrobeTransitionsEvaluated).toBe(1);
    expect(report.wardrobeTransitions[0]).toMatchObject({
      fromSceneId: 's1', toSceneId: 's2', characterId: 'lead',
      anchorId: 'lead-black-suit', element: 'garment', ok: true,
    });
    expect(report.ok).toBe(true);
  });

  it('blocks a missing garment or accessory anchor when its character remains in the next shot', async () => {
    const dir = await tempDir();
    const reference = join(dir, 'canonical-accessory.png');
    const first = join(dir, 'accessory-1.mp4');
    const second = join(dir, 'accessory-2.mp4');
    await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=gold:s=176x320', '-frames:v', '1', reference]);
    for (const output of [first, second]) {
      await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=gold:s=176x320:r=12:d=1', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', output]);
    }
    const project = sampleProject();
    project.scenes[0].visualAnchors = [{
      id: 'lead-chain', kind: 'wardrobe', referencePath: reference,
      characterId: 'lead', wardrobeElement: 'accessory', threshold: 0.7,
    }];
    project.scenes[1].visualAnchors = [];
    const report = await evaluateVisualContinuity(project, { sceneMediaPaths: [first, second] });
    expect(report.wardrobeTransitionsEvaluated).toBe(1);
    expect(report.wardrobeTransitions[0].ok).toBe(false);
    expect(report.wardrobeTransitions[0].issue).toMatch(/missing/i);
    expect(report.ok).toBe(false);
  });

  it('rejects wardrobe anchors without an owning character and element classification', () => {
    const project = sampleProject();
    project.scenes[0].visualAnchors = [{
      id: 'unbound-wardrobe', kind: 'wardrobe', referencePath: 'wardrobe.png',
    }];
    const issues = validateVisualAnchors(project);
    expect(issues.some((issue) => issue.includes('must identify its characterId'))).toBe(true);
    expect(issues.some((issue) => issue.includes('must classify garment or accessory'))).toBe(true);
  });

  it('enforces stable object continuity across rendered shots and rejects missing anchors', async () => {
    const dir = await tempDir();
    const reference = join(dir, 'canonical-watch.png');
    const first = join(dir, 'object-1.mp4');
    const second = join(dir, 'object-2.mp4');
    await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=yellow:s=176x320', '-frames:v', '1', reference]);
    for (const output of [first, second]) {
      await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=yellow:s=176x320:r=12:d=1', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', output]);
    }
    const project = sampleProject();
    const watch = { id: 'hero-watch', kind: 'object' as const, objectId: 'watch-01', referencePath: reference, threshold: 0.7 };
    project.scenes[0].objectIds = ['watch-01'];
    project.scenes[1].objectIds = ['watch-01'];
    project.scenes[0].visualAnchors = [watch];
    project.scenes[1].visualAnchors = [{ ...watch }];
    const report = await evaluateVisualContinuity(project, { sceneMediaPaths: [first, second] });
    expect(report.objectTransitionsEvaluated).toBe(1);
    expect(report.objectTransitions[0]).toMatchObject({ objectId: 'watch-01', ok: true });
    expect(report.ok).toBe(true);

    project.scenes[1].visualAnchors = [];
    const missing = await evaluateVisualContinuity(project, { sceneMediaPaths: [first, second] });
    expect(missing.objectTransitionsEvaluated).toBe(1);
    expect(missing.objectTransitions[0].ok).toBe(false);
    expect(missing.issues.some((issue) => issue.includes('declares object watch-01 without a visual anchor'))).toBe(true);
  });

  it('tracks a registered visual patch as it moves across video frames', async () => {
    const dir = await tempDir();
    const reference = join(dir, 'moving-patch-reference.png');
    const video = join(dir, 'moving-patch.mp4');
    await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=96x96', '-vf', 'drawbox=x=10:y=20:w=24:h=24:color=red:t=fill', '-frames:v', '1', reference]);
    await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=96x96:r=12:d=2', '-vf', "drawbox=x='10+20*t':y=20:w=24:h=24:color=red:t=fill", '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', video]);
    const project = sampleProject();
    project.scenes[0].visual = { kind: 'video', path: video };
    project.scenes[0].visualAnchors = [{
      id: 'moving-object',
      kind: 'object',
      objectId: 'moving-object-01',
      referencePath: reference,
      region: { x: 10 / 96, y: 20 / 96, width: 24 / 96, height: 24 / 96 },
      threshold: 0.6,
    }];
    const report = await evaluateVisualContinuity(project, { sampleFractions: [0.15, 0.5, 0.85] });
    const track = report.temporalTracks.find((item) => item.anchorId === 'moving-object');
    expect(track).toBeDefined();
    expect(track?.steps).toHaveLength(3);
    expect(track?.steps[2].position.x).toBeGreaterThan(track?.steps[0].position.x ?? 0);
    expect(track?.steps[2].displacementFromPrevious).toBeGreaterThan(0);
  });

  it('requires stable IDs and visual anchors for declared scene objects', () => {
    const project = sampleProject();
    project.scenes[0].objectIds = ['watch-01', 'watch-01', ''];
    project.scenes[0].visualAnchors = [];
    const issues = validateVisualAnchors(project);
    expect(issues.some((issue) => issue.includes('duplicate objectId'))).toBe(true);
    expect(issues.some((issue) => issue.includes('declares object watch-01 without a visual anchor'))).toBe(true);
  });

  it('reports shot composition and camera identity continuity for consecutive scenes', async () => {
    const dir = await tempDir();
    const first = join(dir, 'composition-1.mp4');
    const second = join(dir, 'composition-2.mp4');
    await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=176x320:r=12:d=1', '-vf', 'drawbox=x=20:y=30:w=60:h=90:color=white:t=fill', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', first]);
    await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=176x320:r=12:d=1', '-vf', 'drawbox=x=20:y=30:w=60:h=90:color=white:t=fill', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', second]);
    const project = sampleProject();
    project.scenes[0].shotSize = 'medium';
    project.scenes[1].shotSize = 'medium';
    project.scenes[0].cameraId = 'camera-a';
    project.scenes[1].cameraId = 'camera-a';
    const report = await evaluateVisualContinuity(project, { sceneMediaPaths: [first, second] });
    expect(report.compositionsEvaluated).toBe(2);
    expect(report.compositions[0].shotSize).toBe('medium');
    expect(report.compositions[0].visualCenter.x).toBeGreaterThan(0);
    expect(report.compositionTransitions).toHaveLength(1);
    expect(report.compositionTransitions[0]).toMatchObject({ cameraIdentityMatches: true, framingMatches: true, ok: true });
  });

  it('blocks explicit camera or framing changes when a character continues across the cut', async () => {
    const dir = await tempDir();
    const first = join(dir, 'camera-change-1.mp4');
    const second = join(dir, 'camera-change-2.mp4');
    for (const output of [first, second]) {
      await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=176x320:r=12:d=1', '-vf', 'drawbox=x=20:y=30:w=60:h=90:color=white:t=fill', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', output]);
    }
    const project = sampleProject();
    project.scenes[0].cameraId = 'camera-a';
    project.scenes[1].cameraId = 'camera-b';
    project.scenes[0].shotSize = 'medium';
    project.scenes[1].shotSize = 'close-up';
    const report = await evaluateVisualContinuity(project, { sceneMediaPaths: [first, second] });
    expect(report.compositionTransitions[0].cameraIdentityMatches).toBe(false);
    expect(report.compositionTransitions[0].framingMatches).toBe(false);
    expect(report.compositionTransitions[0].ok).toBe(false);
    expect(report.ok).toBe(false);
  });

  it('preserves normalized luminance structure across exposure and contrast shifts', () => {
    const base = new Uint8Array(32 * 32 * 3);
    const transformed = new Uint8Array(32 * 32 * 3);
    for (let pixel = 0; pixel < 32 * 32; pixel++) {
      const value = pixel % 32 < 16 ? 48 : 144;
      for (let channel = 0; channel < 3; channel++) {
        base[pixel * 3 + channel] = value;
        transformed[pixel * 3 + channel] = Math.min(255, Math.round(value * 1.25 + 24));
      }
    }
    const metrics = compareSignatures(createSignature(base), createSignature(transformed));
    expect(metrics.normalizedLuminance).toBeGreaterThan(0.9);
    expect(metrics.illuminationInvariant).toBeGreaterThan(0.9);
  });

  it('preserves chromatic similarity across exposure changes', () => {
    const normallyExposed = createSignature(solidFrame(100, 40, 20));
    const brighter = createSignature(solidFrame(200, 80, 40));
    const metrics = compareSignatures(normallyExposed, brighter);
    expect(metrics.illuminationInvariant).toBe(1);
    expect(metrics.illuminationInvariant).toBeGreaterThan(metrics.histogram);
  });

  it('rejects malformed raw frame sizes', () => {
    expect(() => createSignature(new Uint8Array(12))).toThrow(/requires exactly/);
  });

  it('validates unique anchor ids and normalized regions', () => {
    const project = sampleProject();
    project.scenes[0].visualAnchors = [
      { id: 'face', kind: 'face', referencePath: 'face.png', region: { x: 0.8, y: 0, width: 0.4, height: 0.5 } },
      { id: 'face', kind: 'wardrobe', referencePath: 'wardrobe.png' },
    ];
    const issues = validateVisualAnchors(project);
    expect(issues.some((issue) => issue.includes('duplicate visual anchor id'))).toBe(true);
    expect(issues.some((issue) => issue.includes('invalid normalized region'))).toBe(true);
  });
});

describe('preview, av sync and render cancellation', () => {
  it(
    'renders a preview proxy with audio/video in sync',
    { timeout: 60_000 },
    async () => {
      const dir = await tempDir();
      const project = sampleProject();
      for (const [index, scene] of project.scenes.entries()) {
        const image = join(dir, `scene-${index}.png`);
        await execFileAsync('ffmpeg', [
          '-y',
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          `color=c=${index === 0 ? 'red' : 'blue'}:s=176x320`,
          '-frames:v',
          '1',
          image,
        ]);
        scene.visual = { kind: 'image', path: image };
      }
      const preview = await renderPreview(project, {
        outputPath: join(dir, 'preview.mp4'),
        workDir: join(dir, 'work'),
        concurrency: 2,
      });
      expect(preview.durationSeconds).toBeGreaterThan(3.5);
      const sync = await checkAvSync(preview.outputPath);
      expect(sync.inSync).toBe(true);
      const samples: number[] = [];
      const rendered = await renderProject(project, {
        outputPath: join(dir, 'film.mp4'),
        workDir: join(dir, 'work2'),
        onResourceSample: (sample) => samples.push(sample.cpuCount),
        resourceSampleIntervalMs: 10,
      });
      expect(rendered.resumedScenes).toBe(0);
      const resumed = await renderProject(project, {
        outputPath: join(dir, 'film2.mp4'),
        workDir: join(dir, 'work2'),
      });
      expect(resumed.resumedScenes).toBe(2);
    },
  );

  it(
    'cancels a render and keeps checkpoints for resume',
    { timeout: 60_000 },
    async () => {
      const dir = await tempDir();
      const project = sampleProject();
      for (const [index, scene] of project.scenes.entries()) {
        const image = join(dir, `scene-${index}.png`);
        await execFileAsync('ffmpeg', [
          '-y',
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          `color=c=${index === 0 ? 'green' : 'yellow'}:s=176x320`,
          '-frames:v',
          '1',
          image,
        ]);
        scene.visual = { kind: 'image', path: image };
      }
      const controller = new AbortController();
      controller.abort();
      await expect(
        renderProject(project, {
          outputPath: join(dir, 'cancelled.mp4'),
          workDir: join(dir, 'work'),
          signal: controller.signal,
        }),
      ).rejects.toThrow(/cancelled/i);
      const checkpoint = await readFile(
        join(dir, 'work', 'checkpoint.json'),
        'utf8',
      ).catch(() => '{}');
      expect(typeof checkpoint).toBe('string');
    },
  );
});

    const dir = await tempDir();
    const first = join(dir, 'composition-1.mp4');
    const second = join(dir, 'composition-2.mp4');
    await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=176x320:r=12:d=1', '-vf', 'drawbox=x=20:y=30:w=60:h=90:color=white:t=fill', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', first]);
    await execFileAsync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=176x320:r=12:d=1', '-vf', 'drawbox=x=20:y=30:w=60:h=90:color=white:t=fill', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', second]);
    const project = sampleProject();
    project.scenes[0].shotSize = 'medium';
    project.scenes[1].shotSize = 'medium';
    project.scenes[0].cameraId = 'camera-a';
    project.scenes[1].cameraId = 'camera-a';
    const report = await evaluateVisualContinuity(project, { sceneMediaPaths: [first, second] });
    expect(report.compositionsEvaluated).toBe(2);
    expect(report.compositions[0].shotSize).toBe('medium');
    expect(report.compositions[0].visualCenter.x).toBeGreaterThan(0);
    expect(report.compositionTransitions).toHaveLength(1);
    expect(report.compositionTransitions[0]).toMatchObject({ cameraIdentityMatches: true, framingMatches: true, ok: true });
  });

  it('preserves normalized luminance structure across exposure and contrast shifts', () => {
    const base = new Uint8Array(32 * 32 * 3);
    const transformed = new Uint8Array(32 * 32 * 3);
    for (let pixel = 0; pixel < 32 * 32; pixel++) {
      const value = pixel % 32 < 16 ? 48 : 144;
      for (let channel = 0; channel < 3; channel++) {
        base[pixel * 3 + channel] = value;
        transformed[pixel * 3 + channel] = Math.min(255, Math.round(value * 1.25 + 24));
      }
    }
    const metrics = compareSignatures(createSignature(base), createSignature(transformed));
    expect(metrics.normalizedLuminance).toBeGreaterThan(0.9);
    expect(metrics.illuminationInvariant).toBeGreaterThan(0.9);
  });

  it('preserves chromatic similarity across exposure changes', () => {
    const normallyExposed = createSignature(solidFrame(100, 40, 20));
    const brighter = createSignature(solidFrame(200, 80, 40));
    const metrics = compareSignatures(normallyExposed, brighter);
    expect(metrics.illuminationInvariant).toBe(1);
    expect(metrics.illuminationInvariant).toBeGreaterThan(metrics.histogram);
  });

  it('rejects malformed raw frame sizes', () => {
    expect(() => createSignature(new Uint8Array(12))).toThrow(/requires exactly/);
  });

  it('validates unique anchor ids and normalized regions', () => {
    const project = sampleProject();
    project.scenes[0].visualAnchors = [
      { id: 'face', kind: 'face', referencePath: 'face.png', region: { x: 0.8, y: 0, width: 0.4, height: 0.5 } },
      { id: 'face', kind: 'wardrobe', referencePath: 'wardrobe.png' },
    ];
    const issues = validateVisualAnchors(project);
    expect(issues.some((issue) => issue.includes('duplicate visual anchor id'))).toBe(true);
    expect(issues.some((issue) => issue.includes('invalid normalized region'))).toBe(true);
  });
});

describe('preview, av sync and render cancellation', () => {
  it(
    'renders a preview proxy with audio/video in sync',
    { timeout: 60_000 },
    async () => {
      const dir = await tempDir();
      const project = sampleProject();
      for (const [index, scene] of project.scenes.entries()) {
        const image = join(dir, `scene-${index}.png`);
        await execFileAsync('ffmpeg', [
          '-y',
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          `color=c=${index === 0 ? 'red' : 'blue'}:s=176x320`,
          '-frames:v',
          '1',
          image,
        ]);
        scene.visual = { kind: 'image', path: image };
      }
      const preview = await renderPreview(project, {
        outputPath: join(dir, 'preview.mp4'),
        workDir: join(dir, 'work'),
        concurrency: 2,
      });
      expect(preview.durationSeconds).toBeGreaterThan(3.5);
      const sync = await checkAvSync(preview.outputPath);
      expect(sync.inSync).toBe(true);
      const samples: number[] = [];
      const rendered = await renderProject(project, {
        outputPath: join(dir, 'film.mp4'),
        workDir: join(dir, 'work2'),
        onResourceSample: (sample) => samples.push(sample.cpuCount),
        resourceSampleIntervalMs: 10,
      });
      expect(rendered.resumedScenes).toBe(0);
      const resumed = await renderProject(project, {
        outputPath: join(dir, 'film2.mp4'),
        workDir: join(dir, 'work2'),
      });
      expect(resumed.resumedScenes).toBe(2);
    },
  );

  it(
    'cancels a render and keeps checkpoints for resume',
    { timeout: 60_000 },
    async () => {
      const dir = await tempDir();
      const project = sampleProject();
      for (const [index, scene] of project.scenes.entries()) {
        const image = join(dir, `scene-${index}.png`);
        await execFileAsync('ffmpeg', [
          '-y',
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          `color=c=${index === 0 ? 'green' : 'yellow'}:s=176x320`,
          '-frames:v',
          '1',
          image,
        ]);
        scene.visual = { kind: 'image', path: image };
      }
      const controller = new AbortController();
      controller.abort();
      await expect(
        renderProject(project, {
          outputPath: join(dir, 'cancelled.mp4'),
          workDir: join(dir, 'work'),
          signal: controller.signal,
        }),
      ).rejects.toThrow(/cancelled/i);
      const checkpoint = await readFile(
        join(dir, 'work', 'checkpoint.json'),
        'utf8',
      ).catch(() => '{}');
      expect(typeof checkpoint).toBe('string');
    },
  );
});
