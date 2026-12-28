/**
 * @license
 * Copyright 2026 Império Pro contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { buildSrt, sceneCheckpointKey, sceneVideoFilter } from "./cinema.js";
import { QUALITY_PROFILES, type FilmProject, type Scene } from "./types.js";
import { validateProject } from "./validate.js";

const execFileAsync = promisify(execFile);

export interface RenderOptions {
  outputPath: string;
  workDir: string;
  ffmpegPath?: string;
  ffprobePath?: string;
}

export interface RenderResult {
  outputPath: string;
  durationSeconds: number;
  sceneFiles: string[];
  frameFiles: string[];
  resumedScenes: number;
  subtitlePath?: string;
}

async function run(command: string, args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileAsync(command, args, {
      maxBuffer: 16 * 1024 * 1024,
    });
    return stdout;
  } catch (error) {
    const detail =
      error instanceof Error && "stderr" in error
        ? String((error as { stderr?: unknown }).stderr ?? "")
        : "";
    throw new Error(
      `${command} failed: ${error instanceof Error ? error.message : String(error)} ${detail.slice(-2000)}`,
    );
  }
}

export async function probeDurationSeconds(
  path: string,
  ffprobePath = "ffprobe",
): Promise<number> {
  const stdout = await run(ffprobePath, [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    path,
  ]);
  const duration = Number.parseFloat(stdout.trim());
  if (!Number.isFinite(duration)) {
    throw new Error(`Could not probe duration of ${path}`);
  }
  return duration;
}

function sceneAudioPath(scene: Scene): string | undefined {
  return (
    scene.audioPath ?? scene.dialogue.find((line) => line.audioPath)?.audioPath
  );
}

async function renderScene(
  project: FilmProject,
  scene: Scene,
  outputPath: string,
  ffmpegPath: string,
): Promise<void> {
  if (!scene.visual) {
    throw new Error(
      `Scene ${scene.id} has no visual. Supply a local image/video or ` +
        "configure a generation adapter; the engine never fakes a scene.",
    );
  }
  const duration = String(scene.durationSeconds);
  const args: string[] = ["-y", "-v", "error"];
  if (scene.visual.kind === "image") {
    args.push("-loop", "1", "-t", duration, "-i", scene.visual.path);
  } else {
    args.push("-stream_loop", "-1", "-t", duration, "-i", scene.visual.path);
  }
  const audioPath = sceneAudioPath(scene);
  if (audioPath) {
    args.push("-i", audioPath);
  } else {
    args.push(
      "-f",
      "lavfi",
      "-t",
      duration,
      "-i",
      "anullsrc=channel_layout=stereo:sample_rate=48000",
    );
  }
  const videoFilter = sceneVideoFilter(project, scene);
  const quality = QUALITY_PROFILES[project.cinema.quality];
  args.push(
    "-filter_complex",
    `[0:v]${videoFilter}[v];[1:a]aresample=48000,volume=${project.cinema.dialogueVolume},apad,atrim=0:${duration}[a]`,
    "-map",
    "[v]",
    "-map",
    "[a]",
    "-t",
    duration,
    "-c:v",
    "libx264",
    "-preset",
    quality.preset,
    "-crf",
    String(quality.crf),
    "-c:a",
    "aac",
    "-b:a",
    quality.audioBitrate,
    "-movflags",
    "+faststart",
    outputPath,
  );
  await run(ffmpegPath, args);
}

/**
 * Renders the whole film locally with ffmpeg: one clip per distinct scene,
 * dialogue audio per scene, automatic assembly, MP4 export at the target
 * duration, and one check frame extracted from every scene.
 */
export async function renderProject(
  project: FilmProject,
  options: RenderOptions,
): Promise<RenderResult> {
  const report = validateProject(project);
  if (!report.ok) {
    throw new Error(
      "Project failed validation:\n" +
        report.issues
          .map((issue) => `- [${issue.code}] ${issue.message}`)
          .join("\n"),
    );
  }
  const ffmpegPath = options.ffmpegPath ?? "ffmpeg";
  const ffprobePath = options.ffprobePath ?? "ffprobe";
  await mkdir(options.workDir, { recursive: true });
  await mkdir(dirname(options.outputPath), { recursive: true });

  const checkpointPath = join(options.workDir, "checkpoint.json");
  let checkpoint: Record<string, string> = {};
  try {
    checkpoint = JSON.parse(await readFile(checkpointPath, "utf8")) as Record<
      string,
      string
    >;
  } catch {
    checkpoint = {};
  }
  const sceneFiles: string[] = [];
  let resumedScenes = 0;
  for (const [index, scene] of project.scenes.entries()) {
    const file = join(
      options.workDir,
      `scene-${String(index + 1).padStart(3, "0")}.mp4`,
    );
    const key = sceneCheckpointKey(project, scene);
    let reusable = checkpoint[scene.id] === key;
    if (reusable) {
      try {
        await access(file);
      } catch {
        reusable = false;
      }
    }
    if (reusable) {
      resumedScenes++;
    } else {
      await renderScene(project, scene, file, ffmpegPath);
      checkpoint[scene.id] = key;
      await writeFile(checkpointPath, JSON.stringify(checkpoint, null, 2));
    }
    sceneFiles.push(file);
  }

  const listPath = join(options.workDir, "concat.txt");
  await writeFile(
    listPath,
    sceneFiles
      .map((file) => `file '${file.replace(/'/g, "'\\''")}'`)
      .join("\n") + "\n",
  );
  let subtitlePath: string | undefined;
  if (project.cinema.subtitles !== "off") {
    subtitlePath = options.outputPath.replace(/\.mp4$/i, ".srt");
    await writeFile(subtitlePath, buildSrt(project));
  }
  const needsFinalPass =
    Boolean(project.cinema.musicPath) ||
    project.cinema.loudnessNormalize ||
    project.cinema.subtitles === "burn";
  if (!needsFinalPass) {
    await run(ffmpegPath, [
      "-y",
      "-v",
      "error",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      listPath,
      "-c",
      "copy",
      "-movflags",
      "+faststart",
      options.outputPath,
    ]);
  } else {
    const quality = QUALITY_PROFILES[project.cinema.quality];
    const args = [
      "-y",
      "-v",
      "error",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      listPath,
    ];
    if (project.cinema.musicPath) {
      args.push("-stream_loop", "-1", "-i", project.cinema.musicPath);
    }
    const videoFilter =
      project.cinema.subtitles === "burn" && subtitlePath
        ? `subtitles='${subtitlePath.replace(/'/g, "\'")}'`
        : "null";
    const audioFilter = project.cinema.musicPath
      ? `[1:a]aresample=48000,volume=${project.cinema.musicVolume}[music];` +
        `[0:a][music]amix=inputs=2:duration=first:dropout_transition=2` +
        `${project.cinema.loudnessNormalize ? ",loudnorm" : ""}[a]`
      : `[0:a]${project.cinema.loudnessNormalize ? "loudnorm" : "anull"}[a]`;
    args.push(
      "-filter_complex",
      `[0:v]${videoFilter}[v];${audioFilter}`,
      "-map",
      "[v]",
      "-map",
      "[a]",
      "-t",
      String(project.targetDurationSeconds),
      "-c:v",
      "libx264",
      "-preset",
      quality.preset,
      "-crf",
      String(quality.crf),
      "-c:a",
      "aac",
      "-b:a",
      quality.audioBitrate,
      "-movflags",
      "+faststart",
      options.outputPath,
    );
    await run(ffmpegPath, args);
  }

  const frameFiles = await extractCheckFrames(
    project,
    options.outputPath,
    join(options.workDir, "frames"),
    ffmpegPath,
  );
  const durationSeconds = await probeDurationSeconds(
    options.outputPath,
    ffprobePath,
  );
  if (Math.abs(durationSeconds - project.targetDurationSeconds) > 1) {
    throw new Error(
      `Rendered ${durationSeconds}s but target is ${project.targetDurationSeconds}s.`,
    );
  }
  return {
    outputPath: options.outputPath,
    durationSeconds,
    sceneFiles,
    frameFiles,
    resumedScenes,
    ...(subtitlePath ? { subtitlePath } : {}),
  };
}

/** Extracts the midpoint frame of every scene for visual inspection. */
export async function extractCheckFrames(
  project: FilmProject,
  videoPath: string,
  framesDir: string,
  ffmpegPath = "ffmpeg",
): Promise<string[]> {
  await mkdir(framesDir, { recursive: true });
  const frames: string[] = [];
  let cursor = 0;
  for (const [index, scene] of project.scenes.entries()) {
    const at = cursor + scene.durationSeconds / 2;
    cursor += scene.durationSeconds;
    const file = join(
      framesDir,
      `frame-${String(index + 1).padStart(3, "0")}-${scene.id}.jpg`,
    );
    await run(ffmpegPath, [
      "-y",
      "-v",
      "error",
      "-ss",
      String(at),
      "-i",
      videoPath,
      "-frames:v",
      "1",
      file,
    ]);
    frames.push(file);
  }
  return frames;
}

/** 64-bit average hash of a frame, for near-duplicate detection. */
export async function averageHash(
  imagePath: string,
  ffmpegPath = "ffmpeg",
): Promise<bigint> {
  const { stdout } = await execFileAsync(
    ffmpegPath,
    [
      "-v",
      "error",
      "-i",
      imagePath,
      "-vf",
      "scale=8:8,format=gray",
      "-f",
      "rawvideo",
      "-",
    ],
    { encoding: "buffer", maxBuffer: 1024 * 1024 },
  );
  const pixels = stdout as unknown as Buffer;
  if (pixels.length < 64) throw new Error(`Could not hash frame ${imagePath}`);
  const mean =
    [...pixels.subarray(0, 64)].reduce((sum, value) => sum + value, 0) / 64;
  let hash = 0n;
  for (let index = 0; index < 64; index++) {
    if (pixels[index]! >= mean) hash |= 1n << BigInt(index);
  }
  return hash;
}

export function hammingDistance(a: bigint, b: bigint): number {
  let value = a ^ b;
  let distance = 0;
  while (value > 0n) {
    distance += Number(value & 1n);
    value >>= 1n;
  }
  return distance;
}

export async function frameSignature(
  imagePath: string,
  ffmpegPath = "ffmpeg",
): Promise<Buffer> {
  const { stdout } = await execFileAsync(
    ffmpegPath,
    [
      "-v",
      "error",
      "-i",
      imagePath,
      "-vf",
      "scale=16:16,format=rgb24",
      "-f",
      "rawvideo",
      "-",
    ],
    { encoding: "buffer", maxBuffer: 1024 * 1024 },
  );
  return (stdout as unknown as Buffer).subarray(0, 16 * 16 * 3);
}

export function signatureDistance(a: Buffer, b: Buffer): number {
  const length = Math.min(a.length, b.length);
  if (length === 0) return Number.POSITIVE_INFINITY;
  let total = 0;
  for (let index = 0; index < length; index++) {
    total += Math.abs(a[index]! - b[index]!);
  }
  return total / length;
}

export interface FrameDuplicate {
  first: string;
  second: string;
  distance: number;
}

/** Flags exact/near-duplicate check frames before a film is delivered. */
export async function findDuplicateFrames(
  frameFiles: string[],
  maxDistance = 4,
  ffmpegPath = "ffmpeg",
): Promise<FrameDuplicate[]> {
  const hashes: Array<{
    file: string;
    hash: bigint;
    sha: string;
    signature: Buffer;
  }> = [];
  for (const file of frameFiles) {
    const { readFile } = await import("node:fs/promises");
    const sha = createHash("sha256")
      .update(await readFile(file))
      .digest("hex");
    hashes.push({
      file,
      hash: await averageHash(file, ffmpegPath),
      sha,
      signature: await frameSignature(file, ffmpegPath),
    });
  }
  const duplicates: FrameDuplicate[] = [];
  for (let i = 0; i < hashes.length; i++) {
    for (let j = i + 1; j < hashes.length; j++) {
      const distance =
        hashes[i]!.sha === hashes[j]!.sha
          ? 0
          : hammingDistance(hashes[i]!.hash, hashes[j]!.hash);
      const colorDistance = signatureDistance(
        hashes[i]!.signature,
        hashes[j]!.signature,
      );
      if (distance <= maxDistance && colorDistance <= 12) {
        duplicates.push({
          first: hashes[i]!.file,
          second: hashes[j]!.file,
          distance,
        });
      }
    }
  }
  return duplicates;
}
