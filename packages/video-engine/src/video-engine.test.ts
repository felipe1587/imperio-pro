/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import {
  UnconfiguredDialogueSynthesizer,
  UnconfiguredSceneGenerator,
} from "./adapters.js";
import { addCharacter, characterBrief } from "./characters.js";
import { crossfadePlan } from "./cinema.js";
import {
  clampConcurrency,
  findDuplicateFrames,
  renderProject,
} from "./ffmpeg.js";
import {
  callMcpTool,
  MCP_TOOLS,
  VIDEO_MCP_SERVER_NAME,
  videoMcpServerConfig,
} from "./mcp.js";
import { planStoryboard } from "./plan.js";
import { createProject, type Scene } from "./types.js";
import { validateProject } from "./validate.js";

const execFileAsync = promisify(execFile);

function scene(partial: Partial<Scene>): Scene {
  return {
    id: "scene-001",
    location: "Rua do bairro",
    action: "Felipe observa a rua ao amanhecer",
    durationSeconds: 10,
    characterIds: ["felipe"],
    dialogue: [{ characterId: "felipe", text: "Hoje o bairro muda." }],
    ...partial,
  };
}

function projectWith(scenes: Scene[], target = 10) {
  return createProject({
    title: "Felipe Pupo — O Império",
    targetDurationSeconds: target,
    characters: [
      {
        id: "felipe",
        name: "Felipe Pupo",
        description: "Cabelo curto escuro, barba curta, postura de líder",
        wardrobe: "Roupa preta, corrente dourada",
        references: [],
      },
    ],
    scenes,
  });
}

describe("validateProject", () => {
  it("accepts a clean distinct scene at target duration", () => {
    const report = validateProject(projectWith([scene({})]));
    expect(report.ok).toBe(true);
    expect(report.totalDurationSeconds).toBe(10);
  });

  it("rejects overlay text and spoken season/episode/title labels", () => {
    const report = validateProject(
      projectWith([
        scene({
          overlayText: "Temporada 1",
          dialogue: [
            {
              characterId: "felipe",
              text: "Felipe Pupo — O Império, temporada 1, episódio 1. Sim bora.",
            },
          ],
        }),
      ]),
    );
    const codes = report.issues.map((issue) => issue.code);
    expect(codes).toContain("overlay-text");
    expect(codes).toContain("spoken-label");
    expect(codes).toContain("spoken-forbidden");
  });

  it("rejects duplicate location/action and duplicate visual hash", () => {
    const visual = { kind: "image" as const, path: "a.jpg", sha256: "abc" };
    const report = validateProject(
      projectWith([scene({ visual }), scene({ id: "scene-002", visual })], 20),
    );
    const codes = report.issues.map((issue) => issue.code);
    expect(codes).toContain("scene-duplicate");
    expect(codes).toContain("visual-duplicate");
  });

  it("rejects filling a 5 minute target with only 1 minute of scenes", () => {
    const report = validateProject(projectWith([scene({})], 300));
    expect(report.issues.map((issue) => issue.code)).toContain(
      "duration-target",
    );
  });
});

describe("planStoryboard", () => {
  it("plans 30 distinct scenes for 5 minutes", () => {
    const beats = Array.from({ length: 30 }, (_, index) => ({
      location: `Local ${index + 1}`,
      action: `Ação distinta ${index + 1}`,
    }));
    const scenes = planStoryboard(beats, 300);
    expect(scenes).toHaveLength(30);
    expect(scenes.reduce((sum, item) => sum + item.durationSeconds, 0)).toBe(
      300,
    );
  });

  it("fails closed instead of repeating beats to reach 10 minutes", () => {
    expect(() =>
      planStoryboard([{ location: "Rua", action: "Anda" }], 600),
    ).toThrow(/Refusing to repeat/);
  });
});

describe("characters and adapters", () => {
  it("fingerprints references and builds a consistency brief", async () => {
    const dir = await mkdtemp(join(tmpdir(), "imperio-video-"));
    const reference = join(dir, "ref.jpg");
    await writeFile(reference, "fake-image-bytes");
    const project = projectWith([]);
    const character = await addCharacter(project, {
      id: "aliado",
      name: "Aliado",
      description: "Homem mais velho, cabelo grisalho",
      references: [{ path: reference }],
    });
    expect(character.references[0]?.sha256).toHaveLength(64);
    expect(characterBrief(character)).toContain("same face");
  });

  it("fails closed without a configured local voice/generator", async () => {
    await expect(
      new UnconfiguredDialogueSynthesizer().synthesize(
        { characterId: "felipe", text: "Oi" },
        "out.wav",
      ),
    ).rejects.toThrow(/No local dialogue synthesizer/);
    await expect(
      new UnconfiguredSceneGenerator().generate(scene({}), [], "out.mp4"),
    ).rejects.toThrow(/no local generation command/);
  });
});

describe("mcp tools", () => {
  it("exposes validate/plan/brief/render tools", () => {
    expect(MCP_TOOLS.map((tool) => tool.name)).toEqual([
      "video_validate_project",
      "video_plan_storyboard",
      "video_character_brief",
      "video_doctor",
      "video_list_projects",
      "video_project_status",
      "video_verify_model",
      "video_unapproved_scenes",
      "video_hardware_profiles",
      "video_generate_score",
      "video_render_project",
    ]);
  });

  it("registers itself for Core MCP discovery", () => {
    expect(VIDEO_MCP_SERVER_NAME).toBe("imperio-video");
    const config = videoMcpServerConfig();
    expect(config.command).toBe(process.execPath);
    expect(config.args[0]).toContain("cli");
    expect(config.args[1]).toBe("mcp");
  });

  it("plans through the MCP call path", async () => {
    const scenes = (await callMcpTool("video_plan_storyboard", {
      beats: Array.from({ length: 18 }, (_, index) => ({
        location: `Local ${index}`,
        action: `Ação ${index}`,
      })),
      targetDurationSeconds: 180,
    })) as Scene[];
    expect(scenes).toHaveLength(18);
  });
});

describe("local ffmpeg rendering", () => {
  it("renders distinct scenes to MP4 and extracts check frames", async () => {
    const dir = await mkdtemp(join(tmpdir(), "imperio-video-render-"));
    const colors = ["red", "blue", "green"];
    const scenes: Scene[] = [];
    for (const [index, color] of colors.entries()) {
      const image = join(dir, `scene-${index}.png`);
      await execFileAsync("ffmpeg", [
        "-y",
        "-v",
        "error",
        "-f",
        "lavfi",
        "-i",
        `color=c=${color}:s=360x640`,
        "-frames:v",
        "1",
        image,
      ]);
      scenes.push(
        scene({
          id: `scene-00${index + 1}`,
          location: `Local ${index}`,
          action: `Ação ${index}`,
          durationSeconds: 2,
          visual: { kind: "image", path: image },
        }),
      );
    }
    const music = join(dir, "music.wav");
    await execFileAsync("ffmpeg", [
      "-y",
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=220:duration=6",
      music,
    ]);
    const project = projectWith(scenes, 6);
    project.width = 360;
    project.height = 640;
    project.cinema.musicPath = music;
    expect(project.cinema.musicDucking).toBe(true);
    const result = await renderProject(project, {
      outputPath: join(dir, "film.mp4"),
      workDir: join(dir, "work"),
      concurrency: 2,
    });
    expect(result.durationSeconds).toBeGreaterThan(5.5);
    expect(result.durationSeconds).toBeLessThan(6.5);
    expect(result.frameFiles).toHaveLength(3);
    expect(await findDuplicateFrames(result.frameFiles)).toEqual([]);
    // Same frame twice must be flagged as duplicate.
    expect(
      await findDuplicateFrames([result.frameFiles[0], result.frameFiles[0]]),
    ).toHaveLength(1);
    const resumed = await renderProject(project, {
      outputPath: join(dir, "film-again.mp4"),
      workDir: join(dir, "work"),
    });
    expect(resumed.resumedScenes).toBe(3);
  }, 60_000);
});

describe("cinema package", () => {
  it("plans 3, 5, 10, 15, 30 and 60 minute films with distinct scenes", () => {
    for (const minutes of [3, 5, 10, 15, 30, 60]) {
      const needed = minutes * 6;
      const beats = Array.from({ length: needed }, (_, index) => ({
        location: `Local ${index}`,
        action: `Ação distinta ${index}`,
      }));
      const scenes = planStoryboard(beats, minutes * 60);
      expect(scenes).toHaveLength(needed);
      expect(scenes.reduce((sum, item) => sum + item.durationSeconds, 0)).toBe(
        minutes * 60,
      );
    }
  });

  it("keeps subtitles off by default and rejects burned subtitles", () => {
    const project = projectWith([scene({})]);
    expect(project.cinema.subtitles).toBe("off");
    project.cinema.subtitles = "burn";
    expect(
      validateProject(project).issues.map((issue) => issue.code),
    ).toContain("subtitles-burn");
  });
});

describe("crossfade, ducking and parallel queue", () => {
  it("plans crossfade offsets that preserve total duration", () => {
    const project = projectWith(
      [
        scene({ id: "a", durationSeconds: 10 }),
        scene({ id: "b", location: "Outro", durationSeconds: 10 }),
        scene({ id: "c", location: "Terceiro", durationSeconds: 10 }),
      ],
      30,
    );
    const plan = crossfadePlan(project);
    expect(plan?.transition).toBe("fade");
    expect(plan?.offsets).toEqual([10, 20]);
    project.cinema.transition = "cut";
    expect(crossfadePlan(project)).toBeUndefined();
  });

  it("clamps render concurrency to a controlled range", () => {
    expect(clampConcurrency(undefined)).toBe(4);
    expect(clampConcurrency(0)).toBe(1);
    expect(clampConcurrency(99)).toBe(8);
    expect(clampConcurrency(3)).toBe(3);
  });
});
