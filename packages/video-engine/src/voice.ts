/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from 'node:child_process';
import { access, mkdir, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { promisify } from 'node:util';
import type { DialogueSynthesizer } from './adapters.js';
import type {
  Character,
  CharacterVoiceProfile,
  DialogueLine,
  FilmProject,
} from './types.js';

const execFileAsync = promisify(execFile);

/**
 * Official local voice, decided 2026-12-28 from the makers' sources:
 *
 * - Piper is the default preparable engine: a fast local neural TTS
 *   that runs on CPU (binary releases read text from stdin:
 *   `echo text | ./piper -m voice.onnx -f out.wav`; the Python package
 *   is `python3 -m piper_tts -m <voice> -f out.wav -- 'text'`).
 *   https://github.com/OHF-Voice/piper1-gpl (engine GPL-3.0; each voice
 *   carries the license of its training data in its MODEL_CARD, so the
 *   owner checks the voice they register — the engine downloads none).
 * - Kokoro-82M is the Apache-2.0 alternative (82M parameters,
 *   Apache-licensed weights, Brazilian Portuguese via lang_code "p"):
 *   https://github.com/hexgrad/kokoro. It has no official CLI, so it
 *   enters through an owner command wrapping KPipeline; the engine
 *   passes text, output path, voice id and language code.
 * - XTTS-style voice cloning was not adopted: cloning a real person's
 *   voice is exactly what this engine must not do silently, and its
 *   model license is not plain Apache/MIT.
 *
 * Everything is fail-closed: no binary, no voice file/config, no voice
 * id, or an empty output file is a clear error, never a fake voice.
 */
export interface VoiceEngineConfig {
  /** Piper binary path, or Python interpreter for piper-tts module. */
  piperCommand?: string;
  /** "binary" (stdin text) or "python" (-m piper_tts). Default binary. */
  piperMode?: 'binary' | 'python';
  /** Owner command wrapping Kokoro KPipeline. */
  kokoroCommand?: string;
  /** Generic owner TTS command (text, output, voiceId, language). */
  command?: string;
}

async function fileReady(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isFile() && info.size > 0;
  } catch {
    return false;
  }
}

async function commandReady(command: string): Promise<boolean> {
  if (!command) return false;
  if (!command.includes('/')) return true; // resolved via PATH at exec
  try {
    await access(command);
    return true;
  } catch {
    return false;
  }
}

/** What is missing to synthesize with this profile on this machine. */
export async function voiceProblems(
  voice: CharacterVoiceProfile | undefined,
  config: VoiceEngineConfig,
): Promise<string[]> {
  const problems: string[] = [];
  if (!voice) {
    problems.push(
      'Personagem sem perfil de voz oficial registrado na biblioteca ' +
        '(library set-voice).',
    );
    return problems;
  }
  if (voice.engine === 'piper') {
    if (!config.piperCommand) {
      problems.push(
        'Binário/comando do Piper não configurado ' +
          '(IMPERIO_VIDEO_PIPER_COMMAND ou --piper-command).',
      );
    } else if (!(await commandReady(config.piperCommand))) {
      problems.push(`Comando do Piper não encontrado: ${config.piperCommand}`);
    }
    if (!voice.modelPath) {
      problems.push(
        'Perfil Piper sem arquivo de voz .onnx do dono (modelPath). ' +
          'O motor não baixa voz de terceiro.',
      );
    } else if (!(await fileReady(voice.modelPath))) {
      problems.push(`Arquivo de voz Piper ausente/vazio: ${voice.modelPath}`);
    } else {
      const configPath = voice.configPath ?? `${voice.modelPath}.json`;
      if (!(await fileReady(configPath))) {
        problems.push(
          `Config da voz Piper ausente/vazio: ${configPath} ` +
            '(cada voz Piper são dois arquivos: .onnx + .onnx.json).',
        );
      }
    }
  } else if (voice.engine === 'kokoro') {
    if (!config.kokoroCommand) {
      problems.push(
        'Comando local do Kokoro não configurado ' +
          '(IMPERIO_VIDEO_KOKORO_COMMAND ou --kokoro-command); o Kokoro ' +
          'não tem CLI oficial, entra por comando do dono com KPipeline.',
      );
    } else if (!(await commandReady(config.kokoroCommand))) {
      problems.push(
        `Comando do Kokoro não encontrado: ${config.kokoroCommand}`,
      );
    }
    if (!voice.voiceId) {
      problems.push('Perfil Kokoro sem voiceId do personagem.');
    }
  } else {
    if (!config.command) {
      problems.push(
        'Comando TTS local não configurado (IMPERIO_VIDEO_TTS_COMMAND).',
      );
    } else if (!(await commandReady(config.command))) {
      problems.push(`Comando TTS não encontrado: ${config.command}`);
    }
  }
  return problems;
}

export class LocalVoiceSynthesizer implements DialogueSynthesizer {
  constructor(private readonly config: VoiceEngineConfig) {}

  async synthesize(
    line: DialogueLine,
    outputPath: string,
    voice?: CharacterVoiceProfile,
  ): Promise<string> {
    const problems = await voiceProblems(voice, this.config);
    if (problems.length > 0 || !voice) {
      throw new Error(
        'Local voice is not ready (fail-closed, no fake voice):\n' +
          problems.map((problem) => `- ${problem}`).join('\n'),
      );
    }
    if (!line.text.trim()) {
      throw new Error('Dialogue line has no text to synthesize.');
    }
    await mkdir(dirname(outputPath), { recursive: true });
    if (voice.engine === 'piper') {
      await this.synthesizePiper(line, outputPath, voice);
    } else if (voice.engine === 'kokoro') {
      await execFileAsync(this.config.kokoroCommand ?? '', [
        line.text,
        outputPath,
        voice.voiceId ?? '',
        voice.language ?? 'p',
      ]);
    } else {
      await execFileAsync(this.config.command ?? '', [
        line.text,
        outputPath,
        voice.voiceId ?? '',
        voice.language ?? 'pt-BR',
      ]);
    }
    if (!(await fileReady(outputPath))) {
      throw new Error(
        `Voice synthesis produced no audio at ${outputPath}; failing ` +
          'closed instead of attaching silence as dialogue.',
      );
    }
    return outputPath;
  }

  private async synthesizePiper(
    line: DialogueLine,
    outputPath: string,
    voice: CharacterVoiceProfile,
  ): Promise<void> {
    const command = this.config.piperCommand ?? '';
    const model = voice.modelPath ?? '';
    if ((this.config.piperMode ?? 'binary') === 'python') {
      const args = ['-m', 'piper_tts', '-m', model, '-f', outputPath];
      if (voice.speaker !== undefined) {
        args.push('--speaker', String(voice.speaker));
      }
      args.push('--', line.text);
      await execFileAsync(command, args);
      return;
    }
    // Official binary form: text on stdin, voice model + output file.
    const args = ['-m', model, '-f', outputPath];
    if (voice.speaker !== undefined) {
      args.push('--speaker', String(voice.speaker));
    }
    await new Promise<void>((resolve, reject) => {
      const child = execFile(command, args, (error) =>
        error ? reject(error) : resolve(),
      );
      child.stdin?.end(line.text + '\n');
    });
  }
}

export function voiceConfigFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): VoiceEngineConfig {
  return {
    piperCommand: env['IMPERIO_VIDEO_PIPER_COMMAND'] || undefined,
    piperMode:
      env['IMPERIO_VIDEO_PIPER_MODE'] === 'python' ? 'python' : 'binary',
    kokoroCommand: env['IMPERIO_VIDEO_KOKORO_COMMAND'] || undefined,
    command: env['IMPERIO_VIDEO_TTS_COMMAND'] || undefined,
  };
}

/**
 * Synthesizes one dialogue line with the character's official voice
 * profile (project character first, library character as fallback) and
 * attaches the audio to the line. Fail-closed without a ready voice.
 */
export async function synthesizeDialogueLine(
  project: FilmProject,
  line: DialogueLine,
  outputPath: string,
  config: VoiceEngineConfig,
  libraryCharacters: Character[] = [],
): Promise<string> {
  const character =
    project.characters.find((candidate) => candidate.id === line.characterId) ??
    libraryCharacters.find((candidate) => candidate.id === line.characterId);
  if (!character) {
    throw new Error(`Unknown character for dialogue: ${line.characterId}`);
  }
  const synthesizer = new LocalVoiceSynthesizer(config);
  const audioPath = await synthesizer.synthesize(
    line,
    outputPath,
    character.voice,
  );
  line.audioPath = audioPath;
  return audioPath;
}
