/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from "vitest";
import {
  IMPERIO_DIR_NAME,
  IMPERIO_ENV_ALIASES,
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

describe("imperioNaming fail-closed regressions (frente A audit)", () => {
  it("trims a padded custom context filename instead of missing the file", () => {
    // Regression: " CONTEXTO.md " passed the blank check but was
    // returned verbatim, so discovery looked up the padded name.
    expect(contextFilenameCandidates("  CONTEXTO.md  ")).toEqual([
      "CONTEXTO.md",
    ]);
  });

  it("refuses a blank-but-set API key instead of using or resurrecting one", () => {
    // Regression: a whitespace IMPERIO_API_KEY was returned as the
    // credential; a whitespace legacy key likewise.
    expect(() =>
      getImperioEnv("IMPERIO_API_KEY", {
        IMPERIO_API_KEY: "   ",
        GEMINI_API_KEY: "legado",
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      getImperioEnv("IMPERIO_API_KEY", { GEMINI_API_KEY: "  " }),
    ).toThrow(/fail-closed/);
    // Empty stays "unset" for compatibility, both spellings.
    expect(
      getImperioEnv("IMPERIO_API_KEY", {
        IMPERIO_API_KEY: "",
        GEMINI_API_KEY: "legado",
      }),
    ).toBe("legado");
    expect(
      getImperioEnv("IMPERIO_API_KEY", { GEMINI_API_KEY: "" }),
    ).toBeUndefined();
  });

  it("does not resolve env aliases through Object.prototype", () => {
    expect(getImperioEnv("toString", {})).toBeUndefined();
    expect(getImperioEnv("constructor", {})).toBeUndefined();
    expect(Object.isFrozen(IMPERIO_ENV_ALIASES)).toBe(true);
  });

  it("malformed new ignore setting does not resurrect the legacy key", () => {
    // Regression: respectImperioIgnore: "false" (string) fell back
    // to respectGeminiIgnore: true, inverting the operator intent.
    expect(
      resolveRespectIgnore({
        respectImperioIgnore: "false",
        respectGeminiIgnore: true,
      }),
    ).toBeUndefined();
  });
});

describe("imperioNaming frente A cycle-2 regressions", () => {
  it("refuses a non-string legacy env value instead of crashing/returning it", () => {
    // Regression: the canonical value was type-checked but the
    // legacy fallback was not: 42 crashed on .trim() (or was
    // handed back as a credential).
    expect(() =>
      getImperioEnv("IMPERIO_API_KEY", {
        GEMINI_API_KEY: 42,
      } as never),
    ).toThrow(/fail-closed/);
    expect(() => getImperioEnv("IMPERIO_API_KEY", null as never)).toThrow(
      /fail-closed/,
    );
    expect(() => getImperioEnv(42 as never, {})).toThrow(/fail-closed/);
  });

  it("refuses non-string or control-char custom context filenames", () => {
    expect(() => contextFilenameCandidates(42 as never)).toThrow(/fail-closed/);
    expect(() => contextFilenameCandidates("CTX\u0000.md")).toThrow(
      /fail-closed/,
    );
    expect(() => contextFilenameCandidates("CTX\n.md")).toThrow(/fail-closed/);
  });
});

describe("imperioNaming audit cycle-3 regressions", () => {
  it("inherited settings keys do not resurrect the legacy spelling", () => {
    // Regression: resolveRespectIgnore read through the prototype
    // chain, unlike getImperioEnv's own-property rule.
    const inherited = Object.create({ respectGeminiIgnore: true });
    expect(resolveRespectIgnore(inherited)).toBeUndefined();
    const inheritedNew = Object.create({ respectImperioIgnore: false });
    inheritedNew.respectGeminiIgnore = true;
    expect(resolveRespectIgnore(inheritedNew)).toBe(true);
  });

  it("malformed settings fail closed instead of resolving to unset", () => {
    expect(() => resolveRespectIgnore(null as never)).toThrow(/fail-closed/);
    expect(() => resolveRespectIgnore([] as never)).toThrow(/fail-closed/);
    expect(() => resolveRespectIgnore("x" as never)).toThrow(/fail-closed/);
    expect(resolveRespectIgnore(undefined)).toBeUndefined();
  });

  it("refuses whitespace-padded credentials, canonical and legacy", () => {
    expect(() =>
      getImperioEnv("IMPERIO_API_KEY", {
        IMPERIO_API_KEY: " novo ",
        GEMINI_API_KEY: "legado",
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      getImperioEnv("IMPERIO_API_KEY", { GEMINI_API_KEY: "legado\n" }),
    ).toThrow(/fail-closed/);
    // Generic env values may legitimately contain spaces (paths).
    expect(getImperioEnv("IMPERIO_HOME", { IMPERIO_HOME: "/home/a b" })).toBe(
      "/home/a b",
    );
  });

  it("refuses a padded env name instead of silently missing the alias", () => {
    expect(() =>
      getImperioEnv(" IMPERIO_API_KEY ", { GEMINI_API_KEY: "legado" }),
    ).toThrow(/fail-closed/);
  });

  it("refuses directory spellings as custom context filename", () => {
    expect(() => contextFilenameCandidates(".")).toThrow(/fail-closed/);
    expect(() => contextFilenameCandidates("..")).toThrow(/fail-closed/);
    expect(() => contextFilenameCandidates("docs/")).toThrow(/fail-closed/);
    expect(contextFilenameCandidates("docs/CONTEXTO.md")).toEqual([
      "docs/CONTEXTO.md",
    ]);
  });
});

describe("imperioNaming frente A cycle-5 regressions", () => {
  it("refuses absolute/traversal custom context filenames", () => {
    // Regression: only "." / ".." / trailing-slash spellings were
    // refused, so a workspace settings file could point context
    // discovery outside the workspace ("../segredo.md",
    // "/etc/passwd") and that file would be read into the prompt.
    for (const bad of [
      "../CONTEXTO.md",
      "docs/../../CONTEXTO.md",
      "..\\CONTEXTO.md",
      "/etc/passwd",
      "\\windows\\win.ini",
      "C:\\segredo.md",
      "C:/segredo.md",
    ]) {
      expect(() => contextFilenameCandidates(bad)).toThrow(/fail-closed/);
    }
    // Subpaths inside the workspace stay legitimate.
    expect(contextFilenameCandidates("docs/CONTEXTO.md")).toEqual([
      "docs/CONTEXTO.md",
    ]);
    expect(contextFilenameCandidates("./CONTEXTO.md")).toEqual([
      "./CONTEXTO.md",
    ]);
  });

  it("treats lowercase/bare credential env names as credentials", () => {
    // Regression: the credential-name test was case-sensitive and
    // required an underscore prefix, so a whitespace-padded value
    // under "api_key" / "TOKEN" was handed over as a credential.
    expect(() => getImperioEnv("api_key", { api_key: " chave " })).toThrow(
      /fail-closed/,
    );
    expect(() => getImperioEnv("TOKEN", { TOKEN: "a b" })).toThrow(
      /fail-closed/,
    );
    // A generic name merely ending in the letters KEY is not a
    // credential and may legitimately contain spaces.
    expect(getImperioEnv("MONKEY", { MONKEY: "a b" })).toBe("a b");
  });
});

describe("imperioNaming audit cycle-6 regressions", () => {
  it("refuses a prefixed directory spelling as context filename", () => {
    // Regression: only the bare "." was refused, so "docs/."
    // passed and discovery tried to read the directory itself.
    expect(() => contextFilenameCandidates("docs/.")).toThrow(/fail-closed/);
    expect(() => contextFilenameCandidates("./.")).toThrow(/fail-closed/);
    expect(() => contextFilenameCandidates("docs\\.")).toThrow(/fail-closed/);
    expect(contextFilenameCandidates("docs/CONTEXTO.md")).toEqual([
      "docs/CONTEXTO.md",
    ]);
  });
});
