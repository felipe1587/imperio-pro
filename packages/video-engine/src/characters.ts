/**
 * @license
 * Copyright 2026 Império Pro contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { Character, FilmProject } from "./types.js";

export async function sha256File(path: string): Promise<string> {
  const data = await readFile(path);
  return createHash("sha256").update(data).digest("hex");
}

/** Registers a character and fingerprints every visual reference. */
export async function addCharacter(
  project: FilmProject,
  character: Character,
): Promise<Character> {
  if (project.characters.some((existing) => existing.id === character.id)) {
    throw new Error(`Character already exists: ${character.id}`);
  }
  const references = [];
  for (const reference of character.references) {
    references.push({
      ...reference,
      sha256: reference.sha256 ?? (await sha256File(reference.path)),
    });
  }
  const stored = { ...character, references };
  project.characters.push(stored);
  return stored;
}

/**
 * Consistency brief handed to any scene generator/renderer so the same
 * character keeps face, hair, build and wardrobe across scenes.
 */
export function characterBrief(character: Character): string {
  const parts = [
    `Character ${character.name}: ${character.description}`,
    character.wardrobe ? `Wardrobe: ${character.wardrobe}` : "",
    character.references.length
      ? `Visual references: ${character.references
          .map((reference) => reference.path)
          .join(", ")}`
      : "Visual references: none registered",
    "Keep the same face, hair, build and wardrobe in every scene.",
  ];
  return parts.filter(Boolean).join("\n");
}
