/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { AsyncLocalStorage } from 'node:async_hooks';
import {
  buildSrt,
  crossfadePlan,
  sceneCheckpointKey,
  sceneVideoFilter,
} from './cinema.js';
import { ensureProjectScore } from './score.js';
import { sha256File } from './characters.js';
import {
  unapprovedScenes,
  validateProductionContinuity,
  type ProductionLibrary,
} from './library.js';
import { QUALITY_PROFILES, type FilmProject, type Scene } from './types.js';
import { validateProject } from './validate.js';
import { renderSpatialSceneSequence } from './renderer3d.js';
import {
  evaluateLightingContinuity,
  type LightingContinuityReport,
} from './lightingContinuity.js';
import {
  evaluateSpatialContinuity,
  type SpatialContinuityReport,
} from './spatialContinuity.js';
import {
  compileProjectLipSync,
  type ProjectLipSyncTimeline,
} from './lipSync.js';
import {
  evaluateVisualContinuity,
  validateVisualAnchors,
  type VisualContinuityReport,
} from './visualContinuity.js';

const execFileAsync = promisify(execFile);

export interface RenderOptions {
  outputPath: string;
  workDir: string;
  ffmpegPath?: string;
  ffprobePath?: string;
  /** Scenes rendered at once, clamped to 1..8. Default 4. */
  concurrency?: number;
  /** Cancels scene renders and assembly; checkpoints stay for resume. */
  signal?: AbortSignal;
  /** Receives resource samples while rendering. */
  onResourceSample?: (sample: import('./jobs.js').ResourceSample) => void;
  resourceSampleIntervalMs?: number;
  /** When supplied, final montage requires every scene explicitly approved. */
  library?: ProductionLibrary;
  requireSceneApproval?: boolean;
}

export function clampConcurrency(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return 4;
  return Math.min(8, Math.max(1, Math.floor(value)));
}

interface SceneCheckpoint {
  key: string;
  sha256: string;
  sizeBytes: number;
}

interface RenderCheckpoint {
  version: 1;
  scenes: Record<string, SceneCheckpoint>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRenderCheckpoint(value: unknown): value is RenderCheckpoint {
  if (!isRecord(value)) return false;
  const record = value;
  if (
    record.version !== 1 ||
    typeof record.scenes !== 'object' ||
    record.scenes === null ||
    Array.isArray(record.scenes)
  )
    return false;
  return Object.values(record.scenes).every((entry) => {
    if (!isRecord(entry)) return false;
    const scene = entry;
    return (
      typeof scene.key === 'string' &&
      /^[a-f0-9]{64}$/i.test(scene.key) &&
      typeof scene.sha256 === 'string' &&
      /^[a-f0-9]{64}$/i.test(scene.sha256) &&
      typeof scene.sizeBytes === 'number' &&
      Number.isSafeInteger(scene.sizeBytes) &&
      scene.sizeBytes > 0
    );
  });
}

async function saveCheckpointAtomically(
  path: string,
  checkpoint: RenderCheckpoint,
): Promise<void> {
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(checkpoint, null, 2) + '\n', {
      flag: 'wx',
    });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true }).catch(() => undefined);
  }
}

export interface RenderResult {
  outputPath: string;
  durationSeconds: number;
  sceneFiles: string[];
  frameFiles: string[];
  resumedScenes: number;
  quality: ProjectQualityReport;
  visualContinuity: VisualContinuityReport;
  lightingContinuity: LightingContinuityReport;
  spatialContinuity: SpatialContinuityReport;
  lipSync: ProjectLipSyncTimeline;
  subtitlePath?: string;
}

const renderSignalContext = new AsyncLocalStorage<AbortSignal | undefined>();
export interface SceneQualityReport {
  sceneId: string;
  ok: boolean;
  issues: string[];
  sizeBytes: number;
  sha256: string;
}

export interface ProjectQualityReport {
  ok: boolean;
  scenes: SceneQualityReport[];
  issues: string[];
}

/**
 * Decodes every scene's video and audio streams using the engine's existing
 * local media executable. It adds no media dependency or remote service.
 */
export async function evaluateSceneQuality(
  project: FilmProject,
  sceneFiles: string[],
  ffmpegPath = 'ffmpeg',
): Promise<ProjectQualityReport> {
  const scenes: SceneQualityReport[] = [];
  const issues: string[] = [];
  for (const [index, scene] of project.scenes.entries()) {
    const file = sceneFiles[index];
    const sceneIssues: string[] = [];
    let sizeBytes = 0;
    let sha256 = '';
    try {
      if (!file) throw new Error('Scene artifact path is missing.');
      const info = await stat(file);
      if (!info.isFile() || info.size === 0) {
        throw new Error('Scene artifact is empty or is not a regular file.');
      }
      sizeBytes = info.size;
      sha256 = await sha256File(file);
      await execFileAsync(
        ffmpegPath,
        [
          '-v',
          'error',
          '-i',
          file,
          '-map',
          '0:v:0',
          '-map',
          '0:a:0',
          '-f',
          'null',
          '-',
        ],
        {
          maxBuffer: 4 * 1024 * 1024,
          windowsHide: true,
          signal: renderSignalContext.getStore(),
        },
      );
    } catch (error) {
      sceneIssues.push(error instanceof Error ? error.message : String(error));
    }
    scenes.push({
      sceneId: scene.id,
      ok: sceneIssues.length === 0,
      issues: sceneIssues,
      sizeBytes,
      sha256,
    });
    for (const issue of sceneIssues) {
      issues.push(`Scene ${scene.id}: ${issue}`);
    }
  }
  if (sceneFiles.length !== project.scenes.length) {
    issues.push('Scene artifact count does not match the project scene count.');
  }
  return { ok: issues.length === 0, scenes, issues };
}

async function run(command: string, args: string[]): Promise<string> {
  const activeSignal = renderSignalContext.getStore();
  if (activeSignal?.aborted) {
    throw new Error('Render cancelled; checkpoints kept for resume.');
  }
  try {
    const { stdout } = await execFileAsync(command, args, {
      maxBuffer: 16 * 1024 * 1024,
      signal: activeSignal,
    });
    return stdout;
  } catch (error) {
    const detail =
      error instanceof Error && 'stderr' in error
        ? String((error as { stderr?: unknown }).stderr ?? '')
        : '';
    throw new Error(
      `${command} failed: ${error instanceof Error ? error.message : String(error)} ${detail.slice(-2000)}`,
    );
  }
}

export async function probeDurationSeconds(
  path: string,
  ffprobePath = 'ffprobe',
): Promise<number> {
  const stdout = await run(ffprobePath, [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'csv=p=0',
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
  if (!scene.visual && !scene.spatialScene) {
    throw new Error(
      `Scene ${scene.id} has no local visual or native spatial scene.`,
    );
  }
  const duration = String(scene.durationSeconds);
  const args: string[] = ['-y', '-v', 'error'];
  const spatialFrameDirectory = scene.spatialScene
    ? await mkdtemp(`${outputPath}.spatial-`)
    : undefined;
  try {
    if (scene.spatialScene && spatialFrameDirectory) {
      const sequence = await renderSpatialSceneSequence(
        scene.spatialScene,
        scene.durationSeconds,
        project.fps,
        spatialFrameDirectory,
      );
      args.push('-framerate', String(project.fps), '-i', sequence.pattern);
    } else if (scene.visual?.kind === 'image') {
      args.push('-loop', '1', '-t', duration, '-i', scene.visual.path);
    } else if (scene.visual) {
      args.push('-stream_loop', '-1', '-t', duration, '-i', scene.visual.path);
    }
    const audioPath = sceneAudioPath(scene);
    if (audioPath) {
      args.push('-i', audioPath);
    } else {
      args.push(
        '-f',
        'lavfi',
        '-t',
        duration,
        '-i',
        'anullsrc=channel_layout=stereo:sample_rate=48000',
      );
    }
    const videoFilter = sceneVideoFilter(project, scene, {
      applyTransitionFade: !crossfadePlan(project),
    });
    const quality = QUALITY_PROFILES[project.cinema.quality];
    args.push(
      '-filter_complex',
      `[0:v]${videoFilter}[v];[1:a]aresample=48000,volume=${project.cinema.dialogueVolume},apad,atrim=0:${duration}[a]`,
      '-map',
      '[v]',
      '-map',
      '[a]',
      '-t',
      duration,
      '-c:v',
      'libx264',
      '-preset',
      quality.preset,
      '-crf',
      String(quality.crf),
      '-c:a',
      'aac',
      '-b:a',
      quality.audioBitrate,
      '-movflags',
      '+faststart',
      outputPath,
    );
    await run(ffmpegPath, args);
  } finally {
    if (spatialFrameDirectory)
      await rm(spatialFrameDirectory, { recursive: true, force: true }).catch(
        () => undefined,
      );
  }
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
  // Absolutize first: the concat list resolves scene files relative to
  // its own directory, so a relative workDir/output (e.g. CLI
  // --output filme.mp4) would look for work/work/scene-001.mp4.
  options = {
    ...options,
    outputPath: resolve(options.outputPath),
    workDir: resolve(options.workDir),
  };
  let stopMonitor: (() => void) | undefined;
  if (options.onResourceSample) {
    const { startResourceMonitor } = await import('./jobs.js');
    stopMonitor = startResourceMonitor(
      options.resourceSampleIntervalMs ?? 5000,
      options.onResourceSample,
    );
  }
  try {
    return await renderSignalContext.run(options.signal, () =>
      renderProjectInner(project, options),
    );
  } finally {
    stopMonitor?.();
  }
}

async function renderProjectInner(
  project: FilmProject,
  options: RenderOptions,
): Promise<RenderResult> {
  const report = validateProject(project);
  const anchorIssues = validateVisualAnchors(project);
  if (anchorIssues.length > 0) {
    throw new Error(
      'Visual anchor validation failed:\\n' +
        anchorIssues.map((issue) => '- ' + issue).join('\\n'),
    );
  }
  if (!report.ok) {
    throw new Error(
      'Project failed validation:\n' +
        report.issues
          .map((issue) => `- [${issue.code}] ${issue.message}`)
          .join('\n'),
    );
  }
  if (options.requireSceneApproval || options.library) {
    if (!options.library) {
      throw new Error(
        'Scene approval is required but no production library was supplied.',
      );
    }
    const pending = unapprovedScenes(options.library, project);
    if (pending.length > 0) {
      throw new Error(
        `Final montage blocked: scenes require approval: ${pending.join(', ')}.`,
      );
    }
  }
  if (options.library) {
    const continuityIssues = await validateProductionContinuity(
      project,
      options.library,
    );
    if (continuityIssues.length > 0) {
      throw new Error(
        'Project continuity validation failed:\\n' +
          continuityIssues
            .map((issue) => `- [${issue.code}] ${issue.message}`)
            .join('\\n'),
      );
    }
  }
  const ffmpegPath = options.ffmpegPath ?? 'ffmpeg';
  const ffprobePath = options.ffprobePath ?? 'ffprobe';
  await mkdir(options.workDir, { recursive: true });
  await mkdir(dirname(options.outputPath), { recursive: true });
  if (renderSignalContext.getStore()?.aborted) {
    throw new Error('Render cancelled; checkpoints kept for resume.');
  }
  // Official score: owner track when set (missing = fail-closed),
  // otherwise the locally synthesized procedural score for the mood,
  // mixed below with the existing sidechain ducking.
  await ensureProjectScore(project, options.workDir, ffmpegPath);

  const checkpointPath = join(options.workDir, 'checkpoint.json');
  let checkpoint: RenderCheckpoint = { version: 1, scenes: {} };
  try {
    const parsed: unknown = JSON.parse(await readFile(checkpointPath, 'utf8'));
    if (isRenderCheckpoint(parsed)) {
      checkpoint = parsed;
    }
  } catch {
    // A malformed checkpoint is ignored; scene artifacts still require
    // their own fingerprint and size to be reused.
  }
  const sceneFiles: string[] = project.scenes.map((_, index) =>
    join(options.workDir, `scene-${String(index + 1).padStart(3, '0')}.mp4`),
  );
  let resumedScenes = 0;
  // Checkpoint writes are serialized so parallel scene renders never
  // corrupt checkpoint.json; resume semantics are unchanged.
  let checkpointWrite: Promise<void> = Promise.resolve();
  const saveCheckpoint = (): Promise<void> => {
    checkpointWrite = checkpointWrite.then(() =>
      saveCheckpointAtomically(checkpointPath, checkpoint),
    );
    return checkpointWrite;
  };
  const queue = project.scenes.map((scene, index) => ({ scene, index }));
  const worker = async (): Promise<void> => {
    for (;;) {
      const job = queue.shift();
      if (!job) return;
      const { scene, index } = job;
      const file = sceneFiles[index];
      const key = sceneCheckpointKey(project, scene);
      const saved = checkpoint.scenes[scene.id];
      let reusable = saved?.key === key;
      if (reusable) {
        try {
          const info = await stat(file);
          reusable =
            info.isFile() &&
            info.size > 0 &&
            info.size === saved.sizeBytes &&
            (await sha256File(file)) === saved.sha256;
        } catch {
          reusable = false;
        }
      }
      if (reusable) {
        const quality = await evaluateSceneQuality(
          { ...project, scenes: [scene] },
          [file],
          ffmpegPath,
        );
        reusable = quality.ok;
      }
      if (reusable) {
        resumedScenes++;
      } else {
        const extension = extname(file) || '.mp4';
        const stagedFile = join(
          dirname(file),
          `.${basename(file, extension)}.${randomUUID()}.partial${extension}`,
        );
        try {
          await renderScene(project, scene, stagedFile, ffmpegPath);
          const quality = await evaluateSceneQuality(
            { ...project, scenes: [scene] },
            [stagedFile],
            ffmpegPath,
          );
          if (!quality.ok) {
            throw new Error(
              `Scene ${scene.id} failed its quality gate: ${quality.issues.join('; ')}`,
            );
          }
          await rename(stagedFile, file);
          checkpoint.scenes[scene.id] = {
            key,
            sha256: quality.scenes[0].sha256,
            sizeBytes: quality.scenes[0].sizeBytes,
          };
          await saveCheckpoint();
        } finally {
          await rm(stagedFile, { force: true }).catch(() => undefined);
        }
      }
    }
  };
  const concurrency = Math.min(
    clampConcurrency(options.concurrency),
    Math.max(1, project.scenes.length),
  );
  const workerResults = await Promise.allSettled(
    Array.from({ length: concurrency }, () => worker()),
  );
  const workerFailure = workerResults.find(
    (result): result is PromiseRejectedResult => result.status === 'rejected',
  );
  if (workerFailure) throw workerFailure.reason;

  // Integrity gate: every rendered scene must still match the exact
  // checkpoint fingerprint before it can enter the final montage.
  for (const [index, file] of sceneFiles.entries()) {
    const scene = project.scenes[index];
    const saved = checkpoint.scenes[scene.id];
    const info = await stat(file).catch(() => undefined);
    if (
      !saved ||
      !info?.isFile() ||
      info.size === 0 ||
      info.size !== saved.sizeBytes ||
      (await sha256File(file)) !== saved.sha256
    ) {
      throw new Error(
        `Scene ${scene.id} failed the pre-montage integrity gate; final montage was blocked.`,
      );
    }
  }

  // Fail closed: every scene must decode with both video and audio
  // streams before the final montage starts.
  const quality = await evaluateSceneQuality(project, sceneFiles, ffmpegPath);
  if (!quality.ok) {
    throw new Error(
      'Scene quality gate failed; final montage was blocked:\\n' +
        quality.issues.map((issue) => `- ${issue}`).join('\\n'),
    );
  }
  for (const scene of quality.scenes) {
    const saved = checkpoint.scenes[scene.sceneId];
    if (
      !saved ||
      saved.sha256 !== scene.sha256 ||
      saved.sizeBytes !== scene.sizeBytes
    ) {
      throw new Error(
        `Scene ${scene.sceneId} changed after checkpoint verification; final montage was blocked.`,
      );
    }
  }

  const visualContinuity = await evaluateVisualContinuity(project, {
    ffmpegPath,
    ffprobePath,
    sceneMediaPaths: sceneFiles,
  });
  if (!visualContinuity.ok) {
    throw new Error(
      'Visual continuity gate failed; final montage was blocked:\\n' +
        visualContinuity.issues.map((issue) => `- ${issue}`).join('\\n'),
    );
  }

  const lightingContinuity = evaluateLightingContinuity(
    project.scenes.map((scene) => ({
      id: scene.id,
      spatialScene: scene.spatialScene,
    })),
  );
  if (!lightingContinuity.ok) {
    throw new Error(
      'Lighting continuity gate failed; final montage was blocked:\\n' +
        lightingContinuity.issues.map((issue) => `- ${issue}`).join('\\n'),
    );
  }

  const spatialContinuity = evaluateSpatialContinuity(project.scenes);
  const lipSync = compileProjectLipSync(project);
  const listPath = join(options.workDir, 'concat.txt');
  await writeFile(
    listPath,
    sceneFiles
      .map((file) => `file '${file.replace(/'/g, "'\\''")}'`)
      .join('\n') + '\n',
  );
  let subtitlePath: string | undefined;
  if (project.cinema.subtitles !== 'off') {
    subtitlePath = options.outputPath.replace(/\.mp4$/i, '.srt');
    await writeFile(subtitlePath, buildSrt(project));
  }
  const crossfade = crossfadePlan(project);
  const needsFinalPass =
    Boolean(crossfade) ||
    Boolean(project.cinema.musicPath) ||
    project.cinema.loudnessNormalize ||
    project.cinema.subtitles === 'burn';
  if (!needsFinalPass) {
    await run(ffmpegPath, [
      '-y',
      '-v',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      listPath,
      '-c',
      'copy',
      '-movflags',
      '+faststart',
      options.outputPath,
    ]);
  } else {
    const quality = QUALITY_PROFILES[project.cinema.quality];
    const args = ['-y', '-v', 'error'];
    const filters: string[] = [];
    let dialogueLabel: string;
    if (crossfade) {
      // Real crossfade: pad every scene but the last by the transition
      // duration, then xfade/acrossfade at each scene boundary so the
      // total duration stays exactly the sum of the scenes.
      for (const file of sceneFiles) args.push('-i', file);
      const d = crossfade.durationSeconds;
      project.scenes.forEach((_, index) => {
        const last = index === project.scenes.length - 1;
        filters.push(
          last
            ? `[${index}:v]null[v${index}]`
            : `[${index}:v]tpad=stop_mode=clone:stop_duration=${d}[v${index}]`,
          last
            ? `[${index}:a]anull[a${index}]`
            : `[${index}:a]apad=pad_dur=${d}[a${index}]`,
        );
      });
      let videoLabel = 'v0';
      let audioLabel = 'a0';
      crossfade.offsets.forEach((offset, index) => {
        const nextVideo = `vx${index}`;
        const nextAudio = `ax${index}`;
        filters.push(
          `[${videoLabel}][v${index + 1}]xfade=transition=${crossfade.transition}:duration=${d}:offset=${offset}[${nextVideo}]`,
          `[${audioLabel}][a${index + 1}]acrossfade=d=${d}[${nextAudio}]`,
        );
        videoLabel = nextVideo;
        audioLabel = nextAudio;
      });
      const burn =
        project.cinema.subtitles === 'burn' && subtitlePath
          ? `subtitles='${subtitlePath.replace(/'/g, "\\'")}'`
          : 'null';
      filters.push(`[${videoLabel}]${burn}[v]`);
      dialogueLabel = audioLabel;
    } else {
      args.push('-f', 'concat', '-safe', '0', '-i', listPath);
      const burn =
        project.cinema.subtitles === 'burn' && subtitlePath
          ? `subtitles='${subtitlePath.replace(/'/g, "\\'")}'`
          : 'null';
      filters.push(`[0:v]${burn}[v]`);
      dialogueLabel = '0:a';
    }
    if (project.cinema.musicPath) {
      const musicIndex = crossfade ? sceneFiles.length : 1;
      args.push('-stream_loop', '-1', '-i', project.cinema.musicPath);
      if (project.cinema.musicDucking) {
        // Sidechain ducking: the dialogue itself drives a compressor on
        // the music, so the track drops under speech and returns after.
        filters.push(
          `[${dialogueLabel}]asplit=2[dialogue][sidechain]`,
          `[${musicIndex}:a]aresample=48000,volume=${project.cinema.musicVolume}[music]`,
          '[music][sidechain]sidechaincompress=threshold=0.02:ratio=12:attack=20:release=400[ducked]',
          `[dialogue][ducked]amix=inputs=2:duration=first:dropout_transition=2${
            project.cinema.loudnessNormalize ? ',loudnorm' : ''
          }[a]`,
        );
      } else {
        filters.push(
          `[${musicIndex}:a]aresample=48000,volume=${project.cinema.musicVolume}[music]`,
          `[${dialogueLabel}][music]amix=inputs=2:duration=first:dropout_transition=2${
            project.cinema.loudnessNormalize ? ',loudnorm' : ''
          }[a]`,
        );
      }
    } else {
      filters.push(
        `[${dialogueLabel}]${
          project.cinema.loudnessNormalize ? 'loudnorm' : 'anull'
        }[a]`,
      );
    }
    args.push(
      '-filter_complex',
      filters.join(';'),
      '-map',
      '[v]',
      '-map',
      '[a]',
      '-t',
      String(project.targetDurationSeconds),
      '-c:v',
      'libx264',
      '-preset',
      quality.preset,
      '-crf',
      String(quality.crf),
      '-c:a',
      'aac',
      '-b:a',
      quality.audioBitrate,
      '-movflags',
      '+faststart',
      options.outputPath,
    );
    await run(ffmpegPath, args);
  }

  const frameFiles = await extractCheckFrames(
    project,
    options.outputPath,
    join(options.workDir, 'frames'),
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
    quality,
    visualContinuity,
    lightingContinuity,
    spatialContinuity,
    lipSync,
    ...(subtitlePath ? { subtitlePath } : {}),
  };
}

/** Extracts the midpoint frame of every scene for visual inspection. */
export async function extractCheckFrames(
  project: FilmProject,
  videoPath: string,
  framesDir: string,
  ffmpegPath = 'ffmpeg',
): Promise<string[]> {
  await mkdir(framesDir, { recursive: true });
  const frames: string[] = [];
  let cursor = 0;
  for (const [index, scene] of project.scenes.entries()) {
    const at = cursor + scene.durationSeconds / 2;
    cursor += scene.durationSeconds;
    const file = join(
      framesDir,
      `frame-${String(index + 1).padStart(3, '0')}-${scene.id}.jpg`,
    );
    await run(ffmpegPath, [
      '-y',
      '-v',
      'error',
      '-ss',
      String(at),
      '-i',
      videoPath,
      '-frames:v',
      '1',
      file,
    ]);
    frames.push(file);
  }
  return frames;
}

/** 64-bit average hash of a frame, for near-duplicate detection. */
export async function averageHash(
  imagePath: string,
  ffmpegPath = 'ffmpeg',
): Promise<bigint> {
  const { stdout } = await execFileAsync(
    ffmpegPath,
    [
      '-v',
      'error',
      '-i',
      imagePath,
      '-vf',
      'scale=8:8,format=gray',
      '-f',
      'rawvideo',
      '-',
    ],
    { encoding: 'buffer', maxBuffer: 1024 * 1024 },
  );
  const pixels: Buffer = stdout;
  if (pixels.length < 64) throw new Error(`Could not hash frame ${imagePath}`);
  const mean =
    [...pixels.subarray(0, 64)].reduce((sum, value) => sum + value, 0) / 64;
  let hash = 0n;
  for (let index = 0; index < 64; index++) {
    if (pixels[index] >= mean) hash |= 1n << BigInt(index);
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
  ffmpegPath = 'ffmpeg',
): Promise<Buffer> {
  const { stdout } = await execFileAsync(
    ffmpegPath,
    [
      '-v',
      'error',
      '-i',
      imagePath,
      '-vf',
      'scale=16:16,format=rgb24',
      '-f',
      'rawvideo',
      '-',
    ],
    { encoding: 'buffer', maxBuffer: 1024 * 1024 },
  );
  return stdout.subarray(0, 16 * 16 * 3);
}

export function signatureDistance(a: Buffer, b: Buffer): number {
  const length = Math.min(a.length, b.length);
  if (length === 0) return Number.POSITIVE_INFINITY;
  let total = 0;
  for (let index = 0; index < length; index++) {
    total += Math.abs(a[index] - b[index]);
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
  ffmpegPath = 'ffmpeg',
): Promise<FrameDuplicate[]> {
  const hashes: Array<{
    file: string;
    hash: bigint;
    sha: string;
    signature: Buffer;
  }> = [];
  for (const file of frameFiles) {
    const { readFile } = await import('node:fs/promises');
    const sha = createHash('sha256')
      .update(await readFile(file))
      .digest('hex');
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
        hashes[i].sha === hashes[j].sha
          ? 0
          : hammingDistance(hashes[i].hash, hashes[j].hash);
      const colorDistance = signatureDistance(
        hashes[i].signature,
        hashes[j].signature,
      );
      if (distance <= maxDistance && colorDistance <= 12) {
        duplicates.push({
          first: hashes[i].file,
          second: hashes[j].file,
          distance,
        });
      }
    }
  }
  return duplicates;
}

export interface AvSyncReport {
  videoDurationSeconds: number;
  audioDurationSeconds: number;
  driftSeconds: number;
  inSync: boolean;
}

/** Checks audio/video stream duration drift of a rendered MP4. */
export async function checkAvSync(
  path: string,
  ffprobePath = 'ffprobe',
  toleranceSeconds = 0.25,
): Promise<AvSyncReport> {
  const stdout = await run(ffprobePath, [
    '-v',
    'error',
    '-show_entries',
    'stream=codec_type,duration',
    '-of',
    'csv=p=0',
    path,
  ]);
  let video = 0;
  let audio = 0;
  for (const line of stdout.split('\n')) {
    const [type, duration] = line.split(',');
    const value = Number.parseFloat(duration ?? '');
    if (!Number.isFinite(value)) continue;
    if (type === 'video') video = Math.max(video, value);
    if (type === 'audio') audio = Math.max(audio, value);
  }
  const drift = Math.abs(video - audio);
  return {
    videoDurationSeconds: video,
    audioDurationSeconds: audio,
    driftSeconds: drift,
    inSync: video > 0 && audio > 0 && drift <= toleranceSeconds,
  };
}

/**
 * Lightweight preview proxy before export: renders the project at draft
 * quality and reduced resolution so the owner approves scenes cheaply.
 * The full export settings of the project are untouched.
 */
export async function renderPreview(
  project: FilmProject,
  options: RenderOptions & { maxWidth?: number },
): Promise<RenderResult> {
  const maxWidth = options.maxWidth ?? 360;
  const scale = Math.min(1, maxWidth / project.width);
  const previewProject: FilmProject = {
    ...project,
    width: Math.max(2, Math.round((project.width * scale) / 2) * 2),
    height: Math.max(2, Math.round((project.height * scale) / 2) * 2),
    cinema: { ...project.cinema, quality: 'draft' },
  };
  return renderProject(previewProject, options);
}
