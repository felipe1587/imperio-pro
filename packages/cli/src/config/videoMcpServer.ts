/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { MCPServerConfig } from '@imperio-pro/imperio-pro-core';
import {
  VIDEO_MCP_SERVER_NAME,
  videoMcpServerConfig,
} from '@imperio-pro/imperio-video-engine';

/**
 * Registers the built-in Império Video Engine MCP server alongside the
 * servers from settings/extensions, so the existing Core MCP client
 * discovers the film tools without manual configuration. A server the
 * owner already defined under the same name always wins, and callers
 * apply the admin allowlist after this merge so it can still block it.
 */
export function withBuiltInVideoMcpServer(
  servers: Record<string, MCPServerConfig> | undefined,
): Record<string, MCPServerConfig> {
  const merged = { ...(servers ?? {}) };
  if (!merged[VIDEO_MCP_SERVER_NAME]) {
    merged[VIDEO_MCP_SERVER_NAME] = {
      ...videoMcpServerConfig(),
    };
  }
  return merged;
}
