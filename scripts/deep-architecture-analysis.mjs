#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';

const root = process.cwd();
const packagesRoot = path.join(root, 'packages');
const outDir = path.join(root, 'artifacts', 'architecture');
const config = JSON.parse(
  fs.readFileSync(path.join(root, 'architecture-boundaries.json'), 'utf8'),
);
const extensions = [
  '.ts',
  '.tsx',
  '.mts',
  '.cts',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
];
const ignored = new Set([
  'node_modules',
  'dist',
  'coverage',
  '.git',
  'build',
  'out',
  'vendor',
]);
const modules = new Map(),
  packageByName = new Map(),
  dependencyEdges = new Map(),
  runtimeDependencyEdges = new Map(),
  findings = [];
const callTraces = [];
const rel = (file) => path.relative(root, file).split(path.sep).join('/');
const addFinding = (
  layer,
  kind,
  severity,
  file,
  line,
  detail,
  recommendation,
  evidence = '',
) =>
  findings.push({
    layer,
    kind,
    severity,
    file: file ? rel(file) : '',
    line: line || null,
    detail,
    recommendation,
    evidence,
  });
function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && ignored.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (extensions.includes(path.extname(entry.name))) out.push(full);
  }
  return out;
}
function owner(file) {
  const relative = path.relative(packagesRoot, file);
  if (
    relative === '..' ||
    relative.startsWith('..' + path.sep) ||
    path.isAbsolute(relative)
  )
    return null;
  const parts = relative.split(path.sep);
  return parts.length > 1 ? parts[0] : null;
}
function addEdge(from, to, file, specifier) {
  if (!dependencyEdges.has(from)) dependencyEdges.set(from, new Map());
  const targets = dependencyEdges.get(from);
  if (!targets.has(to)) targets.set(to, []);
  targets.get(to).push({ file: rel(file), specifier });
}
function addRuntimeEdge(from, to) {
  if (!runtimeDependencyEdges.has(from))
    runtimeDependencyEdges.set(from, new Set());
  runtimeDependencyEdges.get(from).add(to);
}
function resolveFile(base) {
  const candidates = [base];
  for (const ext of extensions)
    candidates.push(base + ext, path.join(base, 'index' + ext));
  return candidates.find(
    (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
  );
}
function resolveRelative(file, specifier) {
  return resolveFile(path.resolve(path.dirname(file), specifier));
}
function importsFrom(source) {
  const found = [];
  function visit(node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      found.push({ specifier: node.moduleSpecifier.text, node });
    } else if (
      ts.isCallExpression(node) &&
      node.arguments.length === 1 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      if (
        node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require')
      ) {
        found.push({ specifier: node.arguments[0].text, node });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return found;
}
function lineOf(source, node) {
  return source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
}
function packageTarget(specifier) {
  for (const [name, info] of packageByName) {
    if (specifier === name || specifier.startsWith(name + '/'))
      return {
        name,
        info,
        subpath: specifier.slice(name.length).replace(/^\//, ''),
      };
  }
  return null;
}
function namedImports(node) {
  const result = [];
  if (!node.importClause) return result;
  if (node.importClause.name)
    result.push({ imported: 'default', local: node.importClause.name.text });
  const bindings = node.importClause.namedBindings;
  if (bindings && ts.isNamedImports(bindings)) {
    for (const element of bindings.elements)
      result.push({
        imported: (element.propertyName || element.name).text,
        local: element.name.text,
      });
  }
  return result;
}
function publicEntry(info) {
  const candidates = [
    info.manifest.types,
    info.manifest.typings,
    info.manifest.source,
    info.manifest.module,
    info.manifest.main,
    'src/index.ts',
    'src/index.tsx',
    'index.ts',
    'index.tsx',
  ].filter((x) => typeof x === 'string');
  for (const candidate of candidates) {
    const resolved = resolveFile(path.resolve(root, info.root, candidate));
    if (resolved) return resolved;
  }
  return null;
}
function exportedNames(file) {
  if (!file) return null;
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const names = new Set();
  for (const statement of source.statements) {
    if (
      (ts.isFunctionDeclaration(statement) ||
        ts.isClassDeclaration(statement) ||
        ts.isInterfaceDeclaration(statement) ||
        ts.isTypeAliasDeclaration(statement) ||
        ts.isEnumDeclaration(statement)) &&
      statement.name &&
      statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    )
      names.add(statement.name.text);
    if (
      ts.isVariableStatement(statement) &&
      statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      for (const declaration of statement.declarationList.declarations)
        if (ts.isIdentifier(declaration.name)) names.add(declaration.name.text);
    }
    if (
      ts.isExportDeclaration(statement) &&
      statement.exportClause &&
      ts.isNamedExports(statement.exportClause)
    ) {
      for (const element of statement.exportClause.elements)
        names.add(element.name.text);
    }
  }
  return names;
}
function gitChangedFiles() {
  const candidates = [];
  if (process.env.GITHUB_BASE_REF)
    candidates.push([
      'diff',
      '--name-only',
      'origin/' + process.env.GITHUB_BASE_REF + '...HEAD',
    ]);
  candidates.push(['diff', '--name-only', 'HEAD~1', 'HEAD']);
  for (const args of candidates) {
    try {
      return execFileSync('git', args, {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      })
        .split(/\r?\n/)
        .filter(Boolean);
    } catch {
      // Sem base git comparável: segue sem lista de arquivos alterados.
    }
  }
  return [];
}
if (!fs.existsSync(packagesRoot))
  throw new Error('packages directory not found');
for (const entry of fs
  .readdirSync(packagesRoot, { withFileTypes: true })
  .filter((x) => x.isDirectory())) {
  const manifestPath = path.join(packagesRoot, entry.name, 'package.json');
  if (!fs.existsSync(manifestPath)) continue;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const declared = new Set(
    [
      'dependencies',
      'devDependencies',
      'peerDependencies',
      'optionalDependencies',
    ].flatMap((section) => Object.keys(manifest[section] || {})),
  );
  const runtimeDeclared = new Set(
    ['dependencies', 'peerDependencies', 'optionalDependencies'].flatMap(
      (section) => Object.keys(manifest[section] || {}),
    ),
  );
  const info = {
    key: entry.name,
    name: manifest.name,
    root: 'packages/' + entry.name,
    manifest,
    declared,
    runtimeDeclared,
  };
  modules.set(entry.name, info);
  if (manifest.name) packageByName.set(manifest.name, info);
}
for (const file of [...modules.values()].flatMap((info) =>
  walk(path.join(root, info.root)),
)) {
  const from = owner(file);
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    /\.(tsx|jsx)$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const imported = importsFrom(source);
  const localBindings = new Map();
  for (const entry of imported) {
    const { specifier, node } = entry;
    if (specifier.startsWith('.') || specifier.startsWith('/')) {
      const targetFile = resolveRelative(file, specifier);
      const to = targetFile ? owner(targetFile) : null;
      if (to && to !== from) {
        addEdge(from, to, file, specifier);
        if (modules.get(from)?.runtimeDeclared.has(modules.get(to)?.name))
          addRuntimeEdge(from, to);
      }
      if (!targetFile)
        addFinding(
          2,
          'unresolved-relative-import',
          'warning',
          file,
          lineOf(source, node),
          'Relative import could not be resolved by the static resolver.',
          'Check extension, tsconfig aliases, generated files, and runtime resolver configuration.',
          specifier,
        );
      continue;
    }
    const target = packageTarget(specifier);
    if (!target || target.info.key === from) continue;
    addEdge(from, target.info.key, file, specifier);
    if (modules.get(from)?.runtimeDeclared.has(target.name))
      addRuntimeEdge(from, target.info.key);
    if (ts.isImportDeclaration(node)) {
      for (const binding of namedImports(node))
        localBindings.set(binding.local, {
          target: target.info.key,
          imported: binding.imported,
          specifier,
          node,
        });
    }
    const publicExports = target.info.manifest.exports;
    if (
      target.subpath &&
      publicExports &&
      !Object.prototype.hasOwnProperty.call(
        publicExports,
        './' + target.subpath,
      ) &&
      !Object.prototype.hasOwnProperty.call(publicExports, './*')
    ) {
      addFinding(
        2,
        'unexported-package-subpath',
        'error',
        file,
        lineOf(source, node),
        'Import uses subpath ' +
          specifier +
          ' which is not declared in the target package exports map.',
        'Expose a stable public subpath in the target exports map or import through its documented package entry.',
        specifier,
      );
    }
    if (ts.isImportDeclaration(node)) {
      const entryFile = publicEntry(target.info);
      const exports = exportedNames(entryFile);
      if (exports)
        for (const binding of namedImports(node)) {
          if (
            binding.imported !== 'default' &&
            !exports.has(binding.imported) &&
            !target.subpath
          ) {
            addFinding(
              2,
              'missing-public-export',
              'warning',
              file,
              lineOf(source, node),
              'Consumer imports ' +
                binding.imported +
                ' from ' +
                target.name +
                ', but its detected public entry does not export that name.',
              'Export the symbol deliberately from the package entry or change the consumer to a supported API.',
              binding.imported,
            );
          }
        }
    }
  }
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const binding = localBindings.get(node.expression.text);
      if (binding)
        callTraces.push({
          from,
          to: binding.target,
          symbol: binding.imported,
          call: node.expression.text,
          file: rel(file),
          line: lineOf(source, node),
          importSpecifier: binding.specifier,
        });
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
const cycles = [],
  state = new Map(),
  stack = [];
function visitGraph(node) {
  state.set(node, 1);
  stack.push(node);
  for (const next of runtimeDependencyEdges.get(node) || []) {
    if (!modules.has(next)) continue;
    if (!state.has(next)) visitGraph(next);
    else if (state.get(next) === 1) {
      const i = stack.indexOf(next),
        cycle = stack.slice(i).concat(next).join(' -> ');
      if (!cycles.includes(cycle)) cycles.push(cycle);
    }
  }
  stack.pop();
  state.set(node, 2);
}
for (const name of modules.keys()) if (!state.has(name)) visitGraph(name);
for (const cycle of cycles)
  addFinding(
    1,
    'workspace-dependency-cycle',
    'error',
    null,
    null,
    'Workspace dependency cycle: ' + cycle,
    'Move shared contracts to a lower-level package or introduce an explicit interface boundary.',
    cycle,
  );

const changedFiles = gitChangedFiles();
const changedModules = [
  ...new Set(
    changedFiles
      .map((file) => {
        const match = file.match(/^packages\/([^/]+)\//);
        return match ? match[1] : null;
      })
      .filter(Boolean),
  ),
];
const reverse = new Map();
for (const [from, targets] of dependencyEdges)
  for (const to of targets.keys()) {
    if (!reverse.has(to)) reverse.set(to, new Set());
    reverse.get(to).add(from);
  }
const impacted = new Set(changedModules),
  queue = [...changedModules];
while (queue.length) {
  const current = queue.shift();
  for (const dependent of reverse.get(current) || [])
    if (!impacted.has(dependent)) {
      impacted.add(dependent);
      queue.push(dependent);
    }
}
const impact = [...impacted].map((module) => ({
  module,
  changed: changedModules.includes(module),
  reason: changedModules.includes(module)
    ? 'contains changed files'
    : 'depends transitively on a changed module',
  suggestedTests: walk(path.join(root, 'packages', module))
    .filter((file) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(file))
    .map(rel)
    .slice(0, 100),
}));
const edgeList = [];
for (const [from, targets] of dependencyEdges)
  for (const [to, locations] of targets)
    edgeList.push({ from, to, count: locations.length, locations });
edgeList.sort(
  (a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to),
);
const rank = { error: 1, warning: 2, info: 3 };
findings.sort(
  (a, b) =>
    rank[a.severity] - rank[b.severity] ||
    a.layer - b.layer ||
    a.file.localeCompare(b.file),
);
const correctionMap = findings.map((item, index) => ({
  id: 'ARCH-' + String(index + 1).padStart(4, '0'),
  priority:
    item.severity === 'error'
      ? 'P1'
      : item.severity === 'warning'
        ? 'P2'
        : 'P3',
  layer: item.layer,
  kind: item.kind,
  file: item.file,
  line: item.line,
  problem: item.detail,
  recommendedFix: item.recommendation,
  evidence: item.evidence,
  status: 'needs-review',
}));
const report = {
  schemaVersion: 2,
  generatedAt: new Date().toISOString(),
  repository: config.repository || 'imperio-pro',
  analysisLayers: [
    'static cross-module call traces',
    'public contract and export checks',
    'reverse dependency impact',
    'ranked correction map',
  ],
  summary: {
    modules: modules.size,
    dependencyEdges: edgeList.length,
    staticCallTraces: callTraces.length,
    changedFiles: changedFiles.length,
    changedModules: changedModules.length,
    impactedModules: impact.length,
    findings: findings.length,
    errors: findings.filter((x) => x.severity === 'error').length,
    warnings: findings.filter((x) => x.severity === 'warning').length,
    dependencyCycles: cycles.length,
  },
  modules: [...modules.values()].map((x) => ({
    key: x.key,
    name: x.name,
    root: x.root,
  })),
  dependencyEdges: edgeList,
  callTraces,
  cycles,
  changedFiles,
  changedModules,
  impact,
  findings,
  correctionMap,
};
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, 'deep-analysis.json'),
  JSON.stringify(report, null, 2) + '\n',
);
const markdownCell = (value) =>
  String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br>');
const lines = [
  '# Deep architecture analysis',
  '',
  'Generated: ' + report.generatedAt,
  '',
  '## Summary',
  '',
  ...Object.entries(report.summary).map(
    ([key, value]) => '- ' + key + ': ' + value,
  ),
  '',
  '## 1. Static cross-module traces',
  '',
  '| Caller module | Target module | Symbol | Source | Line |',
  '|---|---|---|---|---:|',
  ...callTraces.map(
    (x) =>
      '| ' +
      x.from +
      ' | ' +
      x.to +
      ' | ' +
      x.symbol +
      ' | ' +
      x.file +
      ' | ' +
      x.line +
      ' |',
  ),
  '',
  '## 2. Contract and export findings',
  '',
  ...findings
    .filter((x) => x.layer === 2)
    .map(
      (x) =>
        '- **' +
        x.severity.toUpperCase() +
        '** ' +
        x.file +
        ':' +
        x.line +
        ' ' +
        x.detail +
        ' Fix: ' +
        x.recommendation,
    ),
  '',
  '## 3. Change impact',
  '',
  'Changed modules: ' + (changedModules.join(', ') || 'not detected'),
  '',
  '| Module | Impact reason | Suggested test files |',
  '|---|---|---|',
  ...impact.map(
    (x) =>
      '| ' +
      x.module +
      ' | ' +
      x.reason +
      ' | ' +
      (x.suggestedTests.length
        ? x.suggestedTests.join(', ')
        : 'No colocated tests detected') +
      ' |',
  ),
  '',
  '## 4. Correction map',
  '',
  '| ID | Priority | Layer | File:line | Finding | Recommended correction |',
  '|---|---|---:|---|---|---|',
  ...correctionMap.map(
    (x) =>
      '| ' +
      x.id +
      ' | ' +
      x.priority +
      ' | ' +
      x.layer +
      ' | ' +
      markdownCell(x.file + (x.line ? ':' + x.line : '')) +
      ' | ' +
      markdownCell(x.problem) +
      ' | ' +
      markdownCell(x.recommendedFix) +
      ' |',
  ),
  '',
  '## Limitations',
  '',
  '- Static traces do not prove runtime execution and cannot see reflection, generated code, or opaque external calls.',
  '- Contract checks use package manifests and statically detectable public-entry exports.',
  '- Impact uses the PR base diff when available; otherwise it falls back to the last commit.',
  '- No production source is automatically rewritten by this audit.',
  '',
];
fs.writeFileSync(path.join(outDir, 'deep-analysis.md'), lines.join('\n'));
console.log(JSON.stringify(report.summary, null, 2));
console.log(
  'Deep report: ' + path.relative(root, path.join(outDir, 'deep-analysis.md')),
);
