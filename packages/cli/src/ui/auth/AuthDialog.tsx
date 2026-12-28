/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type React from 'react';
import { useCallback, useState } from 'react';
import { Box, Text } from 'ink';
import { theme } from '../semantic-colors.js';
import { RadioButtonSelect } from '../components/shared/RadioButtonSelect.js';
import {
  SettingScope,
  type LoadableSettingScope,
  type LoadedSettings,
} from '../../config/settings.js';
import {
  AuthType,
  clearCachedCredentialFile,
  type Config,
  debugLogger,
  getImperioProEnv,
} from '@imperio-pro/imperio-pro-core';
import { useKeypress } from '../hooks/useKeypress.js';
import { AuthState } from '../types.js';
import { validateAuthMethodWithSettings } from './useAuth.js';
import { relaunchApp } from '../../utils/processUtils.js';

interface AuthDialogProps {
  config: Config;
  settings: LoadedSettings;
  setAuthState: (state: AuthState) => void;
  authError: string | null;
  onAuthError: (error: string | null) => void;
  setAuthContext: (context: { requiresRestart?: boolean }) => void;
}

export function AuthDialog({
  config,
  settings,
  setAuthState,
  authError,
  onAuthError,
  setAuthContext,
}: AuthDialogProps): React.JSX.Element {
  const [exiting, setExiting] = useState(false);
  let items = [
    {
      label: 'Use Império local model server',
      value: AuthType.USE_IMPERIO_LOCAL,
      key: AuthType.USE_IMPERIO_LOCAL,
    },
    {
      label: 'Sign in with Google (legacy)',
      value: AuthType.LEGACY_OAUTH_PERSONAL,
      key: AuthType.LEGACY_OAUTH_PERSONAL,
    },
    ...(process.env['CLOUD_SHELL'] === 'true'
      ? [
          {
            label: 'Use Cloud Shell user credentials (legacy)',
            value: AuthType.LEGACY_COMPUTE_ADC,
            key: AuthType.LEGACY_COMPUTE_ADC,
          },
        ]
      : getImperioProEnv('IMPERIO_PRO_USE_COMPUTE_ADC') === 'true'
        ? [
            {
              label:
                'Use metadata server application default credentials (legacy)',
              value: AuthType.LEGACY_COMPUTE_ADC,
              key: AuthType.LEGACY_COMPUTE_ADC,
            },
          ]
        : []),
    {
      label: 'Use legacy Gemini API Key',
      value: AuthType.LEGACY_API_KEY,
      key: AuthType.LEGACY_API_KEY,
    },
    {
      label: 'Vertex AI (legacy)',
      value: AuthType.LEGACY_CLOUD_AI,
      key: AuthType.LEGACY_CLOUD_AI,
    },
  ];

  if (settings.merged.security.auth.enforcedType) {
    items = items.filter(
      (item) => item.value === settings.merged.security.auth.enforcedType,
    );
  }

  let defaultAuthType: AuthType | null = null;
  const defaultAuthTypeEnv = getImperioProEnv('IMPERIO_PRO_DEFAULT_AUTH_TYPE');
  if (
    defaultAuthTypeEnv &&
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    Object.values(AuthType).includes(defaultAuthTypeEnv as AuthType)
  ) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    defaultAuthType = defaultAuthTypeEnv as AuthType;
  }

  let initialAuthIndex = items.findIndex((item) => {
    if (
      process.env['IMPERIO_PROVIDER']?.trim().toLowerCase() === 'imperio-local'
    ) {
      return item.value === AuthType.USE_IMPERIO_LOCAL;
    }
    if (settings.merged.security.auth.selectedType) {
      return item.value === settings.merged.security.auth.selectedType;
    }

    if (defaultAuthType) {
      return item.value === defaultAuthType;
    }

    if (process.env['IMPERIO_API_KEY'] || process.env['GEMINI_API_KEY']) {
      return item.value === AuthType.LEGACY_API_KEY;
    }

    return item.value === AuthType.LEGACY_OAUTH_PERSONAL;
  });
  if (settings.merged.security.auth.enforcedType) {
    initialAuthIndex = 0;
  }

  const onSelect = useCallback(
    async (authType: AuthType | undefined, scope: LoadableSettingScope) => {
      if (exiting) {
        return;
      }
      if (authType) {
        const needsRestart =
          authType === AuthType.LEGACY_OAUTH_PERSONAL ||
          (authType === AuthType.LEGACY_CLOUD_AI &&
            process.env['CLOUD_SHELL'] === 'true');

        if (needsRestart) {
          setAuthContext({ requiresRestart: true });
        } else {
          setAuthContext({});
        }

        const currentAuthType = settings.merged.security?.auth?.selectedType;
        if (
          authType === AuthType.LEGACY_OAUTH_PERSONAL ||
          currentAuthType === AuthType.LEGACY_OAUTH_PERSONAL
        ) {
          try {
            await clearCachedCredentialFile();
          } catch (error) {
            debugLogger.error('Failed to clear cached credentials:', error);
            onAuthError(
              'Failed to clear cached credentials: ' +
                (error instanceof Error ? error.message : String(error)),
            );
            if (authType === AuthType.LEGACY_OAUTH_PERSONAL) {
              return;
            }
          }
        }

        settings.setValue(scope, 'security.auth.selectedType', authType);
        if (
          authType === AuthType.LEGACY_OAUTH_PERSONAL &&
          config.isBrowserLaunchSuppressed()
        ) {
          setExiting(true);
          setTimeout(() => {
            void relaunchApp({ overrideAuthType: authType }).catch((err) => {
              debugLogger.error('Failed to trigger supervisor relaunch:', err);
              process.exit(1);
            });
          }, 100);
          return;
        }

        if (authType === AuthType.LEGACY_API_KEY) {
          // Always show the API key input dialog so the user can
          // explicitly enter or confirm their key, regardless of
          // whether an IMPERIO_API_KEY (legacy alias: GEMINI_API_KEY) env var
          // or a stored key exists.
          setAuthState(AuthState.AwaitingApiKeyInput);
          return;
        }
      }
      setAuthState(AuthState.Unauthenticated);
    },
    [settings, config, setAuthState, exiting, setAuthContext, onAuthError],
  );

  const handleAuthSelect = async (authMethod: AuthType) => {
    const error = await validateAuthMethodWithSettings(
      authMethod,
      settings,
    ).catch((e) => (e instanceof Error ? e.message : String(e)));
    if (error) {
      onAuthError(error);
    } else {
      onAuthError(null);
      try {
        await onSelect(authMethod, SettingScope.User);
      } catch (e) {
        onAuthError(e instanceof Error ? e.message : String(e));
      }
    }
  };

  useKeypress(
    (key) => {
      if (key.name === 'escape') {
        // Prevent exit if there is an error message.
        // This means they user is not authenticated yet.
        if (authError) {
          return true;
        }
        if (settings.merged.security.auth.selectedType === undefined) {
          // Prevent exiting if no auth method is set
          onAuthError(
            'You must select an auth method to proceed. Press Ctrl+C twice to exit.',
          );
          return true;
        }
        // eslint-disable-next-line @typescript-eslint/no-floating-promises
        onSelect(undefined, SettingScope.User);
        return true;
      }
      return false;
    },
    { isActive: true },
  );

  if (exiting) {
    return (
      <Box
        borderStyle="round"
        borderColor={theme.ui.focus}
        flexDirection="row"
        padding={1}
        width="100%"
        alignItems="flex-start"
      >
        <Text color={theme.text.primary}>
          Logging in with Google (legacy)... Restarting Imperio Pro to continue.
        </Text>
      </Box>
    );
  }

  return (
    <Box
      borderStyle="round"
      borderColor={theme.ui.focus}
      flexDirection="row"
      padding={1}
      width="100%"
      alignItems="flex-start"
    >
      <Text color={theme.text.accent}>{'? '}</Text>
      <Box flexDirection="column" flexGrow={1}>
        <Text bold color={theme.text.primary}>
          Get started
        </Text>
        <Box marginTop={1}>
          <Text color={theme.text.primary}>
            How would you like to connect a model provider for this project?
          </Text>
        </Box>
        <Box marginTop={1}>
          <RadioButtonSelect
            items={items}
            initialIndex={initialAuthIndex}
            onSelect={handleAuthSelect}
            onHighlight={() => {
              onAuthError(null);
            }}
          />
        </Box>
        {authError && (
          <Box marginTop={1}>
            <Text color={theme.status.error}>{authError}</Text>
          </Box>
        )}
        <Box marginTop={1}>
          <Text color={theme.text.secondary}>(Use Enter to select)</Text>
        </Box>
        <Box marginTop={1}>
          <Text color={theme.text.primary}>
            Terms of Services and Privacy Notice for Imperio Pro
          </Text>
        </Box>
        <Box marginTop={1}>
          <Text color={theme.text.link}>
            {
              'https://imperio-pro.github.io/imperio-pro/docs/resources/tos-privacy/'
            }
          </Text>
        </Box>
      </Box>
    </Box>
  );
}
