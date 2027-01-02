/**
 * @license
 * Copyright 2027 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
// Standalone package with no core dependency: node:os tmpdir is the
// platform temp dir here (the core helper would add a dependency cycle).
// eslint-disable-next-line no-restricted-imports
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type {
  FilmProject,
  SceneVisualAnchor,
  VisualAnchorKind,
} from './types.js';

const execFileAsync = promisify(execFile);
const SIDE = 32;
const CHANNELS = 3;
const PIXELS = SIDE * SIDE;
const BYTE_COUNT = PIXELS * CHANNELS;
const HISTOGRAM_BINS = 16;
const DEFAULT_SAMPLE_FRACTIONS = [0.15, 0.5, 0.85] as const;

export interface VisualSignatureMetrics {
  histogram: number;
  luminance: number;
  contrast: number;
  edges: number;
  structure: number;
  color: number;
  illuminationInvariant: number;
  normalizedLuminance: number;
}

export interface VisualAnchorResult {
  sceneId: string;
  anchorId: string;
  kind: VisualAnchorKind;
  characterId?: string;
  wardrobeElement?: 'garment' | 'accessory';
  objectId?: string;
  referencePath: string;
  score: number;
  threshold: number;
  ok: boolean;
  metrics: VisualSignatureMetrics;
  sampleSeconds: number;
  sampleFraction: number;
  mediaSource: 'source' | 'rendered-artifact';
  issue?: string;
}

export interface VisualShotTransitionResult {
  fromSceneId: string;
  toSceneId: string;
  anchorId: string;
  kind: VisualAnchorKind;
  score: number;
  threshold: number;
  ok: boolean;
  metrics: VisualSignatureMetrics;
  issue?: string;
}

export interface VisualWardrobeTransitionResult {
  fromSceneId: string;
  toSceneId: string;
  characterId: string;
  anchorId: string;
  element: 'garment' | 'accessory';
  score: number;
  threshold: number;
  ok: boolean;
  metrics: VisualSignatureMetrics;
  issue?: string;
}

export interface VisualObjectTransitionResult {
  fromSceneId: string;
  toSceneId: string;
  objectId: string;
  anchorId: string;
  score: number;
  threshold: number;
  ok: boolean;
  metrics: VisualSignatureMetrics;
  issue?: string;
}

export interface VisualTemporalTrackStep {
  sampleSeconds: number;
  sampleFraction: number;
  scoreFromPrevious: number | null;
  position: { x: number; y: number };
  displacementFromPrevious: number | null;
  ok: boolean;
}

export interface VisualTemporalTrack {
  sceneId: string;
  anchorId: string;
  kind: VisualAnchorKind;
  threshold: number;
  steps: VisualTemporalTrackStep[];
  ok: boolean;
}

export interface VisualCompositionResult {
  sceneId: string;
  shotSize?: FilmProject['scenes'][number]['shotSize'];
  cameraMove: FilmProject['scenes'][number]['cameraMove'];
  cameraId?: string;
  visualCenter: { x: number; y: number };
  quadrantOccupancy: [number, number, number, number];
}

export interface VisualCompositionTransitionResult {
  fromSceneId: string;
  toSceneId: string;
  compositionSimilarity: number;
  cameraIdentityMatches: boolean;
  framingMatches: boolean;
  ok: boolean;
  issue?: string;
}

export interface VisualContinuityReport {
  ok: boolean;
  evaluated: number;
  transitionsEvaluated: number;
  temporalTracksEvaluated: number;
  temporalTracks: VisualTemporalTrack[];
  wardrobeTransitionsEvaluated: number;
  wardrobeTransitions: VisualWardrobeTransitionResult[];
  objectTransitionsEvaluated: number;
  objectTransitions: VisualObjectTransitionResult[];
  compositionsEvaluated: number;
  compositions: VisualCompositionResult[];
  compositionTransitions: VisualCompositionTransitionResult[];
  analysisLevel: 'pixel-appearance';
  mediaBasis: 'source' | 'rendered-artifacts';
  results: VisualAnchorResult[];
  shotTransitions: VisualShotTransitionResult[];
  issues: string[];
}

interface Signature {
  histograms: [number[], number[], number[]];
  chromaticHistograms: [number[], number[], number[]];
  normalizedLuminanceHistogram: number[];
  luminance: number;
  contrast: number;
  chroma: [number, number];
  edges: number;
  bits: boolean[];
  /** Original RGB pixels retained for spatially precise patch matching. */
  pixels: Uint8Array;
}

export interface VisualContinuityOptions {
  ffmpegPath?: string;
  ffprobePath?: string;
  sampleFractions?: readonly number[];
  /** Ordered rendered scene artifacts; when supplied, analyze these instead of source media. */
  sceneMediaPaths?: readonly string[];
}

function regionFilter(anchor: SceneVisualAnchor): string {
  const region = anchor.region;
  if (!region) return `scale=${SIDE}:${SIDE}:flags=area,format=rgb24`;
  const values = [region.x, region.y, region.width, region.height];
  if (
    !values.every(Number.isFinite) ||
    region.x < 0 ||
    region.y < 0 ||
    region.width <= 0 ||
    region.height <= 0 ||
    region.x + region.width > 1 ||
    region.y + region.height > 1
  ) {
    throw new Error(
      `Visual anchor ${anchor.id} has an invalid normalized region.`,
    );
  }
  return `crop=iw*${region.width}:ih*${region.height}:iw*${region.x}:ih*${region.y},scale=${SIDE}:${SIDE}:flags=area,format=rgb24`;
}

async function probeDuration(
  inputPath: string,
  ffprobePath: string,
): Promise<number> {
  const { stdout } = await execFileAsync(
    ffprobePath,
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      inputPath,
    ],
    { maxBuffer: 1024 * 1024, windowsHide: true },
  );
  const duration = Number.parseFloat(stdout.trim());
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(
      `Could not determine a valid media duration for ${inputPath}.`,
    );
  }
  return duration;
}

const SEARCH_SIDE = 96;

interface TrackedPatch {
  signature: Signature;
  x: number;
  y: number;
  score: number;
}

async function extractSearchFrame(
  inputPath: string,
  kind: 'image' | 'video',
  ffmpegPath: string,
  sampleSeconds: number,
): Promise<Uint8Array> {
  const dir = await mkdtemp(join(tmpdir(), 'imperio-track-'));
  const output = join(dir, 'frame.rgb');
  try {
    const args = ['-y', '-v', 'error'];
    args.push('-i', inputPath);
    if (kind === 'video' && sampleSeconds > 0)
      args.push('-ss', String(sampleSeconds));
    args.push(
      '-frames:v',
      '1',
      '-vf',
      `scale=${SEARCH_SIDE}:${SEARCH_SIDE},format=rgb24`,
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      output,
    );
    await execFileAsync(ffmpegPath, args, {
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
    });
    const bytes = await readFile(output);
    if (bytes.length !== SEARCH_SIDE * SEARCH_SIDE * CHANNELS) {
      throw new Error(
        `Expected ${SEARCH_SIDE * SEARCH_SIDE * CHANNELS} tracking-frame bytes, received ${bytes.length}.`,
      );
    }
    return bytes;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function trackPatch(
  frame: Uint8Array,
  reference: Signature,
  region: NonNullable<SceneVisualAnchor['region']>,
): TrackedPatch {
  const patchWidth = Math.max(4, Math.round(SEARCH_SIDE * region.width));
  const patchHeight = Math.max(4, Math.round(SEARCH_SIDE * region.height));
  const maxX = SEARCH_SIDE - patchWidth;
  const maxY = SEARCH_SIDE - patchHeight;
  let best: TrackedPatch | undefined;
  const stepX = Math.max(2, Math.floor(Math.max(1, maxX) / 12));
  const stepY = Math.max(2, Math.floor(Math.max(1, maxY) / 12));
  for (let y = 0; y <= maxY; y += stepY) {
    for (let x = 0; x <= maxX; x += stepX) {
      const patch = new Uint8Array(BYTE_COUNT);
      for (let py = 0; py < SIDE; py++) {
        const sourceY =
          y +
          Math.min(
            patchHeight - 1,
            Math.floor(((py + 0.5) * patchHeight) / SIDE),
          );
        for (let px = 0; px < SIDE; px++) {
          const sourceX =
            x +
            Math.min(
              patchWidth - 1,
              Math.floor(((px + 0.5) * patchWidth) / SIDE),
            );
          const sourceOffset = (sourceY * SEARCH_SIDE + sourceX) * CHANNELS;
          const targetOffset = (py * SIDE + px) * CHANNELS;
          patch[targetOffset] = frame[sourceOffset];
          patch[targetOffset + 1] = frame[sourceOffset + 1];
          patch[targetOffset + 2] = frame[sourceOffset + 2];
        }
      }
      const signature = createSignature(patch);
      let absoluteError = 0;
      for (let index = 0; index < BYTE_COUNT; index++) {
        absoluteError += Math.abs(patch[index] - reference.pixels[index]);
      }
      const pixelSimilarity = 1 - absoluteError / (BYTE_COUNT * 255);
      const appearanceSimilarity = combinedScore(
        compareSignatures(reference, signature),
      );
      // Histogram-only ties are common for flat backgrounds. Raw RGB error
      // preserves spatial detail so the tracker follows the actual patch.
      const score = pixelSimilarity * 0.8 + appearanceSimilarity * 0.2;
      if (!best || score > best.score) {
        best = { signature, x: x / SEARCH_SIDE, y: y / SEARCH_SIDE, score };
      }
    }
  }
  if (!best)
    throw new Error(
      'Visual anchor tracking could not find a candidate region.',
    );
  return best;
}

async function extractSignature(
  inputPath: string,
  kind: 'image' | 'video',
  anchor: SceneVisualAnchor,
  ffmpegPath: string,
  sampleSeconds = 0,
): Promise<Signature> {
  const dir = await mkdtemp(join(tmpdir(), 'imperio-visual-'));
  const output = join(dir, 'sample.rgb');
  try {
    const args = ['-y', '-v', 'error'];
    args.push('-i', inputPath);
    if (kind === 'video' && sampleSeconds > 0) {
      args.push('-ss', String(sampleSeconds));
    }
    args.push(
      '-frames:v',
      '1',
      '-vf',
      regionFilter(anchor),
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      output,
    );
    await execFileAsync(ffmpegPath, args, {
      maxBuffer: 2 * 1024 * 1024,
      windowsHide: true,
    });
    const bytes = await readFile(output);
    if (bytes.length !== BYTE_COUNT) {
      throw new Error(
        `Expected ${BYTE_COUNT} RGB bytes, received ${bytes.length}.`,
      );
    }
    return createSignature(bytes);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Pure deterministic feature extraction; exported for fixture-based tests. */
export function createSignature(bytes: Uint8Array): Signature {
  if (bytes.length !== BYTE_COUNT) {
    throw new Error(
      `A visual signature requires exactly ${BYTE_COUNT} RGB bytes.`,
    );
  }
  const histograms: [number[], number[], number[]] = [
    Array.from({ length: HISTOGRAM_BINS }, () => 0),
    Array.from({ length: HISTOGRAM_BINS }, () => 0),
    Array.from({ length: HISTOGRAM_BINS }, () => 0),
  ];
  const chromaticHistograms: [number[], number[], number[]] = [
    Array.from({ length: HISTOGRAM_BINS }, () => 0),
    Array.from({ length: HISTOGRAM_BINS }, () => 0),
    Array.from({ length: HISTOGRAM_BINS }, () => 0),
  ];
  let luminanceSum = 0;
  let redGreen = 0;
  let blueGreen = 0;
  const luminances = new Float64Array(PIXELS);

  for (let pixel = 0; pixel < PIXELS; pixel++) {
    const offset = pixel * CHANNELS;
    const red = bytes[offset];
    const green = bytes[offset + 1];
    const blue = bytes[offset + 2];
    histograms[0][red >> 4]++;
    histograms[1][green >> 4]++;
    histograms[2][blue >> 4]++;
    // Chromaticity ratios are less sensitive to exposure than raw RGB values.
    const channelTotal = red + green + blue;
    if (channelTotal > 0) {
      chromaticHistograms[0][
        Math.min(15, Math.floor((red / channelTotal) * 16))
      ]++;
      chromaticHistograms[1][
        Math.min(15, Math.floor((green / channelTotal) * 16))
      ]++;
      chromaticHistograms[2][
        Math.min(15, Math.floor((blue / channelTotal) * 16))
      ]++;
    } else {
      chromaticHistograms[0][0]++;
      chromaticHistograms[1][0]++;
      chromaticHistograms[2][0]++;
    }
    const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
    luminances[pixel] = luminance;
    luminanceSum += luminance;
    redGreen += red - green;
    blueGreen += blue - green;
  }

  const luminance = luminanceSum / PIXELS;
  let variance = 0;
  for (const value of luminances) variance += (value - luminance) ** 2;
  const contrast = Math.sqrt(variance / PIXELS);
  // Z-score normalization removes global exposure offset and positive contrast gain
  // while preserving the relative tonal distribution of the registered region.
  // Below a two-level standard deviation, RGB codec noise can dominate a flat
  // image. Treat that signal as neutral instead of amplifying it into false
  // spatial or normalized-luminance differences.
  const normalizedLuminanceHistogram = Array.from(
    { length: HISTOGRAM_BINS },
    () => 0,
  );
  const hasMeaningfulLuminanceVariation = contrast >= 2;
  if (hasMeaningfulLuminanceVariation) {
    for (const value of luminances) {
      const normalized = (value - luminance) / contrast;
      const bin = Math.max(
        0,
        Math.min(
          HISTOGRAM_BINS - 1,
          Math.floor(((normalized + 3) / 6) * HISTOGRAM_BINS),
        ),
      );
      normalizedLuminanceHistogram[bin]++;
    }
  } else {
    normalizedLuminanceHistogram[Math.floor(HISTOGRAM_BINS / 2)] = PIXELS;
  }

  const bits: boolean[] = [];
  for (let blockY = 0; blockY < 8; blockY++) {
    for (let blockX = 0; blockX < 8; blockX++) {
      let blockSum = 0;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          blockSum += luminances[(blockY * 4 + y) * SIDE + blockX * 4 + x];
        }
      }
      bits.push(hasMeaningfulLuminanceVariation && blockSum / 16 >= luminance);
    }
  }

  let edgeStrength = 0;
  let edgeCount = 0;
  for (let y = 1; y < SIDE - 1; y++) {
    for (let x = 1; x < SIDE - 1; x++) {
      const index = y * SIDE + x;
      const horizontal = Math.abs(luminances[index] - luminances[index + 1]);
      const vertical = Math.abs(luminances[index] - luminances[index + SIDE]);
      const gradient = horizontal + vertical;
      edgeStrength += Math.min(1, gradient / 255);
      if (gradient >= 48) edgeCount++;
    }
  }
  const edgeArea = (SIDE - 2) * (SIDE - 2);

  return {
    histograms: [
      histograms[0].map((count) => count / PIXELS),
      histograms[1].map((count) => count / PIXELS),
      histograms[2].map((count) => count / PIXELS),
    ],
    chromaticHistograms: [
      chromaticHistograms[0].map((count) => count / PIXELS),
      chromaticHistograms[1].map((count) => count / PIXELS),
      chromaticHistograms[2].map((count) => count / PIXELS),
    ],
    normalizedLuminanceHistogram: normalizedLuminanceHistogram.map(
      (count) => count / PIXELS,
    ),
    luminance,
    contrast,
    chroma: [redGreen / PIXELS, blueGreen / PIXELS],
    edges: (edgeCount / edgeArea + edgeStrength / edgeArea) / 2,
    bits,
    pixels: new Uint8Array(bytes),
  };
}

function histogramSimilarity(reference: Signature, frame: Signature): number {
  let total = 0;
  for (let channel = 0; channel < CHANNELS; channel++) {
    total += reference.histograms[channel].reduce(
      (score, value, index) =>
        score + Math.min(value, frame.histograms[channel][index]),
      0,
    );
  }
  return total / CHANNELS;
}

function chromaticHistogramSimilarity(
  reference: Signature,
  frame: Signature,
): number {
  let total = 0;
  for (let channel = 0; channel < CHANNELS; channel++) {
    total += reference.chromaticHistograms[channel].reduce(
      (score, value, index) =>
        score + Math.min(value, frame.chromaticHistograms[channel][index]),
      0,
    );
  }
  return total / CHANNELS;
}

function normalizedLuminanceSimilarity(
  reference: Signature,
  frame: Signature,
): number {
  return reference.normalizedLuminanceHistogram.reduce(
    (score, value, index) =>
      score + Math.min(value, frame.normalizedLuminanceHistogram[index]),
    0,
  );
}

/** Pure weighted comparison; independent of media decoding and filesystem. */
export function compareSignatures(
  reference: Signature,
  frame: Signature,
): VisualSignatureMetrics {
  const histogram = histogramSimilarity(reference, frame);
  const normalizedLuminance = normalizedLuminanceSimilarity(reference, frame);
  const chromaticity = chromaticHistogramSimilarity(reference, frame);
  // Exposure-invariant descriptors contribute independently to the final score.
  const illuminationInvariant = chromaticity * 0.6 + normalizedLuminance * 0.4;
  const luminance =
    1 - Math.min(1, Math.abs(reference.luminance - frame.luminance) / 255);
  const contrast =
    1 - Math.min(1, Math.abs(reference.contrast - frame.contrast) / 128);
  const edges = 1 - Math.min(1, Math.abs(reference.edges - frame.edges) / 0.5);
  const colorDistance = Math.hypot(
    reference.chroma[0] - frame.chroma[0],
    reference.chroma[1] - frame.chroma[1],
  );
  const color = 1 - Math.min(1, colorDistance / (255 * Math.SQRT2));
  let equal = 0;
  for (let index = 0; index < reference.bits.length; index++) {
    if (reference.bits[index] === frame.bits[index]) equal++;
  }
  return {
    histogram,
    luminance,
    contrast,
    edges,
    structure: equal / reference.bits.length,
    color,
    illuminationInvariant,
    normalizedLuminance,
  };
}

function combinedScore(metrics: VisualSignatureMetrics): number {
  return (
    metrics.histogram * 0.15 +
    metrics.luminance * 0.05 +
    metrics.contrast * 0.05 +
    metrics.edges * 0.1 +
    metrics.structure * 0.15 +
    metrics.color * 0.15 +
    metrics.illuminationInvariant * 0.3 +
    metrics.normalizedLuminance * 0.05
  );
}

function validateSampleFractions(fractions: readonly number[]): void {
  if (
    fractions.length === 0 ||
    fractions.some((value) => !Number.isFinite(value) || value < 0 || value > 1)
  ) {
    throw new Error(
      'Visual sample fractions must be a non-empty list between 0 and 1.',
    );
  }
}

/**
 * Compares manually registered regions against local canonical references.
 * Video samples are positioned relative to the source asset's actual duration,
 * not the target scene duration (which may loop a shorter source clip).
 */
export async function evaluateVisualContinuity(
  project: FilmProject,
  options: VisualContinuityOptions = {},
): Promise<VisualContinuityReport> {
  const ffmpegPath = options.ffmpegPath ?? 'ffmpeg';
  const ffprobePath = options.ffprobePath ?? 'ffprobe';
  const fractions = options.sampleFractions ?? DEFAULT_SAMPLE_FRACTIONS;
  validateSampleFractions(fractions);

  const results: VisualAnchorResult[] = [];
  const shotTransitions: VisualShotTransitionResult[] = [];
  const temporalTracks: VisualTemporalTrack[] = [];
  const wardrobeTransitions: VisualWardrobeTransitionResult[] = [];
  const objectTransitions: VisualObjectTransitionResult[] = [];
  const compositions: VisualCompositionResult[] = [];
  const compositionTransitions: VisualCompositionTransitionResult[] = [];
  const issues: string[] = [...validateVisualAnchors(project)];
  const durationCache = new Map<string, Promise<number>>();
  const rendered = options.sceneMediaPaths !== undefined;
  if (rendered && options.sceneMediaPaths!.length !== project.scenes.length) {
    throw new Error(
      'Rendered scene artifact count must match the project scene count.',
    );
  }
  const midpointSignatures = new Map<string, Signature>();
  const temporalSignatures = new Map<
    string,
    Array<{
      fraction: number;
      seconds: number;
      signature: Signature;
      x: number;
      y: number;
    }>
  >();
  const mediaByScene = new Map<
    string,
    { path: string; kind: 'image' | 'video' }
  >();
  const compositionSignatures = new Map<string, Signature>();
  for (const [index, scene] of project.scenes.entries()) {
    const renderedPath = options.sceneMediaPaths?.[index];
    if (renderedPath)
      mediaByScene.set(scene.id, { path: renderedPath, kind: 'video' });
    else if (scene.visual)
      mediaByScene.set(scene.id, {
        path: scene.visual.path,
        kind: scene.visual.kind,
      });
  }

  for (const scene of project.scenes) {
    const media = mediaByScene.get(scene.id);
    if (!media) continue;
    try {
      let sampleSeconds = 0;
      if (media.kind === 'video') {
        let duration = durationCache.get(media.path);
        if (!duration) {
          duration = probeDuration(media.path, ffprobePath);
          durationCache.set(media.path, duration);
        }
        sampleSeconds = Math.min(
          (await duration) - 0.001,
          (await duration) * 0.5,
        );
      }
      const signature = await extractSignature(
        media.path,
        media.kind,
        { id: '__composition__', kind: 'setting', referencePath: '' },
        ffmpegPath,
        sampleSeconds,
      );
      compositionSignatures.set(scene.id, signature);
      const occupied = signature.bits.map((bit) => (bit ? 1 : 0));
      let total = 0;
      let weightedX = 0;
      let weightedY = 0;
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          const value = occupied[y * 8 + x];
          total += value;
          weightedX += (value * (x + 0.5)) / 8;
          weightedY += (value * (y + 0.5)) / 8;
        }
      const quadrantOccupancy: [number, number, number, number] = [0, 0, 0, 0];
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++)
          if (occupied[y * 8 + x])
            quadrantOccupancy[(y >= 4 ? 2 : 0) + (x >= 4 ? 1 : 0)]++;
      for (let q = 0; q < 4; q++) quadrantOccupancy[q] /= 16;
      compositions.push({
        sceneId: scene.id,
        shotSize: scene.shotSize,
        cameraMove: scene.cameraMove ?? project.cinema.cameraMove,
        cameraId: scene.cameraId,
        visualCenter: {
          x: total ? weightedX / total : 0.5,
          y: total ? weightedY / total : 0.5,
        },
        quadrantOccupancy,
      });
    } catch (error) {
      issues.push(
        `Scene ${scene.id}: composition analysis failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  for (let index = 1; index < project.scenes.length; index++) {
    const previous = project.scenes[index - 1];
    const current = project.scenes[index];
    const a = compositionSignatures.get(previous.id);
    const b = compositionSignatures.get(current.id);
    if (!a || !b) continue;
    const metrics = compareSignatures(a, b);
    const compositionSimilarity =
      metrics.structure * 0.5 +
      metrics.edges * 0.25 +
      metrics.illuminationInvariant * 0.25;
    const cameraIdentityMatches =
      !previous.cameraId ||
      !current.cameraId ||
      previous.cameraId === current.cameraId;
    const framingMatches =
      !previous.shotSize ||
      !current.shotSize ||
      previous.shotSize === current.shotSize;
    const sameCast = current.characterIds.some((id) =>
      previous.characterIds.includes(id),
    );
    const ok =
      !sameCast ||
      (cameraIdentityMatches &&
        framingMatches &&
        compositionSimilarity >= 0.55);
    const issue = ok
      ? undefined
      : `Composition/camera continuity changed across scenes ${previous.id} and ${current.id} while a character continues.`;
    compositionTransitions.push({
      fromSceneId: previous.id,
      toSceneId: current.id,
      compositionSimilarity,
      cameraIdentityMatches,
      framingMatches,
      ok,
      ...(issue ? { issue } : {}),
    });
    if (issue) issues.push(issue);
  }

  for (const scene of project.scenes) {
    const anchors = scene.visualAnchors ?? [];
    if (anchors.length === 0) continue;
    const media = mediaByScene.get(scene.id);
    if (!media) {
      issues.push(
        `Scene ${scene.id} has visual anchors but no ${rendered ? 'rendered artifact' : 'visual asset'} to inspect.`,
      );
      continue;
    }

    let samplePoints: Array<{ fraction: number; seconds: number }>;
    if (media.kind === 'image') {
      samplePoints = [{ fraction: 0, seconds: 0 }];
    } else {
      try {
        let duration = durationCache.get(media.path);
        if (!duration) {
          duration = probeDuration(media.path, ffprobePath);
          durationCache.set(media.path, duration);
        }
        const sourceDuration = await duration;
        samplePoints = fractions.map((fraction) => ({
          fraction,
          seconds: Math.min(sourceDuration - 0.001, sourceDuration * fraction),
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        issues.push(
          `Scene ${scene.id}: could not determine source video sampling points: ${message}`,
        );
        continue;
      }
    }

    for (const anchor of anchors) {
      const threshold = anchor.threshold ?? 0.78;
      for (const sample of samplePoints) {
        try {
          if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
            throw new Error(
              `Visual anchor ${anchor.id} threshold must be between 0 and 1.`,
            );
          }
          const reference = await extractSignature(
            anchor.referencePath,
            'image',
            anchor,
            ffmpegPath,
          );
          const tracked = anchor.region
            ? trackPatch(
                await extractSearchFrame(
                  media.path,
                  media.kind,
                  ffmpegPath,
                  sample.seconds,
                ),
                reference,
                anchor.region,
              )
            : undefined;
          const frame =
            tracked?.signature ??
            (await extractSignature(
              media.path,
              media.kind,
              anchor,
              ffmpegPath,
              sample.seconds,
            ));
          const metrics = compareSignatures(reference, frame);
          const score = tracked?.score ?? combinedScore(metrics);
          const anchorKey = `${scene.id}::${anchor.id}::${anchor.kind}`;
          const position = tracked
            ? { x: tracked.x, y: tracked.y }
            : { x: anchor.region?.x ?? 0, y: anchor.region?.y ?? 0 };
          if (sample.fraction === 0.5) midpointSignatures.set(anchorKey, frame);
          const trackSamples = temporalSignatures.get(anchorKey) ?? [];
          trackSamples.push({
            fraction: sample.fraction,
            seconds: sample.seconds,
            signature: frame,
            ...position,
          });
          temporalSignatures.set(anchorKey, trackSamples);
          const ok = score >= threshold;
          const issue = ok
            ? undefined
            : `Visual appearance score ${score.toFixed(3)} is below threshold ${threshold.toFixed(3)} at ${sample.seconds.toFixed(2)}s.`;
          results.push({
            sceneId: scene.id,
            anchorId: anchor.id,
            kind: anchor.kind,
            ...(anchor.characterId ? { characterId: anchor.characterId } : {}),
            ...(anchor.wardrobeElement
              ? { wardrobeElement: anchor.wardrobeElement }
              : {}),
            referencePath: anchor.referencePath,
            sampleSeconds: sample.seconds,
            sampleFraction: sample.fraction,
            mediaSource: rendered ? 'rendered-artifact' : 'source',
            score,
            threshold,
            ok,
            metrics,
            ...(issue ? { issue } : {}),
          });
          if (issue)
            issues.push(
              `Scene ${scene.id}, ${anchor.kind} ${anchor.id}: ${issue}`,
            );
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          results.push({
            sceneId: scene.id,
            anchorId: anchor.id,
            kind: anchor.kind,
            referencePath: anchor.referencePath,
            sampleSeconds: sample.seconds,
            sampleFraction: sample.fraction,
            mediaSource: rendered ? 'rendered-artifact' : 'source',
            score: 0,
            threshold,
            ok: false,
            metrics: {
              histogram: 0,
              luminance: 0,
              contrast: 0,
              edges: 0,
              structure: 0,
              color: 0,
              illuminationInvariant: 0,
              normalizedLuminance: 0,
            },
            issue: message,
          });
          issues.push(
            `Scene ${scene.id}, visual anchor ${anchor.id} at ${sample.seconds.toFixed(2)}s: ${message}`,
          );
        }
      }
    }
  }

  // Track each fixed, manually registered region through ordered samples within a shot.
  // This is temporal appearance tracking at a fixed normalized ROI, not object detection.
  for (const scene of project.scenes) {
    for (const anchor of scene.visualAnchors ?? []) {
      const key = `${scene.id}::${anchor.id}::${anchor.kind}`;
      const samples = temporalSignatures.get(key) ?? [];
      if (samples.length < 2) continue;
      const threshold = anchor.threshold ?? 0.78;
      const steps = samples.map((sample, index) => {
        if (index === 0)
          return {
            sampleSeconds: sample.seconds,
            sampleFraction: sample.fraction,
            scoreFromPrevious: null,
            position: { x: sample.x, y: sample.y },
            displacementFromPrevious: null,
            ok: true,
          };
        const metrics = compareSignatures(
          samples[index - 1].signature,
          sample.signature,
        );
        const score = combinedScore(metrics);
        const displacement = Math.hypot(
          sample.x - samples[index - 1].x,
          sample.y - samples[index - 1].y,
        );
        const ok = score >= threshold;
        if (!ok)
          issues.push(
            `Scene ${scene.id}, ${anchor.kind} ${anchor.id}: temporal appearance drift ${score.toFixed(3)} is below ${threshold.toFixed(3)} between ${samples[index - 1].seconds.toFixed(2)}s and ${sample.seconds.toFixed(2)}s.`,
          );
        return {
          sampleSeconds: sample.seconds,
          sampleFraction: sample.fraction,
          scoreFromPrevious: score,
          position: { x: sample.x, y: sample.y },
          displacementFromPrevious: displacement,
          ok,
        };
      });
      temporalTracks.push({
        sceneId: scene.id,
        anchorId: anchor.id,
        kind: anchor.kind,
        threshold,
        steps,
        ok: steps.every((step) => step.ok),
      });
    }
  }

  // Compare the same explicitly registered anchor across adjacent rendered shots.
  // This measures appearance consistency; it does not identify people or objects.
  if (rendered) {
    for (let index = 1; index < project.scenes.length; index++) {
      const previous = project.scenes[index - 1];
      const current = project.scenes[index];
      const previousAnchors = previous.visualAnchors ?? [];
      const currentAnchors = new Map(
        (current.visualAnchors ?? []).map((anchor) => [
          `${anchor.id}::${anchor.kind}`,
          anchor,
        ]),
      );
      const currentWardrobe = new Map(
        (current.visualAnchors ?? [])
          .filter(
            (anchor) =>
              anchor.kind === 'wardrobe' &&
              anchor.characterId &&
              anchor.wardrobeElement,
          )
          .map((anchor) => [
            `${anchor.characterId}::${anchor.wardrobeElement}`,
            anchor,
          ]),
      );
      const currentObjects = new Map(
        (current.visualAnchors ?? [])
          .filter((anchor) => anchor.kind === 'object' && anchor.objectId)
          .map((anchor) => [anchor.objectId!, anchor]),
      );
      for (const before of previousAnchors) {
        const after =
          currentAnchors.get(`${before.id}::${before.kind}`) ??
          (before.kind === 'wardrobe' &&
          before.characterId &&
          before.wardrobeElement
            ? currentWardrobe.get(
                `${before.characterId}::${before.wardrobeElement}`,
              )
            : before.kind === 'object' && before.objectId
              ? currentObjects.get(before.objectId)
              : undefined);
        if (!after) {
          if (
            before.kind === 'wardrobe' &&
            before.characterId &&
            before.wardrobeElement &&
            current.characterIds.includes(before.characterId)
          ) {
            const issue = `Wardrobe continuity missing: character ${before.characterId} has no ${before.wardrobeElement} anchor in scene ${current.id}.`;
            issues.push(issue);
            wardrobeTransitions.push({
              fromSceneId: previous.id,
              toSceneId: current.id,
              characterId: before.characterId,
              anchorId: before.id,
              element: before.wardrobeElement,
              score: 0,
              threshold: before.threshold ?? 0.78,
              ok: false,
              metrics: {
                histogram: 0,
                luminance: 0,
                contrast: 0,
                edges: 0,
                structure: 0,
                color: 0,
                illuminationInvariant: 0,
                normalizedLuminance: 0,
              },
              issue,
            });
          }
          if (
            before.kind === 'object' &&
            before.objectId &&
            current.objectIds?.includes(before.objectId)
          ) {
            const issue = `Object continuity missing: object ${before.objectId} is declared in scene ${current.id} but has no visual anchor.`;
            issues.push(issue);
            objectTransitions.push({
              fromSceneId: previous.id,
              toSceneId: current.id,
              objectId: before.objectId,
              anchorId: before.id,
              score: 0,
              threshold: before.threshold ?? 0.78,
              ok: false,
              metrics: {
                histogram: 0,
                luminance: 0,
                contrast: 0,
                edges: 0,
                structure: 0,
                color: 0,
                illuminationInvariant: 0,
                normalizedLuminance: 0,
              },
              issue,
            });
          }
          continue;
        }
        if (before.kind === 'object' && before.objectId !== after.objectId) {
          const issue = `Object anchor ${before.id} changes stable object identity between scenes ${previous.id} and ${current.id}.`;
          issues.push(issue);
          objectTransitions.push({
            fromSceneId: previous.id,
            toSceneId: current.id,
            objectId: before.objectId ?? '',
            anchorId: before.id,
            score: 0,
            threshold: Math.max(
              before.threshold ?? 0.78,
              after.threshold ?? 0.78,
            ),
            ok: false,
            metrics: {
              histogram: 0,
              luminance: 0,
              contrast: 0,
              edges: 0,
              structure: 0,
              color: 0,
              illuminationInvariant: 0,
              normalizedLuminance: 0,
            },
            issue,
          });
          continue;
        }
        if (
          before.kind === 'wardrobe' &&
          (before.characterId !== after.characterId ||
            before.wardrobeElement !== after.wardrobeElement)
        ) {
          const issue = `Wardrobe anchor ${before.id} changes character or element classification between scenes ${previous.id} and ${current.id}.`;
          issues.push(issue);
          wardrobeTransitions.push({
            fromSceneId: previous.id,
            toSceneId: current.id,
            characterId: before.characterId ?? '',
            anchorId: before.id,
            element: before.wardrobeElement ?? 'garment',
            score: 0,
            threshold: Math.max(
              before.threshold ?? 0.78,
              after.threshold ?? 0.78,
            ),
            ok: false,
            metrics: {
              histogram: 0,
              luminance: 0,
              contrast: 0,
              edges: 0,
              structure: 0,
              color: 0,
              illuminationInvariant: 0,
              normalizedLuminance: 0,
            },
            issue,
          });
          continue;
        }
        const from = midpointSignatures.get(
          `${previous.id}::${before.id}::${before.kind}`,
        );
        const to = midpointSignatures.get(
          `${current.id}::${after.id}::${after.kind}`,
        );
        if (!from || !to) continue;
        const metrics = compareSignatures(from, to);
        const score = combinedScore(metrics);
        const threshold = Math.max(
          before.threshold ?? 0.78,
          after.threshold ?? 0.78,
        );
        const ok = score >= threshold;
        const issue = ok
          ? undefined
          : `Adjacent rendered shots differ for shared anchor ${before.id}: ${score.toFixed(3)} is below ${threshold.toFixed(3)}.`;
        shotTransitions.push({
          fromSceneId: previous.id,
          toSceneId: current.id,
          anchorId: before.id,
          kind: before.kind,
          score,
          threshold,
          ok,
          metrics,
          ...(issue ? { issue } : {}),
        });
        if (
          before.kind === 'wardrobe' &&
          before.characterId &&
          before.wardrobeElement
        ) {
          wardrobeTransitions.push({
            fromSceneId: previous.id,
            toSceneId: current.id,
            characterId: before.characterId,
            anchorId: before.id,
            element: before.wardrobeElement,
            score,
            threshold,
            ok,
            metrics,
            ...(issue ? { issue } : {}),
          });
        }
        if (before.kind === 'object' && before.objectId) {
          objectTransitions.push({
            fromSceneId: previous.id,
            toSceneId: current.id,
            objectId: before.objectId,
            anchorId: before.id,
            score,
            threshold,
            ok,
            metrics,
            ...(issue ? { issue } : {}),
          });
        }
        if (issue) issues.push(issue);
      }
    }
  }

  return {
    ok: issues.length === 0,
    evaluated: results.length,
    transitionsEvaluated: shotTransitions.length,
    temporalTracksEvaluated: temporalTracks.length,
    temporalTracks,
    wardrobeTransitionsEvaluated: wardrobeTransitions.length,
    wardrobeTransitions,
    objectTransitionsEvaluated: objectTransitions.length,
    objectTransitions,
    compositionsEvaluated: compositions.length,
    compositions,
    compositionTransitions,
    analysisLevel: 'pixel-appearance',
    mediaBasis: rendered ? 'rendered-artifacts' : 'source',
    results,
    shotTransitions,
    issues,
  };
}

/** Validates anchor metadata before any rendering work starts. */
export function validateVisualAnchors(project: FilmProject): string[] {
  const issues: string[] = [];
  for (const scene of project.scenes) {
    const ids = new Set<string>();
    const declaredObjects = new Set<string>();
    for (const objectId of scene.objectIds ?? []) {
      if (!objectId.trim() || declaredObjects.has(objectId)) {
        issues.push(
          `Scene ${scene.id} has an empty or duplicate objectId: ${objectId}.`,
        );
      }
      declaredObjects.add(objectId);
    }
    const anchoredObjects = new Set(
      (scene.visualAnchors ?? [])
        .filter((anchor) => anchor.kind === 'object' && anchor.objectId)
        .map((anchor) => anchor.objectId!),
    );
    for (const objectId of declaredObjects) {
      if (!anchoredObjects.has(objectId)) {
        issues.push(
          `Scene ${scene.id} declares object ${objectId} without a visual anchor.`,
        );
      }
    }
    for (const anchor of scene.visualAnchors ?? []) {
      if (!anchor.id.trim() || ids.has(anchor.id)) {
        issues.push(
          `Scene ${scene.id} has an empty or duplicate visual anchor id: ${anchor.id}.`,
        );
      }
      ids.add(anchor.id);
      if (!anchor.referencePath.trim()) {
        issues.push(
          `Scene ${scene.id}, visual anchor ${anchor.id} has no reference path.`,
        );
      }
      if (anchor.kind === 'object' && !anchor.objectId) {
        issues.push(
          `Scene ${scene.id}, object anchor ${anchor.id} must identify its stable objectId.`,
        );
      }
      if (anchor.kind !== 'object' && anchor.objectId !== undefined) {
        issues.push(
          `Scene ${scene.id}, non-object anchor ${anchor.id} cannot set objectId.`,
        );
      }
      if (anchor.objectId !== undefined && !anchor.objectId.trim()) {
        issues.push(
          `Scene ${scene.id}, object anchor ${anchor.id} has an empty objectId.`,
        );
      }
      if (anchor.kind === 'wardrobe' && !anchor.characterId) {
        issues.push(
          `Scene ${scene.id}, wardrobe anchor ${anchor.id} must identify its characterId.`,
        );
      }
      if (anchor.kind === 'wardrobe' && !anchor.wardrobeElement) {
        issues.push(
          `Scene ${scene.id}, wardrobe anchor ${anchor.id} must classify garment or accessory.`,
        );
      }
      if (anchor.kind !== 'wardrobe' && anchor.wardrobeElement !== undefined) {
        issues.push(
          `Scene ${scene.id}, visual anchor ${anchor.id} sets wardrobeElement on non-wardrobe anchor.`,
        );
      }
      if (
        anchor.characterId !== undefined &&
        !project.characters.some(
          (character) => character.id === anchor.characterId,
        )
      ) {
        issues.push(
          `Scene ${scene.id}, visual anchor ${anchor.id} references unknown character ${anchor.characterId}.`,
        );
      }
      if (
        anchor.wardrobeElement !== undefined &&
        anchor.wardrobeElement !== 'garment' &&
        anchor.wardrobeElement !== 'accessory'
      ) {
        issues.push(
          `Scene ${scene.id}, visual anchor ${anchor.id} has an invalid wardrobe element.`,
        );
      }
      if (
        anchor.threshold !== undefined &&
        (!Number.isFinite(anchor.threshold) ||
          anchor.threshold < 0 ||
          anchor.threshold > 1)
      ) {
        issues.push(
          `Scene ${scene.id}, visual anchor ${anchor.id} has an invalid threshold.`,
        );
      }
      if (anchor.region) {
        const { x, y, width, height } = anchor.region;
        if (
          ![x, y, width, height].every(Number.isFinite) ||
          x < 0 ||
          y < 0 ||
          width <= 0 ||
          height <= 0 ||
          x + width > 1 ||
          y + height > 1
        ) {
          issues.push(
            `Scene ${scene.id}, visual anchor ${anchor.id} has an invalid normalized region.`,
          );
        }
      }
    }
  }
  return issues;
}
