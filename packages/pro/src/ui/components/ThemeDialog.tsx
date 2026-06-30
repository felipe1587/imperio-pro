import type React from 'react';
import { useCallback, useState } from 'react';
import { Box, Text } from 'ink';
import { theme } from '../semantic-colors.ts';
import { themeManager, DEFAULT_THEME } from '../themes/theme-manager.ts';
import { pickDefaultThemeName } from '../themes/theme.ts';
import { RadioButtonSelect } from './shared/RadioButtonSelect.tsx';
import { DiffRenderer } from './messages/DiffRenderer.tsx';
import { colorizeCode } from '../utils/CodeColorizer.ts';
// ... resto do código original ...
