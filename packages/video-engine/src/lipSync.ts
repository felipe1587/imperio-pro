/**
 * @license
 * Copyright 2027 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import type { FilmProject, DialogueLine, VisemeName } from './types.js';
export interface LipSyncCue {
  timeSeconds: number;
  characterId: string;
  dialogueIndex: number;
  viseme: VisemeName;
  weight: number;
}
export interface ProjectLipSyncTimeline {
  basis: 'authored-viseme-cues';
  cues: LipSyncCue[];
  unmappedDialogue: Array<{
    sceneId: string;
    dialogueIndex: number;
    characterId: string;
  }>;
  durationSeconds: number;
  ready: boolean;
}
export function compileDialogueLipSync(
  line: DialogueLine,
  characterId: string,
  dialogueIndex: number,
): LipSyncCue[] {
  return (line.visemes ?? []).map((c) => ({
    timeSeconds: c.timeSeconds,
    characterId,
    dialogueIndex,
    viseme: c.viseme,
    weight: Math.max(0, Math.min(1, c.weight ?? 1)),
  }));
}
export function compileProjectLipSync(
  project: FilmProject,
): ProjectLipSyncTimeline {
  const cues: LipSyncCue[] = [];
  const unmappedDialogue: Array<{
    sceneId: string;
    dialogueIndex: number;
    characterId: string;
  }> = [];
  let cursor = 0;
  for (const scene of project.scenes) {
    scene.dialogue.forEach((line, index) => {
      const local = compileDialogueLipSync(line, line.characterId, index);
      if (local.length)
        cues.push(
          ...local.map((c) => ({ ...c, timeSeconds: c.timeSeconds + cursor })),
        );
      else if (line.audioPath || line.text.trim())
        unmappedDialogue.push({
          sceneId: scene.id,
          dialogueIndex: index,
          characterId: line.characterId,
        });
    });
    cursor += scene.durationSeconds;
  }
  cues.sort(
    (a, b) =>
      a.timeSeconds - b.timeSeconds ||
      a.characterId.localeCompare(b.characterId),
  );
  return {
    basis: 'authored-viseme-cues',
    cues,
    unmappedDialogue,
    durationSeconds: cursor,
    ready: unmappedDialogue.length === 0,
  };
}
