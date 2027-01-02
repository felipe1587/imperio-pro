#!/usr/bin/env node

/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFileSync, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  createWriteStream,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  renameSync,
  rmSync,
  readFileSync,
  existsSync,
  lstatSync,
} from "node:fs";
import https from "node:https";
import { homedir, tmpdir } from "node:os";
import { delimiter, dirname, join, parse, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ACTIONLINT_VERSION = "1.7.12";
const SHELLCHECK_VERSION = "0.11.0";
export const YAMLLINT_VERSION = "1.35.1";

// SHA-256 of the official shellcheck release assets for SHELLCHECK_VERSION
// (github.com/koalaman/shellcheck/releases). Upstream publishes no checksum
// file, so the digests are pinned here and verified before extraction; bump
// version and digests together. A mismatch is fatal, never a warning.
export const SHELLCHECK_SHA256 = {
  "linux.x86_64":
    "8c3be12b05d5c177a04c29e3c78ce89ac86f1595681cab149b65b97c4e227198",
  "linux.aarch64":
    "12b331c1d2db6b9eb13cfca64306b1b157a86eb69db83023e261eaa7e7c14588",
  "darwin.x86_64":
    "3c89db4edcab7cf1c27bff178882e0f6f27f7afdf54e859fa041fca10febe4c6",
  "darwin.aarch64":
    "56affdd8de5527894dca6dc3d7e0a99a873b0f004d7aabc30ae407d3f48b0a79",
  windows: "8a4e35ab0b331c85d73567b12f2a444df187f483e5079ceffa6bda1faa2e740e",
};

const TEMP_DIR =
  process.env.IMPERIO_PRO_LINT_TEMP_DIR ||
  process.env.GEMINI_LINT_TEMP_DIR || // Backward compatibility for existing local setups.
  join(tmpdir(), "imperio-pro-linters");

function getPlatformArch() {
  const platform = process.platform;
  const arch = process.arch;
  if (platform === "linux" && arch === "x64") {
    return {
      actionlint: "linux_amd64",
      shellcheck: "linux.x86_64",
    };
  }
  // Termux reports Android as linux/arm64 through Node.js.
  // These mappings are used only by the explicit linter setup command;
  // the local CI profile never downloads or installs tools.
  if ((platform === "linux" || platform === "android") && arch === "arm64") {
    return {
      actionlint: "linux_arm64",
      shellcheck: "linux.aarch64",
    };
  }
  if (platform === "darwin" && arch === "x64") {
    return {
      actionlint: "darwin_amd64",
      shellcheck: "darwin.x86_64",
    };
  }
  if (platform === "darwin" && arch === "arm64") {
    return {
      actionlint: "darwin_arm64",
      shellcheck: "darwin.aarch64",
    };
  }
  if (platform === "win32" && arch === "x64") {
    return {
      actionlint: "windows_amd64",
      // shellcheck on Windows uses the .zip release, which has a
      // consistent name across architectures (see getShellcheckAsset)
    };
  }
  throw new Error(`Unsupported platform/architecture: ${platform}/${arch}`);
}

const platformArch = getPlatformArch();

const PYTHON_VENV_PATH = join(TEMP_DIR, "python_venv");

const isWindows = process.platform === "win32";

const MAX_DOWNLOAD_BYTES = 64 * 1024 * 1024;

export function isAllowedDownloadUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  return (
    parsed.hostname === "github.com" ||
    parsed.hostname.endsWith(".githubusercontent.com")
  );
}

export function sha256Hex(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function downloadToFile(url, destPath, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    if (!isAllowedDownloadUrl(url)) {
      reject(new Error(`Refusing download from disallowed URL: ${url}`));
      return;
    }
    const request = https.get(
      url,
      { headers: { "user-agent": "imperio-pro-lint" } },
      (response) => {
        const status = response.statusCode ?? 0;
        if ([301, 302, 303, 307, 308].includes(status)) {
          response.resume();
          const location = response.headers.location;
          if (!location || redirectsLeft <= 0) {
            reject(new Error(`Download redirect failed for ${url}`));
            return;
          }
          downloadToFile(
            new URL(location, url).toString(),
            destPath,
            redirectsLeft - 1,
          ).then(resolve, reject);
          return;
        }
        if (status !== 200) {
          response.resume();
          reject(new Error(`Download failed (${status}) for ${url}`));
          return;
        }
        let received = 0;
        const chunks = [];
        response.on("data", (chunk) => {
          received += chunk.length;
          if (received > MAX_DOWNLOAD_BYTES) {
            request.destroy(
              new Error(`Download exceeds ${MAX_DOWNLOAD_BYTES} bytes: ${url}`),
            );
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () => {
          const buffer = Buffer.concat(chunks);
          const out = createWriteStream(destPath, { flags: "wx" });
          out.on("error", reject);
          out.on("finish", () => resolve(buffer));
          out.end(buffer);
        });
        response.on("error", reject);
      },
    );
    request.on("error", reject);
    request.setTimeout(120_000, () =>
      request.destroy(new Error(`Download timed out: ${url}`)),
    );
  });
}

function assertNoSymlinks(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const entryPath = join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`Refusing archive with symlink entry: ${entryPath}`);
    }
    if (entry.isDirectory()) {
      assertNoSymlinks(entryPath);
    }
  }
}

/**
 * Downloads an archive over HTTPS, verifies its pinned SHA-256 when one is
 * given, extracts it into a fresh staging directory and only then moves it
 * into place. Any failure leaves the previous install untouched and throws.
 */
function assertSafeTempDir() {
  // TEMP_DIR comes from the environment and setup deletes/recreates it and
  // installers delete subdirectories of it. Refuse values that would turn
  // that into deleting the filesystem root, the home directory, the working
  // tree or the shared temp root itself.
  const resolved = resolve(TEMP_DIR);
  const forbidden = new Set([
    parse(resolved).root,
    resolve(homedir()),
    resolve(process.cwd()),
    resolve(tmpdir()),
  ]);
  if (forbidden.has(resolved)) {
    throw new Error(
      `Refusing lint temp dir ${JSON.stringify(TEMP_DIR)}: ` +
        "set IMPERIO_PRO_LINT_TEMP_DIR to a dedicated directory.",
    );
  }
  try {
    if (lstatSync(resolved).isSymbolicLink()) {
      throw new Error(
        `Refusing lint temp dir ${JSON.stringify(TEMP_DIR)}: it is a symlink.`,
      );
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function installArchive({ url, sha256, targetDir, stripComponents }) {
  // A download without a pinned checksum is never installed: verification
  // must not be skippable by passing an undefined digest.
  if (!/^[0-9a-f]{64}$/.test(sha256 ?? "")) {
    throw new Error(
      `Refusing to download ${url} without a pinned SHA-256 checksum.`,
    );
  }
  assertSafeTempDir();
  mkdirSync(TEMP_DIR, { recursive: true });
  const staging = mkdtempSync(join(TEMP_DIR, ".install-"));
  try {
    const archivePath = join(staging, "archive");
    const buffer = await downloadToFile(url, archivePath);
    const actual = sha256Hex(buffer);
    if (actual !== sha256) {
      throw new Error(
        `Checksum mismatch for ${url}: expected ${sha256}, got ${actual}. Refusing to extract.`,
      );
    }
    const extractDir = join(staging, "extract");
    mkdirSync(extractDir);
    const tarArgs = ["-xf", archivePath, "-C", extractDir];
    if (stripComponents) {
      tarArgs.push(`--strip-components=${stripComponents}`);
    }
    // Argument array, no shell: paths from the environment are never
    // interpolated into a command line.
    execFileSync("tar", tarArgs, { stdio: "inherit" });
    assertNoSymlinks(extractDir);
    rmSync(targetDir, { recursive: true, force: true });
    renameSync(extractDir, targetDir);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

function findExecutable(name) {
  const pathValue = process.env.PATH || process.env.Path || "";
  const extensions = isWindows
    ? (process.env.PATHEXT || ".EXE;.CMD;.BAT").split(";")
    : [""];
  const dirs = [
    join(TEMP_DIR, "actionlint"),
    join(TEMP_DIR, "shellcheck"),
    join(PYTHON_VENV_PATH, isWindows ? "Scripts" : "bin"),
    ...pathValue.split(delimiter),
  ];
  for (const dir of dirs) {
    if (!dir) continue;
    for (const ext of extensions) {
      const candidate = join(dir, name + ext.toLowerCase());
      try {
        const stat = lstatSync(candidate);
        if (stat.isFile() && (isWindows || (stat.mode & 0o111) !== 0)) {
          return candidate;
        }
      } catch {
        // Keep searching.
      }
    }
  }
  return undefined;
}

export function getShellcheckAsset() {
  if (isWindows) {
    return {
      file: `shellcheck-v${SHELLCHECK_VERSION}.zip`,
      sha256: SHELLCHECK_SHA256.windows,
      stripComponents: 0,
    };
  }
  const key = platformArch.shellcheck;
  const sha256 = SHELLCHECK_SHA256[key];
  if (!sha256) {
    throw new Error(`No pinned shellcheck checksum for ${key}; refusing.`);
  }
  return {
    file: `shellcheck-v${SHELLCHECK_VERSION}.${key}.tar.xz`,
    sha256,
    stripComponents: 1,
  };
}

async function installShellcheck() {
  const asset = getShellcheckAsset();
  await installArchive({
    url: `https://github.com/koalaman/shellcheck/releases/download/v${SHELLCHECK_VERSION}/${asset.file}`,
    sha256: asset.sha256,
    targetDir: join(TEMP_DIR, "shellcheck"),
    stripComponents: asset.stripComponents,
  });
}

// SHA-256 of the official actionlint release assets for
// ACTIONLINT_VERSION, as published by the upstream project in
// Casks/actionlint.rb (generated by GoReleaser from the same release).
// Bump version and digests together; a mismatch is fatal. Platforms
// without a pinned digest (windows_amd64) stay fail-closed.
export const ACTIONLINT_SHA256 = {
  linux_amd64:
    "8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8",
  linux_arm64:
    "325e971b6ba9bfa504672e29be93c24981eeb1c07576d730e9f7c8805afff0c6",
  darwin_amd64:
    "5b44c3bc2255115c9b69e30efc0fecdf498fdb63c5d58e17084fd5f16324c644",
  darwin_arm64:
    "aba9ced2dee8d27fecca3dc7feb1a7f9a52caefa1eb46f3271ea66b6e0e6953f",
};

export function getActionlintAsset() {
  const key = platformArch.actionlint;
  const sha256 = ACTIONLINT_SHA256[key];
  if (!sha256) {
    throw new Error(
      `No pinned SHA-256 checksum for actionlint ${ACTIONLINT_VERSION} ` +
        `(${key}); refusing to download. Install actionlint manually ` +
        "and put it on PATH.",
    );
  }
  return {
    file: `actionlint_${ACTIONLINT_VERSION}_${key}.tar.gz`,
    sha256,
    stripComponents: 0,
  };
}

async function installActionlint() {
  const asset = getActionlintAsset();
  await installArchive({
    url: `https://github.com/rhysd/actionlint/releases/download/v${ACTIONLINT_VERSION}/${asset.file}`,
    sha256: asset.sha256,
    targetDir: join(TEMP_DIR, "actionlint"),
    stripComponents: asset.stripComponents,
  });
}

function installYamllint() {
  // Hash-locked install into the lint venv: yamllint, pathspec and PyYAML
  // are pinned with SHA-256 hashes in scripts/yamllint-requirements.txt
  // and pip verifies every download with --require-hashes. Without this
  // the Lint CI job could never pass on a runner without yamllint.
  const requirements = join(
    dirname(fileURLToPath(import.meta.url)),
    "yamllint-requirements.txt",
  );
  const python = isWindows ? "python" : "python3";
  execFileSync(python, ["-m", "venv", PYTHON_VENV_PATH], {
    stdio: "pipe",
  });
  const pip = join(
    PYTHON_VENV_PATH,
    isWindows ? "Scripts" : "bin",
    isWindows ? "pip.exe" : "pip",
  );
  execFileSync(
    pip,
    ["install", "--require-hashes", "--no-deps", "-r", requirements],
    { stdio: "pipe" },
  );
}

const LINTERS = {
  actionlint: {
    check: () => findExecutable("actionlint") !== undefined,
    installer: installActionlint,
  },
  shellcheck: {
    check: () => findExecutable("shellcheck") !== undefined,
    installer: installShellcheck,
  },
  yamllint: {
    // The lint venv (searched first by findExecutable) or a manual install
    // on PATH both count; the installer itself fails closed (see above).
    check: () => findExecutable("yamllint") !== undefined,
    installer: installYamllint,
  },
};

function runCommand(command, stdio = "inherit") {
  try {
    const env = { ...process.env };
    const nodeBin = join(process.cwd(), "node_modules", ".bin");
    const sep = isWindows ? ";" : ":";
    const pythonBin = isWindows
      ? join(PYTHON_VENV_PATH, "Scripts")
      : join(PYTHON_VENV_PATH, "bin");
    // Windows sometimes uses 'Path' instead of 'PATH'
    const pathKey = "Path" in env ? "Path" : "PATH";
    env[pathKey] = [
      nodeBin,
      join(TEMP_DIR, "actionlint"),
      join(TEMP_DIR, "shellcheck"),
      pythonBin,
      env[pathKey],
    ].join(sep);
    execSync(command, { stdio, env, shell: true });
    return true;
  } catch {
    return false;
  }
}

export async function setupLinters() {
  console.log("Setting up linters...");
  try {
    assertSafeTempDir();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  if (
    !process.env.IMPERIO_PRO_LINT_TEMP_DIR &&
    !process.env.GEMINI_LINT_TEMP_DIR
  ) {
    rmSync(TEMP_DIR, { recursive: true, force: true });
  }
  mkdirSync(TEMP_DIR, { recursive: true });
  if (!lstatSync(TEMP_DIR).isDirectory()) {
    console.error(`Lint temp dir is not a directory: ${TEMP_DIR}`);
    process.exit(1);
  }

  for (const linter in LINTERS) {
    const { check, installer } = LINTERS[linter];
    if (!check()) {
      console.log(`Installing ${linter}...`);
      try {
        await installer();
      } catch (error) {
        // Surface the cause as a check annotation: the job log is not
        // always readable, and a bare exit code hides which installer
        // failed and why.
        const detail = [error.message, error.stderr?.toString()]
          .filter(Boolean)
          .join(" ")
          .replace(/\s+/g, " ")
          .slice(0, 500);
        console.error(`::error::Failed to install ${linter}: ${detail}`);
        console.error(
          `Failed to install ${linter}: ${error.message}. Please install it manually.`,
        );
        process.exit(1);
      }
      if (!check()) {
        console.error(
          `Installed ${linter} but its executable was not found. Refusing to continue.`,
        );
        process.exit(1);
      }
    }
  }
  console.log("All required linters are available.");
}

export function runESLint() {
  console.log("\nRunning ESLint...");
  if (!runCommand("npm run lint")) {
    process.exit(1);
  }
}

export function runActionlint() {
  console.log("\nRunning actionlint...");
  const actionlint = findExecutable("actionlint");
  if (!actionlint) {
    console.error(
      "actionlint not found. Install it manually and put it on PATH.",
    );
    process.exit(1);
  }
  try {
    execFileSync(
      actionlint,
      [
        "-color",
        "-ignore",
        "SC2002:",
        "-ignore",
        "SC2016:",
        "-ignore",
        "SC2129:",
        "-ignore",
        'label ".+" is unknown',
      ],
      { stdio: "inherit" },
    );
  } catch (error) {
    process.exit(typeof error.status === "number" ? error.status : 1);
  }
}

export function runShellcheck() {
  console.log("\nRunning shellcheck...");
  // File names come from the repository (a pull request can add a file named
  // like a shellcheck option), so they are passed as an argument array after
  // `--`, never through a shell pipeline.
  const tracked = execFileSync("git", ["ls-files", "-z"], {
    encoding: "utf-8",
    maxBuffer: 64 * 1024 * 1024,
  })
    .split("\0")
    .filter(Boolean)
    .filter((file) => /^([^.]+|.*\.(sh|zsh|bash))$/.test(file));
  const shellScripts = [];
  for (let i = 0; i < tracked.length; i += 200) {
    const batch = tracked.slice(i, i + 200);
    const mimeTypes = execFileSync(
      "file",
      ["--mime-type", "-b", "--", ...batch],
      { encoding: "utf-8", maxBuffer: 16 * 1024 * 1024 },
    )
      .split("\n")
      .filter(Boolean);
    if (mimeTypes.length !== batch.length) {
      console.error(
        "Could not determine the type of every tracked file; refusing " +
          "to guess which shell scripts to lint.",
      );
      process.exit(1);
    }
    batch.forEach((file, index) => {
      if (mimeTypes[index].startsWith("cannot open")) {
        // A tracked candidate missing from the worktree must not silently
        // drop out of the lint set.
        console.error(
          `Tracked file is missing from the worktree: ${file}. ` +
            "Refusing to lint a partial tree.",
        );
        process.exit(1);
      }
      if (mimeTypes[index] === "text/x-shellscript") {
        shellScripts.push(file);
      }
    });
  }
  if (shellScripts.length === 0) {
    console.log("No shell scripts found.");
    return;
  }
  const shellcheck = findExecutable("shellcheck") || "shellcheck";
  try {
    const output = execFileSync(
      shellcheck,
      [
        "--check-sourced",
        "--enable=all",
        "--exclude=SC2002,SC2129,SC2310",
        "--severity=style",
        "--format=gcc",
        "--color=never",
        "--",
        ...shellScripts,
      ],
      { encoding: "utf-8", maxBuffer: 64 * 1024 * 1024 },
    );
    process.stdout.write(
      output.replaceAll("note:", "warning:").replaceAll("style:", "warning:"),
    );
  } catch (error) {
    const output = `${error.stdout ?? ""}${error.stderr ?? ""}`;
    process.stdout.write(
      output.replaceAll("note:", "warning:").replaceAll("style:", "warning:"),
    );
    process.exit(typeof error.status === "number" ? error.status : 1);
  }
}

export function runYamllint() {
  console.log("\nRunning yamllint...");
  // File names come from the repository (a pull request can add a YAML file
  // named like a yamllint option, or with spaces), so they are passed as an
  // argument array after `--`, never through a shell pipeline. The old
  // `git ls-files | grep | xargs yamllint` split names on whitespace, let a
  // file named `--config-file=x.yml` become an option, masked grep failures
  // and ran yamllint with no files (reading stdin) when there were none.
  const yamlFiles = execFileSync("git", ["ls-files", "-z"], {
    encoding: "utf-8",
    maxBuffer: 64 * 1024 * 1024,
  })
    .split("\0")
    .filter((file) => /\.(yaml|yml)$/.test(file));
  if (yamlFiles.length === 0) {
    console.log("No YAML files found.");
    return;
  }
  const yamllint = findExecutable("yamllint");
  if (!yamllint) {
    console.error(
      "yamllint not found. Install it manually and put it on PATH.",
    );
    process.exit(1);
  }
  let exitCode = 0;
  for (let i = 0; i < yamlFiles.length; i += 200) {
    try {
      execFileSync(
        yamllint,
        ["--format", "github", "--", ...yamlFiles.slice(i, i + 200)],
        { stdio: "inherit" },
      );
    } catch (error) {
      exitCode = typeof error.status === "number" ? error.status : 1;
    }
  }
  if (exitCode !== 0) {
    process.exit(exitCode);
  }
}

export function runPrettier() {
  console.log("\nRunning Prettier...");
  try {
    const env = { ...process.env };
    const nodeBin = join(process.cwd(), "node_modules", ".bin");
    const sep = isWindows ? ";" : ":";
    const pathKey = "Path" in env ? "Path" : "PATH";
    env[pathKey] = [nodeBin, env[pathKey]].join(sep);
    const output = execSync("prettier --check .", {
      encoding: "utf-8",
      env,
      shell: true,
    });
    console.log(output);
  } catch (error) {
    const output = `${error.stdout ?? ""}${error.stderr ?? ""}`;
    console.log(output);
    // Surface each unformatted file as a GitHub Actions annotation so CI
    // failures are diagnosable from the public check annotations, without
    // needing admin access to the full job log.
    if (process.env.GITHUB_ACTIONS === "true") {
      for (const line of output.split("\n")) {
        const match = line.match(/^\[warn\] (.+)$/);
        if (match) {
          console.log(`::error title=Prettier::${match[1]}`);
        }
      }
    }
    console.log(
      'Prettier check failed. Please run "npm run format" to fix formatting issues.',
    );
    process.exit(1);
  }
}

export function runSensitiveKeywordLinter() {
  console.log("\nRunning sensitive keyword linter...");
  const SENSITIVE_PATTERN = /gemini-\d+(\.\d+)?/g;
  const ALLOWED_KEYWORDS = new Set([
    "gemini-3.8",
    "gemini-3.5",
    "gemini-3.1",
    "gemini-3",
    "gemini-3.0",
    "gemini-2.5",
    "gemini-2.0",
    "gemini-1.5",
    "gemini-1.0",
  ]);

  function getChangedFiles() {
    const baseRef = process.env.GITHUB_BASE_REF || "main";
    // GITHUB_BASE_REF is a branch name from the pull request; it must never
    // reach a shell. Validate it as a plain ref name and pass it as argv.
    if (
      !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(baseRef) ||
      baseRef.includes("..") ||
      baseRef.endsWith("/") ||
      baseRef.endsWith(".lock")
    ) {
      console.error(`Invalid GITHUB_BASE_REF: ${JSON.stringify(baseRef)}`);
      process.exit(1);
    }
    const git = (args) =>
      execFileSync("git", args, { encoding: "utf-8" }).trim();
    try {
      git(["fetch", "origin", baseRef]);
      const mergeBase = git(["merge-base", "HEAD", `origin/${baseRef}`]);
      if (!/^[0-9a-f]{40}$/i.test(mergeBase)) {
        throw new Error(`Unexpected merge-base output: ${mergeBase}`);
      }
      return git(["diff", "--name-only", "-z", `${mergeBase}..HEAD`])
        .split("\0")
        .filter(Boolean);
    } catch {
      console.error(`Could not get changed files against origin/${baseRef}.`);
      try {
        console.log("Falling back to diff against HEAD~1");
        return git(["diff", "--name-only", "-z", "HEAD~1..HEAD"])
          .split("\0")
          .filter(Boolean);
      } catch {
        console.error("Could not get changed files against HEAD~1 either.");
        process.exit(1);
      }
    }
  }

  const changedFiles = getChangedFiles();
  let violationsFound = false;

  for (const file of changedFiles) {
    if (!existsSync(file)) {
      continue;
    }
    const stat = lstatSync(file);
    // Never read through a symlink: a changed file can point outside the
    // repository, and its target is not part of the change under review.
    if (stat.isDirectory() || stat.isSymbolicLink()) {
      continue;
    }
    const content = readFileSync(file, "utf-8");
    const lines = content.split("\n");
    let match;
    while ((match = SENSITIVE_PATTERN.exec(content)) !== null) {
      const keyword = match[0];
      if (!ALLOWED_KEYWORDS.has(keyword)) {
        violationsFound = true;
        const matchIndex = match.index;
        let lineNum = 0;
        let charCount = 0;
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (charCount + line.length + 1 > matchIndex) {
            lineNum = i + 1;
            const colNum = matchIndex - charCount + 1;
            console.log(
              `::warning file=${file},line=${lineNum},col=${colNum}::Found sensitive keyword "${keyword}". Please make sure this change is appropriate to submit.`,
            );
            break;
          }
          charCount += line.length + 1; // +1 for the newline
        }
      }
    }
  }

  if (!violationsFound) {
    console.log("No sensitive keyword violations found.");
  }
}

function stripJSONComments(json) {
  return json.replace(
    /\\"|"(?:\\"|[^"])*"|(\/\/.*|\/\*[\s\S]*?\*\/)/g,
    (m, g) => (g ? "" : m),
  );
}

export function runTSConfigLinter() {
  console.log("\nRunning tsconfig linter...");

  let files = [];
  try {
    // Find all tsconfig.json files under packages/ using a git pathspec
    files = execFileSync(
      "git",
      ["ls-files", "-z", "packages/**/tsconfig.json"],
      { encoding: "utf-8" },
    )
      .split("\0")
      .filter(Boolean);
  } catch (e) {
    console.error("Error finding tsconfig.json files:", e.message);
    process.exit(1);
  }

  let hasError = false;

  for (const file of files) {
    const tsconfigPath = join(process.cwd(), file);
    if (!existsSync(tsconfigPath)) {
      console.error(`Error: ${tsconfigPath} does not exist.`);
      hasError = true;
      continue;
    }

    try {
      const content = readFileSync(tsconfigPath, "utf-8");
      const config = JSON.parse(stripJSONComments(content));

      // Check if exclude exists and matches exactly
      if (config.exclude) {
        if (!Array.isArray(config.exclude)) {
          console.error(
            `Error: ${file} "exclude" must be an array. Found: ${JSON.stringify(
              config.exclude,
            )}`,
          );
          hasError = true;
        } else {
          const allowedExclude = new Set(["node_modules", "dist"]);
          const invalidExcludes = config.exclude.filter(
            (item) => !allowedExclude.has(item),
          );

          if (invalidExcludes.length > 0) {
            console.error(
              `Error: ${file} "exclude" contains invalid items: ${JSON.stringify(
                invalidExcludes,
              )}. Only "node_modules" and "dist" are allowed.`,
            );
            hasError = true;
          }
        }
      }
    } catch (error) {
      console.error(`Error parsing ${tsconfigPath}: ${error.message}`);
      hasError = true;
    }
  }

  if (hasError) {
    process.exit(1);
  }
}

export function runGithubActionsPinningLinter() {
  console.log("\nRunning GitHub Actions pinning linter...");

  let files = [];
  try {
    files = execFileSync(
      "git",
      [
        "ls-files",
        "-z",
        ".github/workflows/*.yml",
        ".github/workflows/*.yaml",
        ".github/actions/**/*.yml",
        ".github/actions/**/*.yaml",
      ],
      { encoding: "utf-8" },
    )
      .split("\0")
      .filter(Boolean);
  } catch (e) {
    console.error("Error finding GitHub Actions workflow files:", e.message);
    process.exit(1);
  }

  let violationsFound = false;
  // Improved regex to capture action name and ref, handling optional quotes and comments.
  const USES_PATTERN = /uses:\s*['"]?([^@\s'"]+)@([^#\s'"]+)['"]?/;
  const SHA_PATTERN = /^[0-9a-f]{40}$/i;

  for (const file of files) {
    if (!existsSync(file)) {
      continue;
    }
    const stat = lstatSync(file);
    if (stat.isDirectory() || stat.isSymbolicLink()) {
      continue;
    }
    const content = readFileSync(file, "utf-8");
    const lines = content.split("\n");

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const match = line.match(USES_PATTERN);
      if (match) {
        const action = match[1];
        let ref = match[2];

        // Clean up any trailing quotes that might have been captured
        ref = ref.replace(/['"]$/, "");

        // Skip local actions (starting with ./), docker actions, and explicit exclusions
        if (
          action.startsWith("./") ||
          action.startsWith("docker://") ||
          line.includes("# github-actions-pinning:ignore")
        ) {
          continue;
        }

        if (!SHA_PATTERN.test(ref)) {
          violationsFound = true;
          const lineNum = i + 1;
          console.error(
            `::error file=${file},line=${lineNum}::Action "${action}" uses "${ref}" instead of a 40-character SHA.`,
          );
        }
      }
    }
  }

  if (violationsFound) {
    console.error(`
GitHub Actions pinning violations found. Please use exact commit hashes.

To automatically fix these, you can use the "ratchet" tool (https://github.com/sethvargo/ratchet):
  - Mac/Linux (Homebrew): brew install ratchet && ratchet pin .github/workflows/*.yml .github/actions/**/*.yml
  - Other platforms: Download from GitHub releases and run "ratchet pin .github/workflows/*.yml .github/actions/**/*.yml"

If you must use a tag, you can ignore this check by adding a comment (discouraged):
  uses: some-action@v1 # github-actions-pinning:ignore
`);
    process.exit(1);
  } else {
    console.log("No GitHub Actions pinning violations found.");
  }
}

async function main() {
  const args = process.argv.slice(2);
  const known = [
    "--setup",
    "--eslint",
    "--actionlint",
    "--shellcheck",
    "--yamllint",
    "--prettier",
    "--sensitive-keywords",
    "--tsconfig",
    "--check-github-actions-pinning",
  ];
  const unknown = args.filter((arg) => !known.includes(arg));
  if (unknown.length > 0) {
    console.error(`Unknown lint option(s): ${unknown.join(", ")}`);
    process.exit(1);
  }

  if (args.includes("--setup")) {
    await setupLinters();
  }
  if (args.includes("--eslint")) {
    runESLint();
  }
  if (args.includes("--actionlint")) {
    runActionlint();
  }
  if (args.includes("--shellcheck")) {
    runShellcheck();
  }
  if (args.includes("--yamllint")) {
    runYamllint();
  }
  if (args.includes("--prettier")) {
    runPrettier();
  }
  if (args.includes("--sensitive-keywords")) {
    runSensitiveKeywordLinter();
  }
  if (args.includes("--tsconfig")) {
    runTSConfigLinter();
  }
  if (args.includes("--check-github-actions-pinning")) {
    runGithubActionsPinningLinter();
  }

  if (args.length === 0) {
    await setupLinters();
    runESLint();
    runActionlint();
    runShellcheck();
    runYamllint();
    runPrettier();
    runSensitiveKeywordLinter();
    runTSConfigLinter();
    runGithubActionsPinningLinter();
    console.log("\nAll linting checks passed!");
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
