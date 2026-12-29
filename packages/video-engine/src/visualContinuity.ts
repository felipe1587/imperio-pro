/**
 * Local, deterministic visual-continuity checks built on the engine's existing
 * FFmpeg executable. This is image-signature comparison, not face recognition.
 */
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { FilmProject, Scene, SceneVisualAnchor, VisualAnchorKind } from './types.js';

const execFileAsync = promisify(execFile);
const SIDE = 32;
const PIXELS = SIDE * SIDE;

export interface VisualAnchorResult {
  sceneId: string;
  anchorId: string;
  kind: VisualAnchorKind;
  referencePath: string;
  score: number;
  threshold: number;
  ok: boolean;
  metrics: {
    histogram: number;
    luminance: number;
    contrast: number;
    edges: number;
    structure: number;
  };
  sampleSeconds: number;
  issue?: string;
}

export interface VisualContinuityReport {
  ok: boolean;
  evaluated: number;
  results: VisualAnchorResult[];
  issues: string[];
}

interface Signature {
  histogram: number[];
  luminance: number;
  contrast: number;
  edges: number;
  bits: boolean[];
}

function regionFilter(anchor: SceneVisualAnchor): string {
  const region = anchor.region;
  if (!region) return `scale=${SIDE}:${SIDE}:flags=area,format=gray`;
  const values = [region.x, region.y, region.width, region.height];
  if (!values.every(Number.isFinite) || region.x < 0 || region.y < 0 ||
      region.width <= 0 || region.height <= 0 ||
      region.x + region.width > 1 || region.y + region.height > 1) {
    throw new Error(`Visual anchor ${anchor.id} has an invalid normalized region.`);
  }
  return `crop=iw*${region.width}:ih*${region.height}:iw*${region.x}:ih*${region.y},scale=${SIDE}:${SIDE}:flags=area,format=gray`;
}

async function extractSignature(
  inputPath: string,
  kind: 'image' | 'video',
  anchor: SceneVisualAnchor,
  ffmpegPath: string,
  sampleSeconds = 0,
): Promise<Signature> {
  const dir = await mkdtemp(join(tmpdir(), 'imperio-visual-'));
  const output = join(dir, 'sample.gray');
  try {
    const args = ['-y', '-v', 'error'];
    if (kind === 'video' && sampleSeconds > 0) {
      args.push('-ss', String(sampleSeconds));
    }
    args.push('-i', inputPath, '-frames:v', '1', '-vf', regionFilter(anchor), '-f', 'rawvideo', output);
    await execFileAsync(ffmpegPath, args, { maxBuffer: 2 * 1024 * 1024, windowsHide: true });
    const bytes = await readFile(output);
    if (bytes.length !== PIXELS) {
      throw new Error(`Expected ${PIXELS} grayscale pixels, received ${bytes.length}.`);
    }
    return signature(bytes);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function signature(bytes: Buffer): Signature {
  const histogram = Array.from({ length: 16 }, () => 0);
  let sum = 0;
  for (const value of bytes) {
    histogram[Math.min(15, value >> 4)] += 1;
    sum += value;
  }
  const luminance = sum / bytes.length;
  let variance = 0;
  for (const value of bytes) variance += (value - luminance) ** 2;
  const contrast = Math.sqrt(variance / bytes.length);
  const bits: boolean[] = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const block: number[] = [];
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) block.push(bytes[(y * 4 + dy) * SIDE + x * 4 + dx]);
      }
      bits.push(block.reduce((a, b) => a + b, 0) / block.length >= luminance);
    }
  }
  let edgeCount = 0;
  for (let y = 1; y < SIDE - 1; y++) {
    for (let x = 1; x < SIDE - 1; x++) {
      const center = bytes[y * SIDE + x];
      const gradient = Math.abs(center - bytes[y * SIDE + x + 1]) +
        Math.abs(center - bytes[(y + 1) * SIDE + x]);
      if (gradient >= 48) edgeCount++;
    }
  }
  return {
    histogram: histogram.map((count) => count / bytes.length),
    luminance,
    contrast,
    edges: edgeCount / ((SIDE - 2) * (SIDE - 2)),
    bits,
  };
}

function similarity(reference: Signature, frame: Signature): VisualAnchorResult['metrics'] {
  const histogram = reference.histogram.reduce(
    (score, value, index) => score + Math.min(value, frame.histogram[index]),
    0,
  );
  const luminance = 1 - Math.abs(reference.luminance - frame.luminance) / 255;
  const contrast = 1 - Math.min(1, Math.abs(reference.contrast - frame.contrast) / 128);
  const edges = 1 - Math.min(1, Math.abs(reference.edges - frame.edges) / 0.5);
  let equal = 0;
  for (let index = 0; index < reference.bits.length; index++) {
    if (reference.bits[index] === frame.bits[index]) equal++;
  }
  return { histogram, luminance, contrast, edges, structure: equal / reference.bits.length };
}

function combinedScore(metrics: VisualAnchorResult['metrics']): number {
  return metrics.histogram * 0.35 + metrics.luminance * 0.15 +
    metrics.contrast * 0.15 + metrics.edges * 0.10 + metrics.structure * 0.25;
}

/**
 * Compares explicit face/wardrobe/lighting/setting/object regions in each
 * scene against owner-supplied canonical reference images. A low score blocks
 * the render; no network, model download, or extra package is used.
 */
export async function evaluateVisualContinuity(
  project: FilmProject,
  options: { ffmpegPath?: string } = {},
): Promise<VisualContinuityReport> {
  const ffmpegPath = options.ffmpegPath ?? 'ffmpeg';
  const results: VisualAnchorResult[] = [];
  const issues: string[] = [];
  for (const scene of project.scenes) {
    if (!scene.visual) {
      if ((scene.visualAnchors ?? []).length > 0) {
        issues.push(`Scene ${scene.id} has visual anchors but no visual asset to inspect.`);
      }
      continue;
    }
    const sampleTimes = scene.visual.kind === 'video'
      ? [scene.durationSeconds * 0.2, scene.durationSeconds * 0.5, scene.durationSeconds * 0.8]
      : [0];
    for (const anchor of scene.visualAnchors ?? []) {
      const threshold = anchor.threshold ?? 0.78;
      for (const sampleSeconds of sampleTimes) {
        try {
          if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
            throw new Error(`Visual anchor ${anchor.id} threshold must be between 0 and 1.`);
          }
          const [reference, frame] = await Promise.all([
            extractSignature(anchor.referencePath, 'image', anchor, ffmpegPath),
            extractSignature(
              scene.visual.path,
              scene.visual.kind,
              anchor,
              ffmpegPath,
              sampleSeconds,
            ),
          ]);
          const metrics = similarity(reference, frame);
          const score = combinedScore(metrics);
          const ok = score >= threshold;
          const result: VisualAnchorResult = {
            sceneId: scene.id,
            anchorId: anchor.id,
            kind: anchor.kind,
            referencePath: anchor.referencePath,
            sampleSeconds,
            score,
            threshold,
            ok,
            metrics,
            ...(!ok ? { issue: `Visual continuity ${anchor.kind} score ${score.toFixed(3)} is below threshold ${threshold.toFixed(3)} at ${sampleSeconds.toFixed(2)}s.` } : {}),
          };
          results.push(result);
          if (!ok) issues.push(`Scene ${scene.id}, ${anchor.kind} ${anchor.id}: ${result.issue}`);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          results.push({
            sceneId: scene.id,
            anchorId: anchor.id,
            kind: anchor.kind,
            referencePath: anchor.referencePath,
            sampleSeconds,
            score: 0,
            threshold,
            ok: false,
            metrics: { histogram: 0, luminance: 0, contrast: 0, edges: 0, structure: 0 },
            issue: message,
          });
          issues.push(`Scene ${scene.id}, visual anchor ${anchor.id} at ${sampleSeconds.toFixed(2)}s: ${message}`);
        }
      }
    }
  }
  return { ok: issues.length === 0, evaluated: results.length, results, issues };
}

/** Validates anchor metadata before any rendering work starts. */
export function validateVisualAnchors(project: FilmProject): string[] {
  const issues: string[] = [];
  for (const scene of project.scenes) {
    const ids = new Set<string>();
    for (const anchor of scene.visualAnchors ?? []) {
      if (!anchor.id.trim() || ids.has(anchor.id)) {
        issues.push(`Scene ${scene.id} has an empty or duplicate visual anchor id: ${anchor.id}.`);
      }
      ids.add(anchor.id);
      if (!anchor.referencePath.trim()) {
        issues.push(`Scene ${scene.id}, visual anchor ${anchor.id} has no reference path.`);
      }
      if (anchor.threshold !== undefined &&
          (!Number.isFinite(anchor.threshold) || anchor.threshold < 0 || anchor.threshold > 1)) {
        issues.push(`Scene ${scene.id}, visual anchor ${anchor.id} has an invalid threshold.`);
      }
      if (anchor.region) {
        const { x, y, width, height } = anchor.region;
        if (![x, y, width, height].every(Number.isFinite) ||
            x < 0 || y < 0 || width <= 0 || height <= 0 ||
            x + width > 1 || y + height > 1) {
          issues.push(`Scene ${scene.id}, visual anchor ${anchor.id} has an invalid normalized region.`);
        }
      }
    }
  }
  return issues;
}
