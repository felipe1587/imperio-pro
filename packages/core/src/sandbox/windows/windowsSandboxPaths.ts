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
 * `secret\f`), duplicate separators, forward slashes and dot
 * components: `.`/`..` and their trailing-dot/space spellings
 * (`.. \`, `...`) traverse in Win32, so they are collapsed here
 * instead of being kept as literal names that never string-match a
 * forbidden root (`C:\ws\sub\.. \secret` opens `C:\ws\secret`).
 * This mirrors NormalizeForComparison in ImperioSandbox.cs; keep
 * the two in sync.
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
  const rooted = normalized.startsWith('\\');
  const components: string[] = [];
  // Components that a ".." must never pop: the drive ("c:") or the
  // UNC server+share. Popping past the root stays at the root,
  // matching Win32 ("C:\..\x" is "C:\x").
  let rootComponents = 0;
  for (const part of normalized.split('\\')) {
    if (part.length === 0) {
      continue; // duplicate / leading / trailing separator
    }
    if (components.length === 0 && /^[a-z]:$/.test(part)) {
      components.push(part);
      rootComponents = 1;
      continue;
    }
    const ads = part.indexOf(':');
    const component = ads > 0 ? part.slice(0, ads) : part;
    const trimmed = component.replace(/[. ]+$/, '');
    if (trimmed.length === 0) {
      // All dots/spaces: "." spellings stay in place, ".." spellings
      // (including ".. " and "...", whose trailing dots/spaces Win32
      // strips before traversal) go to the parent. Treating "..."
      // as a parent is the fail-closed direction for a forbidden
      // check even where a given Win32 layer would keep it literal.
      const dots = component.split('').filter((c) => c === '.').length;
      if (dots >= 2) {
        if (
          components.length > rootComponents &&
          components[components.length - 1] !== '..'
        ) {
          components.pop();
        } else if (!rooted && rootComponents === 0) {
          components.push('..'); // relative path: keep the traversal
        }
      }
      continue;
    }
    components.push(trimmed);
    if (unc && components.length <= 2) {
      rootComponents = components.length;
    }
  }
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
 * True when a not-yet-existing write path may inherit an existing
 * granted root. The caller passes the path with its existing
 * ancestors already resolved (resolveToRealPath), so a junction
 * inside the workspace pointing into a forbidden tree resolves
 * outside the root and is refused here; a lexical subpath check on
 * the unresolved spelling would accept it, and the helper would
 * then create the file inside the forbidden tree before its
 * final-path check could refuse the write. Traversal spellings
 * (".. ") are collapsed by isPathWithinDirectory, and a resolved
 * path inside a forbidden tree is refused even when a granted root
 * also contains it.
 */
export function isInheritedWritePath(
  resolvedWritePath: string,
  grantedRoots: readonly string[],
  forbiddenRoots: readonly string[],
): boolean {
  if (
    forbiddenRoots.some((root) =>
      isPathWithinDirectory(resolvedWritePath, root),
    )
  ) {
    return false;
  }
  return grantedRoots.some((root) =>
    isPathWithinDirectory(resolvedWritePath, root),
  );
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
  // A drive-letter prefix alone is not enough: a tampered SystemRoot
  // like "C:\\evil\\..\\planted" would point the candidates at a
  // planted csc.exe run unsandboxed. Reject dot components and any
  // character that cannot appear in a plain directory path, and fall
  // back to the canonical root instead.
  const trimmed = systemRoot?.replace(/\\+$/, '');
  const root =
    trimmed &&
    /^[a-zA-Z]:\\[^\\/:*?"<>|]+(\\[^\\/:*?"<>|]+)*$/.test(trimmed) &&
    !trimmed
      .slice(3)
      .split('\\')
      // All-dot/space components traverse in Win32 (".. " and "..."
      // included: trailing dots/spaces are stripped first).
      .some((component) => /^[. ]+$/.test(component))
      ? trimmed
      : 'C:\\Windows';
  return [
    `${root}\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe`,
    `${root}\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe`,
  ];
}

/**
 * True for UNC and device-namespace paths, which must never receive a
 * Low Integrity write grant: a plain `\\\\server\\share` check is
 * bypassed by the extended-length spelling `\\\\?\\UNC\\server\\share`
 * (same network share) and by device paths `\\\\.\\...`. The
 * extended-length local form `\\\\?\\C:\\...` stays allowed.
 */
export function isUncOrDevicePath(resolvedPath: string): boolean {
  const normalized = resolvedPath.replace(/\//g, '\\').toLowerCase();
  if (normalized.startsWith('\\\\?\\unc\\')) {
    return true;
  }
  if (normalized.startsWith('\\\\?\\')) {
    return false;
  }
  return normalized.startsWith('\\\\');
}

/**
 * True when an existing helper executable cannot be trusted as-is and
 * must be recompiled from ImperioSandbox.cs: a zero-byte/corrupt exe
 * passes a plain exists check and then fails obscurely at spawn time,
 * and an exe older than its source silently runs the previous
 * protocol (e.g. a pre-HMAC helper that treats the manifest MAC line
 * as a path, defeating manifest authentication). Without a source
 * file there is nothing to compare against, so a non-empty shipped
 * exe is used as-is.
 */
export function helperNeedsCompile(state: {
  helperSize: number;
  helperMtimeMs: number;
  sourceMtimeMs?: number;
}): boolean {
  if (state.helperSize <= 0) {
    return true;
  }
  return (
    state.sourceMtimeMs !== undefined &&
    state.sourceMtimeMs > state.helperMtimeMs
  );
}
