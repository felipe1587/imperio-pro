/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { type ColorsTheme, Theme } from '../../theme.js';

/**
 * Império Secure: the neon-green terminal visual — black-green background,
 * glowing green code, folder windows and the SECURE · CONTAIN · PROTECT
 * seal. Palette sampled from that visual; identity stays Império Pro.
 */
const imperioSecureColors: ColorsTheme = {
  type: 'dark',
  Background: '#010603',
  Foreground: '#d7ffe0',
  LightBlue: '#7dffb0',
  AccentBlue: '#00ff85',
  AccentPurple: '#00ffa3',
  AccentCyan: '#00ffc8',
  AccentGreen: '#00ff41',
  AccentYellow: '#d8ff3d',
  AccentRed: '#ff4d6d',
  DiffAdded: '#063d1a',
  DiffRemoved: '#3d0614',
  Comment: '#2e7d4f',
  Gray: '#4d7a5c',
  DarkGray: '#1d3a28',
  GradientColors: ['#00ff41', '#00e5a0', '#b6ff5c'],
};

export const ImperioSecure: Theme = new Theme(
  'Império Secure',
  'dark',
  {
    hljs: {
      display: 'block',
      overflowX: 'auto',
      padding: '0.5em',
      background: imperioSecureColors.Background,
      color: imperioSecureColors.Foreground,
    },
    'hljs-keyword': {
      color: imperioSecureColors.AccentGreen,
    },
    'hljs-literal': {
      color: imperioSecureColors.AccentCyan,
    },
    'hljs-symbol': {
      color: imperioSecureColors.AccentCyan,
    },
    'hljs-name': {
      color: imperioSecureColors.AccentBlue,
    },
    'hljs-link': {
      color: imperioSecureColors.AccentCyan,
      textDecoration: 'underline',
    },
    'hljs-built_in': {
      color: imperioSecureColors.AccentPurple,
    },
    'hljs-type': {
      color: imperioSecureColors.AccentPurple,
    },
    'hljs-number': {
      color: imperioSecureColors.AccentCyan,
    },
    'hljs-class': {
      color: imperioSecureColors.AccentGreen,
    },
    'hljs-string': {
      color: imperioSecureColors.AccentYellow,
    },
    'hljs-meta-string': {
      color: imperioSecureColors.AccentYellow,
    },
    'hljs-regexp': {
      color: imperioSecureColors.AccentRed,
    },
    'hljs-template-tag': {
      color: imperioSecureColors.AccentRed,
    },
    'hljs-subst': {
      color: imperioSecureColors.Foreground,
    },
    'hljs-function': {
      color: imperioSecureColors.LightBlue,
    },
    'hljs-title': {
      color: imperioSecureColors.LightBlue,
    },
    'hljs-params': {
      color: imperioSecureColors.Foreground,
    },
    'hljs-formula': {
      color: imperioSecureColors.Foreground,
    },
    'hljs-comment': {
      color: imperioSecureColors.Comment,
      fontStyle: 'italic',
    },
    'hljs-quote': {
      color: imperioSecureColors.Comment,
      fontStyle: 'italic',
    },
    'hljs-doctag': {
      color: imperioSecureColors.AccentGreen,
      fontWeight: 'bold',
    },
    'hljs-meta': {
      color: imperioSecureColors.Gray,
    },
    'hljs-meta-keyword': {
      color: imperioSecureColors.Gray,
    },
    'hljs-tag': {
      color: imperioSecureColors.AccentGreen,
    },
    'hljs-variable': {
      color: imperioSecureColors.LightBlue,
    },
    'hljs-template-variable': {
      color: imperioSecureColors.LightBlue,
    },
    'hljs-attr': {
      color: imperioSecureColors.AccentBlue,
    },
    'hljs-attribute': {
      color: imperioSecureColors.AccentBlue,
    },
    'hljs-builtin-name': {
      color: imperioSecureColors.AccentPurple,
    },
    'hljs-section': {
      color: imperioSecureColors.AccentYellow,
    },
    'hljs-emphasis': {
      fontStyle: 'italic',
    },
    'hljs-strong': {
      fontWeight: 'bold',
    },
    'hljs-bullet': {
      color: imperioSecureColors.AccentGreen,
    },
    'hljs-selector-tag': {
      color: imperioSecureColors.AccentGreen,
    },
    'hljs-selector-id': {
      color: imperioSecureColors.AccentYellow,
    },
    'hljs-selector-class': {
      color: imperioSecureColors.AccentYellow,
    },
    'hljs-selector-attr': {
      color: imperioSecureColors.AccentYellow,
    },
    'hljs-selector-pseudo': {
      color: imperioSecureColors.AccentYellow,
    },
    'hljs-addition': {
      backgroundColor: imperioSecureColors.DiffAdded,
      display: 'inline-block',
      width: '100%',
    },
    'hljs-deletion': {
      backgroundColor: imperioSecureColors.DiffRemoved,
      display: 'inline-block',
      width: '100%',
    },
  },
  imperioSecureColors,
);
