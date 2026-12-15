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
