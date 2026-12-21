/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import {
  accessSync,
  constants as fsConstants,
  existsSync,
  readFileSync,
  statSync,
} from "node:fs";
import { join, dirname, delimiter, isAbsolute } from "node:path";
import stripJsonComments from "strip-json-comments";
import os from "node:os";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import dotenv from "dotenv";
import { IMPERIO_PRO_DIR } from "@imperio-pro/imperio-pro-core";

const argv = yargs(hideBin(process.argv))
  .option("q", {
    alias: "quiet",
    type: "boolean",
    default: false,
  })
  .strict().argv;

// Exit 1 with no stderr means "no sandbox configured" (callers treat that
// as the normal unsandboxed path). Exit 1 WITH an ERROR on stderr means a
// sandbox was configured but is broken; callers must not silently fall
// back to running unsandboxed.
function failConfigured(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

const homedir = () => process.env["IMPERIO_PRO_HOME"] || os.homedir();

let imperioSandbox = process.env.IMPERIO_PRO_SANDBOX;

if (!imperioSandbox) {
  const userSettingsFile = join(homedir(), IMPERIO_PRO_DIR, "settings.json");
  if (existsSync(userSettingsFile)) {
    let settings;
    try {
      settings = JSON.parse(
        stripJsonComments(readFileSync(userSettingsFile, "utf-8")),
      );
    } catch (e) {
      failConfigured(
        `cannot parse ${userSettingsFile}: ${e.message}. Fix the settings file or unset the sandbox there.`,
      );
    }
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
      failConfigured(`${userSettingsFile} does not contain a settings object.`);
    }
    if (settings.sandbox !== undefined) {
      if (typeof settings.sandbox === "boolean") {
        imperioSandbox = settings.sandbox ? "true" : "false";
      } else if (typeof settings.sandbox === "string") {
        imperioSandbox = settings.sandbox;
      } else {
        failConfigured(
          `settings.sandbox must be a boolean or a command name, got ${typeof settings.sandbox}.`,
        );
      }
    }
  }
}

if (!imperioSandbox) {
  let currentDir = process.cwd();
  while (true) {
    const imperioEnv = join(currentDir, IMPERIO_PRO_DIR, ".env");
    const regularEnv = join(currentDir, ".env");
    const envFile = existsSync(imperioEnv)
      ? imperioEnv
      : existsSync(regularEnv)
        ? regularEnv
        : null;
    if (envFile) {
      // Parse only; loading the whole file into process.env would let a
      // project .env smuggle unrelated variables into this probe.
      try {
        const parsed = dotenv.parse(readFileSync(envFile));
        if (parsed.IMPERIO_PRO_SANDBOX) {
          imperioSandbox = parsed.IMPERIO_PRO_SANDBOX;
        }
      } catch (e) {
        failConfigured(`cannot read ${envFile}: ${e.message}`);
      }
      break;
    }
    const parentDir = dirname(currentDir);
    if (parentDir === currentDir) {
      break;
    }
    currentDir = parentDir;
  }
}

imperioSandbox = (imperioSandbox || "").trim().toLowerCase();

// A sandbox value is a command name or path, never a shell fragment. The
// old implementation interpolated it into `command -v <value>`, so a value
// like `x; touch /tmp/pwn` from settings/.env executed on every start.
const COMMAND_PATTERN = /^[a-z0-9][a-z0-9._+\/-]*$/;
if (imperioSandbox && !COMMAND_PATTERN.test(imperioSandbox)) {
  failConfigured(
    `invalid sandbox command '${imperioSandbox}' (from IMPERIO_PRO_SANDBOX/settings); expected a plain command name or path.`,
  );
}

const isExecutableFile = (candidate) => {
  try {
    if (!statSync(candidate).isFile()) return false;
    accessSync(candidate, fsConstants.X_OK);
    return true;
  } catch {
    return false;
  }
};

const commandExists = (cmd) => {
  const extensions =
    os.platform() === "win32"
      ? ["", ...(process.env.PATHEXT || ".EXE;.CMD;.BAT").split(";")]
      : [""];
  if (cmd.includes("/") || isAbsolute(cmd)) {
    return extensions.some((ext) => isExecutableFile(cmd + ext.toLowerCase()));
  }
  for (const dir of (process.env.PATH || "").split(delimiter)) {
    if (!dir) continue;
    for (const ext of extensions) {
      if (isExecutableFile(join(dir, cmd + ext.toLowerCase()))) return true;
    }
  }
  return false;
};

let command = "";
if (["1", "true"].includes(imperioSandbox)) {
  if (commandExists("docker")) {
    command = "docker";
  } else if (commandExists("podman")) {
    command = "podman";
  } else {
    failConfigured(
      "install docker or podman or specify command in IMPERIO_PRO_SANDBOX",
    );
  }
} else if (imperioSandbox && !["0", "false"].includes(imperioSandbox)) {
  if (commandExists(imperioSandbox)) {
    command = imperioSandbox;
  } else {
    failConfigured(
      `missing sandbox command '${imperioSandbox}' (from IMPERIO_PRO_SANDBOX)`,
    );
  }
} else {
  if (os.platform() === "darwin" && process.env.SEATBELT_PROFILE !== "none") {
    if (commandExists("sandbox-exec")) {
      command = "sandbox-exec";
    } else {
      failConfigured("missing sandbox command 'sandbox-exec' on macOS");
    }
  } else {
    process.exit(1); // No sandbox configured: silent, by contract.
  }
}

if (!argv.q) {
  console.log(command);
}
process.exit(0);
