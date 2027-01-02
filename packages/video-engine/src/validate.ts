/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { FilmProject, ShotSize, CameraMove } from './types.js';
import { validateVisualAnchors } from './visualContinuity.js';
import { validateSpatialScene } from './spatial3d.js';

export interface ValidationIssue {
  code: string;
  message: string;
  sceneId?: string;
}

export interface ValidationReport {
  ok: boolean;
  totalDurationSeconds: number;
  issues: ValidationIssue[];
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const SHOT_SIZES = new Set<ShotSize>([
  'establishing',
  'wide',
  'medium',
  'close-up',
  'two-shot',
]);
const CAMERA_MOVES = new Set<CameraMove>([
  'static',
  'dolly-in',
  'dolly-out',
  'pan-left',
  'pan-right',
  'tilt-up',
  'tilt-down',
]);

const LABEL_PATTERNS = [
  /\btemporada\s*\d+\b/,
  /\bepisodio\s*\d+\b/,
  /\bseason\s*\d+\b/,
  /\bepisode\s*\d+\b/,
  /\bsim bora\b/,
];

export function validateProject(project: FilmProject): ValidationReport {
  const issues: ValidationIssue[] = [];
  const add = (code: string, message: string, sceneId?: string) =>
    issues.push({ code, message, ...(sceneId ? { sceneId } : {}) });

  if (!project.title.trim()) add('title', 'Project title is empty.');
  if (
    !Number.isFinite(project.targetDurationSeconds) ||
    project.targetDurationSeconds <= 0
  ) {
    add('target', 'Target duration must be positive.');
  }
  if (
    ![project.width, project.height, project.fps].every(Number.isFinite) ||
    project.width <= 0 ||
    project.height <= 0 ||
    project.fps <= 0
  ) {
    add('format', 'Width, height and fps must be positive.');
  }

  for (const issue of validateVisualAnchors(project))
    add('visual-anchor', issue);

  const characterIds = new Set<string>();
  for (const character of project.characters) {
    if (characterIds.has(character.id)) {
      add('character-duplicate', `Duplicate character id: ${character.id}`);
    }
    characterIds.add(character.id);
    if (!character.id.trim() || !character.name.trim()) {
      add(
        'character-identity',
        `Character identity is incomplete: ${character.id || '(empty id)'}`,
      );
    }
    for (const reference of character.references) {
      if (!reference.path.trim())
        add(
          'character-reference',
          `Character ${character.id} has an empty reference path.`,
        );
      if (reference.sha256 && !/^[a-f0-9]{64}$/i.test(reference.sha256)) {
        add(
          'character-reference-hash',
          `Character ${character.id} has an invalid reference hash.`,
        );
      }
    }
    if (!character.description.trim()) {
      add(
        'character-description',
        `Character ${character.id} needs a visual description for consistency.`,
      );
    }
  }

  const sceneIds = new Set<string>();
  const sceneKeys = new Map<string, string>();
  const visualHashes = new Map<string, string>();
  const forbiddenTerms = [
    ...project.rules.forbiddenSpokenTerms,
    ...(project.rules.forbidSpokenLabels ? [project.title] : []),
  ]
    .map(normalizeText)
    .filter((term) => term.length >= 3);

  let total = 0;
  for (const scene of project.scenes) {
    total += scene.durationSeconds;
    if (!scene.id.trim()) add('scene-id', 'Scene id is empty.', scene.id);
    if (!Number.isFinite(scene.durationSeconds))
      add('scene-duration-finite', 'Scene duration must be finite.', scene.id);
    if (scene.shotSize && !SHOT_SIZES.has(scene.shotSize))
      add(
        'shot-size',
        `Scene ${scene.id} has an unsupported shot size.`,
        scene.id,
      );
    if (scene.cameraMove && !CAMERA_MOVES.has(scene.cameraMove))
      add(
        'camera-move',
        `Scene ${scene.id} has an unsupported camera move.`,
        scene.id,
      );
    if (scene.camera !== undefined && !scene.camera.trim())
      add(
        'camera-empty',
        `Scene ${scene.id} has an empty camera direction.`,
        scene.id,
      );
    if (sceneIds.has(scene.id)) {
      add('scene-duplicate-id', `Duplicate scene id: ${scene.id}`, scene.id);
    }
    sceneIds.add(scene.id);
    if (scene.durationSeconds <= 0 || scene.durationSeconds > 120) {
      add(
        'scene-duration',
        `Scene ${scene.id} duration must be in (0, 120] seconds.`,
        scene.id,
      );
    }
    if (scene.visual && scene.spatialScene)
      add(
        'scene-visual-exclusive',
        `Scene ${scene.id} cannot define both visual media and a native spatial scene.`,
        scene.id,
      );
    if (scene.spatialScene) {
      for (const issue of validateSpatialScene(scene.spatialScene))
        add('spatial-scene', issue, scene.id);
      for (const keyframe of scene.spatialScene.camera.keyframes ?? []) {
        if (keyframe.timeSeconds > scene.durationSeconds)
          add(
            'camera-keyframe-range',
            `Camera keyframe at ${keyframe.timeSeconds}s exceeds scene ${scene.id} duration (${scene.durationSeconds}s).`,
            scene.id,
          );
      }
    }
    if (!scene.location.trim() || !scene.action.trim()) {
      add(
        'scene-beat',
        `Scene ${scene.id} needs a location and an action.`,
        scene.id,
      );
    }
    if (project.rules.forbidOverlayText && scene.overlayText?.trim()) {
      add(
        'overlay-text',
        `Scene ${scene.id} has overlay text, which the film rules forbid.`,
        scene.id,
      );
    }
    for (const id of scene.characterIds) {
      if (!characterIds.has(id)) {
        add(
          'scene-character',
          `Scene ${scene.id} references unknown character ${id}.`,
          scene.id,
        );
      }
    }
    if (project.rules.forbidDuplicateScenes) {
      const key = `${normalizeText(scene.location)}|${normalizeText(scene.action)}`;
      const previous = sceneKeys.get(key);
      if (previous) {
        add(
          'scene-duplicate',
          `Scene ${scene.id} duplicates the location/action of ${previous}.`,
          scene.id,
        );
      } else {
        sceneKeys.set(key, scene.id);
      }
      const hash = scene.visual?.sha256;
      if (hash) {
        const previousVisual = visualHashes.get(hash);
        if (previousVisual) {
          add(
            'visual-duplicate',
            `Scene ${scene.id} reuses the visual of ${previousVisual}.`,
            scene.id,
          );
        } else {
          visualHashes.set(hash, scene.id);
        }
      }
    }
    for (const line of scene.dialogue) {
      if (
        (line.startSeconds !== undefined || line.endSeconds !== undefined) &&
        (line.startSeconds === undefined ||
          line.endSeconds === undefined ||
          !Number.isFinite(line.startSeconds) ||
          !Number.isFinite(line.endSeconds) ||
          line.startSeconds < 0 ||
          line.endSeconds <= line.startSeconds ||
          line.endSeconds > scene.durationSeconds)
      )
        add(
          'dialogue-timing',
          'Dialogue timing must be a valid scene-relative interval.',
          scene.id,
        );
      let previousVisemeTime = -Infinity;
      for (const cue of line.visemes ?? []) {
        if (
          !Number.isFinite(cue.timeSeconds) ||
          cue.timeSeconds < 0 ||
          cue.timeSeconds > scene.durationSeconds ||
          cue.timeSeconds <= previousVisemeTime ||
          (line.startSeconds !== undefined &&
            cue.timeSeconds < line.startSeconds) ||
          (line.endSeconds !== undefined &&
            cue.timeSeconds > line.endSeconds) ||
          (cue.weight !== undefined &&
            (!Number.isFinite(cue.weight) || cue.weight < 0 || cue.weight > 1))
        ) {
          add(
            'dialogue-viseme',
            'Viseme cues must be ordered, inside the dialogue interval and have weights in 0..1.',
            scene.id,
          );
          break;
        }
        previousVisemeTime = cue.timeSeconds;
      }
      if (!characterIds.has(line.characterId)) {
        add(
          'dialogue-character',
          `Dialogue in ${scene.id} references unknown character ${line.characterId}.`,
          scene.id,
        );
      }
      const spoken = normalizeText(line.text);
      if (
        project.rules.forbidSpokenLabels &&
        LABEL_PATTERNS.some((pattern) => pattern.test(spoken))
      ) {
        add(
          'spoken-label',
          `Dialogue in ${scene.id} speaks a season/episode label.`,
          scene.id,
        );
      }
      for (const term of forbiddenTerms) {
        if (spoken.includes(term)) {
          add(
            'spoken-forbidden',
            `Dialogue in ${scene.id} speaks a forbidden term.`,
            scene.id,
          );
          break;
        }
      }
    }
  }

  if (project.cinema.subtitles === 'burn' && project.rules.forbidOverlayText) {
    add(
      'subtitles-burn',
      'Burned subtitles are overlay text and the film rules forbid them; use sidecar or turn subtitles off.',
    );
  }
  if (
    project.cinema.transitionSeconds < 0 ||
    project.cinema.transitionSeconds > 5
  ) {
    add('transition', 'Transition duration must be between 0 and 5 seconds.');
  }
  if (project.scenes.length === 0) {
    add('scenes-empty', 'Project has no scenes.');
  }
  if (Math.abs(total - project.targetDurationSeconds) > 0.5) {
    add(
      'duration-target',
      `Scenes total ${total}s but the target is ${project.targetDurationSeconds}s. ` +
        'Add distinct scenes; never fill time by repeating a scene.',
    );
  }

  return { ok: issues.length === 0, totalDurationSeconds: total, issues };
}
