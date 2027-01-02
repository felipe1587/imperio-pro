/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from 'node:child_process';
import { access, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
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

export interface GenerationBrief {
  prompt: string;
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
  const shotSize = inferShotSize(scene);
  const setting = library?.settings.find((entry) =>
    [entry.id, entry.name].some(
      (value) =>
        value.trim().toLowerCase() === scene.location.trim().toLowerCase(),
    ),
  );
  const canonicalCharacters = characters.map((character) => {
    const canonical =
      library?.characters.find((entry) => entry.id === character.id) ??
      character;
    const wardrobes =
      library?.wardrobes.filter(
        (entry) => entry.characterId === character.id,
      ) ?? [];
    const wardrobeBrief = wardrobes.map(
      (entry) => `Registered wardrobe ${entry.name}: ${entry.description}`,
    );
    return {
      id: character.id,
      brief: [characterBrief(canonical), ...wardrobeBrief].join('\n'),
      referenceImages: canonical.references.map((reference) => reference.path),
      referenceHashes: canonical.references.map(
        (reference) => reference.sha256 ?? null,
      ),
    };
  });
  return {
    prompt:
      `${scene.location}. ${scene.action}. ` +
      `Shot: ${shotSize}. Camera: ${scene.camera ?? scene.cameraMove ?? project.cinema.cameraMove}. ` +
      (setting
        ? `Canonical setting: ${setting.name}. ${setting.description}. `
        : ''),
    scene: { ...scene, shotSize },
    characters: canonicalCharacters,
    setting: setting
      ? {
          id: setting.id,
          name: setting.name,
          description: setting.description,
          references: setting.references.map((reference) => reference.path),
          referenceHashes: setting.references.map(
            (reference) => reference.sha256 ?? null,
          ),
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
  },
): Promise<GeneratedScene> {
  if (options.library) {
    const continuityIssues = await validateProductionContinuity(
      project,
      options.library,
    );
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
  const brief = buildGenerationBrief(project, scene, options.library);
  await mkdir(dirname(options.outputPath), { recursive: true });
  await execFileAsync(
    model.command,
    [...(model.args ?? []), JSON.stringify(brief), options.outputPath],
    { signal: options.signal, maxBuffer: 16 * 1024 * 1024 },
  );
  await access(options.outputPath);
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
