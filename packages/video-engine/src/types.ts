/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CharacterReference {
  path: string;
  sha256?: string;
  note?: string;
}

export interface Character {
  id: string;
  name: string;
  description: string;
  wardrobe?: string;
  references: CharacterReference[];
}

export interface DialogueLine {
  characterId: string;
  text: string;
  /** Local audio file with this line already recorded/synthesized. */
  audioPath?: string;
}

export interface SceneVisual {
  kind: "image" | "video";
  path: string;
  sha256?: string;
}

export interface Scene {
  id: string;
  location: string;
  action: string;
  durationSeconds: number;
  characterIds: string[];
  dialogue: DialogueLine[];
  visual?: SceneVisual;
  /** Whole-scene local audio track; takes precedence over line audio. */
  audioPath?: string;
  camera?: string;
  cameraMove?: CameraMove;
  transition?: TransitionKind;
  colorGrade?: ColorGradePreset;
  /** Forbidden by default rules; present only so validation can reject it. */
  overlayText?: string;
}

export interface FilmRules {
  /** Default true: no burned-in title/season/episode text. */
  forbidOverlayText: boolean;
  /** Default true: dialogue must not speak project/season/episode labels. */
  forbidSpokenLabels: boolean;
  /** Extra forbidden spoken terms, matched accent/case-insensitively. */
  forbiddenSpokenTerms: string[];
  /** Default true: identical/near-identical scenes are rejected. */
  forbidDuplicateScenes: boolean;
}

export interface FilmProject {
  version: 1;
  title: string;
  targetDurationSeconds: number;
  width: number;
  height: number;
  fps: number;
  characters: Character[];
  scenes: Scene[];
  rules: FilmRules;
  cinema: CinemaSettings;
}

export const DEFAULT_RULES: FilmRules = {
  forbidOverlayText: true,
  forbidSpokenLabels: true,
  forbiddenSpokenTerms: [],
  forbidDuplicateScenes: true,
};

export function createProject(
  partial: Partial<FilmProject> & Pick<FilmProject, "title">,
): FilmProject {
  return {
    version: 1,
    targetDurationSeconds: 300,
    width: 1080,
    height: 1920,
    fps: 24,
    characters: [],
    scenes: [],
    ...partial,
    rules: { ...DEFAULT_RULES, ...(partial.rules ?? {}) },
    cinema: { ...DEFAULT_CINEMA, ...(partial.cinema ?? {}) },
  };
}

export type CameraMove =
  | "static"
  | "dolly-in"
  | "dolly-out"
  | "pan-left"
  | "pan-right"
  | "tilt-up"
  | "tilt-down";

export type TransitionKind = "cut" | "fade" | "fadeblack" | "dissolve";

export type ColorGradePreset =
  | "none"
  | "cinematic"
  | "noir"
  | "warm"
  | "cold"
  | "vintage";

export interface CinemaSettings {
  cameraMove: CameraMove;
  transition: TransitionKind;
  transitionSeconds: number;
  colorGrade: ColorGradePreset;
  /** Optional local .cube LUT file. */
  lutPath?: string;
  brightness: number;
  contrast: number;
  saturation: number;
  vignette: boolean;
  filmGrain: boolean;
  musicPath?: string;
  musicVolume: number;
  /** Duck the music under dialogue with a sidechain compressor. */
  musicDucking: boolean;
  dialogueVolume: number;
  loudnessNormalize: boolean;
  /** Optional sidecar/burned subtitles. Off by default per film rules. */
  subtitles: "off" | "sidecar" | "burn";
  quality: "draft" | "standard" | "high" | "master";
}

export const DEFAULT_CINEMA: CinemaSettings = {
  cameraMove: "dolly-in",
  transition: "fade",
  transitionSeconds: 0.4,
  colorGrade: "cinematic",
  brightness: 0,
  contrast: 1.05,
  saturation: 1.05,
  vignette: true,
  filmGrain: false,
  musicVolume: 0.18,
  musicDucking: true,
  dialogueVolume: 1,
  loudnessNormalize: true,
  subtitles: "off",
  quality: "standard",
};

export const FORMAT_PRESETS = {
  "kwai-vertical": { width: 1080, height: 1920, fps: 30 },
  "vertical-hd": { width: 720, height: 1280, fps: 30 },
  "horizontal-fullhd": { width: 1920, height: 1080, fps: 24 },
  "cinema-wide": { width: 2048, height: 858, fps: 24 },
  square: { width: 1080, height: 1080, fps: 30 },
} as const;

export type FormatPreset = keyof typeof FORMAT_PRESETS;

export const QUALITY_PROFILES = {
  draft: { crf: 28, preset: "veryfast", audioBitrate: "96k" },
  standard: { crf: 23, preset: "medium", audioBitrate: "128k" },
  high: { crf: 18, preset: "slow", audioBitrate: "192k" },
  master: { crf: 14, preset: "veryslow", audioBitrate: "256k" },
} as const;
