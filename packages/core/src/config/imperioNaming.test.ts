/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from "vitest";
import {
  IMPERIO_DIR_NAME,
  contextFilenameCandidates,
  extensionManifestCandidates,
  getImperioEnv,
  ignoreFilenameCandidates,
  resolveRespectIgnore,
} from "./imperioNaming.js";

describe("imperioNaming contracts (dual-read, new wins)", () => {
  it("canonical config dir is .imperio", () => {
    expect(IMPERIO_DIR_NAME).toBe(".imperio");
  });
  it("context discovery prefers IMPERIO.md, still reads GEMINI.md", () => {
    expect(contextFilenameCandidates()).toEqual(["IMPERIO.md", "GEMINI.md"]);
  });
  it("custom contextFileName is respected as-is", () => {
    expect(contextFilenameCandidates("CONTEXTO.md")).toEqual(["CONTEXTO.md"]);
    expect(contextFilenameCandidates("  ")).toEqual([
      "IMPERIO.md",
      "GEMINI.md",
    ]);
  });
  it("ignore and manifest candidates list new before legacy", () => {
    expect(ignoreFilenameCandidates()).toEqual([
      ".imperioignore",
      ".geminiignore",
    ]);
    expect(extensionManifestCandidates()).toEqual([
      "imperio-extension.json",
      "gemini-extension.json",
    ]);
  });
  it("IMPERIO_API_KEY wins, GEMINI_API_KEY is legacy fallback only", () => {
    expect(
      getImperioEnv("IMPERIO_API_KEY", {
        IMPERIO_API_KEY: "novo",
        GEMINI_API_KEY: "legado",
      }),
    ).toBe("novo");
    expect(getImperioEnv("IMPERIO_API_KEY", { GEMINI_API_KEY: "legado" })).toBe(
      "legado",
    );
    expect(getImperioEnv("IMPERIO_API_KEY", {})).toBeUndefined();
    expect(getImperioEnv("OUTRA", { OUTRA: "x" })).toBe("x");
  });
  it("respectImperioIgnore wins over legacy settings key", () => {
    expect(
      resolveRespectIgnore({
        respectImperioIgnore: false,
        respectGeminiIgnore: true,
      }),
    ).toBe(false);
    expect(resolveRespectIgnore({ respectGeminiIgnore: true })).toBe(true);
    expect(resolveRespectIgnore({})).toBeUndefined();
    expect(resolveRespectIgnore(undefined)).toBeUndefined();
  });
});
