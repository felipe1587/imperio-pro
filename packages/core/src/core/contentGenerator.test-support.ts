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
import { vi } from "vitest";
import type { ContentGenerator } from "./contentGenerator.js";
import type { LlmRole } from "../telemetry/llmRole.js";

export const loadApiKeyDouble = vi.fn();
export const resetVersionCacheDouble = vi.fn();

export class LoggingContentGeneratorDouble {
  constructor(
    public inner: unknown,
    public config: unknown,
  ) {}
  generateContent(...args: unknown[]) {
    return (this.inner as ContentGenerator).generateContent(
      ...(args as Parameters<ContentGenerator["generateContent"]>),
    );
  }
}

export class ModelMappingContentGeneratorDouble {
  constructor(
    public inner: unknown,
    public getMappings: () => Record<string, string>,
  ) {}
  generateContent(request: { model: string }, ...rest: unknown[]) {
    const mappings = this.getMappings();
    return (this.inner as ContentGenerator).generateContent(
      {
        ...request,
        model: mappings[request.model] ?? request.model,
      } as never,
      ...(rest as [string, LlmRole]),
    );
  }
}

export class RecordingContentGeneratorDouble {
  constructor(
    public inner: unknown,
    public path: unknown,
  ) {}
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
  vi.doMock("../ide/detect-ide.js", () => ({
    isCloudShell: vi.fn(() => false),
  }));
  vi.doMock("./apiKeyCredentialStorage.js", () => ({
    loadApiKey: loadApiKeyDouble,
  }));
  vi.doMock("./fakeContentGenerator.js", () => ({
    FakeContentGenerator: FakeContentGeneratorDouble,
  }));
  vi.doMock("./loggingContentGenerator.js", () => ({
    LoggingContentGenerator: LoggingContentGeneratorDouble,
  }));
  vi.doMock("./modelMappingContentGenerator.js", () => ({
    ModelMappingContentGenerator: ModelMappingContentGeneratorDouble,
  }));
  vi.doMock("./recordingContentGenerator.js", () => ({
    RecordingContentGenerator: RecordingContentGeneratorDouble,
  }));
  vi.doMock("../utils/installationManager.js", () => ({
    InstallationManager: class {
      getInstallationId() {
        return "install-1";
      }
    },
  }));
  vi.doMock("../utils/customHeaderUtils.js", () => ({
    parseCustomHeaders: vi.fn((raw: string | undefined) => {
      const headers: Record<string, string> = {};
      if (!raw) {
        return headers;
      }
      for (const pair of raw.split(",")) {
        const idx = pair.indexOf(":");
        if (idx > 0) {
          headers[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
        }
      }
      return headers;
    }),
  }));
  vi.doMock("../utils/surface.js", () => ({
    determineSurface: vi.fn(() =>
      process.env["TERM_PROGRAM"] === "vscode"
        ? "vscode"
        : process.env["IMPERIO_PRO_SURFACE"] || "terminal",
    ),
  }));
  vi.doMock("../config/models.js", () => ({
    getBackendModelMappings: vi.fn(
      options.backendModelMappings ?? (() => ({})),
    ),
  }));
  vi.doMock("../utils/paths.js", () => ({
    getImperioProEnv: vi.fn((key: string) => process.env[key]),
  }));
  vi.doMock("../utils/version.js", () => ({
    resetVersionCache: resetVersionCacheDouble,
  }));
  vi.doMock("../../index.js", () => ({
    getVersion: vi.fn(async () => process.env["CLI_VERSION"] || "0.0.0"),
    resolveModel: vi.fn((model: string) => model),
  }));
  vi.doMock("../providers/imperio/imperioLocalContentGenerator.js", () => ({
    createImperioLocalContentGenerator: vi.fn(() => ({
      generateContent: vi.fn(),
    })),
    ImperioLocalContentGenerator: ImperioLocalContentGeneratorDouble,
  }));
}
