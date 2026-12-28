#!/usr/bin/env node
/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { dirname, join } from "node:path";
import { addCharacter, characterBrief } from "./characters.js";
import { findDuplicateFrames, renderProject } from "./ffmpeg.js";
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
      process.stdout.write(
        JSON.stringify({ ...result, duplicateFrames: duplicates }, null, 2) +
          "\n",
      );
      return duplicates.length === 0 ? 0 : 1;
    }
    case "check-frames": {
      const duplicates = await findDuplicateFrames(args);
      process.stdout.write(
        JSON.stringify({ duplicateFrames: duplicates }, null, 2) + "\n",
      );
      return duplicates.length === 0 ? 0 : 1;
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
