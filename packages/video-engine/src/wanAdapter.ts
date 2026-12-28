#!/usr/bin/env node
/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from "node:child_process";
import { access, mkdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Adapter between the engine's model contract (JSON brief + output path
 * as the last two arguments) and the official Wan inference command
 * (`python generate.py --task ... --size ... --ckpt_dir ... --prompt
 * ...`, Wan-Video/Wan2.1 and Wan-Video/Wan2.2, Apache-2.0).
 *
 * Fail-closed: without the owner's Wan checkout, checkpoint directory
 * and a working Python environment, it errors clearly and generates
 * nothing. It never downloads code, weights or prompts, and prompt
 * extension services are never used.
 */
export interface WanAdapterOptions {
  repoDir: string;
  checkpointDir: string;
  task: string;
  size: string;
  pythonCommand: string;
  imageToVideo: boolean;
  wanArgs: string[];
}

export interface WanBrief {
  prompt: string;
  characters?: Array<{ brief: string; referenceImages: string[] }>;
  continuity?: string;
  rules?: string[];
}

export function parseWanAdapterArgs(argv: string[]): {
  options: WanAdapterOptions;
  brief: WanBrief;
  outputPath: string;
} {
  if (argv.length < 2) {
    throw new Error(
      "Wan adapter expects preset options, then the JSON brief and " +
        "the output path as the last two arguments.",
    );
  }
  const briefJson = argv[argv.length - 2];
  const outputPath = argv[argv.length - 1];
  const args = argv.slice(0, -2);
  const options: WanAdapterOptions = {
    repoDir: "",
    checkpointDir: "",
    task: "",
    size: "",
    pythonCommand: "python3",
    imageToVideo: false,
    wanArgs: [],
  };
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    const value = args[index + 1];
    switch (arg) {
      case "--repo":
        options.repoDir = value ?? "";
        index++;
        break;
      case "--ckpt-dir":
        options.checkpointDir = value ?? "";
        index++;
        break;
      case "--task":
        options.task = value ?? "";
        index++;
        break;
      case "--size":
        options.size = value ?? "";
        index++;
        break;
      case "--python":
        options.pythonCommand = value ?? "python3";
        index++;
        break;
      case "--image-to-video":
        options.imageToVideo = true;
        break;
      case "--wan-arg":
        if (value) options.wanArgs.push(value);
        index++;
        break;
      default:
        throw new Error(`Unknown Wan adapter option: ${arg}`);
    }
  }
  if (!options.repoDir || !options.checkpointDir || !options.task) {
    throw new Error(
      "Wan adapter needs --repo, --ckpt-dir and --task from the " +
        "registered preset; nothing was generated.",
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  const brief = JSON.parse(briefJson) as WanBrief;
  if (!brief.prompt) {
    throw new Error("Generation brief has no prompt; nothing was generated.");
  }
  return { options, brief, outputPath };
}

/** Prompt handed to Wan: scene, consistency briefs, continuity, rules. */
export function wanPrompt(brief: WanBrief): string {
  return [
    brief.prompt,
    ...(brief.characters ?? []).map((character) => character.brief),
    brief.continuity ?? "",
    ...(brief.rules ?? []),
  ]
    .filter(Boolean)
    .join("\n");
}

/** Official Wan generate.py argument list for one scene. */
export function buildWanArgs(
  options: WanAdapterOptions,
  brief: WanBrief,
  outputPath: string,
): string[] {
  const args = [
    join(options.repoDir, "generate.py"),
    "--task",
    options.task,
    "--size",
    options.size,
    "--ckpt_dir",
    options.checkpointDir,
    "--offload_model",
    "True",
    "--t5_cpu",
    ...options.wanArgs,
  ];
  const reference = brief.characters?.find(
    (character) => character.referenceImages.length > 0,
  )?.referenceImages[0];
  if (options.imageToVideo && reference) {
    args.push("--image", reference);
  }
  args.push("--prompt", wanPrompt(brief), "--save_file", outputPath);
  return args;
}

export async function runWanAdapter(argv: string[]): Promise<string> {
  const { options, brief, outputPath } = parseWanAdapterArgs(argv);
  const generatePy = join(options.repoDir, "generate.py");
  try {
    await access(generatePy);
  } catch {
    throw new Error(
      `Wan generate.py not found at ${generatePy}. Register the preset ` +
        "with the owner's Wan checkout; the engine never downloads it.",
    );
  }
  try {
    const info = await stat(options.checkpointDir);
    if (!info.isDirectory()) throw new Error("not a directory");
  } catch {
    throw new Error(
      `Wan checkpoint directory missing: ${options.checkpointDir}. ` +
        "The engine never downloads weights.",
    );
  }
  await mkdir(dirname(outputPath), { recursive: true });
  await execFileAsync(
    options.pythonCommand,
    buildWanArgs(options, brief, outputPath),
    { cwd: options.repoDir, maxBuffer: 64 * 1024 * 1024 },
  );
  const info = await stat(outputPath).catch(() => undefined);
  if (!info || info.size === 0) {
    throw new Error(
      `Wan generation produced no file at ${outputPath}; failing closed ` +
        "instead of inventing a scene.",
    );
  }
  return outputPath;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runWanAdapter(process.argv.slice(2)).then(
    (outputPath) => {
      process.stdout.write(outputPath + "\n");
    },
    (error: unknown) => {
      process.stderr.write(
        (error instanceof Error ? error.message : String(error)) + "\n",
      );
      process.exitCode = 1;
    },
  );
}
