import esbuild from 'esbuild';
import fs from 'node:fs'; // Import the full fs module
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const manifestPath = path.resolve(
  __dirname,
  '../src/agents/browser/browser-tools-manifest.json',
);
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

// Only exclude tools explicitly mentioned in the manifest's exclude list.
// A malformed entry must fail the bundle instead of silently excluding
// nothing (or a module whose name merely ends with the excluded name).
// The manifest itself must be an object carrying the list: a truncated
// or wrong-shaped file (array, string, missing "exclude") would
// otherwise exclude nothing and ship the lighthouse/performance bundles
// this manifest exists to keep out, with exit 0.
if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
  throw new Error('browser-tools-manifest.json: manifest must be an object.');
}
if (!Array.isArray(manifest.exclude) || manifest.exclude.length === 0) {
  // An empty list excludes nothing and ships the lighthouse/
  // performance bundles this manifest exists to keep out, exit 0.
  throw new Error(
    'browser-tools-manifest.json: "exclude" must be a non-empty array.',
  );
}
if (
  typeof manifest.targetVersion !== 'string' ||
  !/^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?$/.test(manifest.targetVersion)
) {
  throw new Error(
    'browser-tools-manifest.json: "targetVersion" must be a valid version.',
  );
}
const excludedToolsFiles = manifest.exclude.map((t) => {
  if (!t || typeof t.name !== 'string' || t.name.trim() === '') {
    throw new Error(
      'browser-tools-manifest.json: every "exclude" entry needs a name.',
    );
  }
  // Names are bare tool module names: the filter below appends ".js"
  // itself, so "performance.js" (or a path) would match nothing and
  // silently exclude no tool while the bundle exits 0.
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(t.name)) {
    throw new Error(
      `browser-tools-manifest.json: invalid "exclude" name "${t.name}"; ` +
        'use the bare tool name without extension or path.',
    );
  }
  return t.name;
});

// Every excluded tool must actually be emptied during the build: if an
// upstream restructure moves the tools (importer no longer matches),
// the filter silently matches nothing and the excluded bundles ship.
// Track matches and fail after the build if any name never matched.
const matchedExcludes = new Set();

// Basic esbuild plugin to empty out excluded modules
const emptyModulePlugin = {
  name: 'empty-modules',
  setup(build) {
    if (excludedToolsFiles.length === 0) return;

    // Create a filter that matches any of the excluded tools. Escape the
    // names and require a path boundary so excluding e.g. "performance"
    // cannot also empty an unrelated "xperformance.js" module.
    const escaped = excludedToolsFiles.map((name) =>
      name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    );
    const excludeFilter = new RegExp(
      `(?:^|[/\\\\])(${escaped.join('|')})\\.js$`,
    );

    build.onResolve({ filter: excludeFilter }, (args) => {
      // Check if we are inside a tools directory to avoid accidental matches
      if (
        args.importer.includes('chrome-devtools-mcp') &&
        /[\\/]tools[\\/]/.test(args.importer)
      ) {
        const matched = args.path.match(
          /(?:^|[/\\])([A-Za-z0-9][A-Za-z0-9_-]*)\.js$/,
        );
        if (matched) {
          matchedExcludes.add(matched[1]);
        }
        return { path: args.path, namespace: 'empty' };
      }
      return null;
    });

    build.onLoad({ filter: /.*/, namespace: 'empty' }, (_args) => ({
      contents: 'export {};', // Empty module (ESM)
      loader: 'js',
    }));
  },
};

async function bundle() {
  // Only remove dist/bundled on failure once this run started replacing
  // it: a pre-validation failure (missing entry, symlinked dist) must
  // leave the previous bundle -- and whatever a symlinked dist points
  // at -- untouched.
  let mutationStarted = false;
  try {
    const entryPoint = path.resolve(
      __dirname,
      '../../../node_modules/chrome-devtools-mcp/build/src/index.js',
    );
    const srcThirdParty = path.resolve(
      __dirname,
      '../../../node_modules/chrome-devtools-mcp/build/src/third_party',
    );
    // Validate inputs before touching the previous bundle.
    if (!fs.existsSync(entryPoint) || fs.statSync(entryPoint).size === 0) {
      throw new Error(
        `chrome-devtools-mcp entry not found or empty at ${entryPoint}. ` +
          'Refusing to produce an incomplete chrome-devtools-mcp bundle.',
      );
    }
    if (!fs.existsSync(srcThirdParty)) {
      throw new Error(
        `third_party assets not found at ${srcThirdParty}. ` +
          'Refusing to produce an incomplete chrome-devtools-mcp bundle.',
      );
    }
    // The manifest pins the upstream version its exclude list was
    // written against: bundling a different installed version silently
    // (renamed tools, new bundles) must fail here, not ship.
    const installedManifestPath = path.resolve(
      __dirname,
      '../../../node_modules/chrome-devtools-mcp/package.json',
    );
    let installedVersion;
    try {
      installedVersion = JSON.parse(
        fs.readFileSync(installedManifestPath, 'utf-8'),
      ).version;
    } catch {
      installedVersion = undefined;
    }
    if (installedVersion !== manifest.targetVersion) {
      throw new Error(
        `chrome-devtools-mcp installed version ${JSON.stringify(installedVersion)} ` +
          `does not match manifest targetVersion ${manifest.targetVersion}. ` +
          'Refusing to bundle an unreviewed upstream version.',
      );
    }
    // A symlinked dist/ or dist/bundled would make the removal below
    // delete, and esbuild write, outside the repository while the core
    // package ships without the bundled server (same rule as
    // scripts/copy_bundle_assets.js).
    for (const dir of [
      path.resolve(__dirname, '../dist'),
      path.resolve(__dirname, '../dist/bundled'),
    ]) {
      if (fs.existsSync(dir)) {
        const lst = fs.lstatSync(dir);
        if (lst.isSymbolicLink() || !lst.isDirectory()) {
          throw new Error(
            `Refusing to bundle into ${dir}: it is not a real directory ` +
              '(symlink or file). Remove it and rebuild.',
          );
        }
      }
    }
    // Replace the output directory outright: stale files from a previous
    // bundle would otherwise persist in dist/bundled, be copied into the
    // shipped bundle by copy_bundle_assets.js, and never pass through
    // the API-key sanitizer below.
    const bundledDir = path.resolve(__dirname, '../dist/bundled');
    mutationStarted = true;
    fs.rmSync(bundledDir, { recursive: true, force: true });
    await esbuild.build({
      entryPoints: [entryPoint],
      bundle: true,
      outfile: path.resolve(
        __dirname,
        '../dist/bundled/chrome-devtools-mcp.mjs',
      ),
      format: 'esm',
      platform: 'node',
      plugins: [emptyModulePlugin],
      external: [
        'puppeteer-core',
        '/bundled/*',
        '../../../node_modules/puppeteer-core/*',
      ],
      banner: {
        js: 'import { createRequire as __createRequire } from "module"; const require = __createRequire(import.meta.url);',
      },
    });

    const unmatchedExcludes = excludedToolsFiles.filter(
      (name) => !matchedExcludes.has(name),
    );
    if (unmatchedExcludes.length > 0) {
      throw new Error(
        `Excluded tools were never matched during bundling: ${unmatchedExcludes.join(', ')}. ` +
          'The upstream layout may have changed; refusing to ship a bundle ' +
          'that may contain the excluded tools.',
      );
    }

    // Copy third_party assets (existence validated above, before the
    // previous bundle was touched).
    const destThirdParty = path.resolve(
      __dirname,
      '../dist/bundled/third_party',
    );

    if (fs.existsSync(srcThirdParty)) {
      // cpSync copies nested symlinks as links (rewritten to absolute
      // build-machine paths): a broken link ships dangling, a link
      // outside the checkout ships a pointer to the build machine, and
      // the sanitizer below skips links entirely, so a key behind one
      // is never scrubbed. Validate the tree and copy entry by entry,
      // materializing validated in-repository content as regular files
      // (same rule as scripts/copy_bundle_assets.js).
      const repoRoot = fs.realpathSync(path.resolve(__dirname, '../../..'));
      const excludedThirdParty = [
        'lighthouse-devtools-mcp-bundle.js',
        'devtools-formatter-worker.js',
      ];
      const copyThirdParty = (source, dest, ancestors) => {
        const real = fs.realpathSync(source);
        const rel = path.relative(repoRoot, real);
        if (
          rel === '..' ||
          rel.startsWith('..' + path.sep) ||
          path.isAbsolute(rel)
        ) {
          throw new Error(
            `third_party asset resolves outside the repository: ${source} -> ${real}. ` +
              'Refusing to ship files from outside the checkout.',
          );
        }
        if (ancestors.has(real)) {
          throw new Error(
            `third_party asset symlink cycle: ${source} -> ${real}.`,
          );
        }
        ancestors.add(real);
        fs.mkdirSync(dest, { recursive: true });
        for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
          // Skip large/unnecessary bundles that are either explicitly
          // excluded or not required for the browser agent
          // functionality. Match the exact basename: a substring match
          // would also drop unrelated files whose names merely contain
          // an excluded name.
          if (excludedThirdParty.includes(entry.name)) {
            continue;
          }
          const src = path.join(source, entry.name);
          const dst = path.join(dest, entry.name);
          let stat;
          try {
            stat = fs.statSync(src);
          } catch {
            throw new Error(
              `Broken symlink in third_party assets: ${src}. ` +
                'It would ship as a dangling symlink in the bundle.',
            );
          }
          const entryReal = fs.realpathSync(src);
          const entryRel = path.relative(repoRoot, entryReal);
          if (
            entryRel === '..' ||
            entryRel.startsWith('..' + path.sep) ||
            path.isAbsolute(entryRel)
          ) {
            throw new Error(
              `third_party symlink points outside the repository: ${src} -> ${entryReal}. ` +
                'Refusing to ship files from outside the checkout.',
            );
          }
          if (stat.isDirectory()) {
            copyThirdParty(src, dst, ancestors);
          } else if (stat.isFile()) {
            fs.copyFileSync(src, dst);
          } else {
            throw new Error(
              `Only regular files and directories can be third_party assets: ${src}.`,
            );
          }
        }
        ancestors.delete(real);
      };
      if (fs.existsSync(destThirdParty)) {
        fs.rmSync(destThirdParty, { recursive: true, force: true });
      }
      copyThirdParty(srcThirdParty, destThirdParty, new Set());
    } else {
      // The bundled MCP server loads third_party assets at runtime; a
      // warning-only skip would ship an incomplete dist with exit 0.
      throw new Error(
        `third_party assets not found at ${srcThirdParty}. ` +
          'Refusing to produce an incomplete chrome-devtools-mcp bundle.',
      );
    }
    // Existing but empty outputs (truncated copy/bundle) are as broken
    // as missing ones and must fail here, not only downstream.
    for (const output of [
      path.join(bundledDir, 'chrome-devtools-mcp.mjs'),
      path.join(destThirdParty, 'index.js'),
    ]) {
      if (!fs.existsSync(output) || fs.statSync(output).size === 0) {
        throw new Error(
          `${output} missing or empty after bundling. ` +
            'Refusing to produce an incomplete chrome-devtools-mcp bundle.',
        );
      }
    }

    // Sanitize any hardcoded sensitive API keys in every bundled/copied
    // output file, not only the two files known today: an upstream update
    // adding another file carrying the key must not ship it unsanitized.
    // Replace the plaintext Google CrUX API key with dynamic process.env
    // lookup at runtime, and fail closed if any key pattern remains.
    const keyPattern = /AIzaSy[A-Za-z0-9_-]{30,40}/;
    const sanitizeFile = (filePath) => {
      const content = fs.readFileSync(filePath, 'utf8');
      if (!keyPattern.test(content)) {
        return;
      }
      console.log(`Sanitizing hardcoded API key in: ${filePath}`);
      // Replace single-quoted, double-quoted, and backtick occurrences of
      // any matching Google API key with process.env lookup.
      const quotedPattern = /([\x27\x22\x60])AIzaSy[A-Za-z0-9_-]{30,40}\1/g;
      const sanitizedContent = content.replace(
        quotedPattern,
        '(process.env.CRUX_API_KEY || "")',
      );
      if (keyPattern.test(sanitizedContent)) {
        throw new Error(
          `Failed to fully sanitize API key in ${filePath}. The key pattern was detected but could not be safely replaced.`,
        );
      }
      fs.writeFileSync(filePath, sanitizedContent, 'utf8');
    };
    const sanitizeTree = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const entryPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          sanitizeTree(entryPath);
        } else if (entry.isFile()) {
          sanitizeFile(entryPath);
        }
      }
    };
    sanitizeTree(bundledDir);
  } catch (error) {
    console.error('Error bundling chrome-devtools-mcp:', error);
    // Never leave a partial dist/bundled behind: copy_bundle_assets.js
    // would copy it into the shipped bundle if this exit is ignored.
    // A failure before mutation started leaves the previous bundle (or
    // the target of a refused symlinked dist) exactly as it was.
    if (mutationStarted) {
      fs.rmSync(path.resolve(__dirname, '../dist/bundled'), {
        recursive: true,
        force: true,
      });
    }
    process.exit(1);
  }
}

bundle();
