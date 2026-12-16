/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from "vitest";
import { resolveImperioAuth, isImperioLocalSelected } from "./imperioAuth.js";

describe("resolveImperioAuth (own auth contract)", () => {
  it("imperio-local needs no credential and ignores legacy keys", () => {
    const env = {
      IMPERIO_PROVIDER: "imperio-local",
      GEMINI_API_KEY: "legacy-key-must-not-be-read",
      GOOGLE_API_KEY: "legacy-key-must-not-be-read",
    };
    expect(resolveImperioAuth(env)).toEqual({
      kind: "imperio-local",
      credential: "none",
    });
    expect(isImperioLocalSelected(env)).toBe(true);
  });

  it("legacy keys alone never select the Império provider", () => {
    const env = { GEMINI_API_KEY: "legacy" };
    expect(resolveImperioAuth(env)).toEqual({
      kind: "unselected",
      credential: "legacy-detection",
    });
    expect(isImperioLocalSelected(env)).toBe(false);
  });

  it("legacy-google is explicit and credentialed only in the adapter", () => {
    expect(resolveImperioAuth({ IMPERIO_PROVIDER: "gemini" })).toEqual({
      kind: "legacy-google",
      credential: "explicit-legacy",
    });
  });

  it("unknown provider throws instead of falling back to Google", () => {
    expect(() =>
      resolveImperioAuth({ IMPERIO_PROVIDER: "desconhecido" }),
    ).toThrow(/fail-closed/);
  });
});

describe("resolveImperioAuth fail-closed regressions (audit cycle)", () => {
  it("whitespace-only IMPERIO_PROVIDER throws instead of legacy detection", () => {
    expect(() => resolveImperioAuth({ IMPERIO_PROVIDER: "   " })).toThrow(
      /fail-closed/,
    );
    // Truly empty stays "unset" for compatibility.
    expect(resolveImperioAuth({ IMPERIO_PROVIDER: "" }).kind).toBe(
      "unselected",
    );
  });

  it("does not echo a secret-shaped unknown provider value", () => {
    // Regression: the raw value was copied into the error (and
    // from there into logs); a key pasted into the wrong
    // variable would leak.
    let message = "";
    try {
      resolveImperioAuth({ IMPERIO_PROVIDER: "sk-valor-secreto-123456" });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/fail-closed/);
    expect(message).not.toContain("sk-valor-secreto-123456");
  });
});

describe("resolveImperioAuth frente A regressions", () => {
  it("non-string IMPERIO_PROVIDER fails closed, never a raw TypeError", () => {
    // Regression: an injected env carrying a non-string crashed in
    // .trim() with a TypeError outside the fail-closed contract.
    let message = "";
    try {
      resolveImperioAuth({ IMPERIO_PROVIDER: 42 } as never);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/fail-closed/);
    expect(message).not.toContain("42");
    expect(() =>
      isImperioLocalSelected({ IMPERIO_PROVIDER: {} } as never),
    ).toThrow(/fail-closed/);
  });
});

describe("imperioAuth frente A cycle-2 regressions", () => {
  it("refuses a non-object env instead of crashing with a raw TypeError", () => {
    expect(() => resolveImperioAuth(null as never)).toThrow(/fail-closed/);
    expect(() => isImperioLocalSelected("local" as never)).toThrow(
      /fail-closed/,
    );
  });
});

describe("imperioAuth frente A cycle-4 regressions", () => {
  it("an inherited IMPERIO_PROVIDER does not select the legacy cloud", () => {
    // Regression: provider selection read through the prototype
    // chain, unlike env/settings resolution, so an inherited
    // "gemini" selected the credentialed legacy adapter.
    const env = Object.create({ IMPERIO_PROVIDER: "gemini" }) as Record<
      string,
      string
    >;
    expect(resolveImperioAuth(env).kind).toBe("unselected");
    expect(isImperioLocalSelected(env)).toBe(false);
  });
});
