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
// Unless required by applicable law_or_agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import { spawn, execFileSync } from "node:child_process";
import { constants as osConstants } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

function fail(message) {
  console.error(`[imperio] ${message}`);
  process.exit(1);
}

let pkg;
try {
  pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf-8"));
} catch (e) {
  fail(`Cannot read root package.json: ${e.message}`);
}
if (
  typeof pkg.version !== "string" ||
  !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(pkg.version)
) {
  fail(`Root package.json has no valid version: ${pkg.version}`);
}

// check build status, write warnings to file for app to display if needed
try {
  execFileSync(
    process.execPath,
    [join(root, "scripts", "check-build-status.js")],
    {
      stdio: "inherit",
      cwd: root,
    },
  );
} catch (e) {
  fail(`Build status check failed (exit ${e.status ?? "unknown"}).`);
}

const nodeArgs = ["--no-warnings=DEP0040"];
let sandboxCommand = undefined;
// Inside a sandbox the outer sandbox probe must not run: SANDBOX is set by
// the sandbox itself and there is no second sandbox to detect.
if (!process.env.SANDBOX) {
  try {
    sandboxCommand = execFileSync(
      process.execPath,
      [join(root, "scripts", "sandbox_command.js")],
      { cwd: root, encoding: "utf-8" },
    ).trim();
  } catch (e) {
    const stderr = (e.stderr ?? "").toString().trim();
    if (stderr) {
      // A sandbox was configured but is broken (missing command, invalid
      // settings). Starting unsandboxed anyway would silently drop the
      // isolation the user asked for.
      fail(`Sandbox check failed: ${stderr}`);
    }
    // No stderr: no sandbox configured. That is the normal unsandboxed path.
    sandboxCommand = undefined;
  }
  if (
    sandboxCommand !== undefined &&
    sandboxCommand !== "" &&
    !/^[A-Za-z0-9._+\/-]+$/.test(sandboxCommand)
  ) {
    fail(`Sandbox command is not a plain command name/path: ${sandboxCommand}`);
  }
  if (sandboxCommand === "") sandboxCommand = undefined;
}
// if debugging is enabled and sandboxing is disabled, use --inspect-brk flag
// note with sandboxing this flag is passed to the binary inside the sandbox
const isInDebugMode = process.env.DEBUG === "1" || process.env.DEBUG === "true";

if (isInDebugMode && !sandboxCommand) {
  if (process.env.SANDBOX) {
    const port = process.env.DEBUG_PORT || "9229";
    if (!/^\d+$/.test(port) || Number(port) > 65535) {
      fail(`DEBUG_PORT is not a valid port: ${port}`);
    }
    nodeArgs.push(`--inspect-brk=0.0.0.0:${port}`);
  } else {
    nodeArgs.push("--inspect-brk");
  }
}

nodeArgs.push(join(root, "packages", "cli"));
nodeArgs.push(...process.argv.slice(2));

const env = {
  ...process.env,
  CLI_VERSION: pkg.version,
  // start:prod must not claim to be a dev run.
  DEV: process.env.NODE_ENV === "production" ? "false" : "true",
};

const keepCiEnv =
  process.env.IMPERIO_PRO_KEEP_CI_ENV === "1" ||
  process.env.IMPERIO_PRO_KEEP_CI_ENV === "true";
if (!keepCiEnv) {
  const ciKeys = ["CI", "CONTINUOUS_INTEGRATION", "GITHUB_ACTIONS"].filter(
    (k) => k in env,
  );
  if (ciKeys.length > 0) {
    ciKeys.forEach((k) => delete env[k]);
    process.stderr.write(
      `[imperio] Removed CI env vars to keep interactive mode working in dev: ${ciKeys.join(", ")}. Set IMPERIO_PRO_KEEP_CI_ENV=1 to disable.\n`,
    );
  }
}

if (isInDebugMode) {
  // If this is not set, the debugger will pause on the outer process rather
  // than the relaunched process making it harder to debug.
  env.IMPERIO_PRO_NO_RELAUNCH = "true";
}
const child = spawn(process.execPath, nodeArgs, { stdio: "inherit", env });

// Forward termination to the child instead of orphaning it. The close
// handler below then reports the child's real outcome.
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}

child.on("error", (err) => {
  console.error(`[imperio] Failed to start CLI: ${err.message}`);
  process.exit(1);
});

child.on("close", (code, signal) => {
  if (signal) {
    // process.exit(null) would report success for a killed CLI.
    const signo = osConstants.signals[signal];
    process.exit(signo ? 128 + signo : 1);
  }
  process.exit(code ?? 1);
});
