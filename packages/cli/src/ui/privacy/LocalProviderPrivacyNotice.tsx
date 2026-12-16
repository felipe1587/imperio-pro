/**
 * @license
 * Copyright 2026 Império Pro contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { Box, Newline, Text } from 'ink';
import { theme } from '../semantic-colors.js';
import { useKeypress } from '../hooks/useKeypress.js';

interface LocalProviderPrivacyNoticeProps {
  onExit: () => void;
}

/**
 * The local provider sends model prompts to the operator-configured local
 * model server. This notice intentionally does not reuse Google's cloud
 * privacy/consent flows, which do not describe this provider.
 */
export const LocalProviderPrivacyNotice = ({
  onExit,
}: LocalProviderPrivacyNoticeProps) => {
  useKeypress(
    (key) => {
      if (key.name === 'escape' || key.name === 'return' || key.name === 'enter') {
        onExit();
        return true;
      }
      return false;
    },
    { isActive: true },
  );

  return (
    <Box flexDirection="column" marginBottom={1}>
      <Text bold color={theme.text.accent}>
        Império local provider notice
      </Text>
      <Newline />
      <Text color={theme.text.primary}>
        Your prompts and conversation content are sent to the local model
        server configured by you through IMPERIO_LOCAL_BASE_URL. The local
        provider does not send model requests to Google/Gemini and does not
        fall back to a cloud provider if that server is unavailable.
      </Text>
      <Newline />
      <Text color={theme.text.primary}>
        This notice describes model-provider traffic only. Other application
        features, such as optional telemetry, tool integrations, extensions,
        and remote services you configure, may communicate with their own
        services according to their settings.
      </Text>
      <Newline />
      <Text color={theme.text.secondary}>Press Enter or Esc to continue.</Text>
    </Box>
  );
};
