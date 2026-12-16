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

  it("converts tool calls, refusing non-object args and nameless calls", () => {
    expect(
      imperioToolCallsFromParts([
        { functionCall: { name: "ler", args: { path: "a" } } },
        { functionCall: { name: "sem-args" } },
        { text: "sem ferramenta" },
      ]),
    ).toEqual([
      { name: "ler", args: { path: "a" } },
      { name: "sem-args", args: {} },
    ]);
    // Regression: non-object args used to be rewritten to {} and
    // nameless calls silently dropped.
    expect(() =>
      imperioToolCallsFromParts([
        { functionCall: { name: "quebrado", args: "não-objeto" } },
      ]),
    ).toThrow(/fail-closed/);
    expect(() =>
      imperioToolCallsFromParts([{ functionCall: { args: {} } }]),
    ).toThrow(/fail-closed/);
  });

  it("excludes thought text and refuses inline data hidden in a tool part", () => {
    expect(
      imperioTextFromParts(
        [{ text: "raciocínio interno", thought: true }, { text: "resposta" }],
        "model",
      ),
    ).toBe("resposta");
    expect(() =>
      imperioTextFromParts(
        [
          {
            functionCall: { name: "ler", args: {} },
            inlineData: { data: "x" },
          },
        ],
        "model",
      ),
    ).toThrow(/fail-closed/);
    expect(() => imperioTextFromParts([{ text: 42 }], "user")).toThrow(
      /fail-closed/,
    );
  });

  it("keeps system role and refuses unknown roles and payload-less tool results", () => {
    expect(
      imperioMessagesFromContent("system", [{ text: "instrução" }]),
    ).toEqual([{ role: "system", content: "instrução" }]);
    expect(() => imperioMessagesFromContent("admin", [{ text: "oi" }])).toThrow(
      /fail-closed/,
    );
    expect(() =>
      imperioToolResultsFromParts([{ functionResponse: {} }]),
    ).toThrow(/fail-closed/);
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
