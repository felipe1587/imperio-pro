/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from "node:child_process";
import { access, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { promisify } from "node:util";
import { sha256File } from "./characters.js";

const execFileAsync = promisify(execFile);

/**
 * Local AI model registry. The engine never downloads weights and never
 * picks a model for the owner: a model only becomes usable after the
 * owner registers a local command plus the weight files already on disk,
 * and verification proves presence and hash before any generation runs.
 */
export interface LocalModel {
  id: string;
  kind: "video" | "image" | "voice";
  /** Owner-run local command that performs generation. */
  command: string;
  args?: string[];
  /** Weight files already present on the owner's machine. */
  weights: Array<{ path: string; sha256?: string }>;
  /** Minimum VRAM the owner declares this model needs, in MiB. */
  minVramMiB?: number;
  note?: string;
}

export interface ModelRegistry {
  version: 1;
  models: LocalModel[];
}

export interface GpuInfo {
  name: string;
  vramTotalMiB: number;
  vramUsedMiB: number;
  utilizationPercent?: number;
}

export interface ModelVerification {
  id: string;
  ok: boolean;
  problems: string[];
  weights: Array<{ path: string; present: boolean; sha256?: string }>;
  gpu?: GpuInfo[];
}

export async function loadModelRegistry(path: string): Promise<ModelRegistry> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const raw = JSON.parse(await readFile(path, "utf8")) as ModelRegistry;
    return { version: 1, models: raw.models ?? [] };
  } catch {
    return { version: 1, models: [] };
  }
}

export async function saveModelRegistry(
  path: string,
  registry: ModelRegistry,
): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(registry, null, 2) + "\n");
}

export async function registerModel(
  registryPath: string,
  model: LocalModel,
): Promise<LocalModel> {
  const registry = await loadModelRegistry(registryPath);
  if (registry.models.some((existing) => existing.id === model.id)) {
    throw new Error(`Model already registered: ${model.id}`);
  }
  const weights = [];
  for (const weight of model.weights) {
    weights.push({
      ...weight,
      sha256: weight.sha256 ?? (await sha256File(weight.path)),
    });
  }
  const stored = { ...model, weights };
  registry.models.push(stored);
  await saveModelRegistry(registryPath, registry);
  return stored;
}

/** Detects NVIDIA GPUs locally; returns [] when no tool/GPU is present. */
export async function detectGpus(
  nvidiaSmiPath = "nvidia-smi",
): Promise<GpuInfo[]> {
  try {
    const { stdout } = await execFileAsync(nvidiaSmiPath, [
      "--query-gpu=name,memory.total,memory.used,utilization.gpu",
      "--format=csv,noheader,nounits",
    ]);
    return stdout
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [name, total, used, utilization] = line
          .split(",")
          .map((part) => part.trim());
        return {
          name,
          vramTotalMiB: Number(total),
          vramUsedMiB: Number(used),
          utilizationPercent: Number(utilization),
        };
      })
      .filter((gpu) => Number.isFinite(gpu.vramTotalMiB));
  } catch {
    return [];
  }
}

/**
 * Fail-closed verification: command present, every weight present with a
 * matching hash, and declared VRAM available when a GPU is detected.
 */
export async function verifyModel(
  model: LocalModel,
  options: { nvidiaSmiPath?: string } = {},
): Promise<ModelVerification> {
  const problems: string[] = [];
  if (!model.command) problems.push("No local generation command registered.");
  const weights = [];
  for (const weight of model.weights) {
    let present = true;
    let sha256: string | undefined;
    try {
      await access(weight.path);
      const info = await stat(weight.path);
      if (!info.isFile() || info.size === 0) {
        present = false;
        problems.push(`Weight file is empty or not a file: ${weight.path}`);
      } else {
        sha256 = await sha256File(weight.path);
        if (weight.sha256 && weight.sha256 !== sha256) {
          problems.push(`Weight hash mismatch: ${weight.path}`);
        }
      }
    } catch {
      present = false;
      problems.push(`Weight file missing: ${weight.path}`);
    }
    weights.push({ path: weight.path, present, sha256 });
  }
  if (model.weights.length === 0) {
    problems.push("No weight files registered for this model.");
  }
  const gpu = await detectGpus(options.nvidiaSmiPath);
  if (model.minVramMiB && gpu.length > 0) {
    const best = Math.max(...gpu.map((entry) => entry.vramTotalMiB));
    if (best < model.minVramMiB) {
      problems.push(
        `Model needs ${model.minVramMiB} MiB VRAM, best GPU has ${best} MiB.`,
      );
    }
  }
  return { id: model.id, ok: problems.length === 0, problems, weights, gpu };
}

export async function requireUsableModel(
  registryPath: string,
  modelId: string,
  kind: LocalModel["kind"],
): Promise<LocalModel> {
  const registry = await loadModelRegistry(registryPath);
  const model = registry.models.find((candidate) => candidate.id === modelId);
  if (!model) {
    throw new Error(
      `Model ${modelId} is not registered. Register a local model and its ` +
        "weights first; the engine never downloads or chooses a model.",
    );
  }
  if (model.kind !== kind) {
    throw new Error(`Model ${modelId} is a ${model.kind} model, not ${kind}.`);
  }
  const verification = await verifyModel(model);
  if (!verification.ok) {
    throw new Error(
      `Model ${modelId} failed verification:\n` +
        verification.problems.map((problem) => `- ${problem}`).join("\n"),
    );
  }
  return model;
}
