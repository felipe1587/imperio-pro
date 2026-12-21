/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  shortAsciiLogo,
  longAsciiLogo,
  tinyAsciiLogo,
  shortAsciiLogoCompactText,
  longAsciiLogoCompactText,
  tinyAsciiLogoCompactText,
} from './AsciiArt.js';
import { getAsciiArtWidth } from '../utils/textUtils.js';

const ALL_ART = [
  shortAsciiLogo,
  longAsciiLogo,
  tinyAsciiLogo,
  shortAsciiLogoCompactText,
  longAsciiLogoCompactText,
  tinyAsciiLogoCompactText,
];

describe('AsciiArt Imperio Pro identity', () => {
  it('uses the </> code symbol in every variant', () => {
    for (const art of ALL_ART) {
      expect(art).toContain('</>');
    }
  });

  it('has no legacy mascot, shield or lightning art', () => {
    for (const art of ALL_ART) {
      expect(art).not.toContain('TROJAN');
      expect(art).not.toContain('( o.o )');
      expect(art).not.toContain('⚡');
      expect(art).not.toContain('ϟ');
    }
  });

  it('fits common terminal widths', () => {
    // Compact long art is what AppHeader shows when logged out; with the
    // header padding it must fit an 80-column terminal.
    expect(getAsciiArtWidth(longAsciiLogoCompactText)).toBeLessThanOrEqual(72);
    expect(getAsciiArtWidth(longAsciiLogo)).toBeLessThanOrEqual(80);
    expect(getAsciiArtWidth(shortAsciiLogo)).toBeLessThanOrEqual(60);
    expect(getAsciiArtWidth(tinyAsciiLogo)).toBeLessThanOrEqual(40);
    expect(getAsciiArtWidth(shortAsciiLogoCompactText)).toBeLessThanOrEqual(40);
    expect(getAsciiArtWidth(tinyAsciiLogoCompactText)).toBeLessThanOrEqual(20);
  });

  it('keeps the compact long art at four lines for the header layout', () => {
    const lines = longAsciiLogoCompactText.replace(/^\n|\n$/g, '').split('\n');
    expect(lines).toHaveLength(4);
    expect(longAsciiLogoCompactText).toContain('SECURE · CONTAIN · PROTECT');
    // Hooded figure with glowing eyes from the Império Secure visual.
    expect(longAsciiLogoCompactText).toContain('● ●');
    expect(longAsciiLogoCompactText).not.toContain('@');
  });
});
