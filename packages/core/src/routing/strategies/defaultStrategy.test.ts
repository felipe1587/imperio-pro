/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from 'vitest';
import { DefaultStrategy } from './defaultStrategy.js';
import type { RoutingContext } from '../routingStrategy.js';
import type { BaseLlmClient } from '../../core/baseLlmClient.js';
import type { LocalLiteRtLmClient } from '../../core/localLiteRtLmClient.js';
import {
  DEFAULT_IMPERIO_MODEL,
  PREVIEW_IMPERIO_MODEL,
  PREVIEW_IMPERIO_MODEL_AUTO,
  DEFAULT_IMPERIO_MODEL_AUTO,
  IMPERIO_MODEL_ALIAS_AUTO,
  PREVIEW_IMPERIO_FLASH_MODEL,
} from '../../config/models.js';
import type { Config } from '../../config/config.js';

describe('DefaultStrategy', () => {
  it('should route to the default model when requested model is default auto', async () => {
    const strategy = new DefaultStrategy();
    const mockContext = {} as RoutingContext;
    const mockConfig = {
      getModel: vi.fn().mockReturnValue(DEFAULT_IMPERIO_MODEL_AUTO),
    } as unknown as Config;
    const mockClient = {} as BaseLlmClient;
    const mockLocalLiteRtLmClient = {} as LocalLiteRtLmClient;

    const decision = await strategy.route(
      mockContext,
      mockConfig,
      mockClient,
      mockLocalLiteRtLmClient,
    );

    expect(decision).toEqual({
      model: DEFAULT_IMPERIO_MODEL,
      metadata: {
        source: 'default',
        latencyMs: 0,
        reasoning: `Routing to default model: ${DEFAULT_IMPERIO_MODEL}`,
      },
    });
  });

  it('should route to the preview model when requested model is preview auto', async () => {
    const strategy = new DefaultStrategy();
    const mockContext = {} as RoutingContext;
    const mockConfig = {
      getModel: vi.fn().mockReturnValue(PREVIEW_IMPERIO_MODEL_AUTO),
    } as unknown as Config;
    const mockClient = {} as BaseLlmClient;
    const mockLocalLiteRtLmClient = {} as LocalLiteRtLmClient;

    const decision = await strategy.route(
      mockContext,
      mockConfig,
      mockClient,
      mockLocalLiteRtLmClient,
    );

    expect(decision).toEqual({
      model: PREVIEW_IMPERIO_MODEL,
      metadata: {
        source: 'default',
        latencyMs: 0,
        reasoning: `Routing to default model: ${PREVIEW_IMPERIO_MODEL}`,
      },
    });
  });

  it('should route to the default model when requested model is auto', async () => {
    const strategy = new DefaultStrategy();
    const mockContext = {} as RoutingContext;
    const mockConfig = {
      getModel: vi.fn().mockReturnValue(IMPERIO_MODEL_ALIAS_AUTO),
    } as unknown as Config;
    const mockClient = {} as BaseLlmClient;
    const mockLocalLiteRtLmClient = {} as LocalLiteRtLmClient;

    const decision = await strategy.route(
      mockContext,
      mockConfig,
      mockClient,
      mockLocalLiteRtLmClient,
    );

    expect(decision).toEqual({
      model: PREVIEW_IMPERIO_MODEL,
      metadata: {
        source: 'default',
        latencyMs: 0,
        reasoning: `Routing to default model: ${PREVIEW_IMPERIO_MODEL}`,
      },
    });
  });

  // this should not happen, adding the test just in case it happens.
  it('should route to the same model if it is not an auto mode', async () => {
    const strategy = new DefaultStrategy();
    const mockContext = {} as RoutingContext;
    const mockConfig = {
      getModel: vi.fn().mockReturnValue(PREVIEW_IMPERIO_FLASH_MODEL),
    } as unknown as Config;
    const mockClient = {} as BaseLlmClient;
    const mockLocalLiteRtLmClient = {} as LocalLiteRtLmClient;

    const decision = await strategy.route(
      mockContext,
      mockConfig,
      mockClient,
      mockLocalLiteRtLmClient,
    );

    expect(decision).toEqual({
      model: PREVIEW_IMPERIO_FLASH_MODEL,
      metadata: {
        source: 'default',
        latencyMs: 0,
        reasoning: `Routing to default model: ${PREVIEW_IMPERIO_FLASH_MODEL}`,
      },
    });
  });
});
