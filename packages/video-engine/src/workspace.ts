/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from 'node:child_process';
import { access, mkdir, readdir, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { detectGpus, loadModelRegistry, verifyModel } from './models.js';
import {
  detectHardwareProfile,
  HARDWARE_PROFILES,
  profileReadiness,
  type HardwareProfileId,
  type ProfileReadiness,
} from './profiles.js';
import { voiceConfigFromEnv } from './voice.js';
import { loadProject, saveProject } from './project.js';
import { createProject, FORMAT_PRESETS, type FormatPreset } from './types.js';
import { validateProject } from './validate.js';
import { inspectPythonRuntime, type PythonRuntimeReport } from './pythonRuntime.js';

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
  for (const entry of entries.filter((name) => name.endsWith('.json')).sort()) {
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
    if (error instanceof Error && error.message.startsWith('Project already')) {
      throw error;
    }
  }
  const preset = FORMAT_PRESETS[options.preset ?? 'kwai-vertical'];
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
  python: PythonRuntimeReport;
  gpu: Awaited<ReturnType<typeof detectGpus>>;
  modelsRegistered: number;
  /** Hardware profile this machine can honestly run (Wan decision). */
  hardwareProfile: HardwareProfileId;
  /** Per-profile readiness: what is missing to run each profile. */
  profiles: ProfileReadiness[];
  /** Official voice readiness from the local environment config. */
  voice: { piperConfigured: boolean; kokoroConfigured: boolean };
  /** Official score is synthesized locally; no file needed. */
  score: { procedural: true; moods: string[] };
  problems: string[];
}

async function toolVersion(command: string): Promise<string | undefined> {
  try {
    const { stdout } = await execFileAsync(command, ['-version']);
    return stdout.split('\n')[0]?.trim();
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
  options: { registryPath?: string; pythonCommand?: string } = {},
): Promise<DoctorReport> {
  const ffmpegVersion = await toolVersion('ffmpeg');
  const ffprobeVersion = await toolVersion('ffprobe');
  const python = await inspectPythonRuntime({ command: options.pythonCommand ?? process.env.IMPERIO_VIDEO_PYTHON });
  const problems: string[] = [];
  if (!ffmpegVersion) problems.push('ffmpeg not found on this machine.');
  if (!ffprobeVersion) problems.push('ffprobe not found on this machine.');
  const gpu = await detectGpus();
  let modelsRegistered = 0;
  let registry: Awaited<ReturnType<typeof loadModelRegistry>> | undefined;
  if (options.registryPath) {
    try {
      await stat(options.registryPath);
      registry = await loadModelRegistry(options.registryPath);
      modelsRegistered = registry.models.length;
    } catch {
      modelsRegistered = 0;
    }
  }
  const profiles = HARDWARE_PROFILES.map((profile) =>
    profileReadiness(profile.id, gpu, registry),
  );
  // A registered preset only counts as ready when its weights verify.
  for (const readiness of profiles) {
    const profile = HARDWARE_PROFILES.find(
      (candidate) => candidate.id === readiness.profile,
    );
    const model = registry?.models.find(
      (candidate) => candidate.id === profile?.model?.id,
    );
    if (model) {
      const verification = await verifyModel(model);
      if (!verification.ok) {
        readiness.ready = false;
        readiness.missing.push(
          ...verification.problems.map(
            (problem) => `Modelo ${model.id}: ${problem}`,
          ),
        );
      }
    }
  }
  const voiceConfig = voiceConfigFromEnv();
  return {
    ok: problems.length === 0,
    node: process.version,
    ffmpeg: { present: Boolean(ffmpegVersion), version: ffmpegVersion },
    ffprobe: { present: Boolean(ffprobeVersion), version: ffprobeVersion },
    python,
    gpu,
    modelsRegistered,
    hardwareProfile: detectHardwareProfile(gpu).id,
    profiles,
    voice: {
      piperConfigured: Boolean(voiceConfig.piperCommand),
      kokoroConfigured: Boolean(voiceConfig.kokoroCommand),
    },
    score: {
      procedural: true,
      moods: ['cinematico', 'tensao', 'vitoria', 'melancolia', 'acao'],
    },
    problems,
  };
}
