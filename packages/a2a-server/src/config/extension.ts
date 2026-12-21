/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

// Copied exactly from packages/cli/src/config/extension.ts, last PR #1026

import {
  IMPERIO_CONTEXT_FILENAME,
  IMPERIO_EXTENSION_MANIFEST,
  IMPERIO_PRO_DIR,
  LEGACY_CONTEXT_FILENAME,
  LEGACY_EXTENSION_MANIFEST,
  type MCPServerConfig,
  type ExtensionInstallMetadata,
  type ImperioProExtension,
  homedir,
} from '@imperio-pro/imperio-pro-core';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { logger } from '../utils/logger.js';

export const EXTENSIONS_DIRECTORY_NAME = path.join(IMPERIO_PRO_DIR, 'extensions');
// Single source: imperioNaming.ts in core; do not hardcode the spellings.
export const IMPERIO_EXTENSIONS_CONFIG_FILENAME = IMPERIO_EXTENSION_MANIFEST;
export const LEGACY_EXTENSIONS_CONFIG_FILENAME = LEGACY_EXTENSION_MANIFEST;
/** @deprecated Legacy extension ecosystem write filename. */
export const EXTENSIONS_CONFIG_FILENAME = LEGACY_EXTENSIONS_CONFIG_FILENAME;
export const INSTALL_METADATA_FILENAME = '.imperio-extension-install.json';
/** Legacy install-metadata name; read-only fallback for existing installs. */
export const LEGACY_INSTALL_METADATA_FILENAME =
  '.gemini-extension-install.json';

export function resolveInstallMetadataPath(extensionDir: string): string {
  const canonicalPath = path.join(extensionDir, INSTALL_METADATA_FILENAME);
  const legacyPath = path.join(
    extensionDir,
    LEGACY_INSTALL_METADATA_FILENAME,
  );
  return fs.existsSync(canonicalPath) ? canonicalPath : legacyPath;
}

/**
 * Extension definition as written to disk in imperio-extension.json
 * files (legacy gemini-extension.json manifests are still read).
 * This should *not* be referenced outside of the logic for reading files.
 * If information is required for manipulating extensions (load, unload, update)
 * outside of the loading process that data needs to be stored on the
 * ImperioProExtension class defined in Core.
 */
interface ExtensionConfig {
  name: string;
  version: string;
  mcpServers?: Record<string, MCPServerConfig>;
  contextFileName?: string | string[];
  excludeTools?: string[];
}

export function loadExtensions(
  workspaceDir: string,
  isTrusted: boolean = false,
): ImperioProExtension[] {
  const allExtensions = [
    ...(isTrusted ? loadExtensionsFromDir(workspaceDir) : []),
    ...loadExtensionsFromDir(homedir()),
  ];

  const uniqueExtensions: ImperioProExtension[] = [];
  const seenNames = new Set<string>();
  for (const extension of allExtensions) {
    if (!seenNames.has(extension.name)) {
      logger.info(
        `Loading extension: ${extension.name} (version: ${extension.version})`,
      );
      uniqueExtensions.push(extension);
      seenNames.add(extension.name);
    }
  }

  return uniqueExtensions;
}

function loadExtensionsFromDir(dir: string): ImperioProExtension[] {
  const extensionsDir = path.join(dir, EXTENSIONS_DIRECTORY_NAME);
  if (!fs.existsSync(extensionsDir)) {
    return [];
  }

  const extensions: ImperioProExtension[] = [];
  for (const subdir of fs.readdirSync(extensionsDir)) {
    const extensionDir = path.join(extensionsDir, subdir);

    const extension = loadExtension(extensionDir);
    if (extension != null) {
      extensions.push(extension);
    }
  }
  return extensions;
}

function loadExtension(extensionDir: string): ImperioProExtension | null {
  if (!fs.statSync(extensionDir).isDirectory()) {
    logger.error(
      `Warning: unexpected file ${extensionDir} in extensions directory.`,
    );
    return null;
  }

  const canonicalConfigPath = path.join(
    extensionDir,
    IMPERIO_EXTENSIONS_CONFIG_FILENAME,
  );
  const legacyConfigPath = path.join(
    extensionDir,
    LEGACY_EXTENSIONS_CONFIG_FILENAME,
  );
  const configFilePath = fs.existsSync(canonicalConfigPath)
    ? canonicalConfigPath
    : legacyConfigPath;
  if (!fs.existsSync(configFilePath)) {
    logger.error(
      `Warning: extension directory ${extensionDir} does not contain a config file ${configFilePath}.`,
    );
    return null;
  }

  try {
    const configContent = fs.readFileSync(configFilePath, 'utf-8');
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const config = JSON.parse(configContent) as ExtensionConfig;
    if (!config.name || !config.version) {
      logger.error(
        `Invalid extension config in ${configFilePath}: missing name or version.`,
      );
      return null;
    }

    const installMetadata = loadInstallMetadata(extensionDir);

    const contextFiles = getContextFileNames(config, extensionDir);

    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    return {
      name: config.name,
      version: config.version,
      path: extensionDir,
      contextFiles,
      installMetadata,
      mcpServers: config.mcpServers,
      excludeTools: config.excludeTools,
      isActive: true, // Barring any other signals extensions should be considered Active.
    } as ImperioProExtension;
  } catch (e) {
    logger.error(
      `Warning: error parsing extension config in ${configFilePath}: ${e}`,
    );
    return null;
  }
}

function getContextFileNames(
  config: ExtensionConfig,
  extensionDir: string,
): string[] {
  if (config.contextFileName) {
    const configuredNames = Array.isArray(config.contextFileName)
      ? config.contextFileName
      : [config.contextFileName];
    return configuredNames
      .map((name) => path.join(extensionDir, name))
      .filter((contextFilePath) => fs.existsSync(contextFilePath));
  }
  // Canonical-first, single-file selection: never merge both generations.
  // Callers receive absolute paths, as before the canonicalization.
  const selected = [IMPERIO_CONTEXT_FILENAME, LEGACY_CONTEXT_FILENAME].find(
    (name) => fs.existsSync(path.join(extensionDir, name)),
  );
  return selected ? [path.join(extensionDir, selected)] : [];
}

export function loadInstallMetadata(
  extensionDir: string,
): ExtensionInstallMetadata | undefined {
  const metadataFilePath = resolveInstallMetadataPath(extensionDir);
  try {
    const configContent = fs.readFileSync(metadataFilePath, 'utf-8');
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const metadata = JSON.parse(configContent) as ExtensionInstallMetadata;
    return metadata;
  } catch (e) {
    logger.warn(
      `Failed to load or parse extension install metadata at ${metadataFilePath}: ${e}`,
    );
    return undefined;
  }
}
