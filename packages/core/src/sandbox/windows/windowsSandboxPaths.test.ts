/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  isPathWithinDirectory,
  isSystemDirectoryPath,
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
