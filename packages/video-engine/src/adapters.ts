/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { characterBrief } from "./characters.js";
import type {
  Character,
  CharacterVoiceProfile,
  DialogueLine,
  Scene,
} from "./types.js";

const execFileAsync = promisify(execFile);

/**
 * Dialogue synthesis port. The engine ships no fake voice: without a local
 * command configured by the owner, synthesis fails closed and scenes must
 * carry recorded/local audio files instead.
 */
export interface DialogueSynthesizer {
  synthesize(
    line: DialogueLine,
    outputPath: string,
    voice?: CharacterVoiceProfile,
  ): Promise<string>;
}

export class UnconfiguredDialogueSynthesizer implements DialogueSynthesizer {
  async synthesize(_line: DialogueLine, _outputPath: string): Promise<string> {
    throw new Error(
      "No local dialogue synthesizer is configured. Set " +
        "IMPERIO_VIDEO_TTS_COMMAND to a local command, or attach recorded " +
        "audio files to the dialogue lines.",
    );
  }
}

/**
 * Runs an owner-configured local TTS command without a shell. The command
 * receives the line text and output path as its last two arguments.
 */
export class LocalCommandDialogueSynthesizer implements DialogueSynthesizer {
  constructor(
    private readonly command: string,
    private readonly args: string[] = [],
  ) {}

  async synthesize(line: DialogueLine, outputPath: string): Promise<string> {
    await execFileAsync(this.command, [...this.args, line.text, outputPath]);
    return outputPath;
  }
}

export function dialogueSynthesizerFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): DialogueSynthesizer {
  const command = env["IMPERIO_VIDEO_TTS_COMMAND"];
  return command
    ? new LocalCommandDialogueSynthesizer(command)
    : new UnconfiguredDialogueSynthesizer();
}

/**
 * Scene generation port. Local storyboard rendering (image motion + local
 * video) is built into the ffmpeg renderer. A generative video model is
 * only used when the owner configures a local command; otherwise this
 * fails closed instead of pretending a model exists.
 */
export interface SceneGenerator {
  generate(
    scene: Scene,
    characters: Character[],
    outputPath: string,
  ): Promise<string>;
}

export class UnconfiguredSceneGenerator implements SceneGenerator {
  async generate(
    scene: Scene,
    _characters: Character[],
    _outputPath: string,
  ): Promise<string> {
    throw new Error(
      `Scene ${scene.id} has no visual and no local generation command is ` +
        "configured. Set IMPERIO_VIDEO_GENERATOR_COMMAND to an owner-run " +
        "local model command, or supply storyboard images/videos.",
    );
  }
}

/**
 * Runs an owner-configured local generator command without a shell. It
 * receives a JSON scene brief (including character consistency briefs and
 * the no-overlay/no-spoken-label rules) and the output path.
 */
export class LocalCommandSceneGenerator implements SceneGenerator {
  constructor(
    private readonly command: string,
    private readonly args: string[] = [],
  ) {}

  async generate(
    scene: Scene,
    characters: Character[],
    outputPath: string,
  ): Promise<string> {
    const brief = JSON.stringify({
      scene,
      characters: characters
        .filter((character) => scene.characterIds.includes(character.id))
        .map(characterBrief),
      rules: [
        "No overlay text, titles, season or episode labels in the image.",
        "Dialogue must not speak the project title, season or episode.",
        "This scene must be visually distinct from every other scene.",
      ],
    });
    await execFileAsync(this.command, [...this.args, brief, outputPath]);
    return outputPath;
  }
}

export function sceneGeneratorFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): SceneGenerator {
  const command = env["IMPERIO_VIDEO_GENERATOR_COMMAND"];
  return command
    ? new LocalCommandSceneGenerator(command)
    : new UnconfiguredSceneGenerator();
}
