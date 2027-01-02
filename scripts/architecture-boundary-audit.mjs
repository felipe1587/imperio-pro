#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import ts from 'typescript';

const root = process.cwd();
const packagesRoot = path.join(root, 'packages');
const outputDir = path.join(root, 'artifacts', 'architecture');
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
  packageNames = new Map(),
  edges = new Map(),
  violations = [];
const rel = (file) => path.relative(root, file).split(path.sep).join('/');
function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (item.isDirectory() && ignored.has(item.name)) continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) walk(full, out);
    else if (extensions.includes(path.extname(item.name))) out.push(full);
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
function addViolation(kind, file, specifier, detail, severity = 'error') {
  violations.push({ kind, severity, file: rel(file), specifier, detail });
}
function resolveLocal(file, specifier) {
  const base = path.resolve(path.dirname(file), specifier);
  const candidates = [base];
  for (const ext of extensions)
    candidates.push(base + ext, path.join(base, 'index' + ext));
  return candidates.find(
    (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
  );
}
function imports(source) {
  const found = [];
  function visit(node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    )
      found.push(node.moduleSpecifier.text);
    if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node) &&
      node.moduleReference.expression &&
      ts.isStringLiteral(node.moduleReference.expression)
    )
      found.push(node.moduleReference.expression.text);
    if (
      ts.isCallExpression(node) &&
      node.arguments.length === 1 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      if (
        node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require')
      )
        found.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return found;
}
function addEdge(from, to, file, specifier) {
  if (!edges.has(from)) edges.set(from, new Map());
  const targets = edges.get(from);
  if (!targets.has(to)) targets.set(to, []);
  targets.get(to).push({ file: rel(file), specifier });
}
function findCycles() {
  const state = new Map(),
    stack = [],
    found = new Set();
  function visit(node) {
    state.set(node, 1);
    stack.push(node);
    for (const next of edges.get(node)?.keys() || []) {
      if (!modules.has(next)) continue;
      const targetName = modules.get(next).name;
      const sourceInfo = modules.get(node);
      if (
        sourceInfo.devDeclared.has(targetName) &&
        !sourceInfo.runtimeDeclared.has(targetName)
      )
        continue;
      if (!state.has(next)) visit(next);
      else if (state.get(next) === 1) {
        const index = stack.indexOf(next);
        found.add(stack.slice(index).concat(next).join(' -> '));
      }
    }
    stack.pop();
    state.set(node, 2);
  }
  for (const name of modules.keys()) if (!state.has(name)) visit(name);
  return [...found];
}
if (!fs.existsSync(packagesRoot))
  throw new Error('packages directory not found');
for (const dir of fs
  .readdirSync(packagesRoot, { withFileTypes: true })
  .filter((x) => x.isDirectory())) {
  const manifestPath = path.join(packagesRoot, dir.name, 'package.json');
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
  const devDeclared = new Set(Object.keys(manifest.devDependencies || {}));
  const runtimeDeclared = new Set(
    ['dependencies', 'peerDependencies', 'optionalDependencies'].flatMap(
      (section) => Object.keys(manifest[section] || {}),
    ),
  );
  const info = {
    key: dir.name,
    name: manifest.name,
    root: 'packages/' + dir.name,
    declared,
    devDeclared,
    runtimeDeclared,
  };
  modules.set(dir.name, info);
  packageNames.set(manifest.name, info);
}
const allowed = config.allowedDependencies || {};
for (const file of [...modules.values()].flatMap((info) =>
  walk(path.join(root, info.root)),
)) {
  const from = owner(file),
    info = modules.get(from);
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    /\.(tsx|jsx)$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  for (const specifier of imports(source)) {
    if (specifier.startsWith('.') || specifier.startsWith('/')) {
      const resolved = resolveLocal(file, specifier);
      if (resolved) {
        const to = owner(resolved);
        if (to && to !== from) {
          addEdge(from, to, file, specifier);
          addViolation(
            'cross-package-relative-import',
            file,
            specifier,
            'Relative import crosses package boundary ' +
              from +
              ' -> ' +
              to +
              '; use the public workspace package entry.',
          );
        }
      }
      continue;
    }
    let target = null;
    for (const [name, targetInfo] of packageNames) {
      if (specifier === name || specifier.startsWith(name + '/')) {
        target = { name, info: targetInfo };
        break;
      }
    }
    if (!target || target.info.key === from) continue;
    const to = target.info.key;
    addEdge(from, to, file, specifier);
    if (!info.declared.has(target.name))
      addViolation(
        'undeclared-workspace-dependency',
        file,
        specifier,
        from +
          ' imports ' +
          target.name +
          ' but does not declare it in package.json.',
      );
    if (!(allowed[from] || []).includes(to))
      addViolation(
        'forbidden-boundary-crossing',
        file,
        specifier,
        'Policy does not permit workspace dependency ' +
          from +
          ' -> ' +
          to +
          '.',
      );
    if (specifier !== target.name)
      addViolation(
        'deep-workspace-import',
        file,
        specifier,
        'Import bypasses the public entry of ' +
          target.name +
          '; review a supported subpath if required.',
        'warning',
      );
  }
}
const cycles = findCycles();
for (const cycle of cycles)
  addViolation(
    'workspace-dependency-cycle',
    packagesRoot,
    cycle,
    'Dependency cycle: ' + cycle,
  );
const edgeList = [];
for (const [from, targets] of edges)
  for (const [to, locations] of targets)
    edgeList.push({ from, to, count: locations.length, locations });
edgeList.sort(
  (a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to),
);
const report = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  repository: config.repository || 'imperio-pro',
  modules: [...modules.values()].map((x) => ({
    key: x.key,
    name: x.name,
    root: x.root,
    declaredDependencies: [...x.declared].sort(),
  })),
  allowedDependencies: allowed,
  edges: edgeList,
  cycles,
  summary: {
    modules: modules.size,
    crossModuleEdges: edgeList.length,
    importSites: edgeList.reduce((sum, edge) => sum + edge.count, 0),
    errors: violations.filter((x) => x.severity === 'error').length,
    warnings: violations.filter((x) => x.severity === 'warning').length,
    cycles: cycles.length,
  },
  violations,
};
fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(
  path.join(outputDir, 'architecture-map.json'),
  JSON.stringify(report, null, 2) + '\n',
);
const dot = ['digraph workspace {', '  rankdir=LR;', '  node [shape=box];']
  .concat([...modules.keys()].map((x) => '  "' + x + '";'))
  .concat(
    edgeList.map(
      (x) =>
        '  "' +
        x.from +
        '" -> "' +
        x.to +
        '" [label="' +
        x.count +
        ' imports"];',
    ),
    '}',
  )
  .join('\n');
fs.writeFileSync(path.join(outputDir, 'architecture-map.dot'), dot + '\n');
const lines = [
  '# Architecture boundary audit',
  '',
  'Generated: ' + report.generatedAt,
  '',
  '## Summary',
  '',
  '- Workspace modules: ' + report.summary.modules,
  '- Cross-module edges: ' + report.summary.crossModuleEdges,
  '- Import sites: ' + report.summary.importSites,
  '- Errors: ' + report.summary.errors,
  '- Warnings: ' + report.summary.warnings,
  '- Dependency cycles: ' + report.summary.cycles,
  '',
  '## Module dependency map',
  '',
  '| Source module | Target module | Import sites |',
  '|---|---|---:|',
];
for (const edge of edgeList)
  lines.push('| ' + edge.from + ' | ' + edge.to + ' | ' + edge.count + ' |');
lines.push('', '## Findings', '');
if (violations.length) {
  for (const item of violations)
    lines.push(
      '- **' +
        item.severity.toUpperCase() +
        ' · ' +
        item.kind +
        '** — ' +
        item.file +
        ' · ' +
        item.specifier +
        ': ' +
        item.detail,
    );
} else lines.push('No boundary violations detected.');
lines.push('', '## Allowed dependency directions', '');
for (const [from, targets] of Object.entries(allowed))
  lines.push(
    '- ' +
      from +
      ' may depend on: ' +
      (targets.length ? targets.join(', ') : 'no workspace package') +
      '.',
  );
lines.push('', 'Generated by scripts/architecture-boundary-audit.mjs.');
fs.writeFileSync(
  path.join(outputDir, 'architecture-map.md'),
  lines.join('\n') + '\n',
);
console.log(JSON.stringify(report.summary, null, 2));
console.log(
  'Architecture report: ' +
    path.relative(root, path.join(outputDir, 'architecture-map.md')),
);
if (report.summary.errors) {
  console.error(
    'Architecture audit failed with ' + report.summary.errors + ' error(s).',
  );
  process.exitCode = 1;
}
