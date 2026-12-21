/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { spawnSync } from 'node:child_process';
import {
  cpSync,
  rmSync,
  mkdirSync,
  existsSync,
  copyFileSync,
  writeFileSync,
  readFileSync,
  chmodSync,
  lstatSync,
  readdirSync,
  renameSync,
} from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { globSync } from 'glob';
import { createHash } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const distDir = join(root, 'dist');
const bundleDir = join(root, 'bundle');
const stagingDir = join(bundleDir, 'native_modules');
const seaConfigPath = join(root, 'sea-config.json');
const manifestPath = join(bundleDir, 'manifest.json');
const entitlementsPath = join(root, 'scripts/entitlements.plist');
const seaLaunchPath = join(root, 'sea', 'sea-launch.cjs');
const blobPath = join(distDir, 'sea-prep.blob');

// Boolean env switches must not silently mean the opposite of what was
// typed: SKIP_SIGNING=banana used to sign anyway, and
// BUNDLE_NATIVE_MODULES=banana used to include native modules anyway.
function parseBooleanEnv(name, defaultValue) {
  const value = process.env[name];
  if (value === undefined) {
    return defaultValue;
  }
  if (value === 'true' || value === '1') {
    return true;
  }
  if (value === 'false' || value === '0') {
    return false;
  }
  throw new Error(
    `${name} must be true/false (or 1/0), got ${JSON.stringify(value)}`,
  );
}

let skipSigning;
let includeNativeModules;
try {
  skipSigning = parseBooleanEnv('SKIP_SIGNING', false);
  includeNativeModules = parseBooleanEnv('BUNDLE_NATIVE_MODULES', true);
} catch (e) {
  console.error(`Build binary failed: ${e.message}`);
  process.exit(1);
}

// Cleanup in the finally block may only remove artifacts this run owns:
// a pre-existing user sea-config.json (refused in preflight) must survive.
let cleanupArmed = false;
let seaConfigOwned = false;

function redact(text) {
  const password = process.env.WINDOWS_PFX_PASSWORD;
  return password ? String(text).replaceAll(password, '******') : String(text);
}

// --- Helper Functions ---

/**
 * Safely executes a command using spawnSync.
 * @param {string} command
 * @param {string[]} args
 * @param {object} options
 */
function runCommand(command, args, options = {}) {
  let finalCommand = command;
  let finalArgs = args;
  let useShell = false;

  // On Windows, npm/npx are batch files and need a shell. Quote arguments
  // for that shell so paths with spaces survive it.
  if (
    process.platform === 'win32' &&
    (command === 'npm' || command === 'npx')
  ) {
    finalCommand = `${command}.cmd`;
    useShell = true;
    finalArgs = args.map((arg) =>
      /[\s"]/.test(arg) ? `"${arg.replaceAll('"', '\\"')}"` : arg,
    );
  }

  const stdio = options.stdio || 'inherit';
  const result = spawnSync(finalCommand, finalArgs, {
    stdio,
    cwd: root,
    shell: useShell,
    encoding: stdio === 'pipe' ? 'utf8' : undefined,
  });

  if (result.error) {
    throw new Error(
      redact(`Could not run ${command}: ${result.error.message}`),
    );
  }
  if (result.status !== 0) {
    const stderr = stdio === 'pipe' ? (result.stderr || '').trim() : '';
    throw new Error(
      redact(
        `Command failed with ${
          result.signal
            ? `signal ${result.signal}`
            : `exit code ${result.status}`
        }: ${command} ${args.join(' ')}${stderr ? `\n${stderr}` : ''}`,
      ),
    );
  }

  return result;
}

/**
 * Removes existing digital signatures from a binary. Best effort, but no
 * longer silent: if removal fails, the injection/final signing steps below
 * are the fail-closed gate and their errors now propagate.
 * @param {string} filePath
 */
function removeSignature(filePath) {
  console.log(`Removing signature from ${filePath}...`);
  const platform = process.platform;
  const tool =
    platform === 'darwin'
      ? ['codesign', ['--remove-signature', filePath]]
      : platform === 'win32'
        ? ['signtool', ['remove', '/s', filePath]]
        : null;
  if (!tool) {
    return;
  }
  const result = spawnSync(tool[0], tool[1], {
    stdio: 'pipe',
    encoding: 'utf8',
  });
  if (result.error || result.status !== 0) {
    console.warn(
      `Warning: could not remove signature from ${filePath} ` +
        `(${result.error ? result.error.message : `exit code ${result.status}`}); ` +
        'continuing to injection and final signing, which must succeed.',
    );
  }
}

/**
 * Signs a binary using hardcoded tools for the platform. Throws on any
 * failure; the only ways to ship unsigned are SKIP_SIGNING=true or Linux.
 * @param {string} filePath
 */
function signFile(filePath) {
  if (skipSigning) {
    console.log(`Skipping signing for ${filePath} (SKIP_SIGNING=true)`);
    return;
  }

  const platform = process.platform;

  if (platform === 'darwin') {
    if (!existsSync(entitlementsPath)) {
      throw new Error(
        `Entitlements file missing: ${entitlementsPath}; ` +
          'signing without it would produce a hardened-runtime binary without JIT entitlements',
      );
    }
    const identity = process.env.APPLE_IDENTITY || '-';
    console.log(`Signing ${filePath} (Identity: ${identity})...`);

    const args = [
      '--sign',
      identity,
      '--force',
      '--timestamp',
      '--options',
      'runtime',
      '--entitlements',
      entitlementsPath,
      filePath,
    ];

    runCommand('codesign', args);
  } else if (platform === 'win32') {
    const pfxFile = process.env.WINDOWS_PFX_FILE;
    const pfxPassword = process.env.WINDOWS_PFX_PASSWORD;
    if (Boolean(pfxFile) !== Boolean(pfxPassword)) {
      throw new Error(
        'WINDOWS_PFX_FILE and WINDOWS_PFX_PASSWORD must be set together; ' +
          'refusing to fall back to automatic certificate selection',
      );
    }
    const args = ['sign'];

    if (pfxFile) {
      if (!existsSync(pfxFile)) {
        throw new Error(`WINDOWS_PFX_FILE does not exist: ${pfxFile}`);
      }
      args.push('/f', pfxFile, '/p', pfxPassword);
    } else {
      args.push('/a');
    }

    args.push(
      '/fd',
      'SHA256',
      '/td',
      'SHA256',
      '/tr',
      'http://timestamp.digicert.com',
      filePath,
    );

    console.log(`Signing ${filePath}...`);
    // runCommand redacts the PFX password from its error message and keeps
    // signtool's stderr, which used to be discarded with the pipe.
    runCommand('signtool', args, { stdio: 'pipe' });
  } else if (platform === 'linux') {
    console.log(`Skipping signing for ${filePath} on Linux.`);
  } else {
    throw new Error(
      `No signing implementation for platform ${platform}; ` +
        'set SKIP_SIGNING=true to build an unsigned binary explicitly',
    );
  }
}

function requireNonEmptyFile(path, label) {
  if (
    !existsSync(path) ||
    !lstatSync(path).isFile() ||
    lstatSync(path).size === 0
  ) {
    throw new Error(`${label} missing or empty: ${path}`);
  }
}

// Fail fast on configuration errors, before dist/ is deleted and before
// npm install/bundle run. A pre-existing sea-config.json that is not one of
// ours is a user file: never overwrite and delete it.
function preflight() {
  requireNonEmptyFile(seaLaunchPath, 'SEA launcher');
  const packageJson = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf8'),
  );
  if (!packageJson.version) {
    throw new Error('package.json is missing version for the SEA manifest');
  }
  if (!skipSigning && process.platform === 'darwin') {
    requireNonEmptyFile(entitlementsPath, 'Entitlements file');
  }
  if (!skipSigning && process.platform === 'win32') {
    if (
      Boolean(process.env.WINDOWS_PFX_FILE) !==
      Boolean(process.env.WINDOWS_PFX_PASSWORD)
    ) {
      throw new Error(
        'WINDOWS_PFX_FILE and WINDOWS_PFX_PASSWORD must be set together',
      );
    }
  }
  if (
    !skipSigning &&
    !['darwin', 'win32', 'linux'].includes(process.platform)
  ) {
    throw new Error(
      `No signing implementation for platform ${process.platform}; ` +
        'set SKIP_SIGNING=true to build an unsigned binary explicitly',
    );
  }
  if (existsSync(seaConfigPath)) {
    let stale = false;
    try {
      const existing = JSON.parse(readFileSync(seaConfigPath, 'utf8'));
      stale =
        existing.main === 'sea/sea-launch.cjs' &&
        existing.output === 'dist/sea-prep.blob';
    } catch {
      stale = false;
    }
    if (!stale) {
      throw new Error(
        `${seaConfigPath} already exists and was not generated by this script; refusing to overwrite it`,
      );
    }
    rmSync(seaConfigPath);
    seaConfigOwned = true;
  }
  return packageJson;
}

function buildBinary() {
  console.log('Build Binary Script Started...');
  const packageJson = preflight();
  cleanupArmed = true;
  console.log(`Include Native Modules: ${includeNativeModules}`);

  // Generated artifacts from a previous crashed run must not leak into
  // this bundle (stale manifest/staging used to survive failures).
  if (existsSync(stagingDir)) {
    rmSync(stagingDir, { recursive: true, force: true });
  }
  if (existsSync(manifestPath)) {
    rmSync(manifestPath);
  }

  // 1. Clean dist
  if (existsSync(distDir)) {
    console.log('Cleaning dist directory...');
    rmSync(distDir, { recursive: true, force: true });
  }
  mkdirSync(distDir, { recursive: true });

  // 2. Build Bundle
  console.log('Running npm clean, install, and bundle...');
  runCommand('npm', ['run', 'clean']);
  runCommand('npm', ['install']);
  runCommand('npm', ['run', 'bundle']);

  if (!existsSync(bundleDir)) {
    throw new Error(
      `Bundle directory missing after npm run bundle: ${bundleDir}`,
    );
  }

  // 2b. Copy host-platform ripgrep binary into the bundle for the SEA.
  // (npm tarballs omit these to stay under the registry upload limit.)
  // Always start from an empty destination: a stale rg-<other-platform>
  // left by a previous build used to be embedded and shipped as-is.
  const ripgrepVendorSrc = join(root, 'packages/core/vendor/ripgrep');
  const ripgrepVendorDest = join(bundleDir, 'vendor', 'ripgrep');
  const rgBinName = `rg-${process.platform}-${process.arch}${
    process.platform === 'win32' ? '.exe' : ''
  }`;
  if (existsSync(ripgrepVendorDest)) {
    rmSync(ripgrepVendorDest, { recursive: true, force: true });
  }
  const rgSrc = join(ripgrepVendorSrc, rgBinName);
  if (
    existsSync(rgSrc) &&
    lstatSync(rgSrc).isFile() &&
    lstatSync(rgSrc).size > 0
  ) {
    mkdirSync(ripgrepVendorDest, { recursive: true });
    cpSync(rgSrc, join(ripgrepVendorDest, rgBinName), { dereference: true });
    chmodSync(join(ripgrepVendorDest, rgBinName), 0o755);
    console.log(`Copied ${rgBinName} to bundle/vendor/ripgrep/`);
  } else {
    console.warn(
      `Warning: bundled ripgrep binary not found for ${process.platform}/${process.arch} at ${rgSrc}. ` +
        `The SEA will fall back to system grep at runtime.`,
    );
  }

  // 3. Stage & Sign Native Modules. When native modules are included
  // (the default), a missing package or a package without any .node file
  // is a broken binary, not a warning: opt out explicitly with
  // BUNDLE_NATIVE_MODULES=false.
  if (includeNativeModules) {
    console.log('Staging and signing native modules...');
    mkdirSync(stagingDir, { recursive: true });

    // @lydell scope: only the node-pty packages, not whatever else the
    // scope may contain in node_modules.
    const lydellSrc = join(root, 'node_modules/@lydell');
    const lydellStaging = join(stagingDir, 'node_modules/@lydell');
    const lydellPackages = existsSync(lydellSrc)
      ? readdirSync(lydellSrc).filter((name) => name.startsWith('node-pty'))
      : [];
    if (!lydellPackages.includes('node-pty')) {
      throw new Error(
        '@lydell/node-pty not found in node_modules; native terminal features would fail. ' +
          'Run npm install, or set BUNDLE_NATIVE_MODULES=false to build without native modules.',
      );
    }
    for (const name of lydellPackages) {
      mkdirSync(lydellStaging, { recursive: true });
      cpSync(join(lydellSrc, name), join(lydellStaging, name), {
        recursive: true,
      });
    }

    // @github scope: only keytar.
    const keytarSrc = join(root, 'node_modules/@github/keytar');
    const keytarStaging = join(stagingDir, 'node_modules/@github/keytar');
    if (!existsSync(keytarSrc)) {
      throw new Error(
        '@github/keytar not found in node_modules; secure keychain features would silently degrade. ' +
          'Run npm install, or set BUNDLE_NATIVE_MODULES=false to build without native modules.',
      );
    }
    mkdirSync(dirname(keytarStaging), { recursive: true });
    cpSync(keytarSrc, keytarStaging, { recursive: true });

    for (const [label, dir] of [
      ['@lydell/node-pty', lydellStaging],
      ['@github/keytar', keytarStaging],
    ]) {
      const nodeFiles = globSync('**/*.node', {
        cwd: dir,
        absolute: true,
      }).sort();
      if (nodeFiles.length === 0) {
        throw new Error(
          `${label} staged without any .node file for ${process.platform}/${process.arch}; ` +
            'set BUNDLE_NATIVE_MODULES=false to build without native modules.',
        );
      }
      for (const file of nodeFiles) {
        requireNonEmptyFile(file, `${label} native module`);
        // Signing failures propagate: unsigned native modules must not
        // ship inside a binary that reports success.
        signFile(file);
      }
    }
  } else {
    console.log(
      'Skipping native modules bundling (BUNDLE_NATIVE_MODULES=false)',
    );
  }

  // 4. Generate SEA Configuration and Manifest
  console.log('Generating SEA configuration and manifest...');

  const sha256 = (content) =>
    createHash('sha256').update(content).digest('hex');

  const assets = {};
  const manifest = {
    main: 'imperio.mjs',
    mainHash: '',
    version: packageJson.version,
    files: [],
  };
  const seenKeys = new Set();
  const seenPaths = new Set();

  // Register one embedded asset. Duplicate keys/paths used to silently
  // overwrite each other in the assets object / runtime extraction.
  function addAsset(key, fsPath, manifestRelPath) {
    if (seenKeys.has(key)) {
      throw new Error(`Duplicate SEA asset key: ${key}`);
    }
    seenKeys.add(key);
    const hash = sha256(readFileSync(fsPath));
    assets[key] = fsPath;
    if (manifestRelPath !== null) {
      const posixPath = manifestRelPath.split(sep).join('/');
      if (seenPaths.has(posixPath)) {
        throw new Error(`Duplicate SEA manifest path: ${posixPath}`);
      }
      seenPaths.add(posixPath);
      manifest.files.push({ key, path: posixPath, hash });
    }
    return hash;
  }

  // The manifest asset points at the file written below; it cannot be
  // hashed here because it does not exist yet.
  seenKeys.add('manifest.json');
  assets['manifest.json'] = manifestPath;

  // Add all javascript chunks from the bundle directory. The main entry
  // must exist and be non-empty: without it the SEA blob still generated
  // and the script reported success with an empty mainHash.
  const jsFiles = globSync('*.js', { cwd: bundleDir }).sort();
  if (!jsFiles.includes('imperio.js')) {
    throw new Error(
      `Bundled CLI entry missing: ${join(bundleDir, 'imperio.js')} ` +
        `(bundle contains: ${jsFiles.join(', ') || 'no .js files'})`,
    );
  }
  for (const jsFile of jsFiles) {
    const fsPath = join(bundleDir, jsFile);
    if (jsFile === 'imperio.js') {
      requireNonEmptyFile(fsPath, 'Bundled CLI entry');
      if (lstatSync(fsPath).isSymbolicLink()) {
        throw new Error(`Bundled CLI entry must not be a symlink: ${fsPath}`);
      }
      // Node SEA requires the main entry point to be explicitly mapped
      manifest.mainHash = addAsset('imperio.mjs', fsPath, null);
    } else {
      // Other chunks need to be mapped exactly as they are named so dynamic imports find them
      addAsset(jsFile, fsPath, jsFile);
    }
  }
  if (!/^[0-9a-f]{64}$/.test(manifest.mainHash)) {
    throw new Error('SEA manifest mainHash was not computed from imperio.js');
  }

  // Helper to recursively find files from STAGING
  function addAssetsFromDir(baseDir, runtimePrefix) {
    const fullDir = join(stagingDir, baseDir);
    if (!existsSync(fullDir)) {
      throw new Error(`Staged native module directory missing: ${fullDir}`);
    }
    const items = globSync('**/*', { cwd: fullDir, nodir: true }).sort();
    if (items.length === 0) {
      throw new Error(`Staged native module directory is empty: ${fullDir}`);
    }
    for (const item of items) {
      const relativePath = join(runtimePrefix, item);
      const fsPath = join(fullDir, item);
      if (item.endsWith('.node')) {
        requireNonEmptyFile(fsPath, 'Staged native module');
      }
      addAsset(
        `files:${relativePath.split(sep).join('/')}`,
        fsPath,
        relativePath,
      );
    }
  }

  // Add sb files
  const sbFiles = globSync('sandbox-macos-*.sb', { cwd: bundleDir }).sort();
  for (const sbFile of sbFiles) {
    addAsset(sbFile, join(bundleDir, sbFile), sbFile);
  }

  // Add policy files
  const policyDir = join(bundleDir, 'policies');
  if (existsSync(policyDir)) {
    const policyFiles = globSync('*.toml', { cwd: policyDir }).sort();
    for (const policyFile of policyFiles) {
      addAsset(
        `policies:${policyFile}`,
        join(policyDir, policyFile),
        join('policies', policyFile),
      );
    }
  }

  // Add ripgrep binary (copied in step 2b). Must be registered here so that
  // sea-launch.cjs extracts it to runtimeDir/vendor/ripgrep/ on startup; the
  // runtime resolver in packages/core/src/tools/ripGrep.ts uses __dirname-
  // relative paths to find it. Only the host-platform binary may be here.
  if (existsSync(ripgrepVendorDest)) {
    const rgFiles = globSync('*', {
      cwd: ripgrepVendorDest,
      nodir: true,
    }).sort();
    for (const rgFile of rgFiles) {
      if (rgFile !== rgBinName) {
        throw new Error(
          `Unexpected ripgrep binary for this platform in bundle: ${rgFile} (expected ${rgBinName})`,
        );
      }
      const fsPath = join(ripgrepVendorDest, rgFile);
      requireNonEmptyFile(fsPath, 'Bundled ripgrep binary');
      addAsset(`vendor:${rgFile}`, fsPath, join('vendor', 'ripgrep', rgFile));
    }
  }

  // Add assets from Staging
  if (includeNativeModules) {
    addAssetsFromDir('node_modules/@lydell', 'node_modules/@lydell');
    addAssetsFromDir(
      'node_modules/@github/keytar',
      'node_modules/@github/keytar',
    );
  }

  manifest.files.sort((a, b) => a.path.localeCompare(b.path));
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  const seaConfig = {
    main: 'sea/sea-launch.cjs',
    output: 'dist/sea-prep.blob',
    disableExperimentalSEAWarning: true,
    assets: assets,
  };

  seaConfigOwned = true;
  writeFileSync(seaConfigPath, JSON.stringify(seaConfig, null, 2));
  console.log(`Configured ${Object.keys(assets).length} embedded assets.`);

  // 5. Generate SEA Blob
  console.log('Generating SEA blob...');
  runCommand('node', ['--experimental-sea-config', 'sea-config.json']);
  requireNonEmptyFile(blobPath, 'SEA blob');

  // 6. Identify Target & Prepare Binary
  const platform = process.platform;
  const arch = process.arch;
  const targetName = `${platform}-${arch}`;
  console.log(`Targeting: ${targetName}`);

  const targetDir = join(distDir, targetName);
  mkdirSync(targetDir, { recursive: true });

  const nodeBinary = process.execPath;
  const binaryName = platform === 'win32' ? 'imperio.exe' : 'imperio';
  const targetBinaryPath = join(targetDir, binaryName);

  // Copy standard bundle assets (policies, .sb files) first, excluding
  // everything embedded in the SEA and anything that could collide with
  // the executable: a bundle file named "imperio" used to overwrite the
  // copied Node binary, which was then injected and shipped as-is.
  console.log('Copying additional resources...');
  const excludedTopLevel = new Set([
    'native_modules',
    'manifest.json',
    'policies',
    'imperio.mjs',
    'imperio.mjs.map',
    'imperio-sea.cjs',
    'sea-launch.cjs',
    binaryName,
  ]);
  cpSync(bundleDir, targetDir, {
    recursive: true,
    filter: (src) => {
      const rel = relative(bundleDir, src);
      if (!rel) {
        return true;
      }
      const top = rel.split(sep)[0];
      if (excludedTopLevel.has(top)) {
        return false;
      }
      if (!rel.includes(sep)) {
        if (rel.endsWith('.js') || rel.endsWith('.js.map')) {
          return false;
        }
        if (/^sandbox-macos-.*\.sb$/.test(rel)) {
          return false;
        }
      }
      return true;
    },
  });

  console.log(
    `Copying node binary from ${nodeBinary} to ${targetBinaryPath}...`,
  );
  copyFileSync(nodeBinary, targetBinaryPath);
  requireNonEmptyFile(targetBinaryPath, 'Copied Node binary');

  if (platform === 'darwin') {
    // lipo arch names differ from Node's: x64 is x86_64. Passing "x64"
    // always failed and the failure was swallowed, shipping a fat (or
    // wrong-arch) binary under an arch-specific directory.
    const lipoArch = { arm64: 'arm64', x64: 'x86_64' }[arch];
    if (!lipoArch) {
      throw new Error(`Unsupported macOS architecture for lipo: ${arch}`);
    }
    console.log(`Thinning universal binary for ${lipoArch}...`);
    const thinPath = `${targetBinaryPath}.thin`;
    const thin = spawnSync(
      'lipo',
      [targetBinaryPath, '-thin', lipoArch, '-output', thinPath],
      { stdio: 'pipe', encoding: 'utf8' },
    );
    if (!thin.error && thin.status === 0 && existsSync(thinPath)) {
      renameSync(thinPath, targetBinaryPath);
    } else {
      if (existsSync(thinPath)) {
        rmSync(thinPath, { force: true });
      }
      const info = spawnSync('lipo', ['-info', targetBinaryPath], {
        stdio: 'pipe',
        encoding: 'utf8',
      });
      const infoText = `${info.stdout || ''}${info.stderr || ''}`;
      if (infoText.includes('Non-fat') && infoText.includes(lipoArch)) {
        console.log(
          `Node binary is already ${lipoArch}-only; skipping lipo thinning.`,
        );
      } else {
        throw new Error(
          `lipo thinning to ${lipoArch} failed (${infoText.trim() || 'no lipo -info output'})`,
        );
      }
    }
  }

  // Remove existing signature using helper
  removeSignature(targetBinaryPath);

  // 7. Inject Blob
  console.log('Injecting SEA blob...');
  const sentinelFuse = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2';

  chmodSync(targetBinaryPath, 0o755);
  const args = [
    'postject',
    targetBinaryPath,
    'NODE_SEA_BLOB',
    blobPath,
    '--sentinel-fuse',
    sentinelFuse,
  ];

  if (platform === 'darwin') {
    args.push('--macho-segment-name', 'NODE_SEA');
  }

  runCommand('npx', ['--yes', ...args]);
  console.log('Injection successful.');

  // 8. Final Signing. A signing failure is a failed build, not a warning
  // followed by "Binary built successfully".
  console.log('Signing final executable...');
  signFile(targetBinaryPath);

  requireNonEmptyFile(targetBinaryPath, 'Final binary');
  if (platform !== 'win32') {
    chmodSync(targetBinaryPath, 0o755);
  }

  console.log(`Binary built successfully in ${targetDir}`);
}

let exitCode = 0;
try {
  buildBinary();
} catch (e) {
  console.error(`Build binary failed: ${redact(e.message)}`);
  exitCode = 1;
} finally {
  // 9. Cleanup generated artifacts on success AND failure. Previously a
  // postject/signing failure left sea-config.json, bundle/manifest.json,
  // staging and the blob behind for the next build to trip over.
  if (cleanupArmed) {
    for (const generated of [blobPath, manifestPath]) {
      if (existsSync(generated)) {
        rmSync(generated, { force: true });
      }
    }
    if (existsSync(stagingDir)) {
      rmSync(stagingDir, { recursive: true, force: true });
    }
  }
  if (seaConfigOwned && existsSync(seaConfigPath)) {
    rmSync(seaConfigPath, { force: true });
  }
}
process.exit(exitCode);
