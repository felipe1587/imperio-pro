/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { sha256File } from './characters.js';
import type {
  Character,
  CharacterVoiceProfile,
  FilmProject,
  Scene,
} from './types.js';

/**
 * Permanent production library: characters, settings and wardrobes that
 * outlive a single project, episode history, continuity state carried
 * across projects/seasons, and per-scene approval control. Stored as one
 * local JSON file owned by this package; nothing leaves the machine.
 */
export interface LibrarySetting {
  id: string;
  name: string;
  description: string;
  references: Array<{ path: string; sha256?: string }>;
}

export interface LibraryWardrobe {
  id: string;
  name: string;
  description: string;
  characterId?: string;
}

export interface EpisodeRecord {
  projectTitle: string;
  projectPath: string;
  outputPath?: string;
  durationSeconds?: number;
  finishedAt: string;
  note?: string;
}

export interface ContinuityState {
  /** Free-form facts that must stay true across projects/seasons. */
  facts: string[];
  /** Last known state per character id (location, wardrobe, condition). */
  characterState: Record<string, string>;
  updatedAt: string;
}

export type SceneApproval = 'pending' | 'approved' | 'rejected';

export interface ProductionLibrary {
  version: 1;
  characters: Character[];
  settings: LibrarySetting[];
  wardrobes: LibraryWardrobe[];
  episodes: EpisodeRecord[];
  continuity: ContinuityState;
  approvals: Record<string, SceneApproval>;
}

export function emptyLibrary(): ProductionLibrary {
  return {
    version: 1,
    characters: [],
    settings: [],
    wardrobes: [],
    episodes: [],
    continuity: {
      facts: [],
      characterState: {},
      updatedAt: new Date().toISOString(),
    },
    approvals: {},
  };
}

export async function loadLibrary(path: string): Promise<ProductionLibrary> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const raw = JSON.parse(
      await readFile(path, 'utf8'),
    ) as Partial<ProductionLibrary>;
    return { ...emptyLibrary(), ...raw, version: 1 };
  } catch {
    return emptyLibrary();
  }
}

export async function saveLibrary(
  path: string,
  library: ProductionLibrary,
): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(library, null, 2) + '\n');
}

async function fingerprintReferences<
  T extends { references: Array<{ path: string; sha256?: string }> },
>(entry: T): Promise<T> {
  const references = [];
  for (const reference of entry.references) {
    references.push({
      ...reference,
      sha256: reference.sha256 ?? (await sha256File(reference.path)),
    });
  }
  return { ...entry, references };
}

export async function libraryAddCharacter(
  path: string,
  character: Character,
): Promise<Character> {
  const library = await loadLibrary(path);
  if (library.characters.some((existing) => existing.id === character.id)) {
    throw new Error(`Library character already exists: ${character.id}`);
  }
  const stored = await fingerprintReferences(character);
  library.characters.push(stored);
  await saveLibrary(path, library);
  return stored;
}

/**
 * Registers/replaces the official local voice profile of a library
 * character, so the same voice follows the character across episodes
 * and seasons. Only the profile is stored; voice files stay on the
 * owner's disk and are verified fail-closed at synthesis time.
 */
export async function librarySetCharacterVoice(
  path: string,
  characterId: string,
  voice: CharacterVoiceProfile,
): Promise<Character> {
  const library = await loadLibrary(path);
  const character = library.characters.find(
    (candidate) => candidate.id === characterId,
  );
  if (!character) {
    throw new Error(`Library character not found: ${characterId}`);
  }
  character.voice = voice;
  await saveLibrary(path, library);
  return character;
}

export async function libraryAddSetting(
  path: string,
  setting: LibrarySetting,
): Promise<LibrarySetting> {
  const library = await loadLibrary(path);
  if (library.settings.some((existing) => existing.id === setting.id)) {
    throw new Error(`Library setting already exists: ${setting.id}`);
  }
  const stored = await fingerprintReferences(setting);
  library.settings.push(stored);
  await saveLibrary(path, library);
  return stored;
}

export async function libraryAddWardrobe(
  path: string,
  wardrobe: LibraryWardrobe,
): Promise<LibraryWardrobe> {
  const library = await loadLibrary(path);
  if (library.wardrobes.some((existing) => existing.id === wardrobe.id)) {
    throw new Error(`Library wardrobe already exists: ${wardrobe.id}`);
  }
  library.wardrobes.push(wardrobe);
  await saveLibrary(path, library);
  return wardrobe;
}

/** Copies library characters into a project without duplicating ids. */
export function importLibraryCharacters(
  project: FilmProject,
  library: ProductionLibrary,
  characterIds?: string[],
): number {
  let imported = 0;
  for (const character of library.characters) {
    if (characterIds && !characterIds.includes(character.id)) continue;
    if (project.characters.some((existing) => existing.id === character.id)) {
      continue;
    }
    project.characters.push(structuredClone(character));
    imported++;
  }
  return imported;
}

export async function recordEpisode(
  path: string,
  episode: EpisodeRecord,
): Promise<void> {
  const library = await loadLibrary(path);
  library.episodes.push(episode);
  await saveLibrary(path, library);
}

export async function updateContinuity(
  path: string,
  update: { facts?: string[]; characterState?: Record<string, string> },
): Promise<ContinuityState> {
  const library = await loadLibrary(path);
  if (update.facts) {
    for (const fact of update.facts) {
      if (!library.continuity.facts.includes(fact)) {
        library.continuity.facts.push(fact);
      }
    }
  }
  Object.assign(library.continuity.characterState, update.characterState);
  library.continuity.updatedAt = new Date().toISOString();
  await saveLibrary(path, library);
  return library.continuity;
}

/** Continuity brief injected into generation so seasons stay consistent. */
export function continuityBrief(library: ProductionLibrary): string {
  const lines = [
    ...library.continuity.facts.map((fact) => `Continuity: ${fact}`),
    ...Object.entries(library.continuity.characterState).map(
      ([id, state]) => `Character ${id} current state: ${state}`,
    ),
  ];
  return lines.join('\n');
}

export function approvalKey(projectTitle: string, sceneId: string): string {
  return `${projectTitle}::${sceneId}`;
}

export async function setSceneApproval(
  path: string,
  projectTitle: string,
  sceneId: string,
  approval: SceneApproval,
): Promise<void> {
  const library = await loadLibrary(path);
  library.approvals[approvalKey(projectTitle, sceneId)] = approval;
  await saveLibrary(path, library);
}

export function sceneApprovals(
  library: ProductionLibrary,
  project: FilmProject,
): Array<{ scene: Scene; approval: SceneApproval }> {
  return project.scenes.map((scene) => ({
    scene,
    approval:
      library.approvals[approvalKey(project.title, scene.id)] ?? 'pending',
  }));
}

/** Scenes still needing a decision or a redo before export. */
export function unapprovedScenes(
  library: ProductionLibrary,
  project: FilmProject,
): string[] {
  return sceneApprovals(library, project)
    .filter((entry) => entry.approval !== 'approved')
    .map((entry) => entry.scene.id);
}
