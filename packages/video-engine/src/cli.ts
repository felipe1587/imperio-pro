#!/usr/bin/env node
/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { dirname, join } from 'node:path';
import { addCharacter, characterBrief } from './characters.js';
import {
  checkAvSync,
  findDuplicateFrames,
  renderPreview,
  renderProject,
} from './ffmpeg.js';
import { generateSceneWithModel } from './generation.js';
import {
  libraryAddCharacter,
  libraryAddSetting,
  libraryAddWardrobe,
  librarySetCharacterVoice,
  loadLibrary,
  recordEpisode,
  setSceneApproval,
  unapprovedScenes,
  updateContinuity,
  type SceneApproval,
} from './library.js';
import {
  HARDWARE_PROFILES,
  registerPresetModel,
  type HardwareProfileId,
} from './profiles.js';
import { generateProceduralScore } from './score.js';
import {
  synthesizeDialogueLine,
  voiceConfigFromEnv,
  voiceProblems,
  type VoiceEngineConfig,
} from './voice.js';
import {
  detectGpus,
  loadModelRegistry,
  registerModel,
  verifyModel,
} from './models.js';
import {
  createProjectFile,
  doctor,
  listProjects,
  projectStatus,
} from './workspace.js';
import { runMcpServer } from './mcp.js';
import { loadProject, saveProject } from './project.js';
import {
  createProject,
  FORMAT_PRESETS,
  type CharacterVoiceProfile,
  type FormatPreset,
  type ScoreMood,
} from './types.js';
import { validateProject } from './validate.js';

function flag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function voiceConfigFromArgs(args: string[]): VoiceEngineConfig {
  const env = voiceConfigFromEnv();
  return {
    piperCommand: flag(args, '--piper-command') ?? env.piperCommand,
    piperMode:
      flag(args, '--piper-mode') === 'python' ? 'python' : env.piperMode,
    kokoroCommand: flag(args, '--kokoro-command') ?? env.kokoroCommand,
    command: env.command,
  };
}

const USAGE = `imperio-video — Império Video Engine (local, no external provider)

Commands:
  init <project.json> --title <title> [--minutes 3|5|10|15|30|60] [--preset kwai-vertical|vertical-hd|horizontal-fullhd|cinema-wide|square]
  validate <project.json>
  characters list <project.json>
  characters add <project.json> --id <id> --name <name> --description <text> [--wardrobe <text>] [--reference <image>]
  render <project.json> --output <film.mp4> [--work-dir <dir>] [--concurrency 1-8] [--library <library.json>] [--series <id> --season <n> --episode <n>] [--require-approval]
  check-frames <frame.jpg> [more frames...]
  projects list <directory>
  projects create <project.json> --title <title> [--minutes 3|5|10|15|30|60]
  projects status <project.json>
  doctor [--registry <models.json>]
  models list <models.json>
  models register <models.json> --id <id> --kind video|image|voice --command <local-command> --weights <file> [--min-vram <MiB>]
  models verify <models.json> <model-id>
  models gpu
  models profiles
  models preset <models.json> --profile cpu|gpu-intermediaria|gpu-forte --repo <wan-checkout> --ckpt-dir <checkpoint-dir> --weights <file[,file]> [--python <python>]
  voice check <project.json> <character-id> [--library <library.json>] [--piper-command <cmd>] [--kokoro-command <cmd>]
  voice synth <project.json> <scene-id> <line-index> --output <line.wav> [--library <library.json>] [--piper-command <cmd>] [--piper-mode binary|python] [--kokoro-command <cmd>]
  score generate --output <score.wav> --seconds <n> [--mood cinematico|tensao|vitoria|melancolia|acao]
  generate <project.json> <scene-id> --registry <models.json> --model <id> --output <scene.mp4> [--library <library.json>]
  library show <library.json>
  library episodes <library.json> [--series <id>] [--season <n>]
  library episodes <library.json> [--series <id>] [--season <n>]
  library add-character <library.json> --id <id> --name <name> --description <text> [--wardrobe <text>] [--reference <image>]
  library add-setting <library.json> --id <id> --name <name> --description <text> [--reference <image>]
  library add-wardrobe <library.json> --id <id> --name <name> --description <text> [--character <id>]
  library set-voice <library.json> <character-id> --engine piper|kokoro|command [--model <voice.onnx>] [--voice-id <id>] [--language <code>] [--speaker <n>]
  library approve|reject|pending <library.json> <project.json> <scene-id>
  library continuity <library.json> [--fact <text>] [--character-state <id=state>] [--object-state <id=state>] [--setting-state <id=state>]
  preview <project.json> --output <preview.mp4> [--work-dir <dir>]
  mcp
`;

export async function runVideoCli(argv: string[]): Promise<number> {
  const [command, ...args] = argv;
  switch (command) {
    case 'init': {
      const path = args[0];
      const title = flag(args, '--title');
      if (!path || !title) throw new Error(USAGE);
      const minutes = Number(flag(args, '--minutes') ?? '5');
      const presetName = flag(args, '--preset') ?? 'kwai-vertical';
      if (!(presetName in FORMAT_PRESETS)) {
        throw new Error(`Unknown preset: ${presetName}`);
      }
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      const preset = FORMAT_PRESETS[presetName as FormatPreset];
      await saveProject(
        path,
        createProject({
          title,
          targetDurationSeconds: minutes * 60,
          ...preset,
        }),
      );
      process.stdout.write(`Created ${path} (${minutes} minutes target).\n`);
      return 0;
    }
    case 'validate': {
      if (!args[0]) throw new Error(USAGE);
      const project = await loadProject(args[0]);
      const report = validateProject(project);
      process.stdout.write(JSON.stringify(report, null, 2) + '\n');
      return report.ok ? 0 : 1;
    }
    case 'characters': {
      const [subcommand, path] = args;
      if (!path) throw new Error(USAGE);
      const project = await loadProject(path);
      if (subcommand === 'list') {
        for (const character of project.characters) {
          process.stdout.write(characterBrief(character) + '\n');
          process.stdout.write('---\n');
        }
        return 0;
      }
      if (subcommand === 'add') {
        const reference = flag(args, '--reference');
        const id = flag(args, '--id');
        const name = flag(args, '--name');
        const description = flag(args, '--description');
        if (!id || !name || !description) throw new Error(USAGE);
        const character = await addCharacter(project, {
          id,
          name,
          description,
          wardrobe: flag(args, '--wardrobe'),
          references: reference ? [{ path: reference }] : [],
        });
        await saveProject(path, project);
        process.stdout.write(JSON.stringify(character, null, 2) + '\n');
        return 0;
      }
      throw new Error(USAGE);
    }
    case 'render': {
      const path = args[0];
      const output = flag(args, '--output');
      if (!path || !output) throw new Error(USAGE);
      const project = await loadProject(path);
      const libraryPath = flag(args, '--library');
      const seriesId = flag(args, '--series');
      const seasonValue = flag(args, '--season');
      const episodeValue = flag(args, '--episode');
      const seasonNumber =
        seasonValue === undefined ? undefined : Number(seasonValue);
      const episodeNumber =
        episodeValue === undefined ? undefined : Number(episodeValue);
      if (
        (seriesId || seasonValue !== undefined || episodeValue !== undefined) &&
        !libraryPath
      ) {
        throw new Error('Series/season/episode metadata requires --library.');
      }
      if (
        (seasonNumber !== undefined &&
          (!Number.isInteger(seasonNumber) || seasonNumber <= 0)) ||
        (episodeNumber !== undefined &&
          (!Number.isInteger(episodeNumber) || episodeNumber <= 0)) ||
        ((seasonNumber !== undefined || episodeNumber !== undefined) &&
          !seriesId)
      ) {
        throw new Error(
          '--series, --season and --episode must be supplied together; season and episode must be positive integers.',
        );
      }
      const result = await renderProject(project, {
        outputPath: output,
        workDir:
          flag(args, '--work-dir') ?? join(dirname(output), '.video-work'),
        concurrency: Number(flag(args, '--concurrency') ?? '4'),
        library: libraryPath ? await loadLibrary(libraryPath) : undefined,
        requireSceneApproval:
          args.includes('--require-approval') || Boolean(libraryPath),
      });
      const duplicates = await findDuplicateFrames(result.frameFiles);
      const avSync = await checkAvSync(result.outputPath);
      if (libraryPath) {
        await recordEpisode(libraryPath, {
          seriesId,
          seasonNumber,
          episodeNumber,
          episodeId:
            seasonNumber !== undefined && episodeNumber !== undefined
              ? `s${String(seasonNumber).padStart(2, '0')}e${String(episodeNumber).padStart(2, '0')}`
              : undefined,
          projectTitle: project.title,
          projectPath: path,
          outputPath: result.outputPath,
          durationSeconds: result.durationSeconds,
          finishedAt: new Date().toISOString(),
        });
      }
      process.stdout.write(
        JSON.stringify(
          { ...result, duplicateFrames: duplicates, avSync },
          null,
          2,
        ) + '\n',
      );
      return duplicates.length === 0 && avSync.inSync ? 0 : 1;
    }
    case 'check-frames': {
      const duplicates = await findDuplicateFrames(args);
      process.stdout.write(
        JSON.stringify({ duplicateFrames: duplicates }, null, 2) + '\n',
      );
      return duplicates.length === 0 ? 0 : 1;
    }
    case 'projects': {
      const [subcommand, target] = args;
      if (!target) throw new Error(USAGE);
      if (subcommand === 'list') {
        process.stdout.write(
          JSON.stringify(await listProjects(target), null, 2) + '\n',
        );
        return 0;
      }
      if (subcommand === 'create') {
        const title = flag(args, '--title');
        if (!title) throw new Error(USAGE);
        const created = await createProjectFile(target, {
          title,
          minutes: Number(flag(args, '--minutes') ?? '5'),
        });
        process.stdout.write(JSON.stringify(created, null, 2) + '\n');
        return 0;
      }
      if (subcommand === 'status') {
        process.stdout.write(
          JSON.stringify(await projectStatus(target), null, 2) + '\n',
        );
        return 0;
      }
      throw new Error(USAGE);
    }
    case 'doctor': {
      const report = await doctor({
        registryPath: flag(args, '--registry'),
      });
      process.stdout.write(JSON.stringify(report, null, 2) + '\n');
      return report.ok ? 0 : 1;
    }
    case 'models': {
      const [subcommand, registryPath, modelId] = args;
      if (subcommand === 'gpu') {
        process.stdout.write(
          JSON.stringify(await detectGpus(), null, 2) + '\n',
        );
        return 0;
      }
      if (subcommand === 'profiles') {
        process.stdout.write(JSON.stringify(HARDWARE_PROFILES, null, 2) + '\n');
        return 0;
      }
      if (!registryPath) throw new Error(USAGE);
      if (subcommand === 'list') {
        process.stdout.write(
          JSON.stringify(await loadModelRegistry(registryPath), null, 2) + '\n',
        );
        return 0;
      }
      if (subcommand === 'register') {
        const id = flag(args, '--id');
        const kind = flag(args, '--kind');
        const command = flag(args, '--command');
        const weights = flag(args, '--weights');
        if (!id || !kind || !command || !weights) throw new Error(USAGE);
        if (kind !== 'video' && kind !== 'image' && kind !== 'voice') {
          throw new Error(USAGE);
        }
        const model = await registerModel(registryPath, {
          id,
          kind,
          command,
          weights: weights.split(',').map((path) => ({ path })),
          minVramMiB: flag(args, '--min-vram')
            ? Number(flag(args, '--min-vram'))
            : undefined,
        });
        process.stdout.write(JSON.stringify(model, null, 2) + '\n');
        return 0;
      }
      if (subcommand === 'preset') {
        const profile = flag(args, '--profile');
        const repoDir = flag(args, '--repo');
        const checkpointDir = flag(args, '--ckpt-dir');
        const weights = flag(args, '--weights');
        if (!profile || !repoDir || !checkpointDir || !weights) {
          throw new Error(USAGE);
        }
        if (
          profile !== 'cpu' &&
          profile !== 'gpu-intermediaria' &&
          profile !== 'gpu-forte'
        ) {
          throw new Error(USAGE);
        }
        const model = await registerPresetModel(
          registryPath,
          profile as HardwareProfileId,
          {
            repoDir,
            checkpointDir,
            weights: weights.split(',').filter(Boolean),
            pythonCommand: flag(args, '--python'),
          },
        );
        process.stdout.write(JSON.stringify(model, null, 2) + '\n');
        return 0;
      }
      if (subcommand === 'verify') {
        if (!modelId) throw new Error(USAGE);
        const registry = await loadModelRegistry(registryPath);
        const model = registry.models.find(
          (candidate) => candidate.id === modelId,
        );
        if (!model) throw new Error(`Unknown model: ${modelId}`);
        const verification = await verifyModel(model);
        process.stdout.write(JSON.stringify(verification, null, 2) + '\n');
        return verification.ok ? 0 : 1;
      }
      throw new Error(USAGE);
    }
    case 'generate': {
      const [path, sceneId] = args;
      const registryPath = flag(args, '--registry');
      const modelId = flag(args, '--model');
      const output = flag(args, '--output');
      if (!path || !sceneId || !registryPath || !modelId || !output) {
        throw new Error(USAGE);
      }
      const project = await loadProject(path);
      const scene = project.scenes.find(
        (candidate) => candidate.id === sceneId,
      );
      if (!scene) throw new Error(`Unknown scene: ${sceneId}`);
      const libraryPath = flag(args, '--library');
      const generated = await generateSceneWithModel(project, scene, {
        registryPath,
        modelId,
        outputPath: output,
        library: libraryPath ? await loadLibrary(libraryPath) : undefined,
      });
      scene.visual = {
        kind: 'video',
        path: output,
        sha256: generated.sha256,
      };
      await saveProject(path, project);
      process.stdout.write(JSON.stringify(generated, null, 2) + '\n');
      return 0;
    }
    case 'library': {
      const [subcommand, libraryPath, projectPath, sceneId] = args;
      if (!libraryPath) throw new Error(USAGE);
      if (subcommand === 'show') {
        process.stdout.write(
          JSON.stringify(await loadLibrary(libraryPath), null, 2) + '\n',
        );
        return 0;
      }
      if (subcommand === 'episodes') {
        const library = await loadLibrary(libraryPath);
        const seriesId = flag(args, '--series');
        const seasonValue = flag(args, '--season');
        const season =
          seasonValue === undefined ? undefined : Number(seasonValue);
        if (
          season !== undefined &&
          (!Number.isInteger(season) || season <= 0)
        ) {
          throw new Error('--season must be a positive integer.');
        }
        const episodes = library.episodes.filter(
          (episode) =>
            (!seriesId || episode.seriesId === seriesId) &&
            (season === undefined || episode.seasonNumber === season),
        );
        process.stdout.write(JSON.stringify(episodes, null, 2) + '\n');
        return 0;
      }
      if (subcommand === 'add-character') {
        const id = flag(args, '--id');
        const name = flag(args, '--name');
        const description = flag(args, '--description');
        if (!id || !name || !description) throw new Error(USAGE);
        const reference = flag(args, '--reference');
        const character = await libraryAddCharacter(libraryPath, {
          id,
          name,
          description,
          wardrobe: flag(args, '--wardrobe'),
          references: reference ? [{ path: reference }] : [],
        });
        process.stdout.write(JSON.stringify(character, null, 2) + '\n');
        return 0;
      }
      if (subcommand === 'add-setting') {
        const id = flag(args, '--id');
        const name = flag(args, '--name');
        const description = flag(args, '--description');
        if (!id || !name || !description) throw new Error(USAGE);
        const reference = flag(args, '--reference');
        const setting = await libraryAddSetting(libraryPath, {
          id,
          name,
          description,
          references: reference ? [{ path: reference }] : [],
        });
        process.stdout.write(JSON.stringify(setting, null, 2) + '\n');
        return 0;
      }
      if (subcommand === 'add-wardrobe') {
        const id = flag(args, '--id');
        const name = flag(args, '--name');
        const description = flag(args, '--description');
        if (!id || !name || !description) throw new Error(USAGE);
        const wardrobe = await libraryAddWardrobe(libraryPath, {
          id,
          name,
          description,
          characterId: flag(args, '--character'),
        });
        process.stdout.write(JSON.stringify(wardrobe, null, 2) + '\n');
        return 0;
      }
      if (subcommand === 'set-voice') {
        const characterId = projectPath;
        const engine = flag(args, '--engine');
        if (!characterId || !engine) throw new Error(USAGE);
        if (engine !== 'piper' && engine !== 'kokoro' && engine !== 'command') {
          throw new Error(USAGE);
        }
        const voice: CharacterVoiceProfile = {
          engine,
          modelPath: flag(args, '--model'),
          voiceId: flag(args, '--voice-id'),
          language: flag(args, '--language'),
          speaker: flag(args, '--speaker')
            ? Number(flag(args, '--speaker'))
            : undefined,
        };
        const character = await librarySetCharacterVoice(
          libraryPath,
          characterId,
          voice,
        );
        process.stdout.write(JSON.stringify(character, null, 2) + '\n');
        return 0;
      }
      if (
        subcommand === 'approve' ||
        subcommand === 'reject' ||
        subcommand === 'pending'
      ) {
        if (!projectPath || !sceneId) throw new Error(USAGE);
        const project = await loadProject(projectPath);
        const approval: SceneApproval =
          subcommand === 'approve'
            ? 'approved'
            : subcommand === 'reject'
              ? 'rejected'
              : 'pending';
        await setSceneApproval(libraryPath, project.title, sceneId, approval);
        const library = await loadLibrary(libraryPath);
        process.stdout.write(
          JSON.stringify(
            {
              sceneId,
              approval,
              unapproved: unapprovedScenes(library, project),
            },
            null,
            2,
          ) + '\n',
        );
        return 0;
      }
      if (subcommand === 'continuity') {
        const fact = flag(args, '--fact');
        const parseState = (
          value: string | undefined,
        ): Record<string, string> => {
          if (!value) return {};
          const [id, ...rest] = value.split('=');
          if (!id || rest.length === 0)
            throw new Error('Continuity state must use id=value.');
          return { [id]: rest.join('=') };
        };
        const continuity = await updateContinuity(libraryPath, {
          facts: fact ? [fact] : undefined,
          characterState: parseState(flag(args, '--character-state')),
          objectState: parseState(flag(args, '--object-state')),
          settingState: parseState(flag(args, '--setting-state')),
        });
        process.stdout.write(JSON.stringify(continuity, null, 2) + '\n');
        return 0;
      }
      throw new Error(USAGE);
    }
    case 'voice': {
      const [subcommand, path, target, lineIndex] = args;
      if (!path || !target) throw new Error(USAGE);
      const project = await loadProject(path);
      const libraryPath = flag(args, '--library');
      const libraryCharacters = libraryPath
        ? (await loadLibrary(libraryPath)).characters
        : [];
      if (subcommand === 'check') {
        const character =
          project.characters.find((candidate) => candidate.id === target) ??
          libraryCharacters.find((candidate) => candidate.id === target);
        if (!character) throw new Error(`Unknown character: ${target}`);
        const problems = await voiceProblems(
          character.voice,
          voiceConfigFromArgs(args),
        );
        process.stdout.write(
          JSON.stringify(
            { characterId: target, voice: character.voice, problems },
            null,
            2,
          ) + '\n',
        );
        return problems.length === 0 ? 0 : 1;
      }
      if (subcommand === 'synth') {
        const output = flag(args, '--output');
        const scene = project.scenes.find(
          (candidate) => candidate.id === target,
        );
        if (!output || !scene || lineIndex === undefined) {
          throw new Error(USAGE);
        }
        const line = scene.dialogue[Number(lineIndex)];
        if (!line) throw new Error(`Unknown dialogue line: ${lineIndex}`);
        const audioPath = await synthesizeDialogueLine(
          project,
          line,
          output,
          voiceConfigFromArgs(args),
          libraryCharacters,
        );
        await saveProject(path, project);
        process.stdout.write(
          JSON.stringify({ sceneId: target, audioPath }, null, 2) + '\n',
        );
        return 0;
      }
      throw new Error(USAGE);
    }
    case 'score': {
      const [subcommand] = args;
      if (subcommand !== 'generate') throw new Error(USAGE);
      const output = flag(args, '--output');
      const seconds = Number(flag(args, '--seconds') ?? '0');
      const mood = flag(args, '--mood') ?? 'cinematico';
      if (!output || !(seconds > 0)) throw new Error(USAGE);
      if (
        mood !== 'cinematico' &&
        mood !== 'tensao' &&
        mood !== 'vitoria' &&
        mood !== 'melancolia' &&
        mood !== 'acao'
      ) {
        throw new Error(USAGE);
      }
      const musicPath = await generateProceduralScore({
        outputPath: output,
        durationSeconds: seconds,
        mood: mood as ScoreMood,
      });
      process.stdout.write(
        JSON.stringify({ musicPath, mood, seconds }, null, 2) + '\n',
      );
      return 0;
    }
    case 'preview': {
      const path = args[0];
      const output = flag(args, '--output');
      if (!path || !output) throw new Error(USAGE);
      const project = await loadProject(path);
      const result = await renderPreview(project, {
        outputPath: output,
        workDir:
          flag(args, '--work-dir') ?? join(dirname(output), '.video-preview'),
      });
      const duplicates = await findDuplicateFrames(result.frameFiles);
      const avSync = await checkAvSync(result.outputPath);
      process.stdout.write(
        JSON.stringify(
          { ...result, duplicateFrames: duplicates, avSync },
          null,
          2,
        ) + '\n',
      );
      return duplicates.length === 0 && avSync.inSync ? 0 : 1;
    }
    case 'mcp':
      await runMcpServer();
      return 0;
    default:
      process.stdout.write(USAGE);
      return command ? 1 : 0;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runVideoCli(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error: unknown) => {
      process.stderr.write(
        (error instanceof Error ? error.message : String(error)) + '\n',
      );
      process.exitCode = 1;
    },
  );
}
