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
 *
 * Win32 alias spellings of the same object must compare equal, or a
 * forbidden/system check can be bypassed by spelling alone:
 * extended-length (`\\?\C:\...`) and device (`\\.\C:\...`) prefixes,
 * `\\?\UNC\...`, alternate data streams (`file::$DATA`), trailing
 * dots/spaces per component (Win32 strips them: `secret.\f` opens
 * `secret\f`), duplicate separators and forward slashes. This mirrors
 * NormalizeForComparison in ImperioSandbox.cs; keep the two in sync.
 */
function normalizeWindowsPath(p: string): string {
  let normalized = p.replace(/\//g, '\\').toLowerCase();
  if (normalized.startsWith('\\\\?\\unc\\')) {
    normalized = `\\\\${normalized.slice(8)}`;
  } else if (
    normalized.startsWith('\\\\?\\') ||
    normalized.startsWith('\\\\.\\')
  ) {
    normalized = normalized.slice(4);
  }
  const unc = normalized.startsWith('\\\\');
  const components = normalized
    .split('\\')
    .filter((part) => part.length > 0)
    .map((part) => {
      if (/^[a-z]:$/.test(part)) {
        return part;
      }
      const ads = part.indexOf(':');
      const component = ads > 0 ? part.slice(0, ads) : part;
      const trimmed = component.replace(/[. ]+$/, '');
      // Keep all-dot components ("." / "..") as-is: trimming them to
      // "" would silently change the path's meaning.
      return trimmed.length > 0 ? trimmed : component;
    });
  const joined = components.join('\\');
  if (joined.length === 0) {
    return normalized.startsWith('\\') ? '\\' : '';
  }
  if (unc) {
    return `\\\\${joined}`;
  }
  // Drive root stays "c:\", not "c:".
  return /^[a-z]:$/.test(joined) ? `${joined}\\` : joined;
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
  if (candidate.length === 0 || base.length === 0) {
    return false;
  }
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

/**
 * System roots that must never receive a Low Integrity write grant.
 * The canonical locations are always included: the environment
 * variables only add roots, so a tampered or missing SystemRoot /
 * ProgramFiles cannot make `C:\Windows` look like a workspace.
 */
export function systemDirectoryRoots(
  env: Readonly<Record<string, string | undefined>>,
): string[] {
  const roots = [
    'C:\\Windows',
    'C:\\Program Files',
    'C:\\Program Files (x86)',
    env['SystemRoot'],
    env['ProgramFiles'],
    env['ProgramFiles(x86)'],
  ].filter((root): root is string => !!root);
  return [...new Set(roots)];
}

/**
 * Absolute csc.exe candidates for compiling the helper, in order.
 * Deliberately no bare `csc.exe`: resolving it through PATH (or the
 * current directory, which Windows searches first) would run an
 * arbitrary planted compiler unsandboxed on first sandbox use.
 * .NET Framework 4.x ships csc.exe under v4.0.30319 on supported
 * Windows; there is no v4.8 directory, and the v3.5 compiler
 * (C# 3) cannot build the helper. Keep in sync with
 * packages/core/scripts/compile-windows-sandbox.js.
 */
export function cscCandidatePaths(systemRoot: string | undefined): string[] {
  const root =
    systemRoot && /^[a-zA-Z]:\\/.test(systemRoot)
      ? systemRoot.replace(/\\+$/, '')
      : 'C:\\Windows';
  return [
    `${root}\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe`,
    `${root}\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe`,
  ];
}
