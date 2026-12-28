/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from "node:child_process";
import { access, mkdir, readdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { detectGpus, loadModelRegistry } from "./models.js";
import { loadProject, saveProject } from "./project.js";
import { createProject, FORMAT_PRESETS, type FormatPreset } from "./types.js";
import { validateProject } from "./validate.js";

const execFileAsync = promisify(execFile);

/**
 * Video project management from the main terminal plus local install
 * health checks. Everything is a plain folder of project JSON files the
 * owner controls; no external service, no publishing.
 */
export interface ProjectSummary {
  path: string;
  title: string;
  targetDurationSeconds: number;
  scenes: number;
  characters: number;
  valid: boolean;
  issues: number;
}

export async function listProjects(
  directory: string,
): Promise<ProjectSummary[]> {
  let entries: string[] = [];
  try {
    entries = await readdir(directory);
  } catch {
    return [];
  }
  const summaries: ProjectSummary[] = [];
  for (const entry of entries.filter((name) => name.endsWith(".json")).sort()) {
    const path = join(directory, entry);
    try {
      const project = await loadProject(path);
      const report = validateProject(project);
      summaries.push({
        path,
        title: project.title,
        targetDurationSeconds: project.targetDurationSeconds,
        scenes: project.scenes.length,
        characters: project.characters.length,
        valid: report.ok,
        issues: report.issues.length,
      });
    } catch {
      // Not a film project JSON; skip without failing the listing.
    }
  }
  return summaries;
}

export async function createProjectFile(
  path: string,
  options: { title: string; minutes?: number; preset?: FormatPreset },
): Promise<ProjectSummary> {
  try {
    await access(path);
    throw new Error(`Project already exists: ${path}`);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Project already")) {
      throw error;
    }
  }
  const preset = FORMAT_PRESETS[options.preset ?? "kwai-vertical"];
  const project = createProject({
    title: options.title,
    targetDurationSeconds: (options.minutes ?? 5) * 60,
    ...preset,
  });
  await mkdir(dirname(path), { recursive: true });
  await saveProject(path, project);
  return projectStatus(path);
}

export async function projectStatus(path: string): Promise<ProjectSummary> {
  const project = await loadProject(path);
  const report = validateProject(project);
  return {
    path,
    title: project.title,
    targetDurationSeconds: project.targetDurationSeconds,
    scenes: project.scenes.length,
    characters: project.characters.length,
    valid: report.ok,
    issues: report.issues.length,
  };
}

export interface DoctorReport {
  ok: boolean;
  node: string;
  ffmpeg: { present: boolean; version?: string };
  ffprobe: { present: boolean; version?: string };
  gpu: Awaited<ReturnType<typeof detectGpus>>;
  modelsRegistered: number;
  problems: string[];
}

async function toolVersion(command: string): Promise<string | undefined> {
  try {
    const { stdout } = await execFileAsync(command, ["-version"]);
    return stdout.split("\n")[0]?.trim();
  } catch {
    return undefined;
  }
}

/**
 * Install/update health check that runs entirely locally: ffmpeg/ffprobe
 * presence, GPU detection and registered models. It installs nothing and
 * publishes nothing; it tells the owner exactly what is missing.
 */
export async function doctor(
  options: { registryPath?: string } = {},
): Promise<DoctorReport> {
  const ffmpegVersion = await toolVersion("ffmpeg");
  const ffprobeVersion = await toolVersion("ffprobe");
  const problems: string[] = [];
  if (!ffmpegVersion) problems.push("ffmpeg not found on this machine.");
  if (!ffprobeVersion) problems.push("ffprobe not found on this machine.");
  const gpu = await detectGpus();
  let modelsRegistered = 0;
  if (options.registryPath) {
    try {
      await stat(options.registryPath);
      modelsRegistered = (await loadModelRegistry(options.registryPath)).models
        .length;
    } catch {
      modelsRegistered = 0;
    }
  }
  return {
    ok: problems.length === 0,
    node: process.version,
    ffmpeg: { present: Boolean(ffmpegVersion), version: ffmpegVersion },
    ffprobe: { present: Boolean(ffprobeVersion), version: ffprobeVersion },
    gpu,
    modelsRegistered,
    problems,
  };
}
