#!/usr/bin/env node
/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { dirname, join } from "node:path";
import { addCharacter, characterBrief } from "./characters.js";
import {
  checkAvSync,
  findDuplicateFrames,
  renderPreview,
  renderProject,
} from "./ffmpeg.js";
import { generateSceneWithModel } from "./generation.js";
import {
  libraryAddCharacter,
  libraryAddSetting,
  libraryAddWardrobe,
  loadLibrary,
  recordEpisode,
  setSceneApproval,
  unapprovedScenes,
  updateContinuity,
  type SceneApproval,
} from "./library.js";
import {
  detectGpus,
  loadModelRegistry,
  registerModel,
  verifyModel,
} from "./models.js";
import {
  createProjectFile,
  doctor,
  listProjects,
  projectStatus,
} from "./workspace.js";
import { runMcpServer } from "./mcp.js";
import { loadProject, saveProject } from "./project.js";
import { createProject, FORMAT_PRESETS, type FormatPreset } from "./types.js";
import { validateProject } from "./validate.js";

function flag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

const USAGE = `imperio-video — Império Video Engine (local, no external provider)

Commands:
  init <project.json> --title <title> [--minutes 3|5|10|15|30|60] [--preset kwai-vertical|vertical-hd|horizontal-fullhd|cinema-wide|square]
  validate <project.json>
  characters list <project.json>
  characters add <project.json> --id <id> --name <name> --description <text> [--wardrobe <text>] [--reference <image>]
  render <project.json> --output <film.mp4> [--work-dir <dir>] [--concurrency 1-8]
  check-frames <frame.jpg> [more frames...]
  projects list <directory>
  projects create <project.json> --title <title> [--minutes 3|5|10|15|30|60]
  projects status <project.json>
  doctor [--registry <models.json>]
  models list <models.json>
  models register <models.json> --id <id> --kind video|image|voice --command <local-command> --weights <file> [--min-vram <MiB>]
  models verify <models.json> <model-id>
  models gpu
  generate <project.json> <scene-id> --registry <models.json> --model <id> --output <scene.mp4> [--library <library.json>]
  library show <library.json>
  library add-character <library.json> --id <id> --name <name> --description <text> [--wardrobe <text>] [--reference <image>]
  library add-setting <library.json> --id <id> --name <name> --description <text> [--reference <image>]
  library add-wardrobe <library.json> --id <id> --name <name> --description <text> [--character <id>]
  library approve|reject|pending <library.json> <project.json> <scene-id>
  library continuity <library.json> [--fact <text>] [--character-state <id=state>]
  preview <project.json> --output <preview.mp4> [--work-dir <dir>]
  mcp
`;

export async function runVideoCli(argv: string[]): Promise<number> {
  const [command, ...args] = argv;
  switch (command) {
    case "init": {
      const path = args[0];
      const title = flag(args, "--title");
      if (!path || !title) throw new Error(USAGE);
      const minutes = Number(flag(args, "--minutes") ?? "5");
      const presetName = flag(args, "--preset") ?? "kwai-vertical";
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
    case "validate": {
      if (!args[0]) throw new Error(USAGE);
      const project = await loadProject(args[0]);
      const report = validateProject(project);
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
      return report.ok ? 0 : 1;
    }
    case "characters": {
      const [subcommand, path] = args;
      if (!path) throw new Error(USAGE);
      const project = await loadProject(path);
      if (subcommand === "list") {
        for (const character of project.characters) {
          process.stdout.write(characterBrief(character) + "\n");
          process.stdout.write("---\n");
        }
        return 0;
      }
      if (subcommand === "add") {
        const reference = flag(args, "--reference");
        const id = flag(args, "--id");
        const name = flag(args, "--name");
        const description = flag(args, "--description");
        if (!id || !name || !description) throw new Error(USAGE);
        const character = await addCharacter(project, {
          id,
          name,
          description,
          wardrobe: flag(args, "--wardrobe"),
          references: reference ? [{ path: reference }] : [],
        });
        await saveProject(path, project);
        process.stdout.write(JSON.stringify(character, null, 2) + "\n");
        return 0;
      }
      throw new Error(USAGE);
    }
    case "render": {
      const path = args[0];
      const output = flag(args, "--output");
      if (!path || !output) throw new Error(USAGE);
      const project = await loadProject(path);
      const result = await renderProject(project, {
        outputPath: output,
        workDir:
          flag(args, "--work-dir") ?? join(dirname(output), ".video-work"),
        concurrency: Number(flag(args, "--concurrency") ?? "4"),
      });
      const duplicates = await findDuplicateFrames(result.frameFiles);
      const avSync = await checkAvSync(result.outputPath);
      const libraryPath = flag(args, "--library");
      if (libraryPath) {
        await recordEpisode(libraryPath, {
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
        ) + "\n",
      );
      return duplicates.length === 0 && avSync.inSync ? 0 : 1;
    }
    case "check-frames": {
      const duplicates = await findDuplicateFrames(args);
      process.stdout.write(
        JSON.stringify({ duplicateFrames: duplicates }, null, 2) + "\n",
      );
      return duplicates.length === 0 ? 0 : 1;
    }
    case "projects": {
      const [subcommand, target] = args;
      if (!target) throw new Error(USAGE);
      if (subcommand === "list") {
        process.stdout.write(
          JSON.stringify(await listProjects(target), null, 2) + "\n",
        );
        return 0;
      }
      if (subcommand === "create") {
        const title = flag(args, "--title");
        if (!title) throw new Error(USAGE);
        const created = await createProjectFile(target, {
          title,
          minutes: Number(flag(args, "--minutes") ?? "5"),
        });
        process.stdout.write(JSON.stringify(created, null, 2) + "\n");
        return 0;
      }
      if (subcommand === "status") {
        process.stdout.write(
          JSON.stringify(await projectStatus(target), null, 2) + "\n",
        );
        return 0;
      }
      throw new Error(USAGE);
    }
    case "doctor": {
      const report = await doctor({
        registryPath: flag(args, "--registry"),
      });
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
      return report.ok ? 0 : 1;
    }
    case "models": {
      const [subcommand, registryPath, modelId] = args;
      if (subcommand === "gpu") {
        process.stdout.write(
          JSON.stringify(await detectGpus(), null, 2) + "\n",
        );
        return 0;
      }
      if (!registryPath) throw new Error(USAGE);
      if (subcommand === "list") {
        process.stdout.write(
          JSON.stringify(await loadModelRegistry(registryPath), null, 2) + "\n",
        );
        return 0;
      }
      if (subcommand === "register") {
        const id = flag(args, "--id");
        const kind = flag(args, "--kind");
        const command = flag(args, "--command");
        const weights = flag(args, "--weights");
        if (!id || !kind || !command || !weights) throw new Error(USAGE);
        if (kind !== "video" && kind !== "image" && kind !== "voice") {
          throw new Error(USAGE);
        }
        const model = await registerModel(registryPath, {
          id,
          kind,
          command,
          weights: weights.split(",").map((path) => ({ path })),
          minVramMiB: flag(args, "--min-vram")
            ? Number(flag(args, "--min-vram"))
            : undefined,
        });
        process.stdout.write(JSON.stringify(model, null, 2) + "\n");
        return 0;
      }
      if (subcommand === "verify") {
        if (!modelId) throw new Error(USAGE);
        const registry = await loadModelRegistry(registryPath);
        const model = registry.models.find(
          (candidate) => candidate.id === modelId,
        );
        if (!model) throw new Error(`Unknown model: ${modelId}`);
        const verification = await verifyModel(model);
        process.stdout.write(JSON.stringify(verification, null, 2) + "\n");
        return verification.ok ? 0 : 1;
      }
      throw new Error(USAGE);
    }
    case "generate": {
      const [path, sceneId] = args;
      const registryPath = flag(args, "--registry");
      const modelId = flag(args, "--model");
      const output = flag(args, "--output");
      if (!path || !sceneId || !registryPath || !modelId || !output) {
        throw new Error(USAGE);
      }
      const project = await loadProject(path);
      const scene = project.scenes.find(
        (candidate) => candidate.id === sceneId,
      );
      if (!scene) throw new Error(`Unknown scene: ${sceneId}`);
      const libraryPath = flag(args, "--library");
      const generated = await generateSceneWithModel(project, scene, {
        registryPath,
        modelId,
        outputPath: output,
        library: libraryPath ? await loadLibrary(libraryPath) : undefined,
      });
      scene.visual = {
        kind: "video",
        path: output,
        sha256: generated.sha256,
      };
      await saveProject(path, project);
      process.stdout.write(JSON.stringify(generated, null, 2) + "\n");
      return 0;
    }
    case "library": {
      const [subcommand, libraryPath, projectPath, sceneId] = args;
      if (!libraryPath) throw new Error(USAGE);
      if (subcommand === "show") {
        process.stdout.write(
          JSON.stringify(await loadLibrary(libraryPath), null, 2) + "\n",
        );
        return 0;
      }
      if (subcommand === "add-character") {
        const id = flag(args, "--id");
        const name = flag(args, "--name");
        const description = flag(args, "--description");
        if (!id || !name || !description) throw new Error(USAGE);
        const reference = flag(args, "--reference");
        const character = await libraryAddCharacter(libraryPath, {
          id,
          name,
          description,
          wardrobe: flag(args, "--wardrobe"),
          references: reference ? [{ path: reference }] : [],
        });
        process.stdout.write(JSON.stringify(character, null, 2) + "\n");
        return 0;
      }
      if (subcommand === "add-setting") {
        const id = flag(args, "--id");
        const name = flag(args, "--name");
        const description = flag(args, "--description");
        if (!id || !name || !description) throw new Error(USAGE);
        const reference = flag(args, "--reference");
        const setting = await libraryAddSetting(libraryPath, {
          id,
          name,
          description,
          references: reference ? [{ path: reference }] : [],
        });
        process.stdout.write(JSON.stringify(setting, null, 2) + "\n");
        return 0;
      }
      if (subcommand === "add-wardrobe") {
        const id = flag(args, "--id");
        const name = flag(args, "--name");
        const description = flag(args, "--description");
        if (!id || !name || !description) throw new Error(USAGE);
        const wardrobe = await libraryAddWardrobe(libraryPath, {
          id,
          name,
          description,
          characterId: flag(args, "--character"),
        });
        process.stdout.write(JSON.stringify(wardrobe, null, 2) + "\n");
        return 0;
      }
      if (
        subcommand === "approve" ||
        subcommand === "reject" ||
        subcommand === "pending"
      ) {
        if (!projectPath || !sceneId) throw new Error(USAGE);
        const project = await loadProject(projectPath);
        const approval: SceneApproval =
          subcommand === "approve"
            ? "approved"
            : subcommand === "reject"
              ? "rejected"
              : "pending";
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
          ) + "\n",
        );
        return 0;
      }
      if (subcommand === "continuity") {
        const fact = flag(args, "--fact");
        const state = flag(args, "--character-state");
        const characterState: Record<string, string> = {};
        if (state) {
          const [id, ...rest] = state.split("=");
          characterState[id] = rest.join("=");
        }
        const continuity = await updateContinuity(libraryPath, {
          facts: fact ? [fact] : undefined,
          characterState,
        });
        process.stdout.write(JSON.stringify(continuity, null, 2) + "\n");
        return 0;
      }
      throw new Error(USAGE);
    }
    case "preview": {
      const path = args[0];
      const output = flag(args, "--output");
      if (!path || !output) throw new Error(USAGE);
      const project = await loadProject(path);
      const result = await renderPreview(project, {
        outputPath: output,
        workDir:
          flag(args, "--work-dir") ?? join(dirname(output), ".video-preview"),
      });
      const duplicates = await findDuplicateFrames(result.frameFiles);
      const avSync = await checkAvSync(result.outputPath);
      process.stdout.write(
        JSON.stringify(
          { ...result, duplicateFrames: duplicates, avSync },
          null,
          2,
        ) + "\n",
      );
      return duplicates.length === 0 && avSync.inSync ? 0 : 1;
    }
    case "mcp":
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
        (error instanceof Error ? error.message : String(error)) + "\n",
      );
      process.exitCode = 1;
    },
  );
}
