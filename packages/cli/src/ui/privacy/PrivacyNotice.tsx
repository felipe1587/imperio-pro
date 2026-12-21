/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { Box } from 'ink';
import { type Config, AuthType } from '@imperio-pro/imperio-pro-core';
import { ImperioPrivacyNotice } from './ImperioPrivacyNotice.js';
import { CloudPaidPrivacyNotice } from './CloudPaidPrivacyNotice.js';
import { CloudFreePrivacyNotice } from './CloudFreePrivacyNotice.js';
import { LocalProviderPrivacyNotice } from './LocalProviderPrivacyNotice.js';

interface PrivacyNoticeProps {
  onExit: () => void;
  config: Config;
}

const PrivacyNoticeText = ({
  config,
  onExit,
}: {
  config: Config;
  onExit: () => void;
}) => {
  const authType = config.getContentGeneratorConfig()?.authType;

  switch (authType) {
    case AuthType.USE_IMPERIO_LOCAL:
      return <LocalProviderPrivacyNotice onExit={onExit} />;
    case AuthType.LEGACY_API_KEY:
      return <ImperioPrivacyNotice onExit={onExit} />;
    case AuthType.LEGACY_CLOUD_AI:
      return <CloudPaidPrivacyNotice onExit={onExit} />;
    case AuthType.LEGACY_OAUTH_PERSONAL:
    default:
      return <CloudFreePrivacyNotice config={config} onExit={onExit} />;
  }
};

export const PrivacyNotice = ({ onExit, config }: PrivacyNoticeProps) => (
  <Box borderStyle="round" padding={1} flexDirection="column">
    <PrivacyNoticeText config={config} onExit={onExit} />
  </Box>
);
