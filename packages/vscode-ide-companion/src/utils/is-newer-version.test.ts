/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { isNewerVersion } from './is-newer-version.js';

describe('isNewerVersion', () => {
  it('compares core version parts numerically', () => {
    expect(isNewerVersion('0.68.0', '0.67.0')).toBe(true);
    expect(isNewerVersion('0.67.0', '0.67.0')).toBe(false);
    expect(isNewerVersion('0.66.9', '0.67.0')).toBe(false);
    expect(isNewerVersion('1.0.0', '0.99.99')).toBe(true);
    expect(isNewerVersion('0.67.10', '0.67.9')).toBe(true);
  });

  it('ranks a release above its prereleases', () => {
    expect(
      isNewerVersion('0.67.0', '0.67.0-nightly.20261020.gb041de017'),
    ).toBe(true);
    expect(
      isNewerVersion('0.67.0-nightly.20261020.gb041de017', '0.67.0'),
    ).toBe(false);
  });

  it('compares nightly prerelease identifiers', () => {
    expect(
      isNewerVersion(
        '0.67.0-nightly.20261021.gaaaaaaa',
        '0.67.0-nightly.20261020.gb041de017',
      ),
    ).toBe(true);
    expect(
      isNewerVersion(
        '0.67.0-nightly.20261020.gb041de017',
        '0.67.0-nightly.20261021.gaaaaaaa',
      ),
    ).toBe(false);
  });

  it('fails closed on unparseable versions', () => {
    expect(isNewerVersion('latest', '0.67.0')).toBe(false);
    expect(isNewerVersion('0.68.0', 'unknown')).toBe(false);
    expect(isNewerVersion('', '0.67.0')).toBe(false);
    expect(isNewerVersion('0.68', '0.67.0')).toBe(false);
  });
});
