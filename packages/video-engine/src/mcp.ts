/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { characterBrief } from './characters.js';
import { renderProject } from './ffmpeg.js';
import { planStoryboard, type StoryBeat } from './plan.js';
import { loadProject } from './project.js';
import { validateProject } from './validate.js';
import { loadLibrary, unapprovedScenes } from './library.js';
import { loadModelRegistry, verifyModel } from './models.js';
import { HARDWARE_PROFILES } from './profiles.js';
import { generateProceduralScore } from './score.js';
import type { ScoreMood } from './types.js';
import { doctor, listProjects, projectStatus } from './workspace.js';

/** Name the built-in server registers under in the Core MCP registry. */
export const VIDEO_MCP_SERVER_NAME = 'imperio-video';

export interface VideoMcpServerConfig {
  command: string;
  args: string[];
  description: string;
  trust: boolean;
}

/**
 * Registration the CLI/Core MCP manager uses to discover this server
 * without the owner configuring anything by hand. It points at this
 * package's own built CLI entry, never at an external provider.
 */
export function videoMcpServerConfig(): VideoMcpServerConfig {
  return {
    command: process.execPath,
    args: [fileURLToPath(new URL('./cli.js', import.meta.url)), 'mcp'],
    description:
      'Império Video Engine: film planning, continuity, anti-duplication and local MP4 rendering.',
    trust: true,
  };
}

/**
 * Minimal MCP stdio server (JSON-RPC 2.0, newline-delimited) exposing the
 * video engine to the existing Império Pro MCP client without duplicating
 * the Core agent/tool machinery.
 */
export const MCP_TOOLS = [
  {
    name: 'video_validate_project',
    description:
      'Validate a film project JSON: duration target, duplicate scenes, overlay text and spoken season/episode/title labels.',
    inputSchema: {
      type: 'object',
      properties: { projectPath: { type: 'string' } },
      required: ['projectPath'],
    },
  },
  {
    name: 'video_plan_storyboard',
    description:
      'Plan distinct scenes for a target duration (180/300/600+ seconds). Fails instead of repeating scenes.',
    inputSchema: {
      type: 'object',
      properties: {
        beats: { type: 'array' },
        targetDurationSeconds: { type: 'number' },
        sceneDurationSeconds: { type: 'number' },
      },
      required: ['beats', 'targetDurationSeconds'],
    },
  },
  {
    name: 'video_character_brief',
    description: 'Visual consistency brief for a registered character.',
    inputSchema: {
      type: 'object',
      properties: {
        projectPath: { type: 'string' },
        characterId: { type: 'string' },
      },
      required: ['projectPath', 'characterId'],
    },
  },
  {
    name: 'video_doctor',
    description:
      'Local install health: ffmpeg/ffprobe presence, GPU detection, registered models.',
    inputSchema: {
      type: 'object',
      properties: { registryPath: { type: 'string' } },
    },
  },
  {
    name: 'video_list_projects',
    description: 'List film projects in a directory with validation status.',
    inputSchema: {
      type: 'object',
      properties: { directory: { type: 'string' } },
      required: ['directory'],
    },
  },
  {
    name: 'video_project_status',
    description: 'Status of one film project JSON.',
    inputSchema: {
      type: 'object',
      properties: { projectPath: { type: 'string' } },
      required: ['projectPath'],
    },
  },
  {
    name: 'video_verify_model',
    description:
      'Verify a registered local AI model: weights present with matching hash, GPU/VRAM. Fail-closed.',
    inputSchema: {
      type: 'object',
      properties: {
        registryPath: { type: 'string' },
        modelId: { type: 'string' },
      },
      required: ['registryPath', 'modelId'],
    },
  },
  {
    name: 'video_unapproved_scenes',
    description: 'Scenes not yet approved in the production library.',
    inputSchema: {
      type: 'object',
      properties: {
        libraryPath: { type: 'string' },
        projectPath: { type: 'string' },
      },
      required: ['libraryPath', 'projectPath'],
    },
  },
  {
    name: 'video_hardware_profiles',
    description:
      'Decided local hardware profiles: CPU/storyboard, mid GPU Wan2.1 T2V-1.3B (>=8.19GB VRAM), strong GPU Wan2.2 TI2V-5B (>=24GB VRAM), with suggested resolution/fps/clip and voice guidance.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'video_generate_score',
    description:
      'Synthesize the official procedural score locally (ffmpeg, no third-party audio) for a mood and duration.',
    inputSchema: {
      type: 'object',
      properties: {
        outputPath: { type: 'string' },
        durationSeconds: { type: 'number' },
        mood: { type: 'string' },
      },
      required: ['outputPath', 'durationSeconds'],
    },
  },
  {
    name: 'video_render_project',
    description:
      'Render and assemble the film locally to MP4 and extract one check frame per scene.',
    inputSchema: {
      type: 'object',
      properties: {
        projectPath: { type: 'string' },
        outputPath: { type: 'string' },
        workDir: { type: 'string' },
        concurrency: { type: 'number' },
        libraryPath: { type: 'string' },
        requireSceneApproval: { type: 'boolean' },
      },
      required: ['projectPath', 'outputPath', 'workDir'],
    },
  },
] as const;

export async function callMcpTool(
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  switch (name) {
    case 'video_validate_project':
      return validateProject(await loadProject(String(args['projectPath'])));
    case 'video_plan_storyboard':
      return planStoryboard(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        args['beats'] as StoryBeat[],
        Number(args['targetDurationSeconds']),
        args['sceneDurationSeconds']
          ? Number(args['sceneDurationSeconds'])
          : undefined,
      );
    case 'video_character_brief': {
      const project = await loadProject(String(args['projectPath']));
      const character = project.characters.find(
        (candidate) => candidate.id === String(args['characterId']),
      );
      if (!character) {
        throw new Error(`Unknown character: ${String(args['characterId'])}`);
      }
      return characterBrief(character);
    }
    case 'video_doctor':
      return doctor({
        registryPath: args['registryPath']
          ? String(args['registryPath'])
          : undefined,
      });
    case 'video_list_projects':
      return listProjects(String(args['directory']));
    case 'video_project_status':
      return projectStatus(String(args['projectPath']));
    case 'video_verify_model': {
      const registry = await loadModelRegistry(String(args['registryPath']));
      const model = registry.models.find(
        (candidate) => candidate.id === String(args['modelId']),
      );
      if (!model) throw new Error(`Unknown model: ${String(args['modelId'])}`);
      return verifyModel(model);
    }
    case 'video_unapproved_scenes':
      return unapprovedScenes(
        await loadLibrary(String(args['libraryPath'])),
        await loadProject(String(args['projectPath'])),
      );
    case 'video_hardware_profiles':
      return HARDWARE_PROFILES;
    case 'video_generate_score':
      return generateProceduralScore({
        outputPath: String(args['outputPath']),
        durationSeconds: Number(args['durationSeconds']),
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        mood: args['mood'] ? (String(args['mood']) as ScoreMood) : undefined,
      });
    case 'video_render_project':
      return renderProject(await loadProject(String(args['projectPath'])), {
        outputPath: String(args['outputPath']),
        workDir: String(args['workDir']),
        concurrency: args['concurrency']
          ? Number(args['concurrency'])
          : undefined,
        library: args['libraryPath']
          ? await loadLibrary(String(args['libraryPath']))
          : undefined,
        requireSceneApproval:
          Boolean(args['requireSceneApproval']) || Boolean(args['libraryPath']),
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
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const request = JSON.parse(line) as {
      id?: number | string;
      method: string;
      params?: Record<string, unknown>;
    };
    const reply = (result: unknown) =>
      output.write(
        JSON.stringify({ jsonrpc: '2.0', id: request.id ?? null, result }) +
          '\n',
      );
    try {
      if (request.method === 'initialize') {
        reply({
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'imperio-video-engine', version: '0.1.0' },
        });
      } else if (request.method === 'tools/list') {
        reply({ tools: MCP_TOOLS });
      } else if (request.method === 'tools/call') {
        const params = request.params ?? {};
        const result = await callMcpTool(
          String(params['name']),
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
          (params['arguments'] as Record<string, unknown>) ?? {},
        );
        reply({
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        });
      } else if (request.method === 'ping') {
        reply({});
      } else if (request.id !== undefined) {
        output.write(
          JSON.stringify({
            jsonrpc: '2.0',
            id: request.id,
            error: {
              code: -32601,
              message: `Unknown method ${request.method}`,
            },
          }) + '\n',
        );
      }
    } catch (error) {
      output.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: request.id ?? null,
          error: {
            code: -32000,
            message: error instanceof Error ? error.message : String(error),
          },
        }) + '\n',
      );
    }
  }
}
