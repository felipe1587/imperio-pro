#!/usr/bin/env node
/**
 * Imperio Pro Development Specialist Scanner.
 * Read-only diagnostics for workspace manifests, npm script targets, JavaScript syntax,
 * Node runtime declarations, and GitHub Actions workflow consistency.
 * It never installs packages, edits source files, or invokes remote services.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.join(root, 'artifacts', 'dev-scan');
const findings = [];
const ignored = new Set([
  'node_modules',
  '.git',
  'dist',
  'coverage',
  'build',
  'out',
  'vendor',
]);
const add = (severity, category, file, message, fix, evidence = '') =>
  findings.push({
    severity,
    category,
    file: file || '',
    message,
    recommendedFix: fix,
    evidence,
  });
const exists = (file) => fs.existsSync(path.join(root, file));
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const walk = (dir, out = []) => {
  if (!exists(dir)) return out;
  for (const entry of fs.readdirSync(path.join(root, dir), {
    withFileTypes: true,
  })) {
    if (entry.isDirectory() && ignored.has(entry.name)) continue;
    const file = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) walk(file, out);
    else out.push(file);
  }
  return out;
};
const parseJson = (file) => {
  try {
    return JSON.parse(read(file));
  } catch (error) {
    add(
      'error',
      'invalid-json',
      file,
      error.message,
      'Corrija a sintaxe JSON e valide novamente.',
    );
    return null;
  }
};
const rootManifest = parseJson('package.json');
const lock = parseJson('package-lock.json');
const workspaceDirs = walk('packages').filter((file) =>
  file.endsWith('/package.json'),
);
const manifests = [
  { file: 'package.json', data: rootManifest },
  ...workspaceDirs.map((file) => ({ file, data: parseJson(file) })),
].filter((x) => x.data);

if (!rootManifest)
  add(
    'error',
    'root-manifest',
    'package.json',
    'Manifesto raiz inválido ou ausente.',
    'Recupere package.json válido.',
  );
if (rootManifest && lock) {
  if (rootManifest.name !== lock.name)
    add(
      'error',
      'lockfile-drift',
      'package-lock.json',
      'Nome do lockfile diverge do package.json.',
      'Sincronize package-lock.json com o manifesto raiz.',
      `${lock.name} != ${rootManifest.name}`,
    );
  if (lock.lockfileVersion < 2)
    add(
      'error',
      'lockfile-version',
      'package-lock.json',
      'Versão do lockfile incompatível com workspaces modernos.',
      'Regere o lockfile com a versão de npm suportada.',
    );
}
const names = new Map();
for (const item of manifests) {
  const name = item.data.name;
  if (!name)
    add(
      'error',
      'workspace-name',
      item.file,
      'Manifesto sem campo name.',
      'Declare um nome de pacote único.',
    );
  else if (item.file !== 'package.json' && names.has(name))
    add(
      'error',
      'duplicate-workspace',
      item.file,
      `Nome de workspace duplicado: ${name}.`,
      'Renomeie o pacote duplicado.',
      names.get(name),
    );
  else if (item.file !== 'package.json') names.set(name, item.file);
  for (const section of [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
  ]) {
    for (const [dependency, version] of Object.entries(
      item.data[section] || {},
    )) {
      if (
        String(version).startsWith('workspace:') &&
        !manifests.some((x) => x.data.name === dependency)
      ) {
        add(
          'error',
          'missing-workspace-dependency',
          item.file,
          `Dependência workspace inexistente: ${dependency}.`,
          'Corrija o nome do pacote ou declare o workspace.',
          section,
        );
      }
    }
  }
}
if (rootManifest && lock?.packages) {
  for (const item of manifests.filter((x) => x.file.startsWith('packages/'))) {
    const lockEntry =
      lock.packages[
        item.file.replace(/\\/g, '/').replace(/\/package.json$/, '')
      ];
    if (!lockEntry)
      add(
        'warning',
        'workspace-lock-entry',
        'package-lock.json',
        `Entrada ausente para ${item.file}.`,
        'Sincronize o lockfile com os workspaces.',
      );
  }
}
for (const item of manifests) {
  for (const [script, command] of Object.entries(item.data.scripts || {})) {
    if (typeof command !== 'string') continue;
    const references = [
      ...command.matchAll(
        /(?:^|[;&|]\s*)node\s+(?:\.\/)?(scripts\/[\w./-]+\.(?:mjs|cjs|js))/g,
      ),
    ];
    for (const match of references) {
      const target = path.posix
        .join(path.posix.dirname(item.file), match[1])
        .replace(/^\.\//, '');
      if (!exists(target))
        add(
          'error',
          'broken-npm-script',
          item.file,
          'Script ' +
            script +
            ' aponta para arquivo inexistente: ' +
            target +
            '.',
          'Corrija o caminho do script ou restaure o arquivo.',
          command,
        );
    }
  }
}
const jsFiles = walk('scripts').filter((file) =>
  /\.(?:mjs|cjs|js)$/.test(file),
);
for (const file of jsFiles) {
  const result = spawnSync(
    process.execPath,
    ['--check', path.join(root, file)],
    { encoding: 'utf8' },
  );
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || 'node --check falhou')
      .trim()
      .slice(0, 1800);
    add(
      'error',
      'javascript-syntax',
      file,
      'Falha na verificação de sintaxe JavaScript.',
      'Corrija o primeiro erro de parser indicado e rode o scanner novamente.',
      detail,
    );
  }
}
const workflows = walk('.github/workflows').filter((file) =>
  /\.ya?ml$/.test(file),
);
const setupNodePattern =
  /uses:\s*actions\/setup-node@[^\s]+[\s\S]{0,250}?node-version:\s*['"]?([^\s'"#]+)/g;
for (const file of workflows) {
  const source = read(file);
  for (const match of source.matchAll(setupNodePattern)) {
    const version = match[1];
    if (
      /^20(?:\.|$)/.test(version) &&
      /node-version-file:\s*['"]?\.nvmrc/.test(source)
    ) {
      add(
        'warning',
        'node-version-drift',
        file,
        'Workflow mistura Node 20 explícito com configuração via .nvmrc.',
        'Padronize a versão Node explicitamente entre os workflows e a versão de desenvolvimento.',
        `node-version: ${version}`,
      );
    }
  }
  const unpinned = [
    ...source.matchAll(/^\s*uses:\s*([^\s]+)@(v\d+|main|master)\s*$/gm),
  ];
  for (const match of unpinned)
    add(
      'warning',
      'unpinned-action',
      file,
      `Action não fixada por SHA: ${match[1]}.`,
      'Fixe a action em um SHA completo e mantenha o comentário da versão.',
      match[0].trim(),
    );
}
const severityRank = { error: 1, warning: 2, info: 3 };
findings.sort(
  (a, b) =>
    severityRank[a.severity] - severityRank[b.severity] ||
    a.file.localeCompare(b.file),
);
const summary = {
  scannedAt: new Date().toISOString(),
  files: {
    manifests: manifests.length,
    javascriptScripts: jsFiles.length,
    workflows: workflows.length,
  },
  findings: findings.length,
  errors: findings.filter((x) => x.severity === 'error').length,
  warnings: findings.filter((x) => x.severity === 'warning').length,
};
const report = {
  schemaVersion: 1,
  scanner: 'Imperio Pro Development Specialist',
  summary,
  findings,
};
fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(
  path.join(outputDir, 'report.json'),
  JSON.stringify(report, null, 2) + '\n',
);
const cell = (value) =>
  String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br>');
const markdown = [
  '# Imperio Pro — Development Specialist Scan',
  '',
  `Generated: ${summary.scannedAt}`,
  '',
  '## Summary',
  '',
  `- Manifests: ${summary.files.manifests}`,
  `- JavaScript scripts syntax-checked: ${summary.files.javascriptScripts}`,
  `- GitHub Actions workflows inspected: ${summary.files.workflows}`,
  `- Errors: ${summary.errors}`,
  `- Warnings: ${summary.warnings}`,
  '',
  '## Correction map',
  '',
  '| Severity | Category | File | Finding | Recommended fix |',
  '|---|---|---|---|---|',
  ...findings.map(
    (x) =>
      `| ${x.severity} | ${cell(x.category)} | ${cell(x.file)} | ${cell(x.message)} | ${cell(x.recommendedFix)} |`,
  ),
  '',
  '## Scope and limits',
  '',
  '- Read-only: the scanner never edits source code, installs dependencies, or triggers workflows.',
  '- Static analysis only: it does not replace TypeScript compilation, tests, CodeQL, platform builds, or review of runtime behavior.',
  '- Warnings require human review; an unpinned action or mixed Node declaration is not automatically proof of a defect.',
  '',
].join('\n');
fs.writeFileSync(path.join(outputDir, 'report.md'), markdown);
console.log(JSON.stringify(summary, null, 2));
console.log(
  `Reports: ${path.relative(root, outputDir)}/report.json and report.md`,
);
if (summary.errors > 0) process.exitCode = 1;
