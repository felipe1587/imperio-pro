/**
 * @license
 * Copyright 2026 Império Pro contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { createInterface } from "node:readline";
import { characterBrief } from "./characters.js";
import { renderProject } from "./ffmpeg.js";
import { planStoryboard, type StoryBeat } from "./plan.js";
import { loadProject } from "./project.js";
import { validateProject } from "./validate.js";

/**
 * Minimal MCP stdio server (JSON-RPC 2.0, newline-delimited) exposing the
 * video engine to the existing Império Pro MCP client without duplicating
 * the Core agent/tool machinery.
 */
export const MCP_TOOLS = [
  {
    name: "video_validate_project",
    description:
      "Validate a film project JSON: duration target, duplicate scenes, overlay text and spoken season/episode/title labels.",
    inputSchema: {
      type: "object",
      properties: { projectPath: { type: "string" } },
      required: ["projectPath"],
    },
  },
  {
    name: "video_plan_storyboard",
    description:
      "Plan distinct scenes for a target duration (180/300/600+ seconds). Fails instead of repeating scenes.",
    inputSchema: {
      type: "object",
      properties: {
        beats: { type: "array" },
        targetDurationSeconds: { type: "number" },
        sceneDurationSeconds: { type: "number" },
      },
      required: ["beats", "targetDurationSeconds"],
    },
  },
  {
    name: "video_character_brief",
    description: "Visual consistency brief for a registered character.",
    inputSchema: {
      type: "object",
      properties: {
        projectPath: { type: "string" },
        characterId: { type: "string" },
      },
      required: ["projectPath", "characterId"],
    },
  },
  {
    name: "video_render_project",
    description:
      "Render and assemble the film locally to MP4 and extract one check frame per scene.",
    inputSchema: {
      type: "object",
      properties: {
        projectPath: { type: "string" },
        outputPath: { type: "string" },
        workDir: { type: "string" },
      },
      required: ["projectPath", "outputPath", "workDir"],
    },
  },
] as const;

export async function callMcpTool(
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  switch (name) {
    case "video_validate_project":
      return validateProject(await loadProject(String(args["projectPath"])));
    case "video_plan_storyboard":
      return planStoryboard(
        args["beats"] as StoryBeat[],
        Number(args["targetDurationSeconds"]),
        args["sceneDurationSeconds"]
          ? Number(args["sceneDurationSeconds"])
          : undefined,
      );
    case "video_character_brief": {
      const project = await loadProject(String(args["projectPath"]));
      const character = project.characters.find(
        (candidate) => candidate.id === String(args["characterId"]),
      );
      if (!character) {
        throw new Error(`Unknown character: ${String(args["characterId"])}`);
      }
      return characterBrief(character);
    }
    case "video_render_project":
      return renderProject(await loadProject(String(args["projectPath"])), {
        outputPath: String(args["outputPath"]),
        workDir: String(args["workDir"]),
      });
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export async function runMcpServer(
  input: NodeJS.ReadableStream = process.stdin,
  output: NodeJS.WritableStream = process.stdout,
): Promise<void> {
  const lines = createInterface({ input });
  for await (const line of lines) {
    if (!line.trim()) continue;
    const request = JSON.parse(line) as {
      id?: number | string;
      method: string;
      params?: Record<string, unknown>;
    };
    const reply = (result: unknown) =>
      output.write(
        JSON.stringify({ jsonrpc: "2.0", id: request.id ?? null, result }) +
          "\n",
      );
    try {
      if (request.method === "initialize") {
        reply({
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "imperio-video-engine", version: "0.1.0" },
        });
      } else if (request.method === "tools/list") {
        reply({ tools: MCP_TOOLS });
      } else if (request.method === "tools/call") {
        const params = request.params ?? {};
        const result = await callMcpTool(
          String(params["name"]),
          (params["arguments"] as Record<string, unknown>) ?? {},
        );
        reply({
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        });
      } else if (request.method === "ping") {
        reply({});
      } else if (request.id !== undefined) {
        output.write(
          JSON.stringify({
            jsonrpc: "2.0",
            id: request.id,
            error: {
              code: -32601,
              message: `Unknown method ${request.method}`,
            },
          }) + "\n",
        );
      }
    } catch (error) {
      output.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: request.id ?? null,
          error: {
            code: -32000,
            message: error instanceof Error ? error.message : String(error),
          },
        }) + "\n",
      );
    }
  }
}
