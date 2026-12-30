#!/usr/bin/env node
/**
 * Development Scanner: read-only repository diagnostics for development and CI.
 * It never installs packages, rewrites source files, or invokes GitHub Actions.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import ts from 'typescript';

const root = process.cwd();
const rel = (file) => path.relative(root, file).split(path.sep).join('/');
const args = new Set(process.argv.slice(2));
const ci = args.has('--ci');
const outputDir = path.join(root, 'artifacts', 'development-scan');
const ignored = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage', '.next', 'vendor', 'out']);
const findings = [];
const counts = { error: 0, warning: 0, info: 0 };
const rel = (file) => path.relative(root, file).split(path.sep).join('/');
const add = (severity, code, file, line, message, fix) => {
  findings.push({ severity, code, file: file ? rel(file) : '', line: line || null, message, recommendedFix: fix });
  counts[severity] += 1;
};
function walk(dir, output = []) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return output; }
  for (const entry of entries) {
    if (entry.isDirectory() && ignored.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, output);
    else output.push(full);
  }
  return output;
}
function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (error) { add('error', 'INVALID_JSON', file, null, error.message, 'Corrija a sintaxe JSON e valide novamente.'); return null; }
}
function lineOf(source, node) { return source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1; }
function resolveRelative(file, specifier) {
  const base = path.resolve(path.dirname(file), specifier);
  const candidates = [base];
  for (const ext of ['.ts','.tsx','.mts','.cts','.js','.jsx','.mjs','.cjs','.json']) candidates.push(base + ext);
  for (const ext of ['.ts','.tsx','.mts','.cts','.js','.jsx','.mjs','.cjs']) candidates.push(path.join(base, 'index' + ext));
  return candidates.some(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
}
const packageFile = path.join(root, 'package.json');
const manifest = readJson(packageFile);
if (!manifest) add('error','ROOT_MANIFEST_MISSING',packageFile,null,'Não foi possível ler o package.json raiz.','Restaure o manifesto válido.');
const packageFiles = [packageFile, ...walk(path.join(root,'packages')).filter(file => path.basename(file) === 'package.json')];
const manifests = packageFiles.filter(file => fs.existsSync(file)).map(file => ({ file, data: readJson(file) })).filter(x => x.data);
const workspaceNames = new Map();
for (const item of manifests) {
  const name = item.data.name;
  if (!name) add('error','PACKAGE_NAME_MISSING',item.file,null,'Pacote sem campo name.','Defina um nome único no package.json.');
  else if (workspaceNames.has(name)) add('error','DUPLICATE_PACKAGE_NAME',item.file,null,'Nome de pacote duplicado: '+name,'Renomeie um dos pacotes.');
  else workspaceNames.set(name,item.file);
  for (const [script, command] of Object.entries(item.data.scripts || {})) {
    if (typeof command !== 'string') continue;
    const pattern = /(?:^|[;&|]\s*)node\s+(?:\.\/)?(scripts\/[\w./-]+\.(?:js|mjs|cjs))/g;
    for (const match of command.matchAll(pattern)) {
      const target = path.resolve(root, match[1]);
      if (!fs.existsSync(target)) add('error','SCRIPT_TARGET_MISSING',item.file,null,'Script "'+script+'" aponta para arquivo inexistente: '+match[1],'Corrija o caminho ou restaure o arquivo referenciado.');
    }
  }
}
if (manifest?.engines?.node) {
  const minimum = Number(String(manifest.engines.node).match(/(?:>=|>|\^|~)?\s*(\d+)/)?.[1]);
  const workflows = walk(path.join(root,'.github','workflows')).filter(file => /\.ya?ml$/i.test(file));
  for (const file of workflows) {
    const content = fs.readFileSync(file,'utf8');
    const matches = [...content.matchAll(/node-version\s*:\s*['"]?(\d+)(?:\.\d+)?/g)];
    for (const match of matches) {
      if (minimum && Number(match[1]) < minimum) add('error','NODE_VERSION_BELOW_ENGINE',file,content.slice(0,match.index).split('\n').length,'Workflow usa Node '+match[1]+', abaixo de engines.node '+manifest.engines.node+'.','Alinhe setup-node com a versão mínima suportada pelo projeto.');
    }
  }
}
const sourceFiles = walk(root).filter(file => /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/i.test(file) && !file.endsWith('.d.ts'));
for (const file of sourceFiles) {
  const text = fs.readFileSync(file,'utf8');
  const ext = path.extname(file).toLowerCase();
  const kind = ext === '.tsx' || ext === '.jsx' ? ts.ScriptKind.TSX : ext === '.js' || ext === '.mjs' || ext === '.cjs' ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,kind);
  for (const diagnostic of source.parseDiagnostics || []) {
    const pos = diagnostic.start ?? 0;
    const line = source.getLineAndCharacterOfPosition(pos).line + 1;
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText,' ');
    add('error','SYNTAX_ERROR',file,line,message,'Corrija o erro de parsing antes de executar testes ou build.');
  }
  function visit(node) {
    let specifier = null;
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) specifier = node.moduleSpecifier.text;
    else if (ts.isCallExpression(node) && node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0]) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) specifier = node.arguments[0].text;
    if (specifier && (specifier.startsWith('./') || specifier.startsWith('../')) && !resolveRelative(file,specifier)) {
      add('warning','RELATIVE_IMPORT_UNRESOLVED',file,lineOf(source,node),'Import relativo não resolvido pelo scanner: '+specifier,'Confirme se o arquivo existe ou se o caminho depende de alias/geração de código.');
    }
    ts.forEachChild(node,visit);
  }
  visit(source);
}
const workflows = walk(path.join(root,'.github','workflows')).filter(file => /\.ya?ml$/i.test(file));
for (const file of workflows) {
  const text = fs.readFileSync(file,'utf8');
  if (!/^name\s*:/m.test(text)) add('warning','WORKFLOW_NAME_MISSING',file,1,'Workflow sem campo name explícito.','Adicione um nome para facilitar a identificação no Actions.');
  if (/uses:\s*[^\s@]+@v\d+(?:\.\d+)?\s*(?:#.*)?$/m.test(text)) add('warning','ACTION_NOT_SHA_PINNED',file,null,'Há action referenciada por tag mutável, não por SHA completo.','Fixe a action em SHA completo e mantenha o comentário da versão.');
}
const severityRank = { error: 0, warning: 1, info: 2 };
findings.sort((a,b) => severityRank[a.severity] - severityRank[b.severity] || a.file.localeCompare(b.file) || (a.line||0)-(b.line||0));
const report = { schemaVersion:1, generatedAt:new Date().toISOString(), repository:path.basename(root), mode:ci?'ci':'development', summary:{filesScanned:sourceFiles.length,packagesScanned:manifests.length,workflowsScanned:workflows.length,...counts,total:findings.length}, findings };
fs.mkdirSync(outputDir,{recursive:true});
fs.writeFileSync(path.join(outputDir,'report.json'),JSON.stringify(report,null,2)+'\n');
const md = ['# Development Scanner Report','', 'Generated: '+report.generatedAt,'','## Summary','',...Object.entries(report.summary).map(([key,value])=>'- '+key+': '+value),'','## Findings','',
  '| Severity | Code | File:line | Finding | Recommended fix |','|---|---|---|---|---|',
  ...findings.map(x=>'| '+x.severity.toUpperCase()+' | '+x.code+' | '+(x.file+(x.line?':'+x.line:'' )).replace(/\|/g,'\\|')+' | '+x.message.replace(/\|/g,'\\|')+' | '+x.recommendedFix.replace(/\|/g,'\\|')+' |'),'',
  '## Scope and limitations','','- Read-only static analysis: it does not change source code, install dependencies, or execute application code.','- Relative imports that depend on TypeScript path aliases or generated files may need manual confirmation.','- This scanner complements, and does not replace, build, typecheck, tests, CodeQL, or platform-specific CI.',''].join('\n');
fs.writeFileSync(path.join(outputDir,'report.md'),md);
console.log(JSON.stringify(report.summary,null,2));
console.log('Reports: '+rel(path.join(outputDir,'report.md'))+' and '+rel(path.join(outputDir,'report.json')));
if (ci && counts.error > 0) process.exitCode = 1;
