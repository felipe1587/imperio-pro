#!/usr/bin/env node
/**
 * Imperio Pro CI v3: offline-first validation plus a local CI profile.
 * Never installs dependencies or invokes GitHub Actions. CI profile runs only local checks on the current OS/Node.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const jsonOutput = args.includes('--json');
const deep = args.includes('--deep');
const profileCi = args.includes('--profile=ci');
const includeMutating = args.includes('--include-mutating');
const reportDirArg = args.find((arg) => arg.startsWith('--report-dir='));
const reportDir = path.resolve(
  root,
  reportDirArg
    ? reportDirArg.slice('--report-dir='.length)
    : '.imperio-ci-reports',
);
const stepResults = [];
const runArg = args.find((arg) => arg.startsWith('--run='));
const requestedRuns = runArg
  ? runArg
      .slice(6)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  : [];
const allowedRuns = [
  'build',
  'typecheck',
  'test:ci',
  'test:scripts',
  'audit:migration',
  'scan:providers',
  'check:lockfile',
  'bundle',
];
const profileSteps = [
  { label: 'lockfile', command: 'npm', args: ['run', 'check:lockfile'] },
  {
    label: 'migration-audit',
    command: 'npm',
    args: ['run', 'audit:migration'],
  },
  { label: 'provider-scan', command: 'npm', args: ['run', 'scan:providers'] },
  { label: 'build', command: 'npm', args: ['run', 'build'], mutating: true },
  { label: 'typecheck', command: 'npm', args: ['run', 'typecheck'] },
  { label: 'test-suite', command: 'npm', args: ['run', 'test:ci'] },
  {
    label: 'eslint',
    command: process.execPath,
    args: ['scripts/lint.js', '--eslint'],
  },
  {
    label: 'actionlint',
    command: process.execPath,
    args: ['scripts/lint.js', '--actionlint'],
  },
  {
    label: 'shellcheck',
    command: process.execPath,
    args: ['scripts/lint.js', '--shellcheck'],
  },
  {
    label: 'yamllint',
    command: process.execPath,
    args: ['scripts/lint.js', '--yamllint'],
  },
  {
    label: 'prettier',
    command: process.execPath,
    args: ['scripts/lint.js', '--prettier'],
  },
  {
    label: 'tsconfig',
    command: process.execPath,
    args: ['scripts/lint.js', '--tsconfig'],
  },
  {
    label: 'github-actions-pinning',
    command: process.execPath,
    args: ['scripts/lint.js', '--check-github-actions-pinning'],
  },
  {
    label: 'settings-docs-build',
    command: 'npm',
    args: ['run', 'predocs:settings'],
    mutating: true,
  },
  {
    label: 'settings-docs-check',
    command: 'npm',
    args: ['run', 'docs:settings', '--', '--check'],
  },
  { label: 'bundle', command: 'npm', args: ['run', 'bundle'], mutating: true },
  {
    label: 'bundle-smoke-test',
    command: process.execPath,
    args: ['bundle/imperio.js', '--version'],
    requiresMutating: true,
  },
];
const findings = [];
let failures = 0;

function report(level, check, message, file, line, detail) {
  const item = { level, check, message };
  if (file) item.file = file;
  if (Number.isInteger(line) && line > 0) item.line = line;
  if (detail) item.detail = detail;
  findings.push(item);
  if (level === 'FAIL') failures += 1;
}
function runStreaming(command, commandArgs, options = {}) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let spawnError = null;
    const child = spawn(command, commandArgs, {
      ...options,
      stdio: ['inherit', 'pipe', 'pipe'],
    });
    const append = (current, chunk) =>
      (current + chunk.toString()).slice(-250000);
    child.stdout.on('data', (chunk) => {
      process.stdout.write(chunk);
      stdout = append(stdout, chunk);
    });
    child.stderr.on('data', (chunk) => {
      process.stderr.write(chunk);
      stderr = append(stderr, chunk);
    });
    child.on('error', (error) => {
      spawnError = error;
    });
    child.on('close', (status, signal) =>
      resolve({
        status: status ?? 1,
        signal,
        error: spawnError,
        stdout,
        stderr,
      }),
    );
  });
}
function classifyDiagnostics(output) {
  const lines = output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const relevant = lines.filter((line) =>
    /error TS\d+|fatal error|heap out of memory|allocation failed|cannot find|not exported|failed|error:|\bFAIL\b|\bOOM\b/i.test(
      line,
    ),
  );
  return [...new Set(relevant)]
    .slice(-30)
    .map((line) =>
      line.replace(
        /((?:API[_ -]?KEY|TOKEN|SECRET|PASSWORD)\s*[=:]\s*)\S+/gi,
        '$1[REDACTED]',
      ),
    );
}
function absolute(file) {
  return path.resolve(root, file);
}
function exists(file) {
  return fs.existsSync(absolute(file));
}
function findLine(text, needle) {
  const lines = text.split(/\r?\n/);
  const index = lines.findIndex((line) => line.includes(needle));
  return index < 0 ? undefined : index + 1;
}
function readText(file) {
  try {
    return fs.readFileSync(absolute(file), 'utf8');
  } catch (error) {
    report('FAIL', 'read-file', 'Cannot read file: ' + error.message, file);
    return null;
  }
}
function readJson(file) {
  const text = readText(file);
  if (text === null) return null;
  try {
    return { data: JSON.parse(text), text };
  } catch (error) {
    const match = String(error.message).match(/position\s+(\d+)/i);
    const position = match ? Number(match[1]) : 0;
    const before = text.slice(0, position);
    const line = before.split('\n').length;
    const column = position - before.lastIndexOf('\n');
    report(
      'FAIL',
      'json-parse',
      'Invalid JSON at line ' +
        line +
        ', column ' +
        column +
        ': ' +
        error.message,
      file,
      line,
    );
    return null;
  }
}
function parseRequiredMajor(range) {
  const match = String(range || '').match(
    /(?:^|[| ])(?:>=|>|=|\^|~)?\s*(\d+)(?:\.\d+)?/,
  );
  return match ? Number(match[1]) : null;
}
function walkFiles(dir, output = []) {
  let entries;
  try {
    entries = fs.readdirSync(absolute(dir), { withFileTypes: true });
  } catch {
    return output;
  }
  for (const entry of entries) {
    if (
      ['.git', 'node_modules', 'dist', 'build', 'coverage', '.next'].includes(
        entry.name,
      )
    )
      continue;
    const file = path.posix.join(dir.replaceAll(path.sep, '/'), entry.name);
    if (entry.isDirectory()) walkFiles(file, output);
    else output.push(file);
  }
  return output;
}
function repositoryFiles() {
  const result = spawnSync(
    'git',
    ['ls-files', '-co', '--exclude-standard', '-z'],
    { cwd: root, encoding: 'utf8' },
  );
  return result.status === 0
    ? result.stdout.split('\0').filter((file) => file && exists(file))
    : walkFiles('.');
}

report(
  'INFO',
  'mode',
  'Offline-first. No packages are installed and GitHub Actions are never invoked.',
);
if (profileCi) {
  report(
    'INFO',
    'profile',
    'Local CI profile selected: current OS and current Node only; platform matrices, CodeQL and hosted artifacts cannot be reproduced by this local tool.',
  );
  if (!exists('node_modules'))
    report(
      'FAIL',
      'profile-prerequisite',
      'node_modules is missing; refusing to run commands that may install dependencies.',
      'node_modules',
      undefined,
      'Run this profile only in an already prepared checkout. Imperio CI never installs dependencies.',
    );
}
for (const file of [
  'package.json',
  'package-lock.json',
  'README.md',
  'scripts/build.js',
  'scripts/audit-imperio-migration.mjs',
  'scripts/scan-provider-references.mjs',
  'scripts/check-lockfile.js',
]) {
  if (exists(file))
    report('PASS', 'required-file', 'Required file exists.', file);
  else report('FAIL', 'required-file', 'Required file is missing.', file);
}
const rootJson = readJson('package.json');
const lockJson = readJson('package-lock.json');
const manifest = rootJson?.data;
const lock = lockJson?.data;

if (manifest && rootJson) {
  const rootNameLine = findLine(rootJson.text, '"name"');
  if (manifest.name === '@imperio-pro/imperio-pro')
    report(
      'PASS',
      'manifest-name',
      'Root package name is correct.',
      'package.json',
      rootNameLine,
    );
  else
    report(
      'FAIL',
      'manifest-name',
      'Expected @imperio-pro/imperio-pro; found ' + String(manifest.name),
      'package.json',
      rootNameLine,
    );
  if (manifest.type === 'module')
    report(
      'PASS',
      'module-type',
      'ES module mode is enabled.',
      'package.json',
      findLine(rootJson.text, '"type"'),
    );
  else
    report(
      'FAIL',
      'module-type',
      'Root manifest must declare "type": "module".',
      'package.json',
      findLine(rootJson.text, '"type"'),
    );
  const range = manifest.engines?.node;
  const currentMajor = Number(process.versions.node.split('.')[0]);
  const requiredMajor = parseRequiredMajor(range);
  if (!range)
    report(
      'FAIL',
      'runtime-range',
      'Missing engines.node requirement.',
      'package.json',
    );
  else if (requiredMajor === null)
    report(
      'WARN',
      'runtime-range',
      'Cannot interpret engines.node range: ' + range,
      'package.json',
      findLine(rootJson.text, '"node"'),
    );
  else if (currentMajor < requiredMajor)
    report(
      'FAIL',
      'runtime-range',
      'Node ' +
        process.versions.node +
        ' is below the minimum detected from ' +
        range +
        '.',
      'package.json',
      findLine(rootJson.text, '"node"'),
      'Use a compatible Node runtime; this tool did not install anything.',
    );
  else
    report(
      'PASS',
      'runtime-range',
      'Node ' +
        process.versions.node +
        ' meets the minimum detected from ' +
        range +
        '.',
      'package.json',
      findLine(rootJson.text, '"node"'),
    );
  if (
    Array.isArray(manifest.workspaces) &&
    manifest.workspaces.includes('packages/*')
  )
    report(
      'PASS',
      'workspace-pattern',
      'Workspace pattern packages/* exists.',
      'package.json',
      findLine(rootJson.text, '"workspaces"'),
    );
  else
    report(
      'FAIL',
      'workspace-pattern',
      'Missing workspace pattern packages/*.',
      'package.json',
      findLine(rootJson.text, '"workspaces"'),
    );

  for (const name of [
    'build',
    'lint:ci',
    'typecheck',
    'test:ci',
    'test:scripts',
    'audit:migration',
    'scan:providers',
    'check:lockfile',
  ]) {
    const line = findLine(rootJson.text, '"' + name + '"');
    if (typeof manifest.scripts?.[name] === 'string')
      report(
        'PASS',
        'npm-script',
        'Script "' + name + '" is declared.',
        'package.json',
        line,
      );
    else
      report(
        'FAIL',
        'npm-script',
        'Required script "' + name + '" is missing.',
        'package.json',
        line,
      );
  }
  for (const [name, command] of Object.entries(manifest.scripts ?? {})) {
    if (typeof command !== 'string') continue;
    const line = findLine(rootJson.text, '"' + name + '"');
    const pattern = /(?:^|[;&|]\s*)node\s+(?:\.\/)?(scripts\/[^\s"';&|]+)/g;
    for (const match of command.matchAll(pattern)) {
      const target = match[1].replace(/[),]+$/, '');
      if (exists(target))
        report(
          'PASS',
          'script-target',
          'Script "' + name + '" target exists.',
          target,
        );
      else
        report(
          'FAIL',
          'script-target',
          'Script "' + name + '" references a missing file: ' + target,
          'package.json',
          line,
          'Command: ' + command,
        );
    }
  }
} else
  report(
    'FAIL',
    'manifest',
    'Root package.json could not be validated.',
    'package.json',
  );

if (lock && manifest) {
  if (Number.isInteger(lock.lockfileVersion) && lock.lockfileVersion >= 2)
    report(
      'PASS',
      'lockfile-version',
      'Lockfile version ' + lock.lockfileVersion + ' is supported.',
      'package-lock.json',
    );
  else
    report(
      'FAIL',
      'lockfile-version',
      'Lockfile must use version 2 or newer.',
      'package-lock.json',
    );
  for (const [label, name] of [
    ['top-level name', lock.name],
    ['root entry', lock.packages?.['']?.name],
  ]) {
    if (name && name !== manifest.name)
      report(
        'FAIL',
        'lockfile-root',
        'Lockfile ' + label + ' differs from package.json.',
        'package-lock.json',
        undefined,
        name + ' != ' + manifest.name,
      );
  }
  const dirs = exists('packages')
    ? fs
        .readdirSync(absolute('packages'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && entry.name !== 'node_modules')
        .map((entry) => 'packages/' + entry.name)
        .filter((dir) => exists(dir + '/package.json'))
        .sort()
    : [];
  const workspaceNames = new Map();
  for (const dir of dirs) {
    const parsed = readJson(dir + '/package.json');
    if (!parsed) continue;
    const name = parsed.data.name;
    const line = findLine(parsed.text, '"name"');
    if (typeof name !== 'string' || !name.trim()) {
      report(
        'FAIL',
        'workspace-manifest',
        'Workspace package has no valid name.',
        dir + '/package.json',
        line,
      );
      continue;
    }
    if (workspaceNames.has(name))
      report(
        'FAIL',
        'workspace-duplicate',
        'Duplicate workspace name: ' + name,
        dir + '/package.json',
        line,
        'First declared in ' + workspaceNames.get(name),
      );
    else workspaceNames.set(name, dir + '/package.json');
    report(
      'PASS',
      'workspace-manifest',
      'Valid workspace manifest: ' + name + '.',
      dir + '/package.json',
      line,
    );
    const entry = lock.packages?.[dir];
    if (!entry)
      report(
        'FAIL',
        'workspace-lock',
        'Workspace missing from package-lock.json.',
        'package-lock.json',
        undefined,
        dir,
      );
    else if (entry.name && entry.name !== name)
      report(
        'FAIL',
        'workspace-lock',
        'Workspace name differs between manifest and lockfile.',
        'package-lock.json',
        undefined,
        dir + ': ' + entry.name + ' != ' + name,
      );
    else
      report(
        'PASS',
        'workspace-lock',
        'Lockfile contains ' + dir + '.',
        'package-lock.json',
      );
  }
  const knownNames = new Set([...workspaceNames.keys(), manifest.name]);
  const packageManifests = [
    { file: 'package.json', data: manifest },
    ...dirs
      .map((dir) => {
        const parsed = readJson(dir + '/package.json');
        return parsed
          ? { file: dir + '/package.json', data: parsed.data }
          : null;
      })
      .filter(Boolean),
  ];
  for (const item of packageManifests) {
    for (const section of [
      'dependencies',
      'devDependencies',
      'optionalDependencies',
      'peerDependencies',
    ]) {
      for (const [dependency, version] of Object.entries(
        item.data[section] ?? {},
      )) {
        if (
          String(version).startsWith('workspace:') &&
          !knownNames.has(dependency)
        )
          report(
            'FAIL',
            'workspace-dependency',
            'workspace: dependency does not match any declared workspace.',
            item.file,
            undefined,
            dependency + ' (' + section + ')',
          );
      }
    }
  }
  report(
    'INFO',
    'workspace-count',
    'Inspected ' + dirs.length + ' workspace package directories.',
  );
}

if (deep) {
  const files = repositoryFiles().filter(
    (file) =>
      /\.(?:mjs|cjs|js)$/.test(file) &&
      !file.startsWith('node_modules/') &&
      !file.startsWith('dist/') &&
      !file.startsWith('build/'),
  );
  for (const file of files) {
    const check = spawnSync(process.execPath, ['--check', absolute(file)], {
      cwd: root,
      encoding: 'utf8',
    });
    if (check.status === 0)
      report('PASS', 'js-syntax', 'JavaScript syntax is valid.', file);
    else {
      const output = (
        check.stderr ||
        check.stdout ||
        'node --check failed'
      ).trim();
      const match = output.match(/:(\d+):\d+/) || output.match(/:(\d+)\s*$/m);
      report(
        'FAIL',
        'js-syntax',
        'JavaScript syntax check failed.',
        file,
        match ? Number(match[1]) : undefined,
        output.split('\n').slice(-5).join('\n'),
      );
    }
  }
  report(
    'INFO',
    'deep-scan',
    'Syntax-checked ' +
      files.length +
      ' JavaScript files. TypeScript and JSX require typecheck/lint.',
  );
}
const runsToExecute = profileCi ? [] : requestedRuns;
for (const name of runsToExecute) {
  if (!allowedRuns.includes(name)) {
    report(
      'FAIL',
      'run-allowlist',
      'Refusing unknown npm script: ' + name,
      'package.json',
      undefined,
      'Allowed: ' + allowedRuns.join(', '),
    );
    continue;
  }
  if (typeof manifest?.scripts?.[name] !== 'string') {
    report(
      'FAIL',
      'run-script',
      'Cannot run missing npm script: ' + name,
      'package.json',
    );
    continue;
  }
  if (name === 'build' && !exists('node_modules')) {
    report(
      'FAIL',
      'run-prerequisite',
      'Refusing build because node_modules is missing; scripts/build.js can install dependencies automatically.',
      'node_modules',
    );
    continue;
  }
  report(
    'INFO',
    'run-start',
    'Executing existing command npm run ' +
      name +
      '. No installation is performed by Imperio CI.',
  );
  process.stderr.write('[CI v3] START npm run ' + name + '\n');
  const run = spawnSync('npm', ['run', name], { cwd: root, stdio: 'inherit' });
  if (run.status === 0) {
    report('PASS', 'run-script', 'npm run ' + name + ' passed.');
    process.stderr.write('[CI v3] PASS npm run ' + name + '\n');
  } else {
    report(
      'FAIL',
      'run-script',
      'npm run ' + name + ' failed with status ' + String(run.status) + '.',
      'package.json',
      undefined,
      run.error?.message || 'See live command output above.',
    );
    process.stderr.write('[CI v3] FAIL npm run ' + name + '\n');
  }
}

if (profileCi && exists('node_modules')) {
  for (const step of profileSteps) {
    if ((step.mutating || step.requiresMutating) && !includeMutating) {
      report(
        'WARN',
        'profile-step-skipped',
        'Skipped ' +
          step.label +
          ' because it may generate or modify repository artifacts. Re-run with --include-mutating after reviewing the worktree and saving local changes.',
      );
      continue;
    }
    report(
      'INFO',
      'profile-step-start',
      'Running local CI step: ' +
        step.label +
        '. No setup/install step is allowed.',
    );
    process.stderr.write('[CI v3] START ' + step.label + '\n');
    const run = await runStreaming(step.command, step.args, {
      cwd: root,
      env: { ...process.env, CI: 'true' },
    });
    const combinedOutput = run.stdout + '\n' + run.stderr;
    const stepResult = {
      label: step.label,
      command: [step.command, ...step.args].join(' '),
      status: run.status,
      signal: run.signal ?? null,
      diagnostics: classifyDiagnostics(combinedOutput),
    };
    if (run.error) stepResult.error = run.error.message;
    stepResults.push(stepResult);
    if (run.status === 0) {
      report(
        'PASS',
        'profile-step',
        'Local CI step passed: ' + step.label + '.',
      );
      process.stderr.write('[CI v3] PASS ' + step.label + '\n');
    } else {
      report(
        'FAIL',
        'profile-step',
        'Local CI step failed: ' +
          step.label +
          ' (status ' +
          String(run.status) +
          ').',
        undefined,
        undefined,
        run.error?.message || 'See live command output above.',
      );
      process.stderr.write('[CI v3] FAIL ' + step.label + '\n');
    }
  }
}

if (profileCi) {
  report(
    'WARN',
    'platform-matrix',
    'This local run validates only the current OS and Node version; it does not reproduce Linux/macOS/Windows matrices or Node 20/22/24 jobs.',
  );
  report(
    'WARN',
    'hosted-only-checks',
    'GitHub-hosted link checking, CodeQL analysis, bundle-size PR comments, merge-queue skipping, and CI report/artifact publishing are not performed locally.',
  );
  report(
    'WARN',
    'npx-smoke-test',
    'The workflow npx smoke test is not run because npm pack/npx can invoke package installation/network behavior. Bundle --version is checked only with --include-mutating after the bundle is generated.',
  );
}
const counts = Object.fromEntries(
  ['PASS', 'WARN', 'INFO', 'FAIL'].map((level) => [
    level,
    findings.filter((item) => item.level === level).length,
  ]),
);
const result = {
  tool: 'Imperio Pro CI',
  version: 3,
  mode: profileCi
    ? 'local-ci-profile'
    : requestedRuns.length
      ? 'offline-static-plus-selected-runs'
      : deep
        ? 'offline-deep'
        : 'offline-static',
  status: failures ? 'FAIL' : 'PASS',
  failures,
  checks: findings.length,
  counts,
  findings,
  ...(profileCi
    ? {
        environment: {
          node: process.version,
          platform: process.platform,
          arch: process.arch,
          commit:
            (
              spawnSync('git', ['rev-parse', 'HEAD'], {
                cwd: root,
                encoding: 'utf8',
              }).stdout || ''
            ).trim() || null,
        },
        steps: stepResults,
      }
    : {}),
};
if (profileCi) {
  const reportPath = path.join(reportDir, 'ci-report.json');
  const markdownPath = path.join(reportDir, 'ci-report.md');
  const failedSteps = stepResults.filter((step) => step.status !== 0);
  const md = [
    '# Imperio Pro CI — diagnóstico local',
    '',
    '- **Resultado:** ' + result.status,
    '- **Falhas de validação:** ' + failures,
    '- **Node:** ' + process.version,
    '- **Plataforma:** ' + process.platform + '/' + process.arch,
    '- **Commit:** ' + (result.environment.commit || 'indisponível'),
    '- **Gerado em:** ' + new Date().toISOString(),
    '',
    '## Etapas',
    '',
    '| Etapa | Resultado | Código |',
    '|---|---|---:|',
    ...stepResults.map(
      (step) =>
        '| ' +
        step.label +
        ' | ' +
        (step.status === 0 ? 'PASS' : 'FAIL') +
        ' | ' +
        step.status +
        ' |',
    ),
    '',
    '## Diagnóstico das etapas com falha',
    '',
    ...(failedSteps.length
      ? failedSteps.flatMap((step) => [
          '### ' + step.label,
          '',
          '- Comando: `' + step.command.replace(/\\`/g, '') + '`',
          '- Código de saída: ' +
            step.status +
            (step.signal ? ' (sinal ' + step.signal + ')' : ''),
          ...(step.error ? ['- Erro ao iniciar: ' + step.error] : []),
          ...(step.diagnostics.length
            ? step.diagnostics.map((line) => '- ' + line)
            : [
                '- Nenhuma linha diagnóstica reconhecida; consulte a saída completa do terminal.',
              ]),
          '',
        ])
      : ['Nenhuma etapa do perfil falhou.', '']),
    '## Contagem de verificações',
    '',
    ...Object.entries(counts).map(
      ([level, count]) => '- ' + level + ': ' + count,
    ),
    '',
    '> Relatório sanitizado: contém mensagens diagnósticas filtradas, não o log bruto completo.',
    '',
  ].join('\n');
  try {
    fs.mkdirSync(reportDir, { recursive: true });
    fs.writeFileSync(
      reportPath,
      JSON.stringify(
        { ...result, generatedAt: new Date().toISOString() },
        null,
        2,
      ) + '\n',
    );
    fs.writeFileSync(markdownPath, md);
    process.stderr.write('[CI v3] REPORT ' + reportPath + '\n');
    process.stderr.write('[CI v3] REPORT ' + markdownPath + '\n');
  } catch (error) {
    report(
      'FAIL',
      'report-write',
      'Could not write CI diagnostic report: ' + error.message,
    );
    // Report I/O is itself a failed check: refresh the result used for stdout/exit status.
    // Best-effort refresh the JSON report too, in case the Markdown write was the failing operation.
    const updatedCounts = Object.fromEntries(
      ['PASS', 'WARN', 'INFO', 'FAIL'].map((level) => [
        level,
        findings.filter((item) => item.level === level).length,
      ]),
    );
    Object.assign(result, {
      status: 'FAIL',
      failures,
      checks: findings.length,
      counts: updatedCounts,
      findings: [...findings],
    });
    try {
      fs.writeFileSync(
        reportPath,
        JSON.stringify(
          { ...result, generatedAt: new Date().toISOString() },
          null,
          2,
        ) + '\n',
      );
    } catch {
      // The destination may be unavailable; stdout still returns the refreshed failure result.
    }
  }
}
if (jsonOutput) process.stdout.write(JSON.stringify(result, null, 2) + '\n');
else {
  console.log('\nImperio Pro CI v3 — ' + result.mode);
  console.log('====================================');
  for (const item of findings) {
    console.log(
      '[' +
        item.level +
        '] ' +
        item.check +
        (item.file
          ? ' ' + item.file + (item.line ? ':' + item.line : '')
          : '') +
        ': ' +
        item.message,
    );
    if (item.detail) console.log('  ' + item.detail);
  }
  console.log(
    '\nRESULT: ' +
      result.status +
      ' (' +
      failures +
      ' failure(s), ' +
      counts.WARN +
      ' warning(s), ' +
      findings.length +
      ' checks)',
  );
  console.log('No dependency installation was performed.');
  if (!deep)
    console.log(
      'Use --deep for JavaScript syntax checks. Use --run=typecheck,test:ci,check:lockfile for selected checks. Use --profile=ci for local checks (requires existing node_modules); add --include-mutating only after reviewing/saving local changes to run build/docs/bundle steps.',
    );
}
process.exitCode = failures ? 1 : 0;
