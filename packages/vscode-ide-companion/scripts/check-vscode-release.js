/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFileSync } from "node:child_process";

function checkRelease() {
  try {
    // Step 1: Find the commit hash of the last release.
    // External signed-release infrastructure: the bucket and the gcloud
    // CLI are the release channel that exists today, not Imperio product
    // identity. Replace only when the owner provides the new channel.
    const bucketUri = "gs://imperio-pro-vscode-extension/release/1p/signed";
    const gcloudOutput = execFileSync(
      "gcloud",
      ["storage", "ls", "--recursive", bucketUri],
      { encoding: "utf-8" },
    );
    const files = gcloudOutput
      .split("\n")
      .map((file) => file.trim())
      .filter(Boolean);
    const vsixFiles = files.filter((file) =>
      /signed-imperio-pro-vscode-ide-companion-\d+\.\d+\.\d+-[a-f0-9]{7,40}\.vsix$/.test(
        file,
      ),
    );

    if (vsixFiles.length === 0) {
      console.error(
        "No stable signed .vsix files found in the bucket (prerelease builds are not counted as the last release).",
      );
      process.exit(1);
    }

    // Sort by numeric version, not lexicographically: as strings,
    // 0.9.0 sorts after 0.10.0 and the wrong release is reported as
    // latest. Commit hashes may be longer than the 7-char short form.
    const versionOf = (file) =>
      /-(\d+)\.(\d+)\.(\d+)-[a-f0-9]{7,40}\.vsix$/
        .exec(file)
        .slice(1)
        .map(Number);
    vsixFiles.sort((a, b) => {
      const va = versionOf(a);
      const vb = versionOf(b);
      return va[0] - vb[0] || va[1] - vb[1] || va[2] - vb[2];
    });
    const latestFile = vsixFiles[vsixFiles.length - 1];
    const latestVersion = versionOf(latestFile).join(".");
    const sameVersion = vsixFiles.filter(
      (file) => versionOf(file).join(".") === latestVersion,
    );
    if (sameVersion.length > 1) {
      // Same version, different commits: picking the last line of the
      // bucket listing would report an arbitrary commit as the release.
      console.error(
        `Ambiguous last release: ${sameVersion.length} .vsix files for version ${latestVersion}:\n${sameVersion.join("\n")}`,
      );
      process.exit(1);
    }
    const fileName = latestFile.split("/").pop();
    const match =
      /signed-imperio-pro-vscode-ide-companion-(\d+\.\d+\.\d+)-([a-f0-9]{7,40})\.vsix$/.exec(
        fileName,
      );

    if (!match || !match[1] || !match[2]) {
      console.error(
        `Could not extract version and commit hash from filename: ${fileName}`,
      );
      process.exit(1);
    }
    const lastReleaseVersion = match[1];
    const lastReleaseCommit = match[2];

    // Step 2: Check for new commits
    execFileSync("git", ["fetch", "origin", "main"], { stdio: "pipe" });
    const gitLog = execFileSync(
      "git",
      [
        "log",
        `${lastReleaseCommit}..origin/main`,
        "--invert-grep",
        "--grep=chore(release): bump version to",
        "--",
        "packages/vscode-ide-companion",
      ],
      { encoding: "utf-8" },
    ).trim();

    // Step 3: Check for dependency changes
    const noticesDiff = execFileSync(
      "git",
      [
        "diff",
        `${lastReleaseCommit}..origin/main`,
        "--",
        "packages/vscode-ide-companion/NOTICES.txt",
      ],
      { encoding: "utf-8" },
    ).trim();

    if (gitLog) {
      console.log("\n--- New Commits ---");
      console.log(gitLog);
      console.log("-------------------");
    }

    if (noticesDiff) {
      console.log("\n--- Dependency Changes ---");
      console.log(noticesDiff);
      console.log("------------------------");
    }

    console.log("\n--- Summary ---");
    if (gitLog || noticesDiff) {
      console.log(
        "Changes found for `packages/vscode-ide-companion` since last release. A new release is needed.",
      );
    } else {
      console.log(
        "No new commits found since last release. No release is necessary.",
      );
    }

    if (noticesDiff) {
      console.log(
        "Dependencies have changed. The license review form will require extra details.",
      );
    } else {
      console.log("No dependency changes found.");
    }

    console.log(`Last release version: ${lastReleaseVersion}`);
    console.log(`Last release commit hash: ${lastReleaseCommit}`);
    console.log("---------------");
  } catch (error) {
    console.error("Error checking for release:", error.message);
    process.exit(1);
  }
}

checkRelease();
