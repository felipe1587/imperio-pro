/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from 'node:child_process';
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { probeDurationSeconds, renderProject } from './ffmpeg.js';
import {
  libraryAddCharacter,
  librarySetCharacterVoice,
  loadLibrary,
} from './library.js';
import { loadModelRegistry, verifyModel } from './models.js';
import {
  buildPresetModel,
  detectHardwareProfile,
  HARDWARE_PROFILES,
  profileReadiness,
  registerPresetModel,
} from './profiles.js';
import { ensureProjectScore, generateProceduralScore } from './score.js';
import { createProject, type FilmProject } from './types.js';
import {
  LocalVoiceSynthesizer,
  synthesizeDialogueLine,
  voiceProblems,
} from './voice.js';
import { buildWanArgs, parseWanAdapterArgs } from './wanAdapter.js';
import { doctor } from './workspace.js';

const execFileAsync = promisify(execFile);

async function tempDir(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'imperio-video-profiles-'));
}

describe('hardware profiles (Wan decision)', () => {
  it('decides cpu / mid / strong profiles with official VRAM floors', () => {
    expect(HARDWARE_PROFILES.map((profile) => profile.id)).toEqual([
      'cpu',
      'gpu-intermediaria',
      'gpu-forte',
    ]);
    const mid = HARDWARE_PROFILES[1];
    const strong = HARDWARE_PROFILES[2];
    expect(mid.model?.name).toContain('Wan2.1');
    expect(mid.model?.license).toBe('Apache-2.0');
    expect(mid.minVramMiB).toBeGreaterThanOrEqual(8 * 1024);
    expect(mid.suggested).toMatchObject({ width: 480, height: 832 });
    expect(strong.model?.name).toContain('Wan2.2');
    expect(strong.minVramMiB).toBe(24 * 1024);
    expect(strong.suggested).toMatchObject({
      width: 704,
      height: 1280,
      fps: 24,
    });
    expect(HARDWARE_PROFILES[0].model).toBeNull();
  });

  it('detects the honest profile from GPU VRAM', () => {
    expect(detectHardwareProfile([]).id).toBe('cpu');
    expect(
      detectHardwareProfile([
        { name: 'GPU', vramTotalMiB: 12 * 1024, vramUsedMiB: 0 },
      ]).id,
    ).toBe('gpu-intermediaria');
    expect(
      detectHardwareProfile([
        { name: 'GPU', vramTotalMiB: 24 * 1024, vramUsedMiB: 0 },
      ]).id,
    ).toBe('gpu-forte');
    // A small GPU does not unlock a generative profile.
    expect(
      detectHardwareProfile([
        { name: 'GPU', vramTotalMiB: 4 * 1024, vramUsedMiB: 0 },
      ]).id,
    ).toBe('cpu');
  });

  it('preset registration is fail-closed without weights on disk', async () => {
    const dir = await tempDir();
    const registry = join(dir, 'models.json');
    await expect(
      registerPresetModel(registry, 'gpu-forte', {
        repoDir: join(dir, 'Wan2.2'),
        checkpointDir: join(dir, 'Wan2.2-TI2V-5B'),
        weights: [join(dir, 'missing.safetensors')],
      }),
    ).rejects.toThrow();
    expect((await loadModelRegistry(registry)).models).toEqual([]);
    expect(() =>
      buildPresetModel('cpu', {
        repoDir: dir,
        checkpointDir: dir,
        weights: [join(dir, 'w')],
      }),
    ).toThrow(/no generative video model/);
    expect(() =>
      buildPresetModel('gpu-intermediaria', {
        repoDir: dir,
        checkpointDir: dir,
        weights: [],
      }),
    ).toThrow(/never downloads weights/);
  });

  it('registers the preset with adapter command, Wan args and hash', async () => {
    const dir = await tempDir();
    const weight = join(dir, 'model.safetensors');
    await writeFile(weight, 'fake-weights-for-hash-only');
    const registry = join(dir, 'models.json');
    const model = await registerPresetModel(registry, 'gpu-intermediaria', {
      repoDir: join(dir, 'Wan2.1'),
      checkpointDir: join(dir, 'Wan2.1-T2V-1.3B'),
      weights: [weight],
    });
    expect(model.id).toBe('wan2.1-t2v-1.3b');
    expect(model.minVramMiB).toBeGreaterThanOrEqual(8 * 1024);
    expect(model.args).toContain('--task');
    expect(model.args).toContain('t2v-1.3B');
    expect(model.args).toContain('480*832');
    expect(model.weights[0].sha256).toMatch(/^[0-9a-f]{64}$/);
    expect((await verifyModel(model)).ok).toBe(true);
    // Tampered weights fail verification closed.
    await writeFile(weight, 'tampered');
    expect((await verifyModel(model)).ok).toBe(false);
  });

  it('readiness names exactly what is missing', () => {
    const readiness = profileReadiness('gpu-forte', [], undefined);
    expect(readiness.ready).toBe(false);
    expect(readiness.detectedProfile).toBe('cpu');
    expect(readiness.missing.join(' ')).toMatch(/Nenhuma GPU/);
    expect(readiness.missing.join(' ')).toMatch(/não registrado/);
    expect(profileReadiness('cpu', [], undefined).ready).toBe(true);
  });

  it('doctor reports detected profile and per-profile missing items', async () => {
    const report = await doctor();
    expect(report.hardwareProfile).toBe('cpu'); // this machine has no GPU
    expect(report.profiles.map((profile) => profile.profile)).toEqual([
      'cpu',
      'gpu-intermediaria',
      'gpu-forte',
    ]);
    expect(report.score.procedural).toBe(true);
  });
});

describe('Wan adapter translation', () => {
  it('builds the official generate.py invocation from the brief', () => {
    const brief = {
      prompt: 'Rua à noite, chuva fina.',
      characters: [
        { brief: 'Character Lead: barba curta', referenceImages: ['ref.jpg'] },
      ],
      rules: ['No overlay text.'],
    };
    const {
      options,
      brief: parsed,
      outputPath,
    } = parseWanAdapterArgs([
      '--repo',
      '/wan/Wan2.2',
      '--ckpt-dir',
      '/wan/Wan2.2-TI2V-5B',
      '--task',
      'ti2v-5B',
      '--size',
      '704*1280',
      '--python',
      'python3',
      '--image-to-video',
      '--wan-arg',
      '--convert_model_dtype',
      JSON.stringify(brief),
      '/out/scene.mp4',
    ]);
    const args = buildWanArgs(options, parsed, outputPath);
    expect(args[0]).toContain('generate.py');
    expect(args).toContain('--offload_model');
    expect(args).toContain('--t5_cpu');
    expect(args).toContain('--convert_model_dtype');
    expect(args[args.indexOf('--image') + 1]).toBe('ref.jpg');
    expect(args[args.indexOf('--save_file') + 1]).toBe('/out/scene.mp4');
    expect(args[args.indexOf('--prompt') + 1]).toContain('No overlay text');
  });
});

describe('official local voice (fail-closed)', () => {
  it('fails closed without binary, voice file or profile', async () => {
    const dir = await tempDir();
    const output = join(dir, 'line.wav');
    const line = { characterId: 'lead', text: 'O império é meu.' };
    await expect(
      new LocalVoiceSynthesizer({}).synthesize(line, output, {
        engine: 'piper',
        modelPath: join(dir, 'voz.onnx'),
      }),
    ).rejects.toThrow(/fail-closed/);
    await expect(
      new LocalVoiceSynthesizer({ piperCommand: 'piper' }).synthesize(
        line,
        output,
        undefined,
      ),
    ).rejects.toThrow(/sem perfil de voz/);
    const problems = await voiceProblems(
      { engine: 'kokoro' },
      { kokoroCommand: 'kokoro-local' },
    );
    expect(problems.join(' ')).toMatch(/voiceId/);
  });

  it('synthesizes through the Piper binary contract and attaches audio', async () => {
    const dir = await tempDir();
    // Fake piper binary honoring the official contract (stdin text,
    // -m model -f output) so the adapter path is proven without
    // downloading any third-party voice.
    const fakePiper = join(dir, 'piper');
    await writeFile(
      fakePiper,
      [
        '#!/usr/bin/env node',
        "const fs = require('node:fs');",
        'const args = process.argv.slice(2);',
        "const out = args[args.indexOf('-f') + 1];",
        "let text = '';",
        "process.stdin.on('data', (d) => (text += d));",
        "process.stdin.on('end', () => {",
        '  if (!text.trim()) process.exit(2);',
        "  fs.writeFileSync(out, 'RIFF-fake-wav-' + text.trim());",
        '});',
      ].join('\n'),
      { mode: 0o755 },
    );
    const voiceModel = join(dir, 'pt_BR-dono-medium.onnx');
    await writeFile(voiceModel, 'owner-voice-weights');
    await writeFile(`${voiceModel}.json`, '{}');
    const project: FilmProject = createProject({ title: 'Filme' });
    project.characters.push({
      id: 'lead',
      name: 'Lead',
      description: 'barba curta',
      references: [],
      voice: { engine: 'piper', modelPath: voiceModel },
    });
    const line: { characterId: string; text: string; audioPath?: string } = {
      characterId: 'lead',
      text: 'O império é meu.',
    };
    const output = join(dir, 'line.wav');
    await synthesizeDialogueLine(project, line, output, {
      piperCommand: fakePiper,
    });
    expect(line.audioPath).toBe(output);
    expect(await readFile(output, 'utf8')).toContain('O império é meu');
  });

  it('stores the voice profile in the library per character', async () => {
    const dir = await tempDir();
    const libraryPath = join(dir, 'library.json');
    await libraryAddCharacter(libraryPath, {
      id: 'lead',
      name: 'Lead',
      description: 'barba curta',
      references: [],
    });
    await librarySetCharacterVoice(libraryPath, 'lead', {
      engine: 'kokoro',
      voiceId: 'pm_dono',
      language: 'p',
    });
    const library = await loadLibrary(libraryPath);
    expect(library.characters[0].voice).toMatchObject({
      engine: 'kokoro',
      voiceId: 'pm_dono',
      language: 'p',
    });
    await expect(
      librarySetCharacterVoice(libraryPath, 'ghost', { engine: 'piper' }),
    ).rejects.toThrow(/not found/);
  });
});

describe('procedural official score', () => {
  it('generates a real non-silent track of the exact duration', async () => {
    const dir = await tempDir();
    const output = join(dir, 'score.wav');
    await generateProceduralScore({
      outputPath: output,
      durationSeconds: 6,
      mood: 'cinematico',
    });
    expect((await stat(output)).size).toBeGreaterThan(100_000);
    expect(await probeDurationSeconds(output)).toBeCloseTo(6, 0);
    const { stderr } = await execFileAsync('ffmpeg', [
      '-i',
      output,
      '-af',
      'volumedetect',
      '-f',
      'null',
      '-',
    ]).catch((error: { stderr?: string }) => ({
      stderr: String(error.stderr ?? ''),
    }));
    const mean = /mean_volume:\s*(-?[\d.]+) dB/.exec(stderr);
    expect(mean).not.toBeNull();
    expect(Number(mean?.[1])).toBeGreaterThan(-45);
  }, 60_000);

  it('owner track wins, missing owner track fails closed', async () => {
    const dir = await tempDir();
    const project = createProject({ title: 'Filme', targetDurationSeconds: 4 });
    project.cinema.musicPath = join(dir, 'missing.wav');
    await expect(ensureProjectScore(project, dir)).rejects.toThrow(
      /never silently replaces/,
    );
    project.cinema.musicPath = undefined;
    project.cinema.musicMood = 'tensao';
    const ensured = await ensureProjectScore(project, dir);
    expect(ensured.source).toBe('procedural');
    expect(project.cinema.musicPath).toContain('score-tensao.wav');
  }, 60_000);

  it('render mixes the procedural score with ducking by default', async () => {
    const dir = await tempDir();
    const image = join(dir, 'scene.png');
    await execFileAsync('ffmpeg', [
      '-y',
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=c=navy:s=176x320',
      '-frames:v',
      '1',
      image,
    ]);
    const image2 = join(dir, 'scene2.png');
    await execFileAsync('ffmpeg', [
      '-y',
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=c=darkred:s=176x320',
      '-frames:v',
      '1',
      image2,
    ]);
    const project = createProject({
      title: 'Filme',
      targetDurationSeconds: 4,
      width: 176,
      height: 320,
      fps: 12,
    });
    project.characters.push({
      id: 'lead',
      name: 'Lead',
      description: 'barba curta',
      references: [],
    });
    project.scenes.push(
      {
        id: 'scene-001',
        location: 'Escritório',
        action: 'Ele olha a cidade',
        durationSeconds: 2,
        characterIds: [],
        dialogue: [{ characterId: 'lead', text: 'Começou.' }],
        visual: { kind: 'image', path: image },
      },
      {
        id: 'scene-002',
        location: 'Rua',
        action: 'Ele caminha',
        durationSeconds: 2,
        characterIds: [],
        dialogue: [],
        visual: { kind: 'image', path: image2 },
      },
    );
    expect(project.cinema.musicPath).toBeUndefined();
    const result = await renderProject(project, {
      outputPath: join(dir, 'film.mp4'),
      workDir: join(dir, 'work'),
    });
    expect(result.durationSeconds).toBeCloseTo(4, 0);
    expect(project.cinema.musicPath).toContain('score-cinematico.wav');
    expect((await stat(project.cinema.musicPath ?? '')).size).toBeGreaterThan(
      0,
    );
  }, 60_000);

  it('renders with relative workDir/output (CLI --output filme.mp4)', async () => {
    const dir = await tempDir();
    const image = join(dir, 'scene.png');
    await execFileAsync('ffmpeg', [
      '-y',
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=c=teal:s=176x320',
      '-frames:v',
      '1',
      image,
    ]);
    const project = createProject({
      title: 'Filme',
      targetDurationSeconds: 2,
      width: 176,
      height: 320,
      fps: 12,
    });
    project.scenes.push({
      id: 'scene-001',
      location: 'Rua',
      action: 'Ele caminha',
      durationSeconds: 2,
      characterIds: [],
      dialogue: [],
      visual: { kind: 'image', path: image },
    });
    const previousCwd = process.cwd();
    process.chdir(dir);
    try {
      const result = await renderProject(project, {
        outputPath: 'filme.mp4',
        workDir: 'work',
      });
      expect(result.outputPath).toBe(join(dir, 'filme.mp4'));
      expect(result.durationSeconds).toBeCloseTo(2, 0);
      expect((await stat(join(dir, 'filme.mp4'))).size).toBeGreaterThan(0);
    } finally {
      process.chdir(previousCwd);
    }
  }, 60_000);
});
