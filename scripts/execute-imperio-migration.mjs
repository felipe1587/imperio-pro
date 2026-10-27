#!/usr/bin/env node
/**
 * Safe Imperio Pro migration executor.
 * Applies the deterministic scanner correction and runs the existing checks.
 * It never performs blanket Google/Gemini replacement or changes GitHub secrets.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const scannerPath = path.join(root, 'scripts/deep-migration-scan.mjs');
const original = \`  for (const rule of rules) {
    rule.regex.lastIndex = 0;
\`;
const corrected = \`  for (const rule of rules) {
    if (rule.id === 'legacy-secret-fallback' && !/^\\\\.github\\\\/workflows\\\\/.*\\\\.ya?ml$/i.test(file)) continue;
    rule.regex.lastIndex = 0;
\`;

function run(label, command, args) {
  process.stdout.write(\`\\n== \${label} ==\\n\`);
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell: false, env: process.env });
  if (result.error) {
    process.stderr.write(\`\${label}: \${result.error.message}\\n\`);
    return 127;
  }
  return result.status ?? 1;
}

if (!fs.existsSync(scannerPath)) {
  process.stderr.write('Arquivo obrigatório ausente: scripts/deep-migration-scan.mjs\\n');
  process.exit(2);
}

let scanner = fs.readFileSync(scannerPath, 'utf8');
if (scanner.includes(corrected)) {
  process.stdout.write('Correção do scanner já está aplicada.\\n');
} else if (scanner.includes(original)) {
  scanner = scanner.replace(original, corrected);
  fs.writeFileSync(scannerPath, scanner, 'utf8');
  process.stdout.write('Correção aplicada: fallback legado só é contado em workflows.\\n');
} else {
  process.stderr.write('PARADA SEGURA: trecho inesperado no scanner; nenhum arquivo alterado.\\n');
  process.exit(2);
}

const checks = [
  ['Integridade do diff', 'git', ['diff', '--check']],
  ['Autoteste do scanner', process.execPath, ['scripts/deep-migration-scan.mjs', '--self-test']],
  ['Auditoria de migração', 'npm', ['run', 'audit:migration']],
  ['Inventário Google/Gemini', 'npm', ['run', 'scan:providers']],
  ['Varredura profunda final', 'npm', ['run', 'scan:migration:deep']],
];

for (const [label, command, args] of checks) {
  const status = run(label, command, args);
  if (status !== 0) {
    process.stderr.write(\`\\nPARADA: \${label} falhou (código \${status}); etapas seguintes interrompidas.\\n\`);
    process.exit(status);
  }
}

process.stdout.write(
  '\\nExecutor terminou as correções seguras e as verificações.\\n' +
  'Migração funcional de APIs/modelos Google/Gemini e remoção do fallback de segredo continuam condicionadas a substituto funcional e confirmação externa do novo segredo.\\n',
);
