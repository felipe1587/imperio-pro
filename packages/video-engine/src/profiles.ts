/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { fileURLToPath } from "node:url";
import {
  registerModel,
  type GpuInfo,
  type LocalModel,
  type ModelRegistry,
} from "./models.js";

/**
 * Hardware profiles decided for the Império Video Engine (2026-12-28),
 * from the model makers' official repositories:
 *
 * - No GPU / CPU only: no open video model is honestly usable on CPU, so
 *   the engine renders the local storyboard (ffmpeg camera motion over
 *   reference images/videos) and fails closed for generative scenes.
 *   Voice (Piper/Kokoro) and the procedural score do run on CPU.
 * - Mid GPU (>= 8.19 GB VRAM): Wan2.1 T2V-1.3B (Apache-2.0). The Wan
 *   repository states the 1.3B model requires 8.19 GB VRAM and recommends
 *   480P. https://github.com/Wan-Video/Wan2.1
 * - Strong GPU (>= 24 GB VRAM): Wan2.2 TI2V-5B (Apache-2.0), text- and
 *   image-to-video at 720P/24fps; the official single-GPU command runs
 *   on a GPU with at least 24 GB VRAM (e.g. RTX 4090) and the vertical
 *   720P size is 704*1280. https://github.com/Wan-Video/Wan2.2
 *
 * Alternatives were rejected on license/hardware grounds, not quality:
 * HunyuanVideo (Tencent Hunyuan Community License, not applicable in
 * EU/UK/South Korea; 45-60 GB for the original model), LTX-Video/LTX-2
 * (Lightricks community license for the weights; 32 GB+ for LTX-2.x),
 * CogVideoX-5B (custom CogVideoX license; only the weaker 2B is
 * Apache-2.0). Wan is Apache-2.0 end to end, which keeps the film
 * pipeline free of territory/revenue clauses.
 *
 * The engine still never downloads weights: a preset only writes the
 * registry entry (adapter command + expected arguments + VRAM floor)
 * for weight files the owner already has on disk, hashed at registration
 * and verified fail-closed before generation, exactly like a manual
 * registration.
 */
export type HardwareProfileId = "cpu" | "gpu-intermediaria" | "gpu-forte";

export interface RecommendedModel {
  /** Registry id the preset registers under. */
  id: string;
  name: string;
  license: string;
  sourceUrl: string;
  /** Wan generate.py --task value. */
  task: string;
  /** Wan generate.py --size value (width*height), vertical first. */
  size: string;
  /** Default checkpoint directory name from the official repository. */
  checkpointDirName: string;
  /** Extra official inference arguments for this task. */
  extraArgs: string[];
  /** Whether a character reference image is passed as --image. */
  imageToVideo: boolean;
}

export interface HardwareProfile {
  id: HardwareProfileId;
  label: string;
  /** Minimum VRAM of the best GPU, in MiB. 0 means no GPU required. */
  minVramMiB: number;
  model: RecommendedModel | null;
  suggested: {
    width: number;
    height: number;
    fps: number;
    clipSeconds: number;
  };
  voice: string;
  notes: string[];
}

export const HARDWARE_PROFILES: HardwareProfile[] = [
  {
    id: "cpu",
    label: "CPU / sem GPU",
    minVramMiB: 0,
    model: null,
    suggested: { width: 720, height: 1280, fps: 30, clipSeconds: 10 },
    voice:
      "Piper (binário local, voz .onnx do dono) ou Kokoro-82M via comando local; ambos rodam em CPU.",
    notes: [
      "Nenhum modelo aberto de vídeo roda de forma honesta só em CPU: cena generativa falha fechado neste perfil.",
      "O filme sai pelo storyboard local do motor (imagem/vídeo de referência + movimento de câmera ffmpeg), voz local e trilha procedural.",
      "Para geração por modelo, o próximo degrau é uma GPU com pelo menos 8.19 GB de VRAM (perfil gpu-intermediaria).",
    ],
  },
  {
    id: "gpu-intermediaria",
    label: "GPU intermediária (>= 8.19 GB VRAM)",
    // 8.19 GB as stated by the Wan2.1 repository, in MiB.
    minVramMiB: Math.ceil(8.19 * 1024),
    model: {
      id: "wan2.1-t2v-1.3b",
      name: "Wan2.1 T2V-1.3B",
      license: "Apache-2.0",
      sourceUrl: "https://github.com/Wan-Video/Wan2.1",
      task: "t2v-1.3B",
      size: "480*832",
      checkpointDirName: "Wan2.1-T2V-1.3B",
      extraArgs: ["--sample_shift", "8", "--sample_guide_scale", "6"],
      imageToVideo: false,
    },
    suggested: { width: 480, height: 832, fps: 16, clipSeconds: 5 },
    voice:
      "Piper (binário local, voz .onnx do dono) ou Kokoro-82M via comando local; ambos rodam em CPU.",
    notes: [
      "480P é a resolução recomendada pelo repositório oficial para o 1.3B; 720P nele é menos estável.",
      "O comando oficial usa --offload_model True e --t5_cpu para caber em GPU de consumo; o adaptador do motor já passa isso.",
      "Cena gerada entra no render do motor, que enquadra/escala para o formato do projeto (ex.: 1080x1920).",
    ],
  },
  {
    id: "gpu-forte",
    label: "GPU forte (>= 24 GB VRAM)",
    minVramMiB: 24 * 1024,
    model: {
      id: "wan2.2-ti2v-5b",
      name: "Wan2.2 TI2V-5B",
      license: "Apache-2.0",
      sourceUrl: "https://github.com/Wan-Video/Wan2.2",
      task: "ti2v-5B",
      size: "704*1280",
      checkpointDirName: "Wan2.2-TI2V-5B",
      extraArgs: ["--convert_model_dtype"],
      imageToVideo: true,
    },
    suggested: { width: 704, height: 1280, fps: 24, clipSeconds: 5 },
    voice:
      "Piper (binário local, voz .onnx do dono) ou Kokoro-82M via comando local; ambos rodam em CPU.",
    notes: [
      "Texto-e-imagem-para-vídeo: a primeira imagem de referência do personagem entra como --image, ancorando rosto/figurino.",
      "720P vertical oficial é 704*1280 a 24fps; o comando oficial pede GPU com pelo menos 24 GB de VRAM.",
      "Os modelos A14B do Wan2.2 pedem 80 GB no comando oficial de GPU única e ficam fora dos perfis de consumo.",
    ],
  },
];

export function hardwareProfile(id: HardwareProfileId): HardwareProfile {
  const profile = HARDWARE_PROFILES.find((candidate) => candidate.id === id);
  if (!profile) throw new Error(`Unknown hardware profile: ${id}`);
  return profile;
}

/** Best profile the detected hardware can honestly run. */
export function detectHardwareProfile(gpus: GpuInfo[]): HardwareProfile {
  const bestVramMiB =
    gpus.length > 0 ? Math.max(...gpus.map((gpu) => gpu.vramTotalMiB)) : 0;
  if (bestVramMiB >= hardwareProfile("gpu-forte").minVramMiB) {
    return hardwareProfile("gpu-forte");
  }
  if (bestVramMiB >= hardwareProfile("gpu-intermediaria").minVramMiB) {
    return hardwareProfile("gpu-intermediaria");
  }
  return hardwareProfile("cpu");
}

export interface PresetModelOptions {
  /** Directory of the owner's Wan repository checkout (has generate.py). */
  repoDir: string;
  /** Checkpoint directory already on the owner's disk. */
  checkpointDir: string;
  /** Weight files already on disk; hashed at registration. */
  weights: string[];
  /** Python interpreter of the Wan environment. Default "python3". */
  pythonCommand?: string;
  /** Registry id override; defaults to the profile model id. */
  id?: string;
}

/**
 * Builds the registry entry for a profile's recommended model. The
 * command is this package's own Wan adapter (compiled next to this
 * file), which translates the engine brief into the official Wan
 * generate.py invocation; nothing is downloaded and no weight is
 * invented — registration hashes the owner's files and verification
 * stays fail-closed.
 */
export function buildPresetModel(
  profileId: HardwareProfileId,
  options: PresetModelOptions,
): LocalModel {
  const profile = hardwareProfile(profileId);
  if (!profile.model) {
    throw new Error(
      `Profile ${profileId} has no generative video model: scenes come ` +
        "from the local storyboard and generation fails closed. " +
        "Use gpu-intermediaria (>= 8.19 GB VRAM) or gpu-forte " +
        "(>= 24 GB VRAM) for Wan generation.",
    );
  }
  if (!options.repoDir || !options.checkpointDir) {
    throw new Error(
      "Preset registration needs the owner's Wan repository directory " +
        "and checkpoint directory already on disk; the engine never " +
        "downloads code or weights.",
    );
  }
  if (options.weights.length === 0) {
    throw new Error(
      "Preset registration needs the weight files already on disk " +
        "(--weights file1,file2) so their SHA-256 can be registered; " +
        "the engine never downloads weights.",
    );
  }
  const adapterPath = fileURLToPath(
    new URL("./wanAdapter.js", import.meta.url),
  );
  return {
    id: options.id ?? profile.model.id,
    kind: "video",
    command: process.execPath,
    args: [
      adapterPath,
      "--repo",
      options.repoDir,
      "--ckpt-dir",
      options.checkpointDir,
      "--task",
      profile.model.task,
      "--size",
      profile.model.size,
      "--python",
      options.pythonCommand ?? "python3",
      ...(profile.model.imageToVideo ? ["--image-to-video"] : []),
      ...profile.model.extraArgs.flatMap((arg) => ["--wan-arg", arg]),
    ],
    weights: options.weights.map((path) => ({ path })),
    minVramMiB: profile.minVramMiB,
    note:
      `${profile.model.name} (${profile.model.license}) preset for ` +
      `${profile.id}; source ${profile.model.sourceUrl}; suggested ` +
      `${profile.suggested.width}x${profile.suggested.height} ` +
      `${profile.suggested.fps}fps, ${profile.suggested.clipSeconds}s clips.`,
  };
}

/** Registers a profile preset; fails closed without weights on disk. */
export async function registerPresetModel(
  registryPath: string,
  profileId: HardwareProfileId,
  options: PresetModelOptions,
): Promise<LocalModel> {
  return registerModel(registryPath, buildPresetModel(profileId, options));
}

export interface ProfileReadiness {
  profile: HardwareProfileId;
  detectedProfile: HardwareProfileId;
  ready: boolean;
  missing: string[];
}

/**
 * What is still missing to run a profile on this machine: GPU/VRAM,
 * the preset model registered, and (via verifyModel, checked by the
 * caller/doctor) weights present with matching hash.
 */
export function profileReadiness(
  profileId: HardwareProfileId,
  gpus: GpuInfo[],
  registry?: ModelRegistry,
): ProfileReadiness {
  const profile = hardwareProfile(profileId);
  const detected = detectHardwareProfile(gpus);
  const missing: string[] = [];
  const bestVramMiB =
    gpus.length > 0 ? Math.max(...gpus.map((gpu) => gpu.vramTotalMiB)) : 0;
  if (profile.minVramMiB > 0 && bestVramMiB < profile.minVramMiB) {
    missing.push(
      gpus.length === 0
        ? `Nenhuma GPU NVIDIA detectada; o perfil ${profile.id} pede ` +
            `${profile.minVramMiB} MiB de VRAM.`
        : `Melhor GPU tem ${bestVramMiB} MiB de VRAM; o perfil ` +
            `${profile.id} pede ${profile.minVramMiB} MiB.`,
    );
  }
  if (profile.model) {
    const registered = registry?.models.some(
      (model) => model.id === profile.model?.id,
    );
    if (!registered) {
      missing.push(
        `Modelo ${profile.model.name} não registrado: registre o preset ` +
          `com o repositório/checkpoint/pesos já na máquina ` +
          `(models preset ${profile.id}). O motor não baixa pesos.`,
      );
    }
  }
  return {
    profile: profile.id,
    detectedProfile: detected.id,
    ready: missing.length === 0,
    missing,
  };
}
