/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path, { join } from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  type SandboxManager,
  type SandboxRequest,
  type SandboxedCommand,
  GOVERNANCE_FILES,
  findSecretFiles,
  type GlobalSandboxOptions,
  type SandboxPermissions,
  type ParsedSandboxDenial,
  resolveSandboxPaths,
} from '../../services/sandboxManager.js';
import type { ShellExecutionResult } from '../../services/shellExecutionService.js';
import {
  sanitizeEnvironment,
  getSecureSanitizationConfig,
} from '../../services/environmentSanitization.js';
import { debugLogger } from '../../utils/debugLogger.js';
import {
  spawnAsync,
  getCommandName,
  initializeShellParsers,
  getCommandRoots,
  stripShellWrapper,
} from '../../utils/shell-utils.js';
import {
  isKnownSafeCommand,
  isDangerousCommand,
  isStrictlyApproved,
} from './commandSafety.js';
import { verifySandboxOverrides } from '../utils/commandUtils.js';
import { parseWindowsSandboxDenials } from './windowsSandboxDenialUtils.js';
import {
  cscCandidatePaths,
  helperNeedsCompile,
  isInheritedWritePath,
  isPathWithinDirectory,
  isSystemDirectoryPath,
  isUncOrDevicePath,
  systemDirectoryRoots,
} from './windowsSandboxPaths.js';
import {
  buildManifestContent,
  generateManifestKey,
  helperSupportsManifestAuth,
  MANIFEST_KEY_ENV,
} from './windowsSandboxManifest.js';
import { isErrnoException } from '../utils/fsUtils.js';
import {
  resolveToRealPath,
  assertValidPathString,
} from '../../utils/paths.js';
import {
  type SandboxDenialCache,
  createSandboxDenialCache,
} from '../utils/sandboxDenialUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * A SandboxManager implementation for Windows that uses Restricted Tokens,
 * Job Objects, and Low Integrity levels for process isolation.
 * Uses a native C# helper to bypass PowerShell restrictions.
 */
export class WindowsSandboxManager implements SandboxManager {
  static readonly HELPER_EXE = 'ImperioSandbox.exe';
  /** Legacy helper name from existing installs; read-only fallback. */
  static readonly LEGACY_HELPER_EXE = 'GeminiSandbox.exe';

  /**
   * Canonical helper wins; a legacy-named helper from an existing
   * install is still used when the canonical one is absent. When
   * neither exists the canonical path is returned so first-run
   * compilation produces the canonical name.
   */
  static resolveHelperPath(
    dir: string,
    exists: (candidate: string) => boolean = fs.existsSync,
  ): string {
    const canonical = path.resolve(dir, WindowsSandboxManager.HELPER_EXE);
    if (exists(canonical)) {
      return canonical;
    }
    const legacy = path.resolve(dir, WindowsSandboxManager.LEGACY_HELPER_EXE);
    return exists(legacy) ? legacy : canonical;
  }

  private helperPath: string;
  private readonly denialCache: SandboxDenialCache = createSandboxDenialCache();

  private static helperCompiled = false;
  private static helperCompilePromise: Promise<void> | null = null;
  private readonly governanceFilesInitializedFor = new Set<string>();

  constructor(private readonly options: GlobalSandboxOptions) {
    this.helperPath = WindowsSandboxManager.resolveHelperPath(__dirname);
  }

  isKnownSafeCommand(args: string[], cwd?: string): boolean {
    const effectiveCwd = cwd ?? this.options.workspace;
    return isKnownSafeCommand(args, effectiveCwd, this.options.workspace);
  }

  isDangerousCommand(args: string[], cwd?: string): boolean {
    const effectiveCwd = cwd ?? this.options.workspace;
    return isDangerousCommand(args, effectiveCwd, this.options.workspace);
  }

  parseDenials(result: ShellExecutionResult): ParsedSandboxDenial | undefined {
    return parseWindowsSandboxDenials(result, this.denialCache);
  }

  getWorkspace(): string {
    return this.options.workspace;
  }

  getOptions(): GlobalSandboxOptions {
    return this.options;
  }

  private ensureGovernanceFilesExist(workspace: string): void {
    // Keyed by workspace: a manager serving a second workspace must
    // still create that workspace's governance files, or they would
    // not exist when the helper applies deny ACLs and the sandboxed
    // process could create them itself.
    if (this.governanceFilesInitializedFor.has(workspace)) return;

    // These must exist on the host before running the sandbox to ensure they are protected.
    for (const file of GOVERNANCE_FILES) {
      const filePath = join(workspace, file.path);
      touch(filePath, file.isDirectory);
    }

    this.governanceFilesInitializedFor.add(workspace);
  }

  private async ensureHelperCompiled(): Promise<void> {
    if (WindowsSandboxManager.helperCompiled || os.platform() !== 'win32') {
      return;
    }
    // Serialize concurrent first commands: without this, parallel
    // prepareCommand calls each spawn csc writing the same helper
    // path while another caller may already be executing it.
    if (!WindowsSandboxManager.helperCompilePromise) {
      WindowsSandboxManager.helperCompilePromise =
        this.ensureHelperCompiledOnce().catch((e: unknown) => {
          // Clear the cached promise so a later command
          // retries compilation instead of caching the failure.
          WindowsSandboxManager.helperCompilePromise = null;
          throw e;
        });
    }
    return WindowsSandboxManager.helperCompilePromise;
  }

  private async ensureHelperCompiledOnce(): Promise<void> {
    const canonicalHelperPath = path.resolve(
      __dirname,
      WindowsSandboxManager.HELPER_EXE,
    );
    const canonicalSource = path.resolve(
      __dirname,
      WindowsSandboxManager.HELPER_EXE.replace(/\.exe$/, '.cs'),
    );
    const legacySource = path.resolve(
      __dirname,
      WindowsSandboxManager.LEGACY_HELPER_EXE.replace(/\.exe$/, '.cs'),
    );
    const sourcePath = fs.existsSync(canonicalSource)
      ? canonicalSource
      : legacySource;
    const sourceStat = fs.existsSync(sourcePath)
      ? fs.statSync(sourcePath)
      : undefined;
    const helperStat = fs.existsSync(this.helperPath)
      ? fs.statSync(this.helperPath)
      : undefined;

    // An existing exe is not automatically trustworthy: a zero-byte
    // exe passes an exists check and fails obscurely at spawn time,
    // and an exe older than ImperioSandbox.cs silently runs the
    // previous protocol (a pre-HMAC helper treats the manifest MAC
    // line as a path, defeating manifest authentication). Either
    // case recompiles from source and fails closed if that is not
    // possible, instead of running the stale helper. A legacy exe
    // stays in use only when it carries the current protocol marker
    // and no newer canonical source exists (read-only fallback;
    // removing it is a product decision).
    // Mtime alone cannot prove the exe speaks the current protocol:
    // a pre-HMAC helper (e.g. a legacy GeminiSandbox.exe copied in
    // with a fresh timestamp) is newer than the source yet treats
    // the manifest MAC line as a path, defeating manifest
    // authentication. Require the protocol marker in the exe bytes;
    // without it the helper is recompiled or the command fails
    // closed below, never run as-is.
    const helperSpeaksProtocol =
      !!helperStat &&
      helperStat.size > 0 &&
      helperSupportsManifestAuth(fs.readFileSync(this.helperPath));
    const needsCompile =
      !helperStat ||
      !helperSpeaksProtocol ||
      helperNeedsCompile({
        helperSize: helperStat.size,
        helperMtimeMs: helperStat.mtimeMs,
        sourceMtimeMs:
          sourcePath === canonicalSource ? sourceStat?.mtimeMs : undefined,
      });

    if (!needsCompile) {
      debugLogger.log(
        `WindowsSandboxManager: Found helper at ${this.helperPath}`,
      );
      WindowsSandboxManager.helperCompiled = true;
      return;
    }

    if (!sourceStat) {
      throw new Error(
        `WindowsSandboxManager: Sandbox helper at ${this.helperPath} is ` +
          'missing, empty or older than its source, and ImperioSandbox.cs ' +
          'was not found to recompile it. Rebuild the package on Windows ' +
          'so ImperioSandbox.exe is produced.',
      );
    }

    // Compile to the canonical name even when a stale legacy exe was
    // resolved, so the fresh helper is the one future runs pick.
    const targetPath = canonicalHelperPath;
    // Absolute candidates only (see cscCandidatePaths): a bare
    // 'csc.exe' would resolve through PATH / the current directory
    // and run a planted compiler unsandboxed.
    const cscPaths = cscCandidatePaths(process.env['SystemRoot']);
    let compiled = false;
    for (const csc of cscPaths) {
      try {
        debugLogger.log(
          `WindowsSandboxManager: Trying to compile using ${csc}...`,
        );
        await spawnAsync(csc, ['/out:' + targetPath, sourcePath]);
        // A compiler exit 0 with no/empty output is not a helper.
        if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 0) {
          compiled = true;
          break;
        }
        debugLogger.log(
          `WindowsSandboxManager: Compiler ${csc} produced no helper at ${targetPath}.`,
        );
      } catch (e) {
        debugLogger.log(
          `WindowsSandboxManager: Failed to compile using ${csc}: ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    }

    if (!compiled) {
      // Fail closed with the real cause instead of running a stale
      // or missing helper, and leave helperCompiled unset so a later
      // command retries compilation.
      throw new Error(
        `WindowsSandboxManager: Sandbox helper at ${this.helperPath} is ` +
          'missing, empty or older than ImperioSandbox.cs and could not ' +
          'be recompiled. Install the .NET Framework 4.x C# compiler ' +
          '(csc.exe) or rebuild the package on Windows so ' +
          'ImperioSandbox.exe is produced.',
      );
    }

    this.helperPath = targetPath;
    WindowsSandboxManager.helperCompiled = true;
  }

  /**
   * Prepares a command for sandboxed execution on Windows.
   */
  async prepareCommand(req: SandboxRequest): Promise<SandboxedCommand> {
    await this.ensureHelperCompiled();

    const sanitizationConfig = getSecureSanitizationConfig(
      req.policy?.sanitizationConfig,
    );

    const sanitizedEnv = sanitizeEnvironment(req.env, sanitizationConfig);

    const isReadonlyMode = this.options.modeConfig?.readonly ?? true;
    const allowOverrides = this.options.modeConfig?.allowOverrides ?? true;

    // Reject override attempts in plan mode
    verifySandboxOverrides(allowOverrides, req.policy);

    const command = req.command;
    const args = req.args;

    // Native commands __read and __write are passed directly to ImperioSandbox.exe

    const isYolo = this.options.modeConfig?.yolo ?? false;

    // Fetch persistent approvals for this command
    const commandName = await getCommandName(command, args);
    const persistentPermissions = allowOverrides
      ? this.options.policyManager?.getCommandPermissions(commandName)
      : undefined;

    // Merge all permissions
    const mergedAdditional: SandboxPermissions = {
      fileSystem: {
        read: [
          ...(persistentPermissions?.fileSystem?.read ?? []),
          ...(req.policy?.additionalPermissions?.fileSystem?.read ?? []),
        ],
        write: [
          ...(persistentPermissions?.fileSystem?.write ?? []),
          ...(req.policy?.additionalPermissions?.fileSystem?.write ?? []),
        ],
      },
      network:
        isYolo ||
        persistentPermissions?.network ||
        req.policy?.additionalPermissions?.network ||
        false,
    };

    if (req.command === '__read' && req.args[0]) {
      mergedAdditional.fileSystem!.read!.push(req.args[0]);
    } else if (req.command === '__write' && req.args[0]) {
      mergedAdditional.fileSystem!.write!.push(req.args[0]);
    }

    const defaultNetwork =
      this.options.modeConfig?.network ?? req.policy?.networkAccess ?? false;
    const networkAccess = defaultNetwork || mergedAdditional.network;

    await initializeShellParsers();
    const fullCmd = [command, ...args].join(' ');
    const stripped = stripShellWrapper(fullCmd);
    const roots = getCommandRoots(stripped).filter(
      (r) => r !== 'shopt' && r !== 'set',
    );
    const isGitCommand = roots.includes('git');

    const resolvedPaths = await resolveSandboxPaths(
      this.options,
      req,
      mergedAdditional,
    );

    this.ensureGovernanceFilesExist(resolvedPaths.workspace.resolved);

    // 1. Collect all forbidden paths.
    // We start with explicitly forbidden paths from the options and request.
    const forbiddenManifest = new Set(
      resolvedPaths.forbidden.map((p) => resolveToRealPath(p)),
    );

    // On Windows, we explicitly deny access to secret files for Low Integrity processes.
    // We scan common search directories (workspace, allowed paths) for secrets.
    const searchDirs = new Set([
      resolvedPaths.workspace.resolved,
      ...resolvedPaths.policyAllowed,
      ...resolvedPaths.globalIncludes,
    ]);

    const secretFilesPromises = Array.from(searchDirs).map(async (dir) => {
      try {
        // We use maxDepth 3 to catch common nested secrets while keeping performance high.
        const secretFiles = await findSecretFiles(dir, 3);
        for (const secretFile of secretFiles) {
          forbiddenManifest.add(resolveToRealPath(secretFile));
        }
      } catch (e) {
        debugLogger.log(
          `WindowsSandboxManager: Failed to find secret files in ${dir}`,
          e,
        );
      }
    });

    await Promise.all(secretFilesPromises);

    // 2. Track paths that will be granted write access.
    // 'allowedManifest' contains resolved paths for the C# helper to apply ACLs.
    // 'inheritanceRoots' contains both original and resolved paths for Node.js sub-path validation.
    const allowedManifest = new Set<string>();
    const inheritanceRoots = new Set<string>();

    const addWritableRoot = (p: string) => {
      const resolved = resolveToRealPath(p);

      // Never grant access to system directories or explicitly
      // forbidden paths. Descendants of a forbidden tree are refused
      // too: an explicit allow ACE on the descendant would override
      // the inherited deny ACE from the forbidden ancestor. An
      // allowed ancestor of a forbidden path (workspace containing
      // a secret) is not inside the forbidden tree and stays
      // allowed; the explicit deny on the secret still wins.
      if (this.isSystemDirectory(resolved)) return;
      for (const forbidden of forbiddenManifest) {
        if (isPathWithinDirectory(resolved, forbidden)) return;
      }

      // Explicitly reject UNC and device paths to prevent credential
      // theft/SSRF. The extended-length spelling \\?\UNC\server\share
      // is the same network share and must not bypass this, while the
      // extended-length local form \\?\C:\... stays allowed.
      if (isUncOrDevicePath(resolved)) {
        debugLogger.log(
          'WindowsSandboxManager: Rejecting UNC/device path for allowed manifest:',
          resolved,
        );
        return;
      }
      // Only roots that actually receive a grant count for inheritance:
      // a refused system/forbidden/UNC root must not make a nonexistent
      // write path under it look inherited and skip the rejection below.
      // Track both versions to be robust against symlinks.
      inheritanceRoots.add(p);
      inheritanceRoots.add(resolved);
      allowedManifest.add(resolved);
    };

    // 3. Populate writable roots from various sources.

    // A. Workspace access
    const isApproved = allowOverrides
      ? await isStrictlyApproved(
          command,
          args,
          this.options.modeConfig?.approvedTools,
          req.cwd,
          this.options.workspace,
        )
      : false;

    const workspaceWrite = !isReadonlyMode || isApproved || isYolo;

    if (workspaceWrite) {
      addWritableRoot(resolvedPaths.workspace.resolved);

      // If the workspace is writable and we're running a git command,
      // automatically allow write access to the .git directory --
      // only when it really lives inside the workspace. A .git
      // junction/symlink pointing outside (planted by a previous
      // sandboxed run, which had workspace write) must not turn the
      // automatic grant into Low Integrity Modify on an arbitrary
      // outside directory; an explicit policy grant can still allow
      // an external git dir through the policy paths below.
      if (isGitCommand) {
        const gitDir = path.join(resolvedPaths.workspace.resolved, '.git');
        if (
          isPathWithinDirectory(
            resolveToRealPath(gitDir),
            resolvedPaths.workspace.resolved,
          )
        ) {
          addWritableRoot(gitDir);
        }
      }
    }

    // B. Globally included directories
    for (const includeDir of resolvedPaths.globalIncludes) {
      addWritableRoot(includeDir);
    }

    // C. Explicitly allowed paths from the request policy
    for (const allowedPath of resolvedPaths.policyAllowed) {
      try {
        await fs.promises.access(allowedPath, fs.constants.F_OK);
      } catch {
        throw new Error(
          `Sandbox request rejected: Allowed path does not exist: ${allowedPath}. ` +
            'On Windows, granular sandbox access can only be granted to existing paths to avoid broad parent directory permissions.',
        );
      }
      addWritableRoot(allowedPath);
    }

    // D. Additional write paths (e.g. from internal __write command)
    for (const writePath of resolvedPaths.policyWrite) {
      try {
        await fs.promises.access(writePath, fs.constants.F_OK);
        addWritableRoot(writePath);
        continue;
      } catch {
        // If the file doesn't exist, it's only allowed if it resides
        // within a granted root. Compare the resolved path (existing
        // ancestors realpathed), not the spelling: a junction inside
        // the workspace pointing into a forbidden tree, or a ".. "
        // traversal spelling, is lexically inside the root but
        // really outside it, and the helper would create the file
        // there before its final-path check could refuse.
        const isInherited = isInheritedWritePath(
          resolveToRealPath(writePath),
          Array.from(inheritanceRoots),
          Array.from(forbiddenManifest),
        );

        if (!isInherited) {
          throw new Error(
            `Sandbox request rejected: Additional write path does not exist and its parent directory is not allowed: ${writePath}. ` +
              'On Windows, granular sandbox access can only be granted to existing paths to avoid broad parent directory permissions.',
          );
        }
      }
    }

    // Support git worktrees/submodules; read-only to prevent malicious hook/config modification (RCE).
    // Read access is inherited; skip addWritableRoot to ensure write protection.
    if (resolvedPaths.gitWorktree) {
      // No-op for read access on Windows.
    }

    // 5. Generate Manifests. Each manifest is authenticated with a
    // fresh per-run key (see windowsSandboxManifest.ts): the temp
    // directory is writable by other processes of the same user, and
    // an unauthenticated manifest could be tampered with between
    // this write and the helper reading it, silently dropping
    // forbidden paths or adding allowed ones. The key reaches the
    // helper through its environment; the helper removes it before
    // spawning the sandboxed command and deletes each manifest
    // after reading it.
    const tempDir = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'imperio-pro-sandbox-'),
    );
    const manifestKey = generateManifestKey();

    const forbiddenManifestPath = path.join(tempDir, 'forbidden.txt');
    await fs.promises.writeFile(
      forbiddenManifestPath,
      buildManifestContent(
        Array.from(forbiddenManifest),
        manifestKey,
        'forbidden',
      ),
      { mode: 0o600 },
    );

    const allowedManifestPath = path.join(tempDir, 'allowed.txt');
    await fs.promises.writeFile(
      allowedManifestPath,
      buildManifestContent(Array.from(allowedManifest), manifestKey, 'allowed'),
      { mode: 0o600 },
    );

    // 6. Construct the helper command
    const program = this.helperPath;

    const finalArgs = [
      networkAccess ? '1' : '0',
      req.cwd,
      '--forbidden-manifest',
      forbiddenManifestPath,
      '--allowed-manifest',
      allowedManifestPath,
      command,
      ...args,
    ];

    // Helper-only: added after sanitization on purpose, and removed
    // by the helper from its environment before the sandboxed
    // command is spawned, so the command never sees the key.
    const finalEnv = { ...sanitizedEnv, [MANIFEST_KEY_ENV]: manifestKey };

    return {
      program,
      args: finalArgs,
      env: finalEnv,
      cwd: req.cwd,
      cleanup: () => {
        try {
          fs.rmSync(tempDir, { recursive: true, force: true });
        } catch {
          // Ignore errors
        }
      },
    };
  }

  private isSystemDirectory(resolvedPath: string): boolean {
    // Boundary-aware comparison: a plain startsWith also refused
    // sibling directories like "C:\WindowsEvil".
    // Canonical roots are always present; env vars only add roots,
    // so a tampered SystemRoot cannot unprotect C:\\Windows.
    return isSystemDirectoryPath(
      resolvedPath,
      systemDirectoryRoots(process.env),
    );
  }
}

/**
 * Ensures a file or directory exists.
 */
function touch(filePath: string, isDirectory: boolean): void {
  assertValidPathString(filePath);
  try {
    // If it exists (even as a broken symlink), do nothing
    fs.lstatSync(filePath);
    return;
  } catch (e: unknown) {
    if (isErrnoException(e) && e.code !== 'ENOENT') {
      throw e;
    }
  }

  if (isDirectory) {
    fs.mkdirSync(filePath, { recursive: true });
  } else {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.closeSync(fs.openSync(filePath, 'a'));
  }
}
