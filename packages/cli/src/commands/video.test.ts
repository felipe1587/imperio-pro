/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

const runVideoCliMock = vi.fn<(args: string[]) => Promise<number>>();
const initializeOutputListenersAndFlushMock = vi.fn();

vi.mock("@imperio-pro/imperio-video-engine", () => ({
  runVideoCli: (args: string[]) => runVideoCliMock(args),
}));

vi.mock("../imperio.js", () => ({
  initializeOutputListenersAndFlush: () =>
    initializeOutputListenersAndFlushMock(),
}));

// The real defer() only stores the handler for later execution after
// settings load; in this suite we want the handler to run inline so the
// forwarding behaviour itself is what gets exercised.
vi.mock("../deferred.js", () => ({
  defer: <T>(commandModule: T) => commandModule,
}));

import { videoCommand } from "./video.js";

async function parseVideo(args: string[]): Promise<void> {
  await yargs(hideBin(["node", "imperio", ...args]))
    .command(videoCommand)
    .exitProcess(false)
    .parseAsync();
}

describe("video command", () => {
  const originalExitCode = process.exitCode;

  beforeEach(() => {
    vi.clearAllMocks();
    runVideoCliMock.mockResolvedValue(0);
    process.exitCode = undefined;
  });

  afterEach(() => {
    process.exitCode = originalExitCode;
  });

  it("forwards the subcommand and engine flags untouched to the engine", async () => {
    await parseVideo([
      "video",
      "render",
      "project.json",
      "--output",
      "film.mp4",
      "--concurrency",
      "2",
    ]);

    expect(runVideoCliMock).toHaveBeenCalledTimes(1);
    expect(runVideoCliMock).toHaveBeenCalledWith([
      "render",
      "project.json",
      "--output",
      "film.mp4",
      "--concurrency",
      "2",
    ]);
    expect(process.exitCode).toBeUndefined();
  });

  it("forwards validate with a project path", async () => {
    await parseVideo(["video", "validate", "examples/film.json"]);

    expect(runVideoCliMock).toHaveBeenCalledWith([
      "validate",
      "examples/film.json",
    ]);
  });

  it("propagates a non-zero engine exit code", async () => {
    runVideoCliMock.mockResolvedValue(3);

    await parseVideo(["video", "validate", "missing.json"]);

    expect(runVideoCliMock).toHaveBeenCalledWith(["validate", "missing.json"]);
    expect(process.exitCode).toBe(3);
  });

  it("initializes output listeners through the command middleware", async () => {
    await parseVideo(["video", "characters", "project.json"]);

    expect(initializeOutputListenersAndFlushMock).toHaveBeenCalled();
    expect(runVideoCliMock).toHaveBeenCalledWith([
      "characters",
      "project.json",
    ]);
  });
});
