/**
 * @license
 * Copyright 2026 Império Pro contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { readFile, writeFile } from "node:fs/promises";
import { createProject, type FilmProject } from "./types.js";

export async function loadProject(path: string): Promise<FilmProject> {
  const raw = JSON.parse(await readFile(path, "utf8")) as Partial<FilmProject>;
  if (!raw.title) throw new Error(`Project file ${path} has no title.`);
  return createProject({ ...raw, title: raw.title });
}

export async function saveProject(
  path: string,
  project: FilmProject,
): Promise<void> {
  await writeFile(path, JSON.stringify(project, null, 2) + "\n");
}
