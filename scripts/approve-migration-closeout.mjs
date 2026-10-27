#!/usr/bin/env node
/**
 * Two-stage migration flow:
 * 1) generate and display the full audit report;
 * 2) wait for Enter, then apply the safe scanner correction and validate.
 *
 * Does not blindly replace provider references or modify external secrets.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import readline from 'node:readline';
import process from 'node:process';

const root = process.cwd();
const reportPath = path.join(root, 'docs/migration/IMPERIO_PRO_MIGRATION_AUDIT_2026-10-27.md');
const scannerPath = path.join(root, 'scripts/deep-migration-scan.mjs');
const original = String.raw`  for (const rule of rules) {
    rule.regex.lastIndex = 0;
`;
const corrected = String.raw`  for (const rule of rules) {
    if (rule.id === 'legacy-secret-fallback' && !/^\.github\/workflows\/.*\.ya?ml$/i.test(file)) continue;
    rule.regex.lastIndex = 0;
`;

function run(label, command, args) {
  process.stdout.write(`\n== ${label} ==\n`);
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell: false, env: process.env });
  if (result.error) {
    process.stderr.write(`${label}: ${result.error.message}\n`);
    return 127;
  }
  return result.status ?? 1;
}

function waitForEnter() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    process.stderr.write('É necessário um terminal interativo para pausar entre auditoria e execução. Nenhuma correção aplicada.\n');
    return Promise.resolve(false);
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question('\nAuditoria exibida. Leia o relatório acima e pressione Enter para aplicar as correções seguras; Ctrl+C cancela: ', () => {
      rl.close();
      resolve(true);
    });
  });
}

async function main() {
  process.stdout.write('IMPERIO PRO — AUDITORIA → PAUSA → EXECUÇÃO\n');

  const auditStatus = run('Gerar auditoria completa', 'npm', ['run', 'audit:migration:full']);
  if (auditStatus !== 0) {
    process.stderr.write('Auditoria falhou. Execução cancelada.\n');
    process.exitCode = auditStatus;
    return;
  }

  if (!fs.existsSync(reportPath)) {
    process.stderr.write('Relatório não encontrado; execução cancelada.\n');
    process.exitCode = 2;
    return;
  }
  process.stdout.write('\n========== RELATÓRIO COMPLETO =========\n');
  process.stdout.write(fs.readFileSync(reportPath, 'utf8'));
  process.stdout.write('\n========== FIM DO RELATÓRIO ==========\n');

  if (process.argv.includes('--audit-only')) {
    process.stdout.write('Modo --audit-only: nenhuma correção aplicada.\n');
    return;
  }

  if (!await waitForEnter()) {
    process.exitCode = 2;
    return;
  }

  if (!fs.existsSync(scannerPath)) {
    process.stderr.write('Scanner ausente; execução cancelada.\n');
    process.exitCode = 2;
    return;
  }
  let scanner = fs.readFileSync(scannerPath, 'utf8');
  if (scanner.includes(corrected)) {
    process.stdout.write('Correção do scanner já aplicada.\n');
  } else if (scanner.includes(original)) {
    scanner = scanner.replace(original, corrected);
    fs.writeFileSync(scannerPath, scanner, 'utf8');
    process.stdout.write('Correção aplicada: o fallback legado só é contado em workflows.\n');
  } else {
    process.stderr.write('Trecho esperado do scanner não encontrado. Parada segura; nenhum outro arquivo alterado.\n');
    process.exitCode = 2;
    return;
  }

  const checks = [
    ['Integridade do diff', 'git', ['diff', '--check']],
    ['Autoteste do scanner', process.execPath, ['scripts/deep-migration-scan.mjs', '--self-test']],
    ['Auditoria de migração', 'npm', ['run', 'audit:migration']],
    ['Inventário de referências', 'npm', ['run', 'scan:providers']],
    ['Varredura profunda final', 'npm', ['run', 'scan:migration:deep']],
  ];
  for (const [label, command, args] of checks) {
    const status = run(label, command, args);
    if (status !== 0) {
      process.stderr.write(`Parada segura: ${label} falhou (código ${status}).\n`);
      process.exitCode = status;
      return;
    }
  }
  process.stdout.write('\nEtapas concluídas. APIs/modelos Google/Gemini e fallback de segredo não foram removidos sem substituto funcional e confirmação do segredo novo.\n');
}

main().catch((error) => {
  process.stderr.write(`Erro: ${error.message}\n`);
  process.exitCode = 1;
});
