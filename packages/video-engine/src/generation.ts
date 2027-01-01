/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from 'node:child_process';
import { mkdir, rename, rm, stat } from 'node:fs/promises';
import { basename, dirname, extname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { characterBrief, sha256File } from './characters.js';
import {
  averageHash,
  findDuplicateFrames,
  frameSignature,
  hammingDistance,
  signatureDistance,
} from './ffmpeg.js';
import {
  continuityBrief,
  validateProductionContinuity,
  type ProductionLibrary,
} from './library.js';
import { requireUsableModel, type LocalModel } from './models.js';
import type { Character, FilmProject, Scene, ShotSize } from './types.js';

const execFileAsync = promisify(execFile);

/** Maximum time allowed for a local model to generate one scene. */
export const DEFAULT_GENERATION_TIMEOUT_MS = 30 * 60 * 1000;

interface MediaProbe {
  streams?: Array<{ codec_type?: string }>;
  format?: { duration?: string };
}

/** Rejects empty, corrupt or non-video output before it enters a project. */
export async function verifyGeneratedVideo(
  path: string,
  ffprobePath = 'ffprobe',
): Promise<{ durationSeconds: number }> {
  const info = await stat(path).catch(() => undefined);
  if (!info?.isFile() || info.size === 0) {
    throw new Error(`Generator produced no usable file at ${path}.`);
  }
  const { stdout } = await execFileAsync(
    ffprobePath,
    [
      '-v', 'error',
      '-show_entries', 'stream=codec_type:format=duration',
      '-of', 'json',
      path,
    ],
    { maxBuffer: 1024 * 1024, windowsHide: true },
  );
  let probe: MediaProbe;
  try {
    probe = JSON.parse(stdout) as MediaProbe;
  } catch {
    throw new Error(`ffprobe returned invalid metadata for ${path}.`);
  }
  if (!probe.streams?.some((stream) => stream.codec_type === 'video')) {
    throw new Error(`Generated artifact has no video stream: ${path}.`);
  }
  const durationSeconds = Number(probe.format?.duration);
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new Error(`Generated video has an invalid duration: ${path}.`);
  }
  return { durationSeconds };
}


/**
 * Local AI scene generation: prompt + multiple character reference images
 * + consistency brief (face/hair/build/wardrobe) handed to the owner's
 * registered local model command. Fail-closed: no registered model, no
 * weights, no generation — and the engine never downloads or picks one.
 */
function inferShotSize(scene: Scene): ShotSize {
  if (scene.shotSize) return scene.shotSize;
  if (scene.characterIds.length > 1) return 'two-shot';
  if (scene.characterIds.length === 1) {
    return scene.dialogue.length > 0 ? 'medium' : 'wide';
  }
  return 'establishing';
}

export interface CinematicShotPlan {
  shotSize: 'establishing' | 'wide' | 'medium' | 'close-up' | 'two-shot';
  composition: string;
  cameraMovement: string;
  lighting: string;
  colorTreatment: string;
  focus: string;
  continuity: string[];
}

/**
 * Converts the project's existing scene and cinema controls into a
 * repeatable visual direction. This is a planning contract, not a second
 * renderer: the registered local generator receives it as part of the brief.
 */
export function buildCinematicShotPlan(
  project: FilmProject,
  scene: Scene,
): CinematicShotPlan {
  const characterCount = scene.characterIds.length;
  const shotSize = inferShotSize(scene);
  const cameraMovement =
    scene.camera?.trim() ||
    scene.cameraMove ||
    project.cinema.cameraMove;
  const grade = scene.colorGrade ?? project.cinema.colorGrade;
  const lightingByGrade: Record<string, string> = {
    none: 'Natural motivated lighting; preserve realistic exposure.',
    cinematic: 'Shape the subject with motivated key light and controlled shadows.',
    noir: 'High-contrast low-key lighting with deliberate shadow separation.',
    warm: 'Warm practical sources and soft amber highlights.',
    cold: 'Cool ambient fill with restrained highlights.',
    vintage: 'Soft contrast, gentle highlights and period-inspired warmth.',
  };
  const colorByGrade: Record<string, string> = {
    none: 'Neutral color; preserve source white balance.',
    cinematic: 'Cinematic contrast with restrained saturation.',
    noir: 'Monochrome noir tonal treatment.',
    warm: 'Warm highlights and natural skin tones.',
    cold: 'Cool shadows while preserving believable skin tones.',
    vintage: 'Subtle vintage palette without crushing detail.',
  };
  const composition =
    characterCount > 1
      ? 'Keep all speaking characters readable; preserve eyelines and screen direction.'
      : characterCount === 1
        ? 'Keep the protagonist visually dominant with clean headroom and readable eyeline.'
        : 'Establish geography, depth and the important environmental detail before action.';
  const focus =
    characterCount > 0
      ? 'Prioritize the active character and keep face, wardrobe and reference identity stable.'
      : 'Prioritize the story-relevant environmental subject and spatial depth.';
  return {
    shotSize,
    composition,
    cameraMovement,
    lighting: lightingByGrade[grade] ?? lightingByGrade.cinematic,
    colorTreatment: colorByGrade[grade] ?? colorByGrade.cinematic,
    focus,
    continuity: [
      'Maintain the same screen direction and spatial geography across adjacent shots.',
      'Do not change character identity, age, hair, body proportions or wardrobe from references.',
      'Keep props and environmental state consistent with the established scene continuity.',
      'Use motion motivated by the action; avoid unrelated camera movement.',
    ],
  };
}

export interface GenerationBrief {
  prompt: string;
  shotPlan: CinematicShotPlan;
  scene: Scene;
  characters: Array<{
    id: string;
    brief: string;
    referenceImages: string[];
    referenceHashes: Array<string | null>;
  }>;
  setting: {
    id: string;
    name: string;
    description: string;
    references: string[];
    referenceHashes: Array<string | null>;
  } | null;
  continuity: string;
  rules: string[];
  width: number;
  height: number;
  fps: number;
  durationSeconds: number;
}

export function buildGenerationBrief(
  project: FilmProject,
  scene: Scene,
  library?: ProductionLibrary,
): GenerationBrief {
  const characters: Character[] = project.characters.filter((character) =>
    scene.characterIds.includes(character.id),
  );
  const shotPlan = buildCinematicShotPlan(project, scene);
  const shotSize = shotPlan.shotSize;
  const setting = library?.settings.find((entry) =>
    [entry.id, entry.name].some(
      (value) => value.trim().toLowerCase() === scene.location.trim().toLowerCase(),
    ),
  );
  const canonicalCharacters = characters.map((character) => {
    const canonical = library?.characters.find((entry) => entry.id === character.id) ?? character;
    const wardrobes = library?.wardrobes.filter((entry) => entry.characterId === character.id) ?? [];
    const wardrobeBrief = wardrobes.map((entry) =>
      `Registered wardrobe ${entry.name}: ${entry.description}`,
    );
    return {
      id: character.id,
      brief: [characterBrief(canonical), ...wardrobeBrief].join('\n'),
      referenceImages: canonical.references.map((reference) => reference.path),
      referenceHashes: canonical.references.map((reference) => reference.sha256 ?? null),
    };
  });
  return {
    prompt:
      `${scene.location}. ${scene.action}. ` +
      `Shot: ${shotPlan.shotSize}. Composition: ${shotPlan.composition}. ` +
      `Camera: ${shotPlan.cameraMovement}. Lighting: ${shotPlan.lighting}. ` +
      `Color: ${shotPlan.colorTreatment}. Focus: ${shotPlan.focus}. ` +
      (setting ? `Canonical setting: ${setting.name}. ${setting.description}. ` : ''),
    shotPlan,
    scene: { ...scene, shotSize },
    characters: canonicalCharacters,
    setting: setting
      ? {
          id: setting.id,
          name: setting.name,
          description: setting.description,
          references: setting.references.map((reference) => reference.path),
          referenceHashes: setting.references.map((reference) => reference.sha256 ?? null),
        }
      : null,
    continuity: library ? continuityBrief(library) : '',
    rules: [
      'No overlay text, titles, season or episode labels in the image.',
      'Dialogue must not speak the project title, season or episode.',
      'Preserve canonical face, hair, build, wardrobe and registered visual references.',
      'Preserve the canonical setting, its layout and registered environmental references.',
      'Respect the character state and continuity facts supplied by the production library.',
      'This scene must be visually distinct from every other scene.',
      ...shotPlan.continuity,
    ],
    width: project.width,
    height: project.height,
    fps: project.fps,
    durationSeconds: scene.durationSeconds,
  };
}

export interface GeneratedScene {
  sceneId: string;
  outputPath: string;
  sha256: string;
  modelId: string;
}

/**
 * Runs the registered local model command for one scene. The command
 * receives the JSON brief path content as an argument plus the output
 * path, exactly like the earlier adapter port, but only after the model
 * registry verification passes.
 */
export async function generateSceneWithModel(
  project: FilmProject,
  scene: Scene,
  options: {
    registryPath: string;
    modelId: string;
    outputPath: string;
    library?: ProductionLibrary;
    signal?: AbortSignal;
    /** Per-scene process deadline; defaults to 30 minutes. */
    timeoutMs?: number;
    ffprobePath?: string;
  },
): Promise<GeneratedScene> {
  if (options.library) {
    const continuityIssues = await validateProductionContinuity(project, options.library);
    if (continuityIssues.length > 0) {
      throw new Error(
        'Scene generation blocked by production continuity rules: ' +
          continuityIssues.map((issue) => issue.message).join('; '),
      );
    }
  }
  const model: LocalModel = await requireUsableModel(
    options.registryPath,
    options.modelId,
    'video',
  );
  const timeoutMs = options.timeoutMs ?? DEFAULT_GENERATION_TIMEOUT_MS;
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new Error('Generation timeout must be a positive finite number.');
  }
  if (options.signal?.aborted) {
    throw new Error('Scene generation cancelled before the model was started.');
  }
  const brief = buildGenerationBrief(project, scene, options.library);
  await mkdir(dirname(options.outputPath), { recursive: true });
  // Keep partial model output out of the project. Only publish the final
  // path after ffprobe proves that the staged artifact is a valid video.
  const extension = extname(options.outputPath) || '.mp4';
  const stagingPath = join(
    dirname(options.outputPath),
    `.${basename(options.outputPath, extension)}.${randomUUID()}.partial${extension}`,
  );
  try {
    await execFileAsync(
      model.command,
      [...(model.args ?? []), JSON.stringify(brief), stagingPath],
      {
        signal: options.signal,
        timeout: timeoutMs,
        maxBuffer: 16 * 1024 * 1024,
        windowsHide: true,
      },
    );
    if (options.signal?.aborted) {
      throw new Error('Scene generation cancelled after the model finished.');
    }
    await verifyGeneratedVideo(stagingPath, options.ffprobePath);
    await rename(stagingPath, options.outputPath);
  } catch (error) {
    if (options.signal?.aborted) {
      throw new Error('Scene generation cancelled; partial output discarded.');
    }
    if (
      error instanceof Error &&
      'killed' in error &&
      (error as NodeJS.ErrnoException & { killed?: boolean }).killed
    ) {
      throw new Error(
        `Scene generation exceeded its ${timeoutMs}ms deadline; partial output discarded.`,
        { cause: error },
      );
    }
    throw error;
  } finally {
    await rm(stagingPath, { force: true }).catch(() => undefined);
  }
  return {
    sceneId: scene.id,
    outputPath: options.outputPath,
    sha256: await sha256File(options.outputPath),
    modelId: model.id,
  };
}

/**
 * Anti-duplication across generated scenes: identical files, near-equal
 * first frames (image) and near-equal frame-to-frame motion signatures
 * are flagged so a generated film never repeats a scene in disguise.
 */
export async function findDuplicateGeneratedScenes(
  sceneFiles: string[],
  ffmpegPath = 'ffmpeg',
): Promise<Array<{ first: string; second: string; reason: string }>> {
  const duplicates: Array<{ first: string; second: string; reason: string }> =
    [];
  const hashes = new Map<string, string>();
  for (const file of sceneFiles) hashes.set(file, await sha256File(file));
  for (let i = 0; i < sceneFiles.length; i++) {
    for (let j = i + 1; j < sceneFiles.length; j++) {
      if (hashes.get(sceneFiles[i]) === hashes.get(sceneFiles[j])) {
        duplicates.push({
          first: sceneFiles[i],
          second: sceneFiles[j],
          reason: 'identical file hash',
        });
      }
    }
  }
  const frames = await extractFirstFrames(sceneFiles, ffmpegPath);
  const frameDuplicates = await findDuplicateFrames(
    frames.map((entry) => entry.frame),
    4,
    ffmpegPath,
  );
  for (const duplicate of frameDuplicates) {
    const first = frames.find((entry) => entry.frame === duplicate.first);
    const second = frames.find((entry) => entry.frame === duplicate.second);
    if (first && second) {
      duplicates.push({
        first: first.scene,
        second: second.scene,
        reason: 'near-duplicate image',
      });
    }
  }
  // Motion signature: distance between first and last frame signatures.
  const motions: Array<{ file: string; signature: Buffer }> = [];
  for (const file of sceneFiles) {
    const first = await frameAt(file, 0, ffmpegPath);
    const last = await frameAt(file, -1, ffmpegPath);
    const firstSignature = await frameSignature(first, ffmpegPath);
    const lastSignature = await frameSignature(last, ffmpegPath);
    const motion = Buffer.alloc(firstSignature.length);
    for (let index = 0; index < motion.length; index++) {
      motion[index] = Math.abs(firstSignature[index] - lastSignature[index]);
    }
    motions.push({ file, signature: motion });
  }
  for (let i = 0; i < motions.length; i++) {
    for (let j = i + 1; j < motions.length; j++) {
      if (
        signatureDistance(motions[i].signature, motions[j].signature) <= 2 &&
        hammingDistance(
          await averageHash(await frameAt(motions[i].file, 0, ffmpegPath)),
          await averageHash(await frameAt(motions[j].file, 0, ffmpegPath)),
        ) <= 8
      ) {
        duplicates.push({
          first: motions[i].file,
          second: motions[j].file,
          reason: 'near-duplicate movement',
        });
      }
    }
  }
  return duplicates;
}

async function frameAt(
  videoPath: string,
  atSeconds: number,
  ffmpegPath: string,
): Promise<string> {
  const frame = `${videoPath}.frame-${atSeconds}.jpg`;
  const args = ['-y', '-v', 'error'];
  if (atSeconds >= 0) args.push('-ss', String(atSeconds));
  else args.push('-sseof', '-0.1');
  args.push('-i', videoPath, '-frames:v', '1', frame);
  await execFileAsync(ffmpegPath, args);
  return frame;
}

async function extractFirstFrames(
  sceneFiles: string[],
  ffmpegPath: string,
): Promise<Array<{ scene: string; frame: string }>> {
  const frames = [];
  for (const scene of sceneFiles) {
    frames.push({ scene, frame: await frameAt(scene, 0, ffmpegPath) });
  }
  return frames;
}
