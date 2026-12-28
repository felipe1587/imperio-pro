/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from "node:child_process";
import { access, mkdir, rm, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import type { FilmProject, ScoreMood } from "./types.js";

const execFileAsync = promisify(execFile);

/**
 * Official score of the Império Video Engine, synthesized locally by
 * the engine itself with ffmpeg sine synthesis: chord pads, bass root
 * and a slow arpeggio per mood. No third-party audio file, no sample,
 * no external service — the track is generated on the owner's machine
 * for the exact film duration and then mixed by the existing render
 * path with sidechain ducking under dialogue.
 *
 * When the owner sets cinema.musicPath, that file wins and a missing
 * file fails closed (the engine never silently replaces an owner
 * track). Only with no owner track does the procedural score enter.
 */
export interface ScorePreset {
  mood: ScoreMood;
  label: string;
  /** Seconds per chord. */
  chordSeconds: number;
  /** Chord progression as frequencies (Hz), root first. */
  chords: number[][];
  /** Arpeggio note offsets (semitone ratios) cycled over each chord. */
  arpeggioRatios: number[];
  padVolume: number;
  bassVolume: number;
  arpeggioVolume: number;
  /** Lowpass cutoff for the pad bed, Hz. */
  lowpassHz: number;
}

// Frequencies are plain equal-temperament notes (A2=110, C3=130.81...).
export const SCORE_PRESETS: Record<ScoreMood, ScorePreset> = {
  cinematico: {
    mood: "cinematico",
    label: "Cinematográfico (Am–F–C–G)",
    chordSeconds: 4,
    chords: [
      [110, 130.81, 164.81],
      [87.31, 110, 130.81],
      [130.81, 164.81, 196],
      [98, 123.47, 146.83],
    ],
    arpeggioRatios: [2, 3, 4, 3],
    padVolume: 0.16,
    bassVolume: 0.22,
    arpeggioVolume: 0.05,
    lowpassHz: 1800,
  },
  tensao: {
    mood: "tensao",
    label: "Tensão (Dm–Bb–A–Dm)",
    chordSeconds: 4,
    chords: [
      [73.42, 110, 146.83],
      [58.27, 87.31, 116.54],
      [55, 82.41, 110],
      [73.42, 110, 146.83],
    ],
    arpeggioRatios: [2, 2, 3, 2],
    padVolume: 0.18,
    bassVolume: 0.26,
    arpeggioVolume: 0.03,
    lowpassHz: 900,
  },
  vitoria: {
    mood: "vitoria",
    label: "Vitória (C–G–Am–F)",
    chordSeconds: 3,
    chords: [
      [130.81, 164.81, 196],
      [98, 123.47, 146.83],
      [110, 130.81, 164.81],
      [87.31, 110, 130.81],
    ],
    arpeggioRatios: [2, 3, 4, 6],
    padVolume: 0.15,
    bassVolume: 0.2,
    arpeggioVolume: 0.07,
    lowpassHz: 2600,
  },
  melancolia: {
    mood: "melancolia",
    label: "Melancolia (Am–Em–F–E)",
    chordSeconds: 5,
    chords: [
      [110, 130.81, 164.81],
      [82.41, 98, 123.47],
      [87.31, 110, 130.81],
      [82.41, 103.83, 123.47],
    ],
    arpeggioRatios: [2, 3, 2, 3],
    padVolume: 0.14,
    bassVolume: 0.18,
    arpeggioVolume: 0.04,
    lowpassHz: 1400,
  },
  acao: {
    mood: "acao",
    label: "Ação (Dm–Dm–Bb–C)",
    chordSeconds: 2,
    chords: [
      [73.42, 110, 146.83],
      [73.42, 110, 146.83],
      [58.27, 87.31, 116.54],
      [65.41, 98, 130.81],
    ],
    arpeggioRatios: [4, 6, 4, 6],
    padVolume: 0.13,
    bassVolume: 0.3,
    arpeggioVolume: 0.06,
    lowpassHz: 2200,
  },
};

export function scorePreset(mood: ScoreMood | undefined): ScorePreset {
  return SCORE_PRESETS[mood ?? "cinematico"];
}

export interface ProceduralScoreOptions {
  outputPath: string;
  durationSeconds: number;
  mood?: ScoreMood;
  ffmpegPath?: string;
}

/** Seconds of one full chord progression cycle for a mood. */
export function scoreCycleSeconds(mood: ScoreMood | undefined): number {
  const preset = scorePreset(mood);
  return preset.chordSeconds * preset.chords.length;
}

/**
 * Generates the procedural score as a stereo WAV of exactly
 * durationSeconds. Deterministic: same mood + duration, same track.
 * Long durations loop one progression cycle instead of synthesizing
 * hundreds of tones, so a 1-hour film costs the same as a short one.
 */
export async function generateProceduralScore(
  options: ProceduralScoreOptions,
): Promise<string> {
  const preset = scorePreset(options.mood);
  const duration = options.durationSeconds;
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Invalid score duration: ${duration}`);
  }
  const ffmpegPath = options.ffmpegPath ?? "ffmpeg";
  const cycleSeconds = scoreCycleSeconds(options.mood);
  if (duration > cycleSeconds) {
    const cyclePath = `${options.outputPath}.cycle.wav`;
    await synthesizeScore(preset, cyclePath, cycleSeconds, ffmpegPath, true);
    const fadeOutStart = Math.max(0, duration - 1.5);
    try {
      await execFileAsync(ffmpegPath, [
        "-y",
        "-v",
        "error",
        "-stream_loop",
        "-1",
        "-i",
        cyclePath,
        "-af",
        `afade=t=in:st=0:d=0.8,afade=t=out:st=${fadeOutStart}:d=1.5,` +
          `atrim=0:${duration}`,
        "-t",
        String(duration),
        "-c:a",
        "pcm_s16le",
        options.outputPath,
      ]);
    } finally {
      await rm(cyclePath, { force: true });
    }
    const info = await stat(options.outputPath).catch(() => undefined);
    if (!info || info.size === 0) {
      throw new Error(
        `Procedural score generation produced no audio at ` +
          `${options.outputPath}; failing closed.`,
      );
    }
    return options.outputPath;
  }
  return synthesizeScore(
    preset,
    options.outputPath,
    duration,
    ffmpegPath,
    false,
  );
}

async function synthesizeScore(
  preset: ScorePreset,
  outputPath: string,
  duration: number,
  ffmpegPath: string,
  loopable: boolean,
): Promise<string> {
  const chordCount = Math.max(1, Math.ceil(duration / preset.chordSeconds));
  const inputs: string[] = [];
  const filters: string[] = [];
  const labels: string[] = [];
  let inputIndex = 0;
  const addTone = (
    frequency: number,
    startSeconds: number,
    toneSeconds: number,
    volume: number,
    fadeSeconds: number,
  ): void => {
    inputs.push(
      "-f",
      "lavfi",
      "-t",
      String(toneSeconds),
      "-i",
      `sine=frequency=${frequency.toFixed(2)}:sample_rate=48000`,
    );
    const label = `t${inputIndex}`;
    const delayMs = Math.round(startSeconds * 1000);
    const fadeOutStart = Math.max(0, toneSeconds - fadeSeconds);
    filters.push(
      `[${inputIndex}:a]aresample=48000,volume=${volume},` +
        `afade=t=in:st=0:d=${fadeSeconds},` +
        `afade=t=out:st=${fadeOutStart}:d=${fadeSeconds},` +
        `adelay=${delayMs}|${delayMs}[${label}]`,
    );
    labels.push(label);
    inputIndex++;
  };
  for (let chordIndex = 0; chordIndex < chordCount; chordIndex++) {
    const chord = preset.chords[chordIndex % preset.chords.length];
    const start = chordIndex * preset.chordSeconds;
    const toneSeconds = Math.min(
      preset.chordSeconds + 0.5,
      duration - start + 0.5,
    );
    if (toneSeconds <= 0) break;
    // Bass root, one octave under the chord root.
    addTone(chord[0] / 2, start, toneSeconds, preset.bassVolume, 0.4);
    // Pad chord (root doubled one octave up for body).
    chord.forEach((frequency, noteIndex) => {
      addTone(frequency, start, toneSeconds, preset.padVolume, 0.8);
      if (noteIndex === 0) {
        addTone(frequency * 2, start, toneSeconds, preset.padVolume / 3, 0.8);
      }
    });
    // Slow arpeggio over the chord root.
    const steps = preset.arpeggioRatios.length;
    const stepSeconds = preset.chordSeconds / steps;
    preset.arpeggioRatios.forEach((ratio, step) => {
      const noteStart = start + step * stepSeconds;
      if (noteStart >= duration) return;
      addTone(
        chord[0] * ratio,
        noteStart,
        Math.min(stepSeconds, duration - noteStart),
        preset.arpeggioVolume,
        Math.min(0.15, stepSeconds / 3),
      );
    });
  }
  const fadeOutStart = Math.max(0, duration - 1.5);
  const overallFades = loopable
    ? ""
    : `afade=t=in:st=0:d=0.8,afade=t=out:st=${fadeOutStart}:d=1.5,`;
  filters.push(
    labels.map((label) => `[${label}]`).join("") +
      `amix=inputs=${labels.length}:duration=longest:normalize=0,` +
      `lowpass=f=${preset.lowpassHz},aecho=0.8:0.6:180:0.25,` +
      overallFades +
      `atrim=0:${duration},alimiter=limit=0.85[a]`,
  );
  await mkdir(dirname(outputPath), { recursive: true });
  await execFileAsync(ffmpegPath, [
    "-y",
    "-v",
    "error",
    ...inputs,
    "-filter_complex",
    filters.join(";"),
    "-map",
    "[a]",
    "-t",
    String(duration),
    "-c:a",
    "pcm_s16le",
    outputPath,
  ]);
  const info = await stat(outputPath).catch(() => undefined);
  if (!info || info.size === 0) {
    throw new Error(
      `Procedural score generation produced no audio at ` +
        `${outputPath}; failing closed.`,
    );
  }
  return outputPath;
}

/**
 * Ensures the project has a score for rendering: the owner's track when
 * set (missing file = fail-closed), otherwise the locally synthesized
 * official score for the project mood, written into the work dir and
 * assigned to cinema.musicPath so the existing ducking mix uses it.
 */
export async function ensureProjectScore(
  project: FilmProject,
  workDir: string,
  ffmpegPath = "ffmpeg",
): Promise<{ musicPath: string; source: "owner" | "procedural" }> {
  if (project.cinema.musicPath) {
    try {
      await access(project.cinema.musicPath);
    } catch {
      throw new Error(
        `Owner music track not found: ${project.cinema.musicPath}. ` +
          "Fix the path or clear cinema.musicPath to use the locally " +
          "synthesized official score; the engine never silently " +
          "replaces an owner track.",
      );
    }
    return { musicPath: project.cinema.musicPath, source: "owner" };
  }
  const mood = project.cinema.musicMood ?? "cinematico";
  const outputPath = join(workDir, `score-${mood}.wav`);
  // Reuse the deterministic cycle already synthesized in this work dir
  // (resume/preview renders do not pay the synthesis again).
  const existing = await stat(outputPath).catch(() => undefined);
  if (existing && existing.size > 0) {
    project.cinema.musicPath = outputPath;
    return { musicPath: outputPath, source: "procedural" };
  }
  // One progression cycle is enough: the render mix loops the track
  // (stream_loop) for the whole film, however long it is.
  await generateProceduralScore({
    outputPath,
    durationSeconds: Math.min(
      project.targetDurationSeconds,
      scoreCycleSeconds(mood),
    ),
    mood,
    ffmpegPath,
  });
  project.cinema.musicPath = outputPath;
  return { musicPath: outputPath, source: "procedural" };
}
