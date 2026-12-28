/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Minimal semver comparison for the marketplace update check.
 *
 * The companion previously imported `semver`, which was never declared in
 * this package's dependencies: the bundle only resolved it through
 * workspace hoisting, and its license was missing from NOTICES.txt.
 * This local comparator covers the version shapes the extension ships
 * (release and `-nightly.<date>.g<hash>` prereleases) and fails closed:
 * an unparseable version is never considered newer.
 */

interface ParsedVersion {
  core: [number, number, number];
  prerelease: string[];
}

function parseVersion(version: string): ParsedVersion | undefined {
  const match =
    /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(
      version.trim(),
    );
  if (!match) {
    return undefined;
  }
  const prerelease = match[4] ? match[4].split('.') : [];
  if (prerelease.some((part) => part.length === 0)) {
    return undefined;
  }
  return {
    core: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease,
  };
}

function comparePrerelease(a: string[], b: string[]): number {
  // A release version outranks any prerelease of the same core version.
  if (a.length === 0 && b.length === 0) {
    return 0;
  }
  if (a.length === 0) {
    return 1;
  }
  if (b.length === 0) {
    return -1;
  }
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) {
    if (i >= a.length) {
      return -1;
    }
    if (i >= b.length) {
      return 1;
    }
    const aPart = a[i];
    const bPart = b[i];
    const aNumeric = /^\d+$/.test(aPart);
    const bNumeric = /^\d+$/.test(bPart);
    if (aNumeric && bNumeric) {
      const diff = Number(aPart) - Number(bPart);
      if (diff !== 0) {
        return diff;
      }
    } else if (aNumeric !== bNumeric) {
      // Numeric identifiers have lower precedence than alphanumeric ones.
      return aNumeric ? -1 : 1;
    } else if (aPart !== bPart) {
      return aPart < bPart ? -1 : 1;
    }
  }
  return 0;
}

/** True only when `candidate` is a valid version strictly newer than `current`. */
export function isNewerVersion(candidate: string, current: string): boolean {
  const candidateParsed = parseVersion(candidate);
  const currentParsed = parseVersion(current);
  if (!candidateParsed || !currentParsed) {
    return false;
  }
  for (let i = 0; i < 3; i++) {
    if (candidateParsed.core[i] !== currentParsed.core[i]) {
      return candidateParsed.core[i] > currentParsed.core[i];
    }
  }
  return (
    comparePrerelease(candidateParsed.prerelease, currentParsed.prerelease) > 0
  );
}
