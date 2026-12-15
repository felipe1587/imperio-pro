/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from "vitest";
import {
  imperioMessagesFromContent,
  imperioTextFromParts,
  imperioToolCallsFromParts,
  imperioToolResultsFromParts,
} from "./imperioTypes.js";

describe("imperioTypes (own heart vocabulary, no Google import)", () => {
  it("extracts text and skips tool parts", () => {
    expect(
      imperioTextFromParts(
        [
          { text: "oi " },
          { functionCall: { name: "ler", args: {} } },
          { text: "mundo" },
        ],
        "user",
      ),
    ).toBe("oi mundo");
  });

  it("fails closed on inline/file data instead of dropping it", () => {
    expect(() =>
      imperioTextFromParts([{ inlineData: { data: "x" } }], "user"),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioTextFromParts([{ fileData: { fileUri: "x" } }], "user"),
    ).toThrow(/fail-closed/);
  });

  it("converts tool calls, defaulting non-object args to {}", () => {
    expect(
      imperioToolCallsFromParts([
        { functionCall: { name: "ler", args: { path: "a" } } },
        { functionCall: { name: "quebrado", args: "não-objeto" } },
        { functionCall: { args: {} } },
        { text: "sem ferramenta" },
      ]),
    ).toEqual([
      { name: "ler", args: { path: "a" } },
      { name: "quebrado", args: {} },
    ]);
  });

  it("converts tool results to tool messages", () => {
    expect(
      imperioToolResultsFromParts([
        { functionResponse: { response: "ok" } },
        { functionResponse: { response: { total: 3 } } },
        { text: "ignorado" },
      ]),
    ).toEqual([
      { role: "tool", content: "ok" },
      { role: "tool", content: '{"total":3}' },
    ]);
  });

  it("converts a whole content: model->assistant, calls, then tool results", () => {
    expect(
      imperioMessagesFromContent("model", [
        { text: "vou ler" },
        { functionCall: { name: "ler", args: { path: "a" } } },
      ]),
    ).toEqual([
      {
        role: "assistant",
        content: "vou ler",
        toolCalls: [{ name: "ler", args: { path: "a" } }],
      },
    ]);
    expect(
      imperioMessagesFromContent("user", [
        { functionResponse: { response: "ok" } },
      ]),
    ).toEqual([{ role: "tool", content: "ok" }]);
    expect(imperioMessagesFromContent(undefined, [])).toEqual([
      { role: "user", content: "" },
    ]);
    expect(() =>
      imperioMessagesFromContent("user", [{ inlineData: { data: "x" } }]),
    ).toThrow(/fail-closed/);
  });
});
