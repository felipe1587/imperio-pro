/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { createHash } from 'node:crypto';
import type {
  CameraMove,
  CinemaSettings,
  ColorGradePreset,
  FilmProject,
  Scene,
  ShotSize,
} from './types.js';

export function gradeFilter(grade: ColorGradePreset): string {
  switch (grade) {
    case 'cinematic':
      return 'eq=contrast=1.08:saturation=1.05,curves=all=0/0 0.25/0.22 0.75/0.8 1/1';
    case 'noir':
      return 'hue=s=0,eq=contrast=1.25:brightness=-0.03';
    case 'warm':
      return 'colorbalance=rs=0.12:gs=0.04:bs=-0.1,eq=saturation=1.1';
    case 'cold':
      return 'colorbalance=rs=-0.08:gs=0.02:bs=0.14,eq=contrast=1.05';
    case 'vintage':
      return 'curves=vintage,eq=saturation=0.85:contrast=0.98';
    case 'none':
    default:
      return 'null';
  }
}

export function cameraFilter(
  move: CameraMove,
  width: number,
  height: number,
  fps: number,
  durationSeconds: number,
  shotSize?: ShotSize,
  stillImage = true,
): string {
  const frames = Math.max(1, Math.round(durationSeconds * fps));
  const framing =
    shotSize === 'close-up'
      ? 1.25
      : shotSize === 'medium'
        ? 1.1
        : shotSize === 'two-shot'
          ? 1.04
          : 1;
  const sourceWidth = Math.ceil((width * 2 * framing) / 2) * 2;
  const sourceHeight = Math.ceil((height * 2 * framing) / 2) * 2;
  const base = `scale=${sourceWidth}:${sourceHeight}:force_original_aspect_ratio=increase,crop=${sourceWidth}:${sourceHeight}`;
  const outputFrames = stillImage ? frames : 1;
  const zoompan = (z: string, x: string, y: string) =>
    `${base},zoompan=z='${z}':x='${x}':y='${y}':d=${outputFrames}:s=${width}x${height}:fps=${fps}`;
  switch (move) {
    case 'static':
      return `scale=${Math.ceil((width * framing) / 2) * 2}:${Math.ceil((height * framing) / 2) * 2}:force_original_aspect_ratio=increase,crop=${width}:${height},fps=${fps}`;
    case 'dolly-in':
      return zoompan(
        'min(zoom+0.0012,1.18)',
        'iw/2-(iw/zoom/2)',
        'ih/2-(ih/zoom/2)',
      );
    case 'dolly-out':
      return zoompan(
        'max(1.18-0.0012*on,1)',
        'iw/2-(iw/zoom/2)',
        'ih/2-(ih/zoom/2)',
      );
    case 'pan-left':
      return zoompan(
        '1.15',
        `(iw-iw/zoom)*(1-on/${frames})`,
        'ih/2-(ih/zoom/2)',
      );
    case 'pan-right':
      return zoompan('1.15', `(iw-iw/zoom)*on/${frames}`, 'ih/2-(ih/zoom/2)');
    case 'tilt-up':
      return zoompan(
        '1.15',
        'iw/2-(iw/zoom/2)',
        `(ih-ih/zoom)*(1-on/${frames})`,
      );
    case 'tilt-down':
    default:
      return zoompan('1.15', 'iw/2-(iw/zoom/2)', `(ih-ih/zoom)*on/${frames}`);
  }
}

export function sceneVideoFilter(
  project: FilmProject,
  scene: Scene,
  options: { applyTransitionFade?: boolean } = {},
): string {
  const cinema: CinemaSettings = project.cinema;
  const filters: string[] = [];
  if (scene.spatialScene || scene.visual?.kind === 'image') {
    filters.push(
      cameraFilter(
        scene.spatialScene ? 'static' : (scene.cameraMove ?? cinema.cameraMove),
        project.width,
        project.height,
        project.fps,
        scene.durationSeconds,
        scene.shotSize,
      ),
    );
  } else {
    // Apply the same camera and framing vocabulary to moving footage.
    // d=1 in cameraFilter preserves one output frame per input frame.
    filters.push(
      cameraFilter(
        scene.cameraMove ?? cinema.cameraMove,
        project.width,
        project.height,
        project.fps,
        scene.durationSeconds,
        scene.shotSize,
        false,
      ),
    );
  }
  filters.push(gradeFilter(scene.colorGrade ?? cinema.colorGrade));
  if (cinema.lutPath) {
    filters.push(`lut3d=file='${cinema.lutPath.replace(/'/g, "\\'")}'`);
  }
  filters.push(
    `eq=brightness=${cinema.brightness}:contrast=${cinema.contrast}:saturation=${cinema.saturation}`,
  );
  if (cinema.vignette) filters.push('vignette=PI/5');
  if (cinema.filmGrain) filters.push('noise=alls=6:allf=t+u');
  const transition = scene.transition ?? cinema.transition;
  if (
    transition !== 'cut' &&
    cinema.transitionSeconds > 0 &&
    options.applyTransitionFade !== false
  ) {
    const fadeOutStart = Math.max(
      0,
      scene.durationSeconds - cinema.transitionSeconds,
    );
    const color = transition === 'fadeblack' ? ':color=black' : '';
    filters.push(
      `fade=t=in:st=0:d=${cinema.transitionSeconds}${color}`,
      `fade=t=out:st=${fadeOutStart}:d=${cinema.transitionSeconds}${color}`,
    );
  }
  filters.push('format=yuv420p');
  return filters.join(',');
}

function srtTime(seconds: number): string {
  const ms = Math.round((seconds % 1) * 1000);
  const total = Math.floor(seconds);
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)},${pad(ms, 3)}`;
}

/** Builds an optional SRT sidecar. Subtitles stay off unless requested. */
export function buildSrt(project: FilmProject): string {
  const entries: string[] = [];
  let cursor = 0;
  let index = 1;
  for (const scene of project.scenes) {
    const lines = scene.dialogue.filter((line) => line.text.trim());
    lines.forEach((line, lineIndex) => {
      const start =
        cursor +
        (scene.durationSeconds / Math.max(1, lines.length)) * lineIndex;
      const end =
        cursor +
        (scene.durationSeconds / Math.max(1, lines.length)) * (lineIndex + 1);
      entries.push(
        `${index++}\n${srtTime(start)} --> ${srtTime(end)}\n${line.text}\n`,
      );
    });
    cursor += scene.durationSeconds;
  }
  return entries.join('\n');
}

/** Stable fingerprint of everything that affects one rendered scene. */
export function sceneCheckpointKey(project: FilmProject, scene: Scene): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        engineVersion: 3,
        width: project.width,
        height: project.height,
        fps: project.fps,
        cinema: project.cinema,
        scene,
      }),
    )
    .digest('hex');
}

export interface CrossfadePlan {
  /** ffmpeg xfade transition name. */
  transition: 'fade' | 'fadeblack';
  durationSeconds: number;
  /** xfade offset for each join between consecutive scenes. */
  offsets: number[];
}

/**
 * Plans a real crossfade between scenes. Every scene except the last is
 * padded by the transition duration before joining, so the assembled film
 * keeps exactly the sum of the scene durations.
 */
export function crossfadePlan(project: FilmProject): CrossfadePlan | undefined {
  const { transition, transitionSeconds } = project.cinema;
  if (
    transition === 'cut' ||
    transitionSeconds <= 0 ||
    project.scenes.length < 2
  ) {
    return undefined;
  }
  const offsets: number[] = [];
  let cursor = 0;
  for (let index = 0; index < project.scenes.length - 1; index++) {
    cursor += project.scenes[index].durationSeconds;
    offsets.push(cursor);
  }
  return {
    transition: transition === 'fadeblack' ? 'fadeblack' : 'fade',
    durationSeconds: transitionSeconds,
    offsets,
  };
}
