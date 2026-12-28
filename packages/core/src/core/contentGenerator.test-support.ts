/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Test support for `contentGenerator.ts` in the partial tree.
 *
 * The heart's runtime dependencies below do not exist in this tree
 * yet. They are factory-mocked here — in the heart's own directory,
 * with the exact specifiers the heart imports, which is how Vitest
 * keys mocks for absent modules — so suites in other folders (the
 * legacy adapter's delegation tests) can load the heart without
 * inventing the missing modules. No module is created; when each
 * dependency lands, drop its factory mock here and re-run.
 *
 * This file is test-only: it is never imported by production code.
 */
import { vi } from 'vitest';
import type { ContentGenerator } from './contentGenerator.js';
import type { LlmRole } from '../telemetry/llmRole.js';

export const loadApiKeyDouble = vi.fn();
export const resetVersionCacheDouble = vi.fn();

/**
 * Every double delegates the whole ContentGenerator surface: a
 * double implementing only `generateContent` made stream/count/
 * embed calls through the heart crash in tests for a reason that
 * had nothing to do with the heart.
 */
export class LoggingContentGeneratorDouble {
  constructor(
    public inner: unknown,
    public config: unknown,
  ) {}
  generateContent(...args: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).generateContent(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      ...(args as Parameters<ContentGenerator['generateContent']>),
    );
  }
  generateContentStream(...args: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).generateContentStream(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      ...(args as Parameters<ContentGenerator['generateContentStream']>),
    );
  }
  countTokens(...args: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).countTokens(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      ...(args as Parameters<ContentGenerator['countTokens']>),
    );
  }
  embedContent(...args: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).embedContent(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      ...(args as Parameters<ContentGenerator['embedContent']>),
    );
  }
  get userTier() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).userTier;
  }
  get userTierName() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).userTierName;
  }
  get paidTier() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).paidTier;
  }
}

export class ModelMappingContentGeneratorDouble {
  constructor(
    public inner: unknown,
    public getMappings: () => Record<string, string>,
  ) {}
  private mapped<T extends { model: string }>(request: T): T {
    const mappings = this.getMappings();
    return { ...request, model: mappings[request.model] ?? request.model };
  }
  generateContent(request: { model: string }, ...rest: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).generateContent(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      this.mapped(request) as never,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      ...(rest as [string, LlmRole]),
    );
  }
  generateContentStream(request: { model: string }, ...rest: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).generateContentStream(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      this.mapped(request) as never,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      ...(rest as [string, LlmRole]),
    );
  }
  countTokens(request: { model: string }) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).countTokens(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      this.mapped(request) as never,
    );
  }
  embedContent(request: { model: string }) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).embedContent(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      this.mapped(request) as never,
    );
  }
  get userTier() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).userTier;
  }
  get userTierName() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).userTierName;
  }
  get paidTier() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).paidTier;
  }
}

export class RecordingContentGeneratorDouble {
  constructor(
    public inner: unknown,
    public path: unknown,
  ) {}
  generateContent(...args: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).generateContent(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      ...(args as Parameters<ContentGenerator['generateContent']>),
    );
  }
  generateContentStream(...args: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).generateContentStream(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      ...(args as Parameters<ContentGenerator['generateContentStream']>),
    );
  }
  countTokens(...args: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).countTokens(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      ...(args as Parameters<ContentGenerator['countTokens']>),
    );
  }
  embedContent(...args: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).embedContent(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
      ...(args as Parameters<ContentGenerator['embedContent']>),
    );
  }
  get userTier() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).userTier;
  }
  get userTierName() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).userTierName;
  }
  get paidTier() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- boundary assertion validated by the surrounding contract
    return (this.inner as ContentGenerator).paidTier;
  }
}

export class FakeContentGeneratorDouble {
  static fromFile = vi.fn();
}

export class ImperioLocalContentGeneratorDouble {}

export interface ContentGeneratorTestDoubleOptions {
  /** Backend model mappings by path (legacy names stay with callers). */
  backendModelMappings?: (
    config: unknown,
    codeAssist: boolean,
  ) => Record<string, string>;
}

export function registerContentGeneratorTestDoubles(
  options: ContentGeneratorTestDoubleOptions = {},
): void {
  vi.doMock('../ide/detect-ide.js', () => ({
    isCloudShell: vi.fn(() => false),
  }));
  vi.doMock('./apiKeyCredentialStorage.js', () => ({
    loadApiKey: loadApiKeyDouble,
  }));
  vi.doMock('./fakeContentGenerator.js', () => ({
    FakeContentGenerator: FakeContentGeneratorDouble,
  }));
  vi.doMock('./loggingContentGenerator.js', () => ({
    LoggingContentGenerator: LoggingContentGeneratorDouble,
  }));
  vi.doMock('./modelMappingContentGenerator.js', () => ({
    ModelMappingContentGenerator: ModelMappingContentGeneratorDouble,
  }));
  vi.doMock('./recordingContentGenerator.js', () => ({
    RecordingContentGenerator: RecordingContentGeneratorDouble,
  }));
  vi.doMock('../utils/installationManager.js', () => ({
    InstallationManager: class {
      getInstallationId() {
        return 'install-1';
      }
    },
  }));
  vi.doMock('../utils/customHeaderUtils.js', () => ({
    parseCustomHeaders: vi.fn((raw: string | undefined) => {
      const headers: Record<string, string> = {};
      if (!raw) {
        return headers;
      }
      for (const pair of raw.split(',')) {
        const idx = pair.indexOf(':');
        if (idx > 0) {
          headers[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
        }
      }
      return headers;
    }),
  }));
  vi.doMock('../utils/surface.js', () => ({
    determineSurface: vi.fn(() =>
      process.env['TERM_PROGRAM'] === 'vscode'
        ? 'vscode'
        : process.env['IMPERIO_PRO_SURFACE'] || 'terminal',
    ),
  }));
  vi.doMock('../config/models.js', () => ({
    getBackendModelMappings: vi.fn(
      options.backendModelMappings ?? (() => ({})),
    ),
  }));
  vi.doMock('../utils/paths.js', () => ({
    getImperioProEnv: vi.fn((key: string) => process.env[key]),
  }));
  vi.doMock('../utils/version.js', () => ({
    resetVersionCache: resetVersionCacheDouble,
  }));
  vi.doMock('../../index.js', () => ({
    getVersion: vi.fn(async () => process.env['CLI_VERSION'] || '0.0.0'),
    resolveModel: vi.fn((model: string) => model),
  }));
  vi.doMock('../providers/imperio/imperioLocalContentGenerator.js', () => ({
    // Whole ContentGenerator surface, same rule as the doubles
    // above: a local double with only generateContent made
    // stream/count/embed calls through the heart crash in tests
    // for a reason that had nothing to do with the heart.
    createImperioLocalContentGenerator: vi.fn(() => ({
      generateContent: vi.fn(),
      generateContentStream: vi.fn(),
      countTokens: vi.fn(),
      embedContent: vi.fn(),
    })),
    ImperioLocalContentGenerator: ImperioLocalContentGeneratorDouble,
  }));
}
