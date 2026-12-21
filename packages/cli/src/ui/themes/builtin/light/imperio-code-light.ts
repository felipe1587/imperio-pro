/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { type ColorsTheme, Theme, lightTheme } from '../../theme.js';
import { interpolateColor } from '../../color-utils.js';

const imperioCodeColors: ColorsTheme = {
  type: 'light',
  Background: 'white',
  Foreground: '#444',
  LightBlue: '#066',
  AccentBlue: '#008',
  AccentPurple: '#606',
  AccentCyan: '#066',
  AccentGreen: '#080',
  AccentYellow: '#660',
  AccentRed: '#800',
  DiffAdded: '#C6EAD8',
  DiffRemoved: '#FEDEDE',
  Comment: '#5f6368',
  Gray: lightTheme.Gray,
  DarkGray: interpolateColor(lightTheme.Gray, '#ffffff', 0.5),
  GradientColors: ['#066', '#606'],
};

export const ImperioCode: Theme = new Theme(
  'Império Code',
  'light',
  {
    hljs: {
      display: 'block',
      overflowX: 'auto',
      padding: '0.5em',
      background: imperioCodeColors.Background,
      color: imperioCodeColors.Foreground,
    },
    'hljs-comment': {
      color: imperioCodeColors.AccentRed,
    },
    'hljs-quote': {
      color: imperioCodeColors.AccentRed,
    },
    'hljs-keyword': {
      color: imperioCodeColors.AccentBlue,
    },
    'hljs-selector-tag': {
      color: imperioCodeColors.AccentBlue,
    },
    'hljs-section': {
      color: imperioCodeColors.AccentBlue,
    },
    'hljs-title': {
      color: imperioCodeColors.AccentPurple,
    },
    'hljs-name': {
      color: imperioCodeColors.AccentBlue,
    },
    'hljs-variable': {
      color: imperioCodeColors.AccentYellow,
    },
    'hljs-template-variable': {
      color: imperioCodeColors.AccentYellow,
    },
    'hljs-string': {
      color: imperioCodeColors.AccentGreen,
    },
    'hljs-selector-attr': {
      color: imperioCodeColors.AccentGreen,
    },
    'hljs-selector-pseudo': {
      color: imperioCodeColors.AccentGreen,
    },
    'hljs-regexp': {
      color: imperioCodeColors.AccentGreen,
    },
    'hljs-literal': {
      color: imperioCodeColors.AccentCyan,
    },
    'hljs-symbol': {
      color: imperioCodeColors.AccentCyan,
    },
    'hljs-bullet': {
      color: imperioCodeColors.AccentCyan,
    },
    'hljs-meta': {
      color: imperioCodeColors.AccentCyan,
    },
    'hljs-number': {
      color: imperioCodeColors.AccentCyan,
    },
    'hljs-link': {
      color: imperioCodeColors.AccentCyan,
    },
    'hljs-doctag': {
      color: imperioCodeColors.AccentPurple,
      fontWeight: 'bold',
    },
    'hljs-type': {
      color: imperioCodeColors.AccentPurple,
    },
    'hljs-attr': {
      color: imperioCodeColors.AccentPurple,
    },
    'hljs-built_in': {
      color: imperioCodeColors.AccentPurple,
    },
    'hljs-builtin-name': {
      color: imperioCodeColors.AccentPurple,
    },
    'hljs-params': {
      color: imperioCodeColors.AccentPurple,
    },
    'hljs-attribute': {
      color: imperioCodeColors.Foreground,
    },
    'hljs-subst': {
      color: imperioCodeColors.Foreground,
    },
    'hljs-formula': {
      backgroundColor: '#eee',
      fontStyle: 'italic',
    },
    'hljs-selector-id': {
      color: imperioCodeColors.AccentYellow,
    },
    'hljs-selector-class': {
      color: imperioCodeColors.AccentYellow,
    },
    'hljs-addition': {
      backgroundColor: '#baeeba',
    },
    'hljs-deletion': {
      backgroundColor: '#ffc8bd',
    },
    'hljs-strong': {
      fontWeight: 'bold',
    },
    'hljs-emphasis': {
      fontStyle: 'italic',
    },
  },
  imperioCodeColors,
);
