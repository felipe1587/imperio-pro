/**
 * @license
 * Copyright 2026 Império Pro contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Scene } from "./types.js";
import { normalizeText } from "./validate.js";

export interface StoryBeat {
  location: string;
  action: string;
  characterIds?: string[];
  dialogue?: Scene["dialogue"];
  camera?: string;
}

/**
 * Builds a storyboard that reaches the target duration only with distinct
 * beats. If there are not enough distinct beats it fails closed instead of
 * repeating a scene to fill time.
 */
export function planStoryboard(
  beats: StoryBeat[],
  targetDurationSeconds: number,
  sceneDurationSeconds = 10,
): Scene[] {
  if (targetDurationSeconds <= 0 || sceneDurationSeconds <= 0) {
    throw new Error("Target and scene durations must be positive.");
  }
  const needed = Math.ceil(targetDurationSeconds / sceneDurationSeconds);
  const seen = new Set<string>();
  const distinct = beats.filter((beat) => {
    const key = `${normalizeText(beat.location)}|${normalizeText(beat.action)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (distinct.length < needed) {
    throw new Error(
      `Need ${needed} distinct scenes for ${targetDurationSeconds}s, ` +
        `but only ${distinct.length} distinct beats were supplied. ` +
        "Refusing to repeat scenes to fill duration.",
    );
  }
  return distinct.slice(0, needed).map((beat, index) => {
    const isLast = index === needed - 1;
    const duration = isLast
      ? targetDurationSeconds - sceneDurationSeconds * (needed - 1)
      : sceneDurationSeconds;
    return {
      id: `scene-${String(index + 1).padStart(3, "0")}`,
      location: beat.location,
      action: beat.action,
      durationSeconds: duration,
      characterIds: beat.characterIds ?? [],
      dialogue: beat.dialogue ?? [],
      ...(beat.camera ? { camera: beat.camera } : {}),
    };
  });
}
