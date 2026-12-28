#!/usr/bin/env node

/**
 * Read-only migration audit for Imperio Pro package and repository metadata.
 * Uses only Node.js built-ins; it never installs dependencies or runs builds.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const jsonOutput = process.argv.includes('--json');
const findings = [];

function add(level, area, message, detail = '') {
  findings.push({ level, area, message, ...(detail ? { detail } : {}) });
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
  } catch (error) {
    add('FAIL', 'manifest', `Cannot read valid JSON: ${file}`, error.message);
    return null;
  }
}

function walk(dir, results = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    if (
      entry.name === '.git' ||
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === 'build'
    )
      continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, results);
    else results.push(full);
  }
  return results;
}

const rootManifest = readJson('package.json');
const packageFiles = fs
  .readdirSync(path.join(root, 'packages'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => path.join(root, 'packages', entry.name, 'package.json'))
  .filter((file) => fs.existsSync(file))
  .sort();
const manifests = [
  ...(rootManifest ? [{ file: 'package.json', data: rootManifest }] : []),
  ...packageFiles.map((file) => ({
    file: path.relative(root, file),
    data: readJson(path.relative(root, file)),
  })),
].filter((item) => item.data);

if (rootManifest) {
  const repoUrl = rootManifest.repository?.url ?? '';
  if (rootManifest.name === '@imperio-pro/imperio-pro')
    add('PASS', 'root', 'Root package name matches @imperio-pro/imperio-pro.');
  else
    add(
      'FAIL',
      'root',
      'Root package name is not @imperio-pro/imperio-pro.',
      rootManifest.name ?? '(missing)',
    );
  if (repoUrl.includes('github.com/imperio-pro/imperio-pro'))
    add('PASS', 'root', 'Repository URL points to imperio-pro/imperio-pro.');
  else
    add(
      'FAIL',
      'root',
      'Repository URL does not point to imperio-pro/imperio-pro.',
      repoUrl || '(missing)',
    );
  if (rootManifest.private === true)
    add('PASS', 'root', 'Root workspace manifest is private.');
  else add('WARN', 'root', 'Root workspace manifest is not marked private.');
  if (rootManifest.bin?.imperio)
    add(
      'PASS',
      'install',
      `CLI executable is declared as "imperio" → ${rootManifest.bin.imperio}.`,
    );
  else
    add(
      'FAIL',
      'install',
      'Root CLI executable "imperio" is missing from bin.',
    );
  if (
    Array.isArray(rootManifest.workspaces) &&
    rootManifest.workspaces.includes('packages/*')
  ) {
    add('PASS', 'packages', 'Root declares packages/* as an npm workspace.');
  } else
    add(
      'FAIL',
      'packages',
      'Root does not declare packages/* as an npm workspace.',
    );
  if (rootManifest.engines?.node)
    add(
      'INFO',
      'install',
      `Node.js requirement declared: ${rootManifest.engines.node}.`,
    );
  else add('WARN', 'install', 'No Node.js engine requirement is declared.');
  const readme = fs.existsSync(path.join(root, 'README.md'))
    ? fs.readFileSync(path.join(root, 'README.md'), 'utf8')
    : '';
  if (readme.includes(rootManifest.name))
    add(
      'PASS',
      'install',
      'README install examples mention the current package name.',
    );
  else
    add('WARN', 'install', 'README does not mention the current package name.');
  if (
    /npx\s+@imperio-pro\/imperio-pro/.test(readme) &&
    /npm install -g @imperio-pro\/imperio-pro/.test(readme)
  ) {
    add(
      'PASS',
      'install',
      'README documents npx and global npm installation with the current package name.',
    );
  } else
    add(
      'WARN',
      'install',
      'README installation commands do not both match the current package name.',
    );
}

const names = new Map();
for (const { file, data } of manifests) {
  if (!data.name) {
    add('FAIL', 'packages', `Manifest has no package name: ${file}`);
    continue;
  }
  const existing = names.get(data.name) ?? [];
  existing.push(file);
  names.set(data.name, existing);
  if (
    file === 'packages/vscode-ide-companion/package.json' &&
    data.engines?.vscode
  ) {
    add(
      'INFO',
      'packages',
      `VS Code extension uses its Marketplace package identifier: ${data.name}.`,
    );
  } else if (
    file !== 'package.json' &&
    !data.private &&
    !data.name.startsWith('@imperio-pro/')
  ) {
    add(
      'WARN',
      'packages',
      `Published workspace name is outside @imperio-pro scope: ${file}`,
      data.name,
    );
  }
  if (
    data.repository?.url &&
    !data.repository.url.includes('imperio-pro/imperio-pro')
  ) {
    add(
      'WARN',
      'packages',
      `Package repository URL differs from Imperio Pro repository: ${file}`,
      data.repository.url,
    );
  }
}
for (const [name, files] of names) {
  if (files.length > 1) {
    if (
      name === rootManifest?.name &&
      files.length === 2 &&
      files.includes('package.json')
    ) {
      add(
        'INFO',
        'packages',
        `Root manifest mirrors the CLI workspace package name "${name}".`,
        files.join(', '),
      );
    } else
      add(
        'FAIL',
        'packages',
        `Duplicate package name "${name}" appears in workspace manifests.`,
        files.join(', '),
      );
  }
}
const workspaceNames = new Set(
  manifests
    .filter((item) => item.file !== 'package.json')
    .map((item) => item.data.name),
);
for (const { file, data } of manifests) {
  for (const section of [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
  ]) {
    for (const [dependency, version] of Object.entries(data[section] ?? {})) {
      if (
        String(version).startsWith('workspace:') &&
        !workspaceNames.has(dependency)
      ) {
        add(
          'FAIL',
          'packages',
          `Workspace dependency is not declared by any workspace: ${file}`,
          `${dependency} (${section})`,
        );
      }
    }
  }
}
add(
  'INFO',
  'packages',
  `Inspected ${manifests.length} package manifests (${packageFiles.length} package workspaces).`,
);
const runtimePackageSummary = manifests
  .filter(({ file }) => file !== 'package.json')
  .map(
    ({ data }) =>
      `${data.name}: ${Object.keys(data.dependencies ?? {}).length} runtime dependencies${data.optionalDependencies ? `, ${Object.keys(data.optionalDependencies).length} optional` : ''}`,
  )
  .join('; ');
add(
  'INFO',
  'dependencies',
  'Direct workspace runtime dependency counts.',
  runtimePackageSummary,
);

const lock = readJson('package-lock.json');
if (lock) {
  if (lock.name && rootManifest?.name && lock.name !== rootManifest.name) {
    add(
      'FAIL',
      'lockfile',
      'package-lock.json root name differs from package.json.',
      `${lock.name} != ${rootManifest.name}`,
    );
  } else
    add(
      'PASS',
      'lockfile',
      'package-lock.json root name agrees with package.json.',
    );
  const lockRootName = lock.packages?.['']?.name;
  if (
    lockRootName &&
    rootManifest?.name &&
    lockRootName !== rootManifest.name
  ) {
    add(
      'FAIL',
      'lockfile',
      'package-lock root package entry differs from package.json.',
      `${lockRootName} != ${rootManifest.name}`,
    );
  }
  for (const { file, data } of manifests.filter(
    (item) => item.file !== 'package.json',
  )) {
    const lockEntry =
      lock.packages?.[`packages/${path.dirname(file).split(path.sep).at(-1)}`];
    if (lockEntry?.name && lockEntry.name !== data.name) {
      add(
        'FAIL',
        'lockfile',
        `Lockfile workspace name differs for ${file}.`,
        `${lockEntry.name} != ${data.name}`,
      );
    }
  }
  const resolvedHosts = {};
  for (const entry of Object.values(lock.packages ?? {})) {
    if (!entry.resolved) continue;
    let host = 'non-URL';
    try {
      host = new URL(entry.resolved).host;
    } catch {
      /* workspace and local file links */
    }
    resolvedHosts[host] = (resolvedHosts[host] ?? 0) + 1;
  }
  const workspaceLinks = Object.values(lock.packages ?? {}).filter(
    (entry) => entry.link === true,
  ).length;
  add(
    'INFO',
    'dependencies',
    'Lockfile package source inventory.',
    `${JSON.stringify(resolvedHosts)}; ${workspaceLinks} local workspace links.`,
  );
} else
  add(
    'WARN',
    'lockfile',
    'package-lock.json is absent; lockfile alignment was not checked.',
  );

let allFiles;
try {
  allFiles = execFileSync(
    'git',
    ['ls-files', '-co', '--exclude-standard', '-z'],
    { cwd: root },
  )
    .toString('utf8')
    .split('\0')
    .filter(Boolean)
    .map((file) => path.join(root, file))
    .filter((file) => fs.existsSync(file));
} catch {
  allFiles = walk(root);
}
const textFiles = allFiles
  .filter(
    (file) =>
      /\.(?:json|ya?ml|toml|md|mjs|cjs|js|ts|tsx|sh|txt|npmrc)$/.test(file) ||
      path.basename(file) === '.npmrc',
  )
  .filter(
    (file) => !path.relative(root, file).startsWith(`memory-tests${path.sep}`),
  )
  .filter(
    (file) =>
      path.relative(root, file).replaceAll(path.sep, '/') !==
      'docs/migration/IMPERIO_PRO_MIGRATION_AUDIT_2026-10-27.md',
  );
const stalePatterns = [
  { label: 'old package ID @google/gemini-cli', regex: /@google\/gemini-cli/g },
  {
    label: 'old repository google-gemini/gemini-cli',
    regex: /google-gemini\/gemini-cli/g,
  },
  {
    label: 'unpublished-looking action google-github-actions/run-imperio-pro',
    regex: /google-github-actions\/run-imperio-pro/g,
  },
  {
    label:
      'npx command that installs the repository source instead of the published CLI',
    regex: /npx\s+https:\/\/github\.com\/imperio-pro\/imperio-pro/g,
  },
];
for (const { label, regex } of stalePatterns) {
  const hits = [];
  for (const file of textFiles) {
    if (
      [
        'scripts/audit-imperio-migration.mjs',
        'scripts/deep-migration-scan.mjs',
        'scripts/generate-migration-audit-report.mjs',
      ].includes(path.relative(root, file).replaceAll(path.sep, '/'))
    )
      continue;
    let content;
    try {
      content = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    regex.lastIndex = 0;
    if (regex.test(content)) {
      regex.lastIndex = 0;
      hits.push(
        `${path.relative(root, file)} (${content.match(regex)?.length ?? 1})`,
      );
      regex.lastIndex = 0;
    }
  }
  if (hits.length)
    add('WARN', 'references', `Found ${label}.`, hits.join('; '));
  else add('PASS', 'references', `No references to ${label}.`);
}

const testLikeFiles = textFiles.filter((file) => {
  const relative = path.relative(root, file).replaceAll(path.sep, '/');
  return /(?:\.test\.[^.]+|\.spec\.[^.]+|\.eval\.[^.]+|\.snap|\.responses|(?:^|\/)test_[^/]+\.py$|(?:^|\/)[^/]+_test\.py$)$/.test(
    relative,
  );
});
let testFilesWithProviderReferences = 0;
let testProviderReferenceLines = 0;
for (const file of testLikeFiles) {
  let content;
  try {
    content = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const lines = content
    .split(/\r?\n/)
    .filter((line) => /gemini|google/i.test(line)).length;
  if (lines) testFilesWithProviderReferences += 1;
  testProviderReferenceLines += lines;
}
add(
  'INFO',
  'tests',
  `Scanned ${testLikeFiles.length} test, evaluation, snapshot, and response-fixture files for Google/Gemini references.`,
  `${testFilesWithProviderReferences} files contain ${testProviderReferenceLines} matching lines; these include provider APIs and compatibility fixtures, so this is an inventory rather than a migration failure.`,
);

const oldSdkNames =
  /\b(?:GeminiCliAgentOptions|GeminiCliAgent|GeminiCliSession)\b/g;
const approvedSdkAliases = new Set([
  'packages/sdk/src/agent.ts',
  'packages/sdk/src/session.ts',
  'packages/sdk/src/types.ts',
]);
const oldSdkReferences = [];
for (const file of textFiles) {
  const relative = path.relative(root, file).replaceAll(path.sep, '/');
  if (
    [
      'scripts/audit-imperio-migration.mjs',
      'scripts/deep-migration-scan.mjs',
      'scripts/generate-migration-audit-report.mjs',
    ].includes(relative) ||
    relative === 'docs/migration/IMPERIO_PRO_MIGRATION_AUDIT_2026-10-27.md' ||
    approvedSdkAliases.has(relative)
  )
    continue;
  let content;
  try {
    content = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const matches = content.match(oldSdkNames);
  if (matches) oldSdkReferences.push(`${relative} (${matches.length})`);
}
if (oldSdkReferences.length)
  add(
    'WARN',
    'sdk',
    'Legacy SDK type names remain outside the deprecated compatibility aliases.',
    oldSdkReferences.join('; '),
  );
else
  add(
    'PASS',
    'sdk',
    'SDK tests, examples, and docs use Imperio Pro type names; old names are limited to deprecated aliases.',
  );

const oldBrandFiles = [];
for (const file of textFiles) {
  if (
    [
      'scripts/audit-imperio-migration.mjs',
      'scripts/deep-migration-scan.mjs',
      'scripts/generate-migration-audit-report.mjs',
    ].includes(path.relative(root, file).replaceAll(path.sep, '/'))
  )
    continue;
  let content;
  try {
    content = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (/\bEmpire Pro\b/gi.test(content))
    oldBrandFiles.push(path.relative(root, file));
}
if (oldBrandFiles.length)
  add(
    'WARN',
    'branding',
    `Found ${oldBrandFiles.length} files still using the old "Empire Pro" product name.`,
    oldBrandFiles.join(', '),
  );
else
  add(
    'PASS',
    'branding',
    'No old "Empire Pro" product branding remains in source/docs/config files.',
  );

const workflows = allFiles.filter(
  (file) =>
    file.startsWith(path.join(root, '.github', 'workflows')) &&
    /\.ya?ml$/.test(file),
);
const fakeActionRefs = [];
const localActionRefs = [];
for (const file of workflows) {
  const content = fs.readFileSync(file, 'utf8');
  const actionUses =
    content.match(/uses:\s*['"]?google-github-actions\/run-imperio-pro/g) ?? [];
  if (actionUses.length) {
    fakeActionRefs.push(path.relative(root, file));
  }
  if (/uses:\s*['"]?\.\/\.github\/actions\/run-imperio-pro['"]?/.test(content))
    localActionRefs.push(path.relative(root, file));
}
if (fakeActionRefs.length)
  add(
    'FAIL',
    'automation',
    'Workflows still reference google-github-actions/run-imperio-pro.',
    fakeActionRefs.join(', '),
  );
else
  add(
    'PASS',
    'automation',
    `No invalid google-github-actions/run-imperio-pro workflow references; ${localActionRefs.length} workflows call the repository's local action.`,
  );

const localActionYml = path.join(
  root,
  '.github/actions/run-imperio-pro/action.yml',
);
const localActionScript = path.join(
  root,
  '.github/actions/run-imperio-pro/run.sh',
);
if (fs.existsSync(localActionYml) && fs.existsSync(localActionScript)) {
  const action = fs.readFileSync(localActionYml, 'utf8');
  const runner = fs.readFileSync(localActionScript, 'utf8');
  const downloadsReleaseBundle =
    /imperio-pro\/imperio-pro\/releases\/latest\/download\/imperio-pro-bundle\.zip/.test(
      runner,
    );
  const avoidsNpmInstall = !/\bnpm\s+(?:install|ci|exec)\b/.test(
    `${action}\n${runner}`,
  );
  if (downloadsReleaseBundle && avoidsNpmInstall)
    add(
      'PASS',
      'automation',
      'Local action runs the published Imperio Pro bundle without npm installation.',
    );
  else
    add(
      'FAIL',
      'automation',
      'Local action is missing the release bundle download or contains npm installation commands.',
    );
  try {
    execFileSync('bash', ['-n', localActionScript], {
      cwd: root,
      stdio: 'ignore',
    });
    add(
      'PASS',
      'automation',
      'Local action runner passes bash syntax validation.',
    );
  } catch {
    add('FAIL', 'automation', 'Local action runner has invalid bash syntax.');
  }
} else
  add(
    'FAIL',
    'automation',
    'Local Imperio Pro GitHub Action files are missing.',
  );

const downloadBinariesPath = path.join(
  root,
  '.github/actions/download-mac-binaries/action.yml',
);
if (fs.existsSync(downloadBinariesPath)) {
  const downloadAction = fs.readFileSync(downloadBinariesPath, 'utf8');
  if (
    /imperio-darwin-arm64-unsigned/.test(downloadAction) &&
    /imperio-darwin-x64-unsigned/.test(downloadAction) &&
    !/gemini-darwin-/.test(downloadAction)
  ) {
    add(
      'PASS',
      'binaries',
      'macOS release downloader requests the artifact names produced by Imperio Pro builds.',
    );
  } else
    add(
      'FAIL',
      'binaries',
      'macOS release downloader still uses artifact names that do not match Imperio Pro builds.',
    );
}
const batchTriagePath = path.join(root, 'scripts/batch_triage.sh');
if (fs.existsSync(batchTriagePath)) {
  const batchTriage = fs.readFileSync(batchTriagePath, 'utf8');
  if (/imperio-pro-automated-issue-triage\.yml/.test(batchTriage))
    add(
      'PASS',
      'automation',
      'Batch triage script points to the renamed Imperio Pro workflow.',
    );
  else
    add(
      'FAIL',
      'automation',
      'Batch triage script points to a missing workflow filename.',
    );
}
const sidebarPath = path.join(root, 'docs/sidebar.json');
if (fs.existsSync(sidebarPath)) {
  const sidebar = JSON.parse(fs.readFileSync(sidebarPath, 'utf8'));
  const slugs = [];
  const collectSlugs = (items) => {
    for (const item of items ?? []) {
      if (item.slug) slugs.push(item.slug);
      collectSlugs(item.items);
    }
  };
  collectSlugs(sidebar);
  const missingPages = slugs.filter(
    (slug) =>
      ![
        `${slug}.md`,
        `${slug}.mdx`,
        `${slug}/index.md`,
        `${slug}/index.mdx`,
      ].some((candidate) => fs.existsSync(path.join(root, candidate))),
  );
  if (missingPages.length)
    add(
      'FAIL',
      'documentation',
      'Sidebar entries point to missing documentation pages.',
      missingPages.join(', '),
    );
  else
    add(
      'PASS',
      'documentation',
      `All ${slugs.length} sidebar entries resolve to documentation files.`,
    );
}

const npmAuthPath = path.join(
  root,
  '.github/actions/npm-auth-token/action.yml',
);
if (fs.existsSync(npmAuthPath)) {
  const npmAuth = fs.readFileSync(npmAuthPath, 'utf8');
  const cliToken = npmAuth.indexOf(
    'PACKAGE_NAME" == "@imperio-pro/imperio-pro"',
  );
  const coreToken = npmAuth.indexOf(
    'PACKAGE_NAME" == "@imperio-pro/imperio-pro-core"',
  );
  const a2aToken = npmAuth.indexOf(
    'PACKAGE_NAME" == "@imperio-pro/imperio-pro-a2a-server"',
  );
  const scopeFallback = npmAuth.indexOf('PACKAGE_NAME" == @imperio-pro/*');
  if (
    cliToken >= 0 &&
    coreToken > cliToken &&
    a2aToken > coreToken &&
    scopeFallback > a2aToken &&
    /INPUTS_NPM_REGISTRY_URL/.test(npmAuth) &&
    /npm\.pkg\.github\.com/.test(npmAuth)
  ) {
    add(
      'PASS',
      'publishing',
      'Registry-aware authentication selects package-specific NPM tokens for public registries and GITHUB_TOKEN for GitHub Packages.',
    );
  } else
    add(
      'FAIL',
      'publishing',
      'npm auth token selection can bypass package-specific publish credentials.',
    );
} else add('FAIL', 'publishing', 'The npm auth token action is missing.');

const setupCommandPath = path.join(
  root,
  'packages/cli/src/ui/commands/setupGithubCommand.ts',
);
const gitUtilsPath = path.join(root, 'packages/cli/src/utils/gitUtils.ts');
if (fs.existsSync(setupCommandPath) && fs.existsSync(gitUtilsPath)) {
  const setupCommand = fs.readFileSync(setupCommandPath, 'utf8');
  const gitUtils = fs.readFileSync(gitUtilsPath, 'utf8');
  if (
    /raw\.githubusercontent\.com\/imperio-pro\/imperio-pro/.test(
      setupCommand,
    ) &&
    /api\.github\.com\/repos\/imperio-pro\/imperio-pro\/releases\/latest/.test(
      gitUtils,
    )
  ) {
    add(
      'PASS',
      'automation',
      'The /setup-github command downloads Imperio Pro templates from the Imperio Pro repository.',
    );
  } else
    add(
      'FAIL',
      'automation',
      'The /setup-github command still points outside the Imperio Pro repository.',
    );
}

const binaryBuilderPath = path.join(root, 'scripts/build_binary.js');
const releaseActionPath = path.join(
  root,
  '.github/actions/publish-release/action.yml',
);
if (fs.existsSync(binaryBuilderPath) && fs.existsSync(releaseActionPath)) {
  const builder = fs.readFileSync(binaryBuilderPath, 'utf8');
  const releaseAction = fs.readFileSync(releaseActionPath, 'utf8');
  const builderUsesImperio =
    /binaryName\s*=\s*platform\s*===\s*'win32'\s*\?\s*'imperio\.exe'\s*:\s*'imperio'/.test(
      builder,
    );
  const publisherUsesImperio =
    /BINARY_PATH="dist\/darwin-\$\{arch\}\/imperio"/.test(releaseAction) &&
    /ZIP_NAME="imperio-darwin-\$\{arch\}-unsigned\.zip"/.test(releaseAction);
  if (builderUsesImperio && publisherUsesImperio)
    add(
      'PASS',
      'binaries',
      'Binary builder and macOS release packager both use the imperio executable name.',
    );
  else
    add(
      'FAIL',
      'binaries',
      'Binary output and release package names do not agree.',
      `builder=${builderUsesImperio}; publisher=${publisherUsesImperio}`,
    );
}
if (fs.existsSync(releaseActionPath)) {
  const releaseAction = fs.readFileSync(releaseActionPath, 'utf8');
  const packageTarballMatches =
    /imperio-pro-imperio-pro-\$\{\{ inputs\.release-version \}\}\.tgz/.test(
      releaseAction,
    ) &&
    /imperio-pro-imperio-pro-\$\{INPUTS_RELEASE_VERSION\}\.tgz/.test(
      releaseAction,
    ) &&
    !/google-imperio-pro-/.test(releaseAction);
  if (packageTarballMatches)
    add(
      'PASS',
      'publishing',
      'Release verification and publish steps use the CLI tarball name derived from @imperio-pro/imperio-pro.',
    );
  else
    add(
      'FAIL',
      'publishing',
      'Release verification or publish steps use a tarball name that differs from the CLI package name.',
    );
}
const developmentDockerfile = path.join(root, '.gcp/Dockerfile.development');
if (fs.existsSync(developmentDockerfile)) {
  const dockerfile = fs.readFileSync(developmentDockerfile, 'utf8');
  if (
    /mv \/usr\/local\/share\/npm-global\/bin\/imperio \/usr\/local\/share\/npm-global\/bin\/imperio-(?:nightly|preview|stable)/.test(
      dockerfile,
    ) &&
    !/bin\/(?:gemini|g-(?:nightly|preview|stable))/.test(dockerfile)
  ) {
    add(
      'PASS',
      'binaries',
      'Development container renames the declared imperio executable for release channels.',
    );
  } else
    add(
      'FAIL',
      'binaries',
      'Development container still renames or expects a Gemini executable path.',
    );
}

const extensionManifests = allFiles.filter((file) =>
  ['imperio-extension.json', 'gemini-extension.json'].includes(
    path.basename(file),
  ),
);
add(
  'INFO',
  'extensions',
  `Found ${extensionManifests.length} extension manifests (imperio-extension.json canonical; gemini-extension.json retained as a read-only fallback for ecosystem compatibility).`,
);
const localImageReferences = [];
const missingImageReferences = [];
for (const file of textFiles.filter((item) => /\.mdx?$/.test(item))) {
  let content;
  try {
    content = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const imagePattern =
    /(?:!\[[^\]]*\]\(|<img[^>]+src=["'])([^)"']+\.(?:png|jpe?g|webp|gif|svg))(?:\)|["'])/gi;
  for (const match of content.matchAll(imagePattern)) {
    const reference = match[1];
    if (/^(?:https?:)?\/\//i.test(reference)) continue;
    const target = path.resolve(root, reference.replace(/^\//, ''));
    localImageReferences.push(path.relative(root, target));
    if (!fs.existsSync(target))
      missingImageReferences.push(
        `${path.relative(root, file)} → ${reference}`,
      );
  }
}
if (missingImageReferences.length)
  add(
    'FAIL',
    'assets',
    `${missingImageReferences.length} local documentation image references are broken.`,
    missingImageReferences.join(', '),
  );
else
  add(
    'PASS',
    'assets',
    `All ${localImageReferences.length} local documentation image references resolve.`,
  );
const imperioLogo = path.join(root, 'docs/assets/imperio-pro-logo.svg');
const iconSource = path.join(
  root,
  'packages/vscode-ide-companion/assets/icon.png.base64.txt',
);
if (fs.existsSync(imperioLogo) && fs.existsSync(iconSource)) {
  add(
    'PASS',
    'assets',
    'Documentation uses the Imperio Pro SVG logo and the companion extension icon has a text source generated at packaging time.',
  );
} else
  add(
    'WARN',
    'assets',
    'The Imperio Pro SVG logo or the companion extension icon text source is missing.',
  );

const npmrc = fs.existsSync(path.join(root, '.npmrc'))
  ? fs.readFileSync(path.join(root, '.npmrc'), 'utf8')
  : '';
const setupNpmrcPath = path.join(
  root,
  '.github/actions/setup-npmrc/action.yml',
);
const releasePrepPath = path.join(root, 'scripts/prepare-github-release.js');
const configuresImperioScope =
  /^@imperio-pro:registry=/m.test(npmrc) ||
  (fs.existsSync(setupNpmrcPath) &&
    /@imperio-pro:registry=https:\/\/npm\.pkg\.github\.com/.test(
      fs.readFileSync(setupNpmrcPath, 'utf8'),
    )) ||
  (fs.existsSync(releasePrepPath) &&
    /@imperio-pro:registry=https:\/\/npm\.pkg\.github\.com/.test(
      fs.readFileSync(releasePrepPath, 'utf8'),
    ));
if (configuresImperioScope)
  add(
    'PASS',
    'publishing',
    'Release helpers configure the @imperio-pro scope for GitHub Packages; release workflows may override the registry.',
  );
else if (/^@imperio-pro:registry=/m.test(npmrc))
  add(
    'PASS',
    'publishing',
    '.npmrc has an explicit @imperio-pro registry mapping.',
  );
else
  add(
    'INFO',
    'publishing',
    'No repository-level @imperio-pro override; local npm uses its default registry, while releases use workflow registry settings.',
  );
const setupNpmrc = fs.existsSync(setupNpmrcPath)
  ? fs.readFileSync(setupNpmrcPath, 'utf8')
  : '';
if (
  !/@google:registry\s*=/.test(npmrc) &&
  !/@google:registry\s*=/.test(setupNpmrc)
) {
  add(
    'PASS',
    'dependencies',
    'Google SDK packages are not redirected to a private npm registry.',
  );
} else
  add(
    'FAIL',
    'dependencies',
    'Google SDK packages are still redirected to a private npm registry.',
  );
const nightlyPath = path.join(root, '.github/workflows/release-nightly.yml');
if (fs.existsSync(nightlyPath)) {
  const nightly = fs.readFileSync(nightlyPath, 'utf8');
  if (/NPM_REGISTRY_URL|npm-registry-url/.test(nightly))
    add(
      'INFO',
      'publishing',
      'Nightly release workflow accepts a configurable npm registry URL; validate repository variables and secrets in GitHub.',
    );
  if (/wombat-dressing-room\.appspot\.com/i.test(nightly))
    add(
      'WARN',
      'publishing',
      'Nightly release workflow still references the legacy Wombat registry.',
    );
  else if (
    /registry\.npmjs\.org/.test(nightly) &&
    /secrets\.NPM_TOKEN_(?:CORE|CLI|A2A_SERVER)/.test(nightly)
  ) {
    add(
      'PASS',
      'publishing',
      'Nightly release defaults to the public npm registry and uses package-specific NPM token secrets.',
    );
    add(
      'INFO',
      'publishing',
      'Confirm NPM_TOKEN_CORE, NPM_TOKEN_CLI, and NPM_TOKEN_A2A_SERVER are configured in GitHub Actions secrets before running a publish.',
    );
  }
}

const gcpBuildFiles = [
  '.gcp/release-docker.yml',
  '.gcp/development-worker.yml',
];
const gcpBuildConfig = gcpBuildFiles
  .map((file) =>
    fs.existsSync(path.join(root, file))
      ? fs.readFileSync(path.join(root, file), 'utf8')
      : '',
  )
  .join('\n');
if (
  /gemini-code-dev\/gemini-code-containers\/gemini-code-builder/.test(
    gcpBuildConfig,
  )
) {
  add(
    'WARN',
    'infrastructure',
    'Cloud Build still depends on the shared gemini-code-dev builder image; confirm the Imperio Pro repository has access or replace it with a provisioned builder.',
  );
} else if (
  /us-west1-docker\.pkg\.dev\/\$PROJECT_ID\/imperio-pro\/imperio-pro-code-builder/.test(
    gcpBuildConfig,
  ) &&
  fs.existsSync(path.join(root, '.gcp/bootstrap-builder.yml')) &&
  fs.existsSync(path.join(root, '.gcp/Dockerfile.imperio-pro-code-builder'))
) {
  add(
    'PASS',
    'infrastructure',
    'Development and release Cloud Build configs use the project-local Imperio Pro builder image.',
  );
  add(
    'INFO',
    'infrastructure',
    'First-time setup must create the us-west1 Artifact Registry repository and run .gcp/bootstrap-builder.yml; verify Cloud Build service-account permissions in Google Cloud.',
  );
} else
  add(
    'WARN',
    'infrastructure',
    'Cloud Build does not use the shared Gemini builder, but a project-local builder and bootstrap configuration were not both found.',
  );
const legacyRobotSecretWorkflows = workflows.filter((file) => {
  try {
    return fs
      .readFileSync(file, 'utf8')
      .includes('GEMINI_CLI_ROBOT_GITHUB_PAT');
  } catch {
    return false;
  }
});
if (legacyRobotSecretWorkflows.length) {
  add(
    'WARN',
    'infrastructure',
    `Legacy GitHub robot secret fallback remains in ${legacyRobotSecretWorkflows.length} workflow(s); remove it only after IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured.`,
    legacyRobotSecretWorkflows
      .map((file) => path.relative(root, file))
      .join(', '),
  );
} else {
  add(
    'PASS',
    'infrastructure',
    'No workflow references the legacy GEMINI_CLI_ROBOT_GITHUB_PAT secret name.',
  );
}

const releaseNotesPath = path.join(root, '.github/workflows/release-notes.yml');
if (fs.existsSync(releaseNotesPath)) {
  const releaseNotes = fs.readFileSync(releaseNotesPath, 'utf8');
  const safeReleaseInputs =
    /VERSION="\$VERSION_INPUT"/.test(releaseNotes) &&
    /TIME="\$TIME_INPUT"/.test(releaseNotes) &&
    /VERSION_INPUT:\s*['"]?\$\{\{\s*github\.event\.inputs\.version/.test(
      releaseNotes,
    ) &&
    /TIME_INPUT:\s*['"]?\$\{\{\s*github\.event\.inputs\.time/.test(
      releaseNotes,
    ) &&
    /CHANGELOG_/.test(releaseNotes) &&
    /Invalid release version format/.test(releaseNotes) &&
    /Invalid release timestamp format/.test(releaseNotes);
  if (safeReleaseInputs)
    add(
      'PASS',
      'security',
      'Release-note workflow passes static checks for environment-based inputs, output validation, and a per-run multiline delimiter.',
    );
  else
    add(
      'FAIL',
      'security',
      'Release-note workflow is missing one or more shell/output-injection safeguards.',
    );
  if (
    /output your thought process|reveal (?:your )?(?:private )?reasoning|provide (?:your )?chain.of.thought/i.test(
      releaseNotes,
    )
  ) {
    add(
      'FAIL',
      'security',
      'Release-note workflow requests private reasoning instead of an execution summary.',
    );
  } else {
    add(
      'PASS',
      'security',
      'Release-note workflow requests an execution summary rather than private reasoning.',
    );
  }
} else
  add(
    'FAIL',
    'security',
    'Release-note workflow is missing; cannot validate release input handling.',
  );

const ciWorkflowPath = path.join(root, '.github/workflows/ci.yml');
if (fs.existsSync(ciWorkflowPath)) {
  const ciWorkflow = fs.readFileSync(ciWorkflowPath, 'utf8');
  if (
    /IMPERIO_PRO_LINT_TEMP_DIR/.test(ciWorkflow) &&
    !/GEMINI_LINT_TEMP_DIR/.test(ciWorkflow)
  ) {
    add(
      'PASS',
      'automation',
      'CI uses the canonical IMPERIO_PRO_LINT_TEMP_DIR variable for the lint cache.',
    );
  } else {
    add(
      'FAIL',
      'automation',
      'CI should use IMPERIO_PRO_LINT_TEMP_DIR and avoid the legacy GEMINI_LINT_TEMP_DIR name.',
    );
  }
} else
  add(
    'FAIL',
    'automation',
    'CI workflow is missing; cannot validate the canonical lint environment variable.',
  );

const providerScannerPath = path.join(
  root,
  'scripts/scan-provider-references.mjs',
);
if (fs.existsSync(providerScannerPath)) {
  const providerScanner = fs.readFileSync(providerScannerPath, 'utf8');
  if (
    /label:\s*'WARN fallback para segredo legado de automação'/.test(
      providerScanner,
    ) &&
    /GEMINI_CLI_ROBOT_GITHUB_PAT/.test(providerScanner)
  ) {
    add(
      'PASS',
      'automation',
      'Provider-reference scanner treats the legacy robot-secret fallback as a warning.',
    );
  } else {
    add(
      'FAIL',
      'automation',
      'Provider-reference scanner must warn when the legacy robot-secret fallback remains.',
    );
  }
} else
  add(
    'FAIL',
    'automation',
    'Provider-reference scanner is missing; cannot validate legacy-secret alerting.',
  );

const legacyPaths = allFiles
  .map((file) => path.relative(root, file))
  .filter((file) => /(^|[/_.-])(google|gemini)([/_.-]|$)/i.test(file));
add(
  'INFO',
  'compatibility',
  `Found ${legacyPaths.length} paths whose names contain Google or Gemini; this count includes compatibility APIs, model/provider names, CLI formats, and integrations.`,
  legacyPaths.slice(0, 30).join(', ') + (legacyPaths.length > 30 ? ', …' : ''),
);

const counts = Object.fromEntries(
  ['FAIL', 'WARN', 'INFO', 'PASS'].map((level) => [
    level,
    findings.filter((item) => item.level === level).length,
  ]),
);
const report = {
  repository: path.basename(root),
  generatedAt: new Date().toISOString(),
  counts,
  findings,
};
if (jsonOutput) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} else {
  console.log(`# Imperio Pro migration audit`);
  console.log(`Repository: ${report.repository}`);
  console.log(
    `Findings: ${counts.FAIL} FAIL, ${counts.WARN} WARN, ${counts.INFO} INFO, ${counts.PASS} PASS\n`,
  );
  for (const finding of findings) {
    console.log(`[${finding.level}] ${finding.area}: ${finding.message}`);
    if (finding.detail) console.log(`  ${finding.detail}`);
  }
}

if (process.argv.includes('--strict') && counts.FAIL > 0) process.exitCode = 1;
