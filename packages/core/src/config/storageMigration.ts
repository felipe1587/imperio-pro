/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { debugLogger } from '../utils/debugLogger.js';

/**
 * Migration utility to move data from old hash-based directories to new slug-based directories.
 */
export class StorageMigration {
  /**
   * Migrates a directory from an old path to a new path if the old one exists and the new one doesn't.
   * @param oldPath The old directory path (hash-based).
   * @param newPath The new directory path (slug-based).
   */
  static async migrateDirectory(
    oldPath: string,
    newPath: string,
  ): Promise<void> {
    try {
      if (!fs.existsSync(oldPath)) {
        return;
      }

      if (fs.existsSync(newPath)) {
        const files = await fs.promises.readdir(newPath);
        // If it contains more than just the .project_root file, it's not a fresh directory from ProjectRegistry
        if (
          files.length > 1 ||
          (files.length === 1 && files[0] !== '.project_root')
        ) {
          return;
        }
      }

      // Ensure the parent directory of the new path exists
      const parentDir = path.dirname(newPath);
      await fs.promises.mkdir(parentDir, { recursive: true });

      // Copy (safer and handles cross-device moves)
      await fs.promises.cp(oldPath, newPath, { recursive: true });
    } catch (e) {
      debugLogger.debug(
        `Storage Migration: Failed to move ${oldPath} to ${newPath}:`,
        e,
      );
    }
  }

  /**
   * Copies legacy global configuration into the canonical Imperio Pro directory.
   * Only regular files and real directories are copied. Symlinks are skipped,
   * existing destination entries are never overwritten, and the source is kept.
   * Errors are logged per entry so a permission issue does not discard other
   * recoverable files.
   */
  static async migrateLegacyGlobalConfigDirectory(
    oldPath: string,
    newPath: string,
    entriesToMigrate?: ReadonlySet<string>,
  ): Promise<void> {
    // Global configuration can contain credentials. Keep all migrated state
    // private to the current user instead of inheriting unsafe legacy modes.
    const privateDirectoryMode = 0o700;
    const privateFileMode = 0o600;
    const copyDirectory = async (
      sourceDir: string,
      destinationDir: string,
      allowedEntries?: ReadonlySet<string>,
    ): Promise<void> => {
      let sourceStat: fs.Stats;
      try {
        sourceStat = await fs.promises.lstat(sourceDir);
      } catch (error: unknown) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        const err = error as NodeJS.ErrnoException;
        if (err.code !== 'ENOENT') {
          debugLogger.debug(
            `Legacy config migration: unable to inspect ${sourceDir}:`,
            error,
          );
        }
        return;
      }
      if (!sourceStat.isDirectory() || sourceStat.isSymbolicLink()) {
        return;
      }

      let destinationStat: fs.Stats | undefined;
      let createdDestination = false;
      try {
        destinationStat = await fs.promises.lstat(destinationDir);
      } catch (error: unknown) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        const err = error as NodeJS.ErrnoException;
        if (err.code !== 'ENOENT') {
          debugLogger.debug(
            `Legacy config migration: unable to inspect ${destinationDir}:`,
            error,
          );
          return;
        }
      }

      if (destinationStat) {
        // Never traverse an existing destination symlink or non-directory.
        if (
          !destinationStat.isDirectory() ||
          destinationStat.isSymbolicLink()
        ) {
          return;
        }
      } else {
        try {
          // Use a writable temporary mode while populating the new directory.
          await fs.promises.mkdir(destinationDir, {
            mode: privateDirectoryMode,
          });
          createdDestination = true;
        } catch (error: unknown) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
          const err = error as NodeJS.ErrnoException;
          if (err.code !== 'EEXIST') {
            debugLogger.debug(
              `Legacy config migration: unable to create ${destinationDir}:`,
              error,
            );
            return;
          }
          // Another process may have created it. Re-check without following links.
          try {
            destinationStat = await fs.promises.lstat(destinationDir);
          } catch {
            return;
          }
          if (
            !destinationStat.isDirectory() ||
            destinationStat.isSymbolicLink()
          ) {
            return;
          }
        }
      }

      let entries: string[];
      try {
        // Re-check the directory identity after destination setup to reduce
        // the window in which a replaced legacy path could be traversed.
        const currentSourceStat = await fs.promises.lstat(sourceDir);
        if (
          !currentSourceStat.isDirectory() ||
          currentSourceStat.isSymbolicLink() ||
          currentSourceStat.dev !== sourceStat.dev ||
          currentSourceStat.ino !== sourceStat.ino
        ) {
          return;
        }
        entries = await fs.promises.readdir(sourceDir);
      } catch (error: unknown) {
        debugLogger.debug(
          `Legacy config migration: unable to list ${sourceDir}:`,
          error,
        );
        if (createdDestination) {
          await fs.promises
            .chmod(destinationDir, privateDirectoryMode)
            .catch((chmodError: unknown) =>
              debugLogger.debug(
                `Legacy config migration: unable to secure permissions on ${destinationDir}:`,
                chmodError,
              ),
            );
        }
        return;
      }

      for (const entry of entries) {
        if (allowedEntries && !allowedEntries.has(entry)) {
          continue;
        }
        const sourceEntry = path.join(sourceDir, entry);
        const destinationEntry = path.join(destinationDir, entry);
        let entryStat: fs.Stats;
        try {
          entryStat = await fs.promises.lstat(sourceEntry);
        } catch (error: unknown) {
          debugLogger.debug(
            `Legacy config migration: unable to inspect ${sourceEntry}:`,
            error,
          );
          continue;
        }

        if (entryStat.isSymbolicLink()) {
          continue;
        }

        if (entryStat.isDirectory()) {
          await copyDirectory(sourceEntry, destinationEntry);
          continue;
        }

        if (!entryStat.isFile()) {
          continue;
        }

        let sourceHandle: fs.promises.FileHandle | undefined;
        let destinationHandle: fs.promises.FileHandle | undefined;
        let destinationCreated = false;
        let destinationIdentity: { dev: number; ino: number } | undefined;
        let copyComplete = false;
        try {
          // Refuse symlinks at open time where the platform supports O_NOFOLLOW.
          // Comparing the opened file identity with lstat also detects path
          // replacement between inspection and open on ordinary filesystems.
          const noFollowFlag =
            process.platform === 'win32' ? 0 : (fs.constants.O_NOFOLLOW ?? 0);
          sourceHandle = await fs.promises.open(
            sourceEntry,
            fs.constants.O_RDONLY | noFollowFlag,
          );
          const openedSourceStat = await sourceHandle.stat();
          if (
            !openedSourceStat.isFile() ||
            openedSourceStat.dev !== entryStat.dev ||
            openedSourceStat.ino !== entryStat.ino
          ) {
            throw new Error(
              `Legacy source changed during migration: ${sourceEntry}`,
            );
          }

          // Open the destination exclusively with private permissions from the
          // moment it is created; never expose source permissions during copy.
          destinationHandle = await fs.promises.open(
            destinationEntry,
            'wx',
            privateFileMode,
          );
          destinationCreated = true;
          const createdDestinationStat = await destinationHandle.stat();
          destinationIdentity = {
            dev: createdDestinationStat.dev,
            ino: createdDestinationStat.ino,
          };
          const copyBuffer = Buffer.allocUnsafe(64 * 1024);
          while (true) {
            const { bytesRead } = await sourceHandle.read(
              copyBuffer,
              0,
              copyBuffer.length,
              null,
            );
            if (bytesRead === 0) break;

            let offset = 0;
            while (offset < bytesRead) {
              const { bytesWritten } = await destinationHandle.write(
                copyBuffer,
                offset,
                bytesRead - offset,
                null,
              );
              if (bytesWritten === 0) {
                throw new Error(`Unable to finish copying ${sourceEntry}`);
              }
              offset += bytesWritten;
            }
          }
          // Preserve owner execute permission where needed, but never carry
          // group/world access into the new private configuration tree.
          await destinationHandle.chmod(
            (entryStat.mode & 0o100) | privateFileMode,
          );
          copyComplete = true;
        } catch (error: unknown) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
          const err = error as NodeJS.ErrnoException;
          if (err.code !== 'EEXIST') {
            debugLogger.debug(
              `Legacy config migration: unable to copy ${sourceEntry}:`,
              error,
            );
          }
        } finally {
          await sourceHandle
            ?.close()
            .catch((error: unknown) =>
              debugLogger.debug(
                `Legacy config migration: unable to close ${sourceEntry}:`,
                error,
              ),
            );
          await destinationHandle
            ?.close()
            .catch((error: unknown) =>
              debugLogger.debug(
                `Legacy config migration: unable to close ${destinationEntry}:`,
                error,
              ),
            );
          // Remove a partial file only if the path still identifies the file
          // created by this invocation. This avoids deleting a replacement
          // installed at the same path after the original handle was opened.
          // The lstat/unlink pair still has a narrow race on path-based APIs.
          if (destinationCreated && !copyComplete && destinationIdentity) {
            try {
              const currentDestinationStat =
                await fs.promises.lstat(destinationEntry);
              if (
                currentDestinationStat.isFile() &&
                !currentDestinationStat.isSymbolicLink() &&
                currentDestinationStat.dev === destinationIdentity.dev &&
                currentDestinationStat.ino === destinationIdentity.ino
              ) {
                await fs.promises.unlink(destinationEntry);
              }
            } catch (error: unknown) {
              // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
              const err = error as NodeJS.ErrnoException;
              if (err.code !== 'ENOENT') {
                debugLogger.debug(
                  `Legacy config migration: unable to remove incomplete ${destinationEntry}:`,
                  error,
                );
              }
            }
          }
        }
      }

      if (createdDestination) {
        await fs.promises
          .chmod(destinationDir, privateDirectoryMode)
          .catch((chmodError: unknown) =>
            debugLogger.debug(
              `Legacy config migration: unable to secure permissions on ${destinationDir}:`,
              chmodError,
            ),
          );
      }
    };

    const resolvedOldPath = path.resolve(oldPath);
    const resolvedNewPath = path.resolve(newPath);
    const isWithin = (parent: string, candidate: string): boolean => {
      const relative = path.relative(parent, candidate);
      return (
        relative === '' ||
        (!path.isAbsolute(relative) &&
          relative !== '..' &&
          !relative.startsWith(`..${path.sep}`))
      );
    };

    // Overlapping trees can cause recursive self-copy or copy the source into
    // its own destination. Global config migrations are expected to be siblings
    // (or otherwise disjoint), so reject either containment direction.
    if (
      isWithin(resolvedOldPath, resolvedNewPath) ||
      isWithin(resolvedNewPath, resolvedOldPath)
    ) {
      return;
    }

    await copyDirectory(oldPath, newPath, entriesToMigrate);
  }
}
