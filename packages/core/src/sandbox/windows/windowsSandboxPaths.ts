/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Pure Windows path comparisons for the sandbox manager.
 *
 * Kept free of node:fs/os imports and of POSIX path semantics so the
 * logic can be unit-tested on any platform with Windows path strings:
 * on a Linux/macOS host, `path.resolve` would mangle `C:\...` inputs,
 * so these helpers compare the strings directly.
 */

function normalizeWindowsPath(p: string): string {
  const normalized = p.replace(/\//g, '\\').toLowerCase();
  // Trim trailing separators, but keep a drive/UNC root intact
  // ("c:\" and "\\" must not collapse to "c:" / "").
  if (/^[a-z]:\\$/.test(normalized) || normalized === '\\\\') {
    return normalized;
  }
  return normalized.replace(/\\+$/, '');
}

/**
 * True when `resolvedPath` is `root` itself or lives under it.
 * A sibling that merely shares a string prefix ("C:\WindowsEvil"
 * vs root "C:\Windows") is NOT inside the root.
 */
export function isPathWithinDirectory(
  resolvedPath: string,
  root: string,
): boolean {
  const candidate = normalizeWindowsPath(resolvedPath);
  const base = normalizeWindowsPath(root);
  if (candidate === base) {
    return true;
  }
  const prefix = base.endsWith('\\') ? base : `${base}\\`;
  return candidate.startsWith(prefix);
}

/**
 * True when `resolvedPath` is one of the system roots or under one.
 * Used to refuse granting Low Integrity write access to system
 * directories, without also refusing sibling directories whose names
 * happen to start with a system directory name.
 */
export function isSystemDirectoryPath(
  resolvedPath: string,
  systemRoots: readonly string[],
): boolean {
  return systemRoots.some((root) => isPathWithinDirectory(resolvedPath, root));
}
