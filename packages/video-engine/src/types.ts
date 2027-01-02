/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { SpatialSceneDefinition } from './spatial3d.js';

export interface CharacterReference {
  path: string;
  sha256?: string;
  note?: string;
}

/**
 * Official voice profile of a character, stored in the production
 * library so the same voice follows the character across episodes.
 * The engine ships no voice and downloads none: `modelPath`/`voiceId`
 * point at files/models the owner already has on the machine.
 */
export interface CharacterVoiceProfile {
  /** Local engine that synthesizes this character. */
  engine: 'piper' | 'kokoro' | 'command';
  /** Piper voice model (.onnx) on the owner's disk. */
  modelPath?: string;
  /** Piper voice config (.onnx.json); defaults to modelPath + ".json". */
  configPath?: string;
  /** Kokoro voice id (e.g. a Brazilian Portuguese voice) or speaker id. */
  voiceId?: string;
  /** Language code for the engine (Kokoro uses "p" for pt-BR). */
  language?: string;
  /** Multi-speaker index for Piper voices that have one. */
  speaker?: number;
  /** Speaking rate multiplier; 1 is the engine default. */
  speed?: number;
  note?: string;
}

export interface Character {
  id: string;
  name: string;
  description: string;
  wardrobe?: string;
  references: CharacterReference[];
  /** Official local voice of this character, when registered. */
  voice?: CharacterVoiceProfile;
}

export type VisemeName =
  | 'sil'
  | 'aa'
  | 'ee'
  | 'ih'
  | 'oh'
  | 'ou'
  | 'fv'
  | 'th'
  | 'l'
  | 'mbp'
  | 'rest';
export interface VisemeCue {
  timeSeconds: number;
  viseme: VisemeName;
  weight?: number;
}
export interface DialogueLine {
  characterId: string;
  text: string;
  /** Local audio file with this line already recorded/synthesized. */
  audioPath?: string;
  /** Scene-relative timing for deterministic dialogue synchronization. */
  startSeconds?: number;
  endSeconds?: number;
  /** Authored or locally analyzed mouth cues for a compatible face rig. */
  visemes?: VisemeCue[];
}

export interface SceneVisual {
  kind: 'image' | 'video';
  path: string;
  sha256?: string;
}

export type VisualAnchorKind =
  | 'face'
  | 'wardrobe'
  | 'lighting'
  | 'setting'
  | 'object';

export interface VisualAnchorRegion {
  /** Normalized horizontal position and size, each in the inclusive range 0..1. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SceneVisualAnchor {
  id: string;
  kind: VisualAnchorKind;
  /** Canonical local reference image for this visual element. */
  referencePath: string;
  /** Optional normalized crop shared by the scene frame and reference image. */
  region?: VisualAnchorRegion;
  /** Character owning this anchor; required to bind wardrobe continuity to one character. */
  characterId?: string;
  /** Distinguishes clothing from accessories for wardrobe continuity reports. */
  wardrobeElement?: 'garment' | 'accessory';
  /** Stable production-library identity for a tracked prop/object. */
  objectId?: string;
  /** Minimum pixel-signature similarity in the range 0..1. */
  threshold?: number;
}

export interface Scene {
  id: string;
  location: string;
  action: string;
  durationSeconds: number;
  characterIds: string[];
  /** Stable IDs of props/objects visibly present in this scene. */
  objectIds?: string[];
  dialogue: DialogueLine[];
  visual?: SceneVisual;
  /** Fully authored native 3D scene; rendered locally by the Império spatial engine. */
  spatialScene?: SpatialSceneDefinition;
  /** Explicit visual regions to compare against canonical local reference images. */
  visualAnchors?: SceneVisualAnchor[];
  /** Whole-scene local audio track; takes precedence over line audio. */
  audioPath?: string;
  camera?: string;
  /** Framing intent carried consistently into scene generation and rendering. */
  shotSize?: ShotSize;
  cameraMove?: CameraMove;
  /** Optional camera/framing identity for continuity reporting across cuts. */
  cameraId?: string;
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
  partial: Partial<FilmProject> & Pick<FilmProject, 'title'>,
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

export type ShotSize =
  | 'establishing'
  | 'wide'
  | 'medium'
  | 'close-up'
  | 'two-shot';

export type CameraMove =
  | 'static'
  | 'dolly-in'
  | 'dolly-out'
  | 'pan-left'
  | 'pan-right'
  | 'tilt-up'
  | 'tilt-down';

export type TransitionKind = 'cut' | 'fade' | 'fadeblack' | 'dissolve';

/** Moods of the locally synthesized official score. */
export type ScoreMood =
  | 'cinematico'
  | 'tensao'
  | 'vitoria'
  | 'melancolia'
  | 'acao';

export type ColorGradePreset =
  | 'none'
  | 'cinematic'
  | 'noir'
  | 'warm'
  | 'cold'
  | 'vintage';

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
  /**
   * Mood of the official score. When no owner music file is set, the
   * engine synthesizes this score locally (procedural, no third-party
   * audio) and mixes it with the same ducking as an owner track.
   */
  musicMood?: ScoreMood;
  musicVolume: number;
  /** Duck the music under dialogue with a sidechain compressor. */
  musicDucking: boolean;
  dialogueVolume: number;
  loudnessNormalize: boolean;
  /** Optional sidecar/burned subtitles. Off by default per film rules. */
  subtitles: 'off' | 'sidecar' | 'burn';
  quality: 'draft' | 'standard' | 'high' | 'master';
}

export const DEFAULT_CINEMA: CinemaSettings = {
  cameraMove: 'dolly-in',
  transition: 'fade',
  transitionSeconds: 0.4,
  colorGrade: 'cinematic',
  brightness: 0,
  contrast: 1.05,
  saturation: 1.05,
  vignette: true,
  filmGrain: false,
  musicVolume: 0.18,
  musicDucking: true,
  dialogueVolume: 1,
  loudnessNormalize: true,
  subtitles: 'off',
  quality: 'standard',
};

export const FORMAT_PRESETS = {
  'kwai-vertical': { width: 1080, height: 1920, fps: 30 },
  'vertical-hd': { width: 720, height: 1280, fps: 30 },
  'horizontal-fullhd': { width: 1920, height: 1080, fps: 24 },
  'cinema-wide': { width: 2048, height: 858, fps: 24 },
  square: { width: 1080, height: 1080, fps: 30 },
} as const;

export type FormatPreset = keyof typeof FORMAT_PRESETS;

export const QUALITY_PROFILES = {
  draft: { crf: 28, preset: 'veryfast', audioBitrate: '96k' },
  standard: { crf: 23, preset: 'medium', audioBitrate: '128k' },
  high: { crf: 18, preset: 'slow', audioBitrate: '192k' },
  master: { crf: 14, preset: 'veryslow', audioBitrate: '256k' },
} as const;
