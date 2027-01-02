/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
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
  seriesId?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeId?: string;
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
  /** Last known state for tracked props/objects by stable objectId. */
  objectState?: Record<string, string>;
  /** Last known state for canonical settings/locations by settingId. */
  settingState?: Record<string, string>;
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
      objectState: {},
      settingState: {},
      updatedAt: new Date().toISOString(),
    },
    approvals: {},
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isReference(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.path === 'string' &&
    value.path.trim().length > 0 &&
    (value.sha256 === undefined ||
      (typeof value.sha256 === 'string' &&
        /^[a-f0-9]{64}$/i.test(value.sha256))) &&
    (value.note === undefined || typeof value.note === 'string')
  );
}

function isCharacter(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const voice = value['voice'];
  return (
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.description === 'string' &&
    (value.wardrobe === undefined || typeof value.wardrobe === 'string') &&
    (voice === undefined ||
      (isRecord(voice) &&
        (voice.engine === 'piper' ||
          voice.engine === 'kokoro' ||
          voice.engine === 'command') &&
        ['modelPath', 'configPath', 'voiceId', 'language', 'note'].every(
          (key) => voice[key] === undefined || typeof voice[key] === 'string',
        ) &&
        (voice.speaker === undefined ||
          (typeof voice.speaker === 'number' &&
            Number.isInteger(voice.speaker) &&
            voice.speaker >= 0)) &&
        (voice.speed === undefined ||
          (typeof voice.speed === 'number' &&
            Number.isFinite(voice.speed) &&
            voice.speed > 0)))) &&
    Array.isArray(value.references) &&
    value.references.every(isReference)
  );
}

function isProductionLibrary(value: unknown): value is ProductionLibrary {
  if (!isRecord(value) || value.version !== 1) return false;
  if (!Array.isArray(value.characters) || !value.characters.every(isCharacter))
    return false;
  if (
    !Array.isArray(value.settings) ||
    !value.settings.every(
      (setting: unknown) =>
        isRecord(setting) &&
        typeof setting.id === 'string' &&
        setting.id.trim().length > 0 &&
        typeof setting.name === 'string' &&
        setting.name.trim().length > 0 &&
        typeof setting.description === 'string' &&
        Array.isArray(setting.references) &&
        setting.references.every(isReference),
    )
  )
    return false;
  if (
    !Array.isArray(value.wardrobes) ||
    !value.wardrobes.every(
      (wardrobe: unknown) =>
        isRecord(wardrobe) &&
        typeof wardrobe.id === 'string' &&
        wardrobe.id.trim().length > 0 &&
        typeof wardrobe.name === 'string' &&
        wardrobe.name.trim().length > 0 &&
        typeof wardrobe.description === 'string' &&
        (wardrobe.characterId === undefined ||
          typeof wardrobe.characterId === 'string'),
    )
  )
    return false;
  if (
    !Array.isArray(value.episodes) ||
    !value.episodes.every(
      (episode: unknown) =>
        isRecord(episode) &&
        typeof episode.projectTitle === 'string' &&
        typeof episode.projectPath === 'string' &&
        typeof episode.finishedAt === 'string' &&
        Number.isFinite(Date.parse(episode.finishedAt)) &&
        (episode.seriesId === undefined ||
          (typeof episode.seriesId === 'string' &&
            episode.seriesId.trim().length > 0)) &&
        (episode.seasonNumber === undefined ||
          (typeof episode.seasonNumber === 'number' &&
            Number.isInteger(episode.seasonNumber) &&
            episode.seasonNumber > 0)) &&
        (episode.episodeNumber === undefined ||
          (typeof episode.episodeNumber === 'number' &&
            Number.isInteger(episode.episodeNumber) &&
            episode.episodeNumber > 0)) &&
        (episode.episodeId === undefined ||
          (typeof episode.episodeId === 'string' &&
            episode.episodeId.trim().length > 0)) &&
        (episode.outputPath === undefined ||
          typeof episode.outputPath === 'string') &&
        (episode.durationSeconds === undefined ||
          (typeof episode.durationSeconds === 'number' &&
            Number.isFinite(episode.durationSeconds) &&
            episode.durationSeconds > 0)) &&
        (episode.note === undefined || typeof episode.note === 'string'),
    )
  )
    return false;
  if (
    !isRecord(value.continuity) ||
    !Array.isArray(value.continuity.facts) ||
    !value.continuity.facts.every((fact) => typeof fact === 'string') ||
    !isRecord(value.continuity.characterState) ||
    !Object.values(value.continuity.characterState).every(
      (state) => typeof state === 'string',
    ) ||
    (value.continuity.objectState !== undefined &&
      (!isRecord(value.continuity.objectState) ||
        !Object.values(value.continuity.objectState).every(
          (state) => typeof state === 'string',
        ))) ||
    (value.continuity.settingState !== undefined &&
      (!isRecord(value.continuity.settingState) ||
        !Object.values(value.continuity.settingState).every(
          (state) => typeof state === 'string',
        ))) ||
    typeof value.continuity.updatedAt !== 'string' ||
    !Number.isFinite(Date.parse(value.continuity.updatedAt))
  )
    return false;
  const characterIds = value.characters.map(
    (character: Record<string, unknown>) => character.id,
  );
  const settingIds = value.settings.map(
    (setting: Record<string, unknown>) => setting.id,
  );
  const wardrobeIds = value.wardrobes.map(
    (wardrobe: Record<string, unknown>) => wardrobe.id,
  );
  if (
    new Set(characterIds).size !== characterIds.length ||
    new Set(settingIds).size !== settingIds.length ||
    new Set(wardrobeIds).size !== wardrobeIds.length
  )
    return false;
  if (
    !isRecord(value.approvals) ||
    !Object.values(value.approvals).every(
      (approval) =>
        approval === 'pending' ||
        approval === 'approved' ||
        approval === 'rejected',
    )
  )
    return false;
  return true;
}

export async function loadLibrary(path: string): Promise<ProductionLibrary> {
  let content: string;
  try {
    content = await readFile(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return emptyLibrary();
    }
    throw error;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    throw new Error(
      `Production library ${path} contains invalid JSON; original file was preserved.`,
      { cause: error },
    );
  }
  if (!isProductionLibrary(parsed)) {
    throw new Error(
      `Production library ${path} has an unsupported or invalid schema; original file was preserved.`,
    );
  }
  return {
    ...emptyLibrary(),
    ...parsed,
    continuity: { ...emptyLibrary().continuity, ...parsed.continuity },
    version: 1,
  };
}

export async function saveLibrary(
  path: string,
  library: ProductionLibrary,
): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(library, null, 2) + '\n', {
      flag: 'wx',
    });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true }).catch(() => undefined);
  }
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
  const hasSeason = episode.seasonNumber !== undefined;
  const hasEpisode = episode.episodeNumber !== undefined;
  if (
    hasSeason !== hasEpisode ||
    ((hasSeason || hasEpisode) && !episode.seriesId?.trim())
  ) {
    throw new Error(
      'Series episode metadata requires seriesId, seasonNumber and episodeNumber together.',
    );
  }
  if (
    episode.seriesId &&
    hasSeason &&
    hasEpisode &&
    library.episodes.some(
      (existing) =>
        existing.seriesId === episode.seriesId &&
        existing.seasonNumber === episode.seasonNumber &&
        existing.episodeNumber === episode.episodeNumber,
    )
  ) {
    throw new Error(
      `Episode already recorded: ${episode.seriesId} S${episode.seasonNumber}E${episode.episodeNumber}.`,
    );
  }
  library.episodes.push(episode);
  await saveLibrary(path, library);
}

export async function updateContinuity(
  path: string,
  update: {
    facts?: string[];
    characterState?: Record<string, string>;
    objectState?: Record<string, string>;
    settingState?: Record<string, string>;
  },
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
  Object.assign((library.continuity.objectState ??= {}), update.objectState);
  Object.assign((library.continuity.settingState ??= {}), update.settingState);
  library.continuity.updatedAt = new Date().toISOString();
  await saveLibrary(path, library);
  return library.continuity;
}

export interface ContinuityIssue {
  code: string;
  message: string;
  sceneId?: string;
}

/**
 * Compares project identities with the production library's canonical
 * records. A supplied library is authoritative for matching IDs/settings;
 * missing canonical entries are reported only when that category is in use.
 */
export async function validateProductionContinuity(
  project: FilmProject,
  library: ProductionLibrary,
): Promise<ContinuityIssue[]> {
  const issues: ContinuityIssue[] = [];
  const canonicalCharacters = new Map(
    library.characters.map((character) => [character.id, character]),
  );
  const canonicalSettings = new Map<string, LibrarySetting>();
  for (const setting of library.settings) {
    canonicalSettings.set(setting.id.toLowerCase(), setting);
    canonicalSettings.set(setting.name.toLowerCase(), setting);
  }

  const actualHash = async (path: string): Promise<string | undefined> => {
    try {
      return await sha256File(path);
    } catch {
      return undefined;
    }
  };

  const compareReferences = async (
    owner: string,
    expected: Array<{ path: string; sha256?: string }>,
    actual: Array<{ path: string; sha256?: string }>,
  ): Promise<void> => {
    const expectedByPath = new Map(
      expected.map((reference) => [reference.path, reference]),
    );
    const actualByPath = new Map(
      actual.map((reference) => [reference.path, reference]),
    );
    for (const [path, reference] of expectedByPath) {
      const supplied = actualByPath.get(path);
      if (!supplied) {
        issues.push({
          code: 'continuity-reference-missing',
          message: `${owner} is missing canonical visual reference: ${path}.`,
        });
        continue;
      }
      const expectedHash = reference.sha256 ?? (await actualHash(path));
      const suppliedHash = supplied.sha256 ?? expectedHash;
      const diskHash = await actualHash(path);
      if (!expectedHash || !suppliedHash || !diskHash) {
        issues.push({
          code: 'continuity-reference-unavailable',
          message: `${owner} reference cannot be verified on disk: ${path}.`,
        });
      } else if (expectedHash !== suppliedHash || expectedHash !== diskHash) {
        issues.push({
          code: 'continuity-reference-hash',
          message: `${owner} visual reference content changed: ${path}.`,
        });
      }
    }
    for (const path of actualByPath.keys()) {
      if (!expectedByPath.has(path)) {
        issues.push({
          code: 'continuity-reference-drift',
          message: `${owner} uses an unregistered visual reference: ${path}.`,
        });
      }
    }
  };

  for (const character of project.characters) {
    const canonical = canonicalCharacters.get(character.id);
    if (!canonical) {
      {
        issues.push({
          code: 'continuity-character-missing',
          message: `Character "${character.id}" is not registered in the production library.`,
        });
      }
      continue;
    }
    if (
      character.description !== canonical.description ||
      (character.wardrobe ?? '') !== (canonical.wardrobe ?? '')
    ) {
      issues.push({
        code: 'continuity-character-drift',
        message: `Character "${character.id}" differs from its canonical description or wardrobe.`,
      });
    }
    const registeredWardrobes = library.wardrobes.filter(
      (wardrobe) => wardrobe.characterId === character.id,
    );
    if (registeredWardrobes.length > 0) {
      const selected = (character.wardrobe ?? '').trim().toLowerCase();
      const matches = registeredWardrobes.some((wardrobe) =>
        [wardrobe.name, wardrobe.description].some(
          (value) => value.trim().toLowerCase() === selected,
        ),
      );
      if (!matches) {
        issues.push({
          code: 'continuity-wardrobe-unregistered',
          message: `Character "${character.id}" is not using a registered wardrobe.`,
        });
      }
    }
    await compareReferences(
      `Character "${character.id}"`,
      canonical.references,
      character.references,
    );
  }

  for (const scene of project.scenes) {
    const setting = canonicalSettings.get(scene.location.trim().toLowerCase());
    if (!setting) {
      issues.push({
        code: 'continuity-setting-missing',
        message: `Scene location "${scene.location}" is not registered in the production library.`,
        sceneId: scene.id,
      });
      continue;
    }
    await compareReferences(
      `Scene "${scene.id}" setting "${setting.name}"`,
      setting.references,
      setting.references,
    );
    if (scene.visual) {
      const currentHash = await actualHash(scene.visual.path);
      if (!currentHash) {
        issues.push({
          code: 'continuity-scene-visual-unavailable',
          message: `Scene "${scene.id}" visual asset is missing or unreadable: ${scene.visual.path}.`,
          sceneId: scene.id,
        });
      } else if (scene.visual.sha256 && currentHash !== scene.visual.sha256) {
        issues.push({
          code: 'continuity-scene-visual-hash',
          message: `Scene "${scene.id}" visual asset has changed since its hash was recorded.`,
          sceneId: scene.id,
        });
      }
    }
  }
  return issues;
}

/** Continuity brief injected into generation so seasons stay consistent. */
export function continuityBrief(library: ProductionLibrary): string {
  const lines = [
    ...library.continuity.facts.map((fact) => `Continuity: ${fact}`),
    ...Object.entries(library.continuity.characterState).map(
      ([id, state]) => `Character ${id} current state: ${state}`,
    ),
    ...Object.entries(library.continuity.objectState ?? {}).map(
      ([id, state]) => `Object ${id} current state: ${state}`,
    ),
    ...Object.entries(library.continuity.settingState ?? {}).map(
      ([id, state]) => `Setting ${id} current state: ${state}`,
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
