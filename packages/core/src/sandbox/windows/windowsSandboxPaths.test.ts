/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  cscCandidatePaths,
  helperNeedsCompile,
  isInheritedWritePath,
  isPathWithinDirectory,
  isUncOrDevicePath,
  isSystemDirectoryPath,
  systemDirectoryRoots,
} from './windowsSandboxPaths.js';

describe('isPathWithinDirectory', () => {
  it('matches the root itself and children', () => {
    expect(isPathWithinDirectory('C:\\Windows', 'C:\\Windows')).toBe(true);
    expect(
      isPathWithinDirectory('C:\\Windows\\System32\\cmd.exe', 'C:\\Windows'),
    ).toBe(true);
  });

  it('does not match a sibling sharing a string prefix', () => {
    expect(isPathWithinDirectory('C:\\WindowsEvil\\x', 'C:\\Windows')).toBe(
      false,
    );
    expect(
      isPathWithinDirectory('C:\\Program FilesEvil\\x', 'C:\\Program Files'),
    ).toBe(false);
  });

  it('is case-insensitive and separator-insensitive', () => {
    expect(isPathWithinDirectory('c:/windows/system32', 'C:\\Windows')).toBe(
      true,
    );
    expect(
      isPathWithinDirectory('C:\\Windows\\System32', 'C:\\Windows\\'),
    ).toBe(true);
  });

  it('handles drive roots', () => {
    expect(isPathWithinDirectory('C:\\anything', 'C:\\')).toBe(true);
    expect(isPathWithinDirectory('D:\\anything', 'C:\\')).toBe(false);
    expect(isPathWithinDirectory('C:\\', 'C:\\')).toBe(true);
  });

  it('handles UNC paths', () => {
    expect(
      isPathWithinDirectory(
        '\\\\server\\share\\secret\\f.txt',
        '\\\\server\\share\\secret',
      ),
    ).toBe(true);
    expect(
      isPathWithinDirectory(
        '\\\\server\\share\\secret2\\f.txt',
        '\\\\server\\share\\secret',
      ),
    ).toBe(false);
  });
});

describe('isSystemDirectoryPath', () => {
  const roots = ['C:\\Windows', 'C:\\Program Files', 'C:\\Program Files (x86)'];

  it('flags system directories and their children', () => {
    expect(isSystemDirectoryPath('C:\\Windows', roots)).toBe(true);
    expect(isSystemDirectoryPath('C:\\Program Files\\App', roots)).toBe(true);
    expect(isSystemDirectoryPath('C:\\Program Files (x86)\\App', roots)).toBe(
      true,
    );
  });

  it('does not flag sibling directories or workspaces', () => {
    expect(isSystemDirectoryPath('C:\\WindowsEvil', roots)).toBe(false);
    expect(isSystemDirectoryPath('C:\\Users\\dev\\project', roots)).toBe(false);
  });
});

describe('Win32 alias spellings', () => {
  it('matches extended-length and device prefixes', () => {
    expect(
      isPathWithinDirectory('\\\\?\\C:\\ws\\secret\\f.txt', 'C:\\ws\\secret'),
    ).toBe(true);
    expect(
      isPathWithinDirectory('\\\\.\\C:\\ws\\secret\\f.txt', 'C:\\ws\\secret'),
    ).toBe(true);
    expect(
      isPathWithinDirectory(
        '\\\\?\\UNC\\server\\share\\secret\\f.txt',
        '\\\\server\\share\\secret',
      ),
    ).toBe(true);
    expect(
      isPathWithinDirectory('C:\\Windows\\System32', '\\\\?\\C:\\Windows'),
    ).toBe(true);
  });

  it('matches ADS and trailing dot/space components', () => {
    expect(isPathWithinDirectory('C:\\ws\\.env::$DATA', 'C:\\ws\\.env')).toBe(
      true,
    );
    expect(
      isPathWithinDirectory('C:\\ws\\secret.\\f.txt', 'C:\\ws\\secret'),
    ).toBe(true);
    expect(
      isPathWithinDirectory('C:\\ws\\secret \\f.txt', 'C:\\ws\\secret'),
    ).toBe(true);
    expect(
      isPathWithinDirectory('C:\\ws\\secret2.\\f.txt', 'C:\\ws\\secret'),
    ).toBe(false);
  });

  it('collapses dot components instead of matching them literally', () => {
    // Win32 traverses "." / ".." and strips trailing dots/spaces
    // first, so ".. " and "..." also reach the parent; keeping them
    // literal would let the spelling bypass a forbidden root.
    expect(
      isPathWithinDirectory('C:\\ws\\sub\\..\\secret\\f.txt', 'C:\\ws\\secret'),
    ).toBe(true);
    expect(
      isPathWithinDirectory(
        'C:\\ws\\sub\\.. \\secret\\f.txt',
        'C:\\ws\\secret',
      ),
    ).toBe(true);
    expect(
      isPathWithinDirectory(
        'C:\\ws\\sub\\...\\secret\\f.txt',
        'C:\\ws\\secret',
      ),
    ).toBe(true);
    expect(
      isPathWithinDirectory('C:\\ws\\.\\secret\\f.txt', 'C:\\ws\\secret'),
    ).toBe(true);
    expect(
      isPathWithinDirectory('C:\\ws\\secret\\f.txt', 'C:\\ws\\sub\\..\\secret'),
    ).toBe(true);
    // Popping past the root stays at the root; a UNC share cannot
    // be popped.
    expect(isPathWithinDirectory('C:\\..\\Windows\\x', 'C:\\Windows')).toBe(
      true,
    );
    expect(
      isPathWithinDirectory(
        '\\\\server\\share\\..\\secret\\f.txt',
        '\\\\server\\share\\secret',
      ),
    ).toBe(true);
    // Leaving the forbidden tree through ".." is genuinely outside.
    expect(
      isPathWithinDirectory(
        'C:\\ws\\secret\\..\\public\\f.txt',
        'C:\\ws\\secret',
      ),
    ).toBe(false);
  });

  it('matches duplicate separators and refuses empty roots', () => {
    expect(
      isPathWithinDirectory('C:\\\\ws\\\\secret\\\\f.txt', 'C:\\ws\\secret'),
    ).toBe(true);
    expect(isPathWithinDirectory('C:\\ws\\f.txt', '')).toBe(false);
    expect(isPathWithinDirectory('', 'C:\\ws')).toBe(false);
  });

  it('distinguishes allowed descendant from allowed ancestor', () => {
    // Descendant of a forbidden tree: explicit allow would override
    // the inherited deny, so the manager must refuse it.
    expect(isPathWithinDirectory('C:\\ws\\secret\\sub', 'C:\\ws\\secret')).toBe(
      true,
    );
    // Ancestor of a forbidden secret (the workspace): stays allowed,
    // the explicit deny on the secret wins over the inherited allow.
    expect(isPathWithinDirectory('C:\\ws', 'C:\\ws\\.env')).toBe(false);
  });
});

describe('isInheritedWritePath', () => {
  const granted = ['C:\\ws'];
  const forbidden = ['C:\\ws\\secret', 'C:\\outside-secret'];

  it('allows a new file under a granted root', () => {
    expect(
      isInheritedWritePath('C:\\ws\\sub\\new.txt', granted, forbidden),
    ).toBe(true);
  });

  it('refuses a resolved path outside every granted root', () => {
    // Junction inside the workspace pointing out: the manager passes
    // the resolved path, which no longer sits under the root.
    expect(
      isInheritedWritePath('C:\\outside-secret\\new.txt', granted, forbidden),
    ).toBe(false);
    expect(isInheritedWritePath('C:\\elsewhere\\new.txt', granted, [])).toBe(
      false,
    );
  });

  it('refuses a forbidden descendant even inside a granted root', () => {
    expect(
      isInheritedWritePath('C:\\ws\\secret\\new.txt', granted, forbidden),
    ).toBe(false);
    expect(
      isInheritedWritePath(
        'C:\\ws\\sub\\.. \\secret\\new.txt',
        granted,
        forbidden,
      ),
    ).toBe(false);
  });

  it('refuses traversal spellings that leave the granted root', () => {
    expect(
      isInheritedWritePath('C:\\ws\\.. \\secret\\new.txt', granted, []),
    ).toBe(false);
  });
});

describe('systemDirectoryRoots', () => {
  it('always includes canonical roots even with tampered env', () => {
    const roots = systemDirectoryRoots({
      SystemRoot: 'C:\\evil',
      ProgramFiles: undefined,
      'ProgramFiles(x86)': undefined,
    });
    expect(isSystemDirectoryPath('C:\\Windows\\System32', roots)).toBe(true);
    expect(isSystemDirectoryPath('C:\\Program Files\\App', roots)).toBe(true);
    expect(isSystemDirectoryPath('C:\\evil\\System32', roots)).toBe(true);
    expect(isSystemDirectoryPath('C:\\Users\\dev\\project', roots)).toBe(false);
  });
});

describe('cscCandidatePaths', () => {
  it('returns only absolute Framework candidates, 64-bit first', () => {
    expect(cscCandidatePaths('C:\\Windows')).toEqual([
      'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe',
      'C:\\Windows\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe',
    ]);
    for (const candidate of cscCandidatePaths(undefined)) {
      expect(candidate).toMatch(/^[A-Z]:\\/);
      expect(candidate).not.toBe('csc.exe');
    }
  });

  it('ignores a non-absolute SystemRoot', () => {
    expect(cscCandidatePaths('evil\\relative')[0]).toBe(
      'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe',
    );
    expect(cscCandidatePaths('D:\\WinNT\\')[0]).toBe(
      'D:\\WinNT\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe',
    );
  });

  it('ignores a SystemRoot with traversal components', () => {
    for (const evil of [
      'C:\\evil\\..\\planted',
      'C:\\evil\\.. \\planted',
      'C:\\evil\\...\\planted',
      'C:\\Windows\\..\\planted',
      'C:\\.\\planted',
      '\\\\server\\share\\Windows',
    ]) {
      expect(cscCandidatePaths(evil)[0]).toBe(
        'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe',
      );
    }
  });
});

describe('isUncOrDevicePath', () => {
  it('rejects plain, extended-length UNC and device paths', () => {
    expect(isUncOrDevicePath('\\\\server\\share\\x')).toBe(true);
    expect(isUncOrDevicePath('\\\\?\\UNC\\server\\share\\x')).toBe(true);
    expect(isUncOrDevicePath('\\\\.\\C:\\x')).toBe(true);
    expect(isUncOrDevicePath('//server/share/x')).toBe(true);
  });

  it('allows local and extended-length local paths', () => {
    expect(isUncOrDevicePath('C:\\ws\\x')).toBe(false);
    expect(isUncOrDevicePath('\\\\?\\C:\\ws\\x')).toBe(false);
  });
});

describe('helperNeedsCompile', () => {
  it('recompiles an empty or stale helper, keeps a fresh one', () => {
    expect(
      helperNeedsCompile({
        helperSize: 0,
        helperMtimeMs: 200,
        sourceMtimeMs: 100,
      }),
    ).toBe(true);
    expect(
      helperNeedsCompile({
        helperSize: 10,
        helperMtimeMs: 100,
        sourceMtimeMs: 200,
      }),
    ).toBe(true);
    expect(
      helperNeedsCompile({
        helperSize: 10,
        helperMtimeMs: 200,
        sourceMtimeMs: 100,
      }),
    ).toBe(false);
    // Shipped exe without source: nothing to compare, use as-is.
    expect(helperNeedsCompile({ helperSize: 10, helperMtimeMs: 200 })).toBe(
      false,
    );
  });
});
