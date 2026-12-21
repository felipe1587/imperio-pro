/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Box, Text } from 'ink';
import { UserIdentity } from './UserIdentity.js';
import { Tips } from './Tips.js';
import { useSettings } from '../contexts/SettingsContext.js';
import { useConfig } from '../contexts/ConfigContext.js';
import { useUIState } from '../contexts/UIStateContext.js';
import { Banner } from './Banner.js';
import { useBanner } from '../hooks/useBanner.js';
import { useTips } from '../hooks/useTips.js';
import { theme } from '../semantic-colors.js';
import { ThemedGradient } from './ThemedGradient.js';
import { CliSpinner } from './CliSpinner.js';

import { isAppleTerminal } from '@imperio-pro/imperio-pro-core';

import { longAsciiLogoCompactText } from './AsciiArt.js';
import { getAsciiArtWidth } from '../utils/textUtils.js';

interface AppHeaderProps {
  version: string;
  showDetails?: boolean;
}

/**
 * Imperio Pro mark: the neon `</>` code symbol from the clean logo.
 * The same mark is used in Apple Terminal and other terminals; there is
 * no lightning/shield icon anymore.
 */
const DEFAULT_ICON = `</>`;

const MAC_TERMINAL_ICON = `</>`;

/**
 * Extra columns required beyond the ASCII logo width before showing it.
 * Metadata renders below the logo (column layout), so this only covers
 * the header's own left padding and a small safety margin. With the
 * 59-column compact logo the art shows from 67 columns up, i.e. it fits
 * common 80- and 100-column terminals.
 */
const LOGO_METADATA_PADDING = 8;

/**
 * The terminal width below which we switch to a narrow/column layout to prevent
 * UI elements from wrapping or overlapping.
 */
const NARROW_TERMINAL_BREAKPOINT = 60;

export const AppHeader = ({ version, showDetails = true }: AppHeaderProps) => {
  const settings = useSettings();
  const config = useConfig();
  const {
    terminalWidth,
    bannerData,
    bannerVisible,
    updateInfo,
    isConfigInitialized,
    isAuthenticating,
  } = useUIState();

  const { bannerText } = useBanner(bannerData);
  const { showTips } = useTips();

  const authType = config.getContentGeneratorConfig()?.authType;
  const loggedOut = isConfigInitialized && !isAuthenticating && !authType;

  const showHeader = !(
    settings.merged.ui.hideBanner || config.getScreenReader()
  );

  const ICON = isAppleTerminal() ? MAC_TERMINAL_ICON : DEFAULT_ICON;

  let logoTextArt = '';
  if (loggedOut) {
    const widthOfLongLogo =
      getAsciiArtWidth(longAsciiLogoCompactText) + LOGO_METADATA_PADDING;

    if (terminalWidth >= widthOfLongLogo) {
      // Strip only the surrounding newlines so the art's own indentation
      // (the circuit ring) is preserved line for line.
      logoTextArt = longAsciiLogoCompactText.replace(/^\n|\n$/g, '');
    }
  }

  // If the terminal is too narrow to fit the icon and metadata (especially long nightly versions)
  // side-by-side, we switch to column mode to prevent wrapping.
  const isNarrow = terminalWidth < NARROW_TERMINAL_BREAKPOINT;

  // The hooded figure in the opening art blinks: glowing eyes (●) fade
  // to ○ and back while the header art is on screen. Screen-reader and
  // narrow layouts never show the art, so they never animate.
  const [eyesLit, setEyesLit] = useState(true);
  useEffect(() => {
    if (!logoTextArt) {
      return;
    }
    const timer = setInterval(() => setEyesLit((lit) => !lit), 1400);
    return () => clearInterval(timer);
  }, [logoTextArt]);
  const animatedLogoTextArt = eyesLit
    ? logoTextArt
    : logoTextArt.replaceAll('●', '○');

  const renderLogo = () => {
    if (logoTextArt) {
      // The full art already contains the </> circuit emblem, so the
      // standalone icon is not repeated next to it. The gradient gives
      // the neon look of the logo.
      return (
        <Box flexShrink={0}>
          <ThemedGradient>{animatedLogoTextArt}</ThemedGradient>
        </Box>
      );
    }
    return (
      <Box flexShrink={0}>
        <ThemedGradient>{ICON}</ThemedGradient>
      </Box>
    );
  };

  const renderMetadata = (isBelow = false) => (
    <Box marginLeft={isBelow ? 0 : 2} flexDirection="column">
      {/* Line 1: Imperio Pro vVersion [Updating] */}
      <Box>
        <Text bold color={theme.text.primary}>
          Imperio Pro
        </Text>
        <Text color={theme.text.secondary}> v{version}</Text>
        {updateInfo?.isUpdating && (
          <Box marginLeft={2}>
            <Text color={theme.text.secondary}>
              <CliSpinner /> Updating
            </Text>
          </Box>
        )}
      </Box>

      {showDetails && (
        <>
          {/* Line 2: Blank */}
          <Box height={1} />

          {/* Lines 3 & 4: User Identity info (Email /auth and Plan /upgrade) */}
          {settings.merged.ui.showUserIdentity !== false && (
            <UserIdentity config={config} />
          )}
        </>
      )}
    </Box>
  );

  const useColumnLayout = !!logoTextArt || isNarrow;

  return (
    <Box flexDirection="column">
      {showHeader && (
        <Box
          flexDirection={useColumnLayout ? 'column' : 'row'}
          marginTop={1}
          marginBottom={1}
          paddingLeft={1}
        >
          {renderLogo()}
          {useColumnLayout ? (
            <Box marginTop={1}>{renderMetadata(true)}</Box>
          ) : (
            renderMetadata(false)
          )}
        </Box>
      )}

      {bannerVisible && bannerText && (
        <Banner
          width={terminalWidth}
          bannerText={bannerText}
          isWarning={bannerData.warningText !== ''}
        />
      )}

      {!(settings.merged.ui.hideTips || config.getScreenReader()) &&
        showTips && <Tips config={config} />}
    </Box>
  );
};
