/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

// File for 'imperio video' command. The film engine itself lives in
// @imperio-pro/imperio-video-engine; this command only forwards the
// arguments to it, without duplicating any engine logic in the CLI.
import type { CommandModule, Argv } from 'yargs';
import { initializeOutputListenersAndFlush } from '../imperio.js';
import { defer } from '../deferred.js';

interface VideoArgs {
  args?: string[];
}

const videoRunCommand: CommandModule<object, VideoArgs> = {
  command: '$0 [args..]',
  describe:
    'Império Video Engine: init, validate, characters, render, check-frames, mcp.',
  builder: (yargs: Argv) =>
    yargs
      .positional('args', {
        description:
          'Video Engine subcommand and its options, e.g. render <project.json> --output <film.mp4>',
        type: 'string',
        array: true,
      })
      // Engine flags (--title, --output, ...) belong to the engine parser.
      .parserConfiguration({ 'unknown-options-as-args': true })
      .version(false)
      .help(false),
  handler: async (argv) => {
    const { runVideoCli } = await import('@imperio-pro/imperio-video-engine');
    const code = await runVideoCli(argv.args ?? []);
    if (code !== 0) {
      process.exitCode = code;
    }
  },
};

export const videoCommand: CommandModule = {
  command: 'video [args..]',
  describe:
    'Império Video Engine: local film planning, continuity and MP4 rendering.',
  builder: (yargs: Argv) =>
    yargs
      .middleware((argv) => {
        initializeOutputListenersAndFlush();
        argv['isCommand'] = true;
      })
      .command(defer(videoRunCommand, 'video'))
      .version(false),
  handler: () => {
    // The default subcommand forwards to the Video Engine CLI.
  },
};
