#!/usr/bin/env node
/**
 * Interactive approval gate for the Imperio Pro migration close-out.
 *
 * This gate never performs broad search-and-replace, publishes packages, changes
 * secrets, pushes commits, or merges branches. A "y" authorizes the next local
 * verification stage only; findings must still be fixed deliberately.
 *
 * Usage: node scripts/approve-migration-closeout.mjs
 * Non-interactive dry run: node scripts/approve-migration-closeout.mjs --dry-run
 */
import { spawnSync } from 'node:child_process';
import readline from 'node:readline';
import process from 'node:process';

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');

function run(label, command, commandArgs) {
  process.stdout.write('\n== ' + label + ' ==\n');
  const result = spawnSync(command, commandArgs, {
    stdio: 'inherit',
    shell: false,
    env: process.env,
  });
  if (result.error) {
    process.stderr.write(label + ' could not start: ' + result.error.message + '\n');
    return 127;
  }
  return result.status ?? 1;
}

function askApproval() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    process.stderr.write('Approval required but no interactive terminal is available. No action taken.\n');
    process.exitCode = 2;
    return Promise.resolve(false);
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(
      '\nRevise os achados acima. Digite y e Enter para continuar com as verificações finais; qualquer outra resposta cancela: ',
      (answer) => {
        rl.close();
        resolve(answer.trim().toLowerCase() === 'y');
      },
    );
  });
}

async function main() {
  process.stdout.write('IMPERIO PRO — PORTÃO DE APROVAÇÃO DA MIGRAÇÃO\n');
  process.stdout.write('Branch/checkout atual: ' + process.cwd() + '\n');
  process.stdout.write('Modo: leitura e validação; nenhuma alteração automática de arquivos.\n');
  process.stdout.write('O scanner não apaga APIs Gemini/Google, compatibilidade, credenciais nem histórico.\n');

  const scanStatus = run(
    'Varredura profunda (detalhes)',
    process.execPath,
    ['scripts/deep-migration-scan.mjs', '--details', '--strict'],
  );
  if (scanStatus !== 0) {
    process.stderr.write('\nA varredura terminou com código ' + scanStatus + '. Corrija/analise isso antes de aprovar.\n');
    process.exitCode = scanStatus;
    return;
  }

  if (dryRun) {
    process.stdout.write('\nDRY RUN: nenhuma pergunta de aprovação e nenhuma etapa posterior executada.\n');
    return;
  }

  const approved = await askApproval();
  if (!approved) {
    process.stdout.write('\nCancelado. Nenhuma etapa posterior executada e nenhum arquivo alterado.\n');
    return;
  }

  process.stdout.write('\nAprovação recebida. Executando verificações de migração já existentes; isso não altera arquivos.\n');
  const checks = [
    ['Auditoria de migração', 'npm', ['run', 'audit:migration']],
    ['Scanner de referências de provedores', 'npm', ['run', 'scan:providers']],
  ];
  for (const [label, command, commandArgs] of checks) {
    const status = run(label, command, commandArgs);
    if (status !== 0) {
      process.stderr.write('\nPARADA SEGURA: ' + label + ' retornou ' + status + '. Não executar publicação nem merge.\n');
      process.exitCode = status;
      return;
    }
  }
  process.stdout.write('\nVerificações executadas. Isso não significa aprovação automática da migração: revise todos os WARN/FAIL, confirme segredos/configuração fora do alcance local e só então faça correções explícitas.\n');
}

main().catch((error) => {
  process.stderr.write('Erro no portão de aprovação: ' + error.message + '\n');
  process.exitCode = 1;
});
