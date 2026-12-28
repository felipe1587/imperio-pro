#!/usr/bin/env node
/**
 * Migration workflow:
 * 1) generate and display the full audit report;
 * 2) wait for explicit Enter;
 * 3) validate the scanners and write a machine-readable reference inventory.
 *
 * This script never edits product source, provider integrations, secrets, or workflows.
 * Inventory generation is not presented as a completed product migration.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import readline from 'node:readline';
import process from 'node:process';

const root = process.cwd();
const reportPath = path.join(
  root,
  'docs/migration/IMPERIO_PRO_MIGRATION_AUDIT_2026-10-27.md',
);
const inventoryPath = path.join(
  root,
  'docs/migration/IMPERIO_PRO_REFERENCE_INVENTORY_2026-10-27.json',
);
const deepScanPath = path.join(
  root,
  'docs/migration/IMPERIO_PRO_DEEP_SCAN_2026-10-27.json',
);
const planPath = path.join(
  root,
  'docs/migration/IMPERIO_PRO_MIGRATION_ACTION_PLAN_2026-10-27.md',
);

function run(label, command, args) {
  process.stdout.write(`\n== ${label} ==\n`);
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    shell: false,
    env: process.env,
  });
  if (result.error) {
    process.stderr.write(`${label}: ${result.error.message}\n`);
    return 127;
  }
  return result.status ?? 1;
}

function runJson(label, command, args, outputPath) {
  process.stdout.write(`\n== ${label} ==\n`);
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    shell: false,
    env: process.env,
  });
  if (result.error) {
    process.stderr.write(`${label}: ${result.error.message}\n`);
    return { status: 127 };
  }
  if (result.status !== 0) {
    process.stderr.write(
      result.stderr || `${label} failed with code ${result.status}\n`,
    );
    return { status: result.status ?? 1 };
  }
  try {
    const parsed = JSON.parse(result.stdout);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(
      outputPath,
      JSON.stringify(parsed, null, 2) + '\n',
      'utf8',
    );
    process.stdout.write(
      `Inventário salvo: ${path.relative(root, outputPath)}\n`,
    );
    return { status: 0, data: parsed };
  } catch (error) {
    process.stderr.write(`${label}: saída JSON inválida: ${error.message}\n`);
    return { status: 2 };
  }
}

function waitForEnter() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    process.stderr.write(
      'É necessário um terminal interativo para revisar o relatório. Nenhuma execução iniciada.\n',
    );
    return Promise.resolve(false);
  }
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(
      '\nRelatório exibido. Pressione Enter para gerar e validar os inventários; Ctrl+C cancela: ',
      () => {
        rl.close();
        resolve(true);
      },
    );
  });
}

async function main() {
  process.stdout.write(
    'IMPERIO PRO — AUDITORIA → REVISÃO → INVENTÁRIO ACIONÁVEL\n',
  );

  const auditStatus = run('Gerar auditoria completa', 'npm', [
    'run',
    'audit:migration:full',
  ]);
  if (auditStatus !== 0) {
    process.stderr.write('Auditoria falhou. Fluxo cancelado.\n');
    process.exitCode = auditStatus;
    return;
  }

  if (!fs.existsSync(reportPath)) {
    process.stderr.write('Relatório não encontrado; fluxo cancelado.\n');
    process.exitCode = 2;
    return;
  }
  process.stdout.write('\n========== RELATÓRIO COMPLETO ==========\n');
  process.stdout.write(fs.readFileSync(reportPath, 'utf8'));
  process.stdout.write('\n========== FIM DO RELATÓRIO ==========\n');

  if (process.argv.includes('--audit-only')) {
    process.stdout.write(
      'Modo --audit-only: inventários não gerados; nenhuma migração aplicada.\n',
    );
    return;
  }
  if (!(await waitForEnter())) {
    process.exitCode = 2;
    return;
  }

  const checks = [
    ['Integridade do diff', 'git', ['diff', '--check']],
    [
      'Autoteste do scanner',
      process.execPath,
      ['scripts/deep-migration-scan.mjs', '--self-test'],
    ],
    ['Auditoria de migração', 'npm', ['run', 'audit:migration']],
  ];
  for (const [label, command, args] of checks) {
    const status = run(label, command, args);
    if (status !== 0) {
      process.stderr.write(
        `Parada segura: ${label} falhou (código ${status}).\n`,
      );
      process.exitCode = status;
      return;
    }
  }

  const provider = runJson(
    'Inventário completo de referências Google/Gemini',
    process.execPath,
    ['scripts/scan-provider-references.mjs', '--json'],
    inventoryPath,
  );
  if (provider.status !== 0) {
    process.stderr.write(
      'Parada segura: não foi possível gerar o inventário completo.\n',
    );
    process.exitCode = provider.status;
    return;
  }

  const deep = runJson(
    'Varredura profunda estruturada',
    process.execPath,
    ['scripts/deep-migration-scan.mjs', '--json'],
    deepScanPath,
  );
  if (deep.status !== 0) {
    process.stderr.write(
      'Parada segura: não foi possível gerar a varredura profunda estruturada.\n',
    );
    process.exitCode = deep.status;
    return;
  }

  const groups = provider.data.groups ?? [];
  const alerts = provider.data.alerts ?? [];
  const refs = groups.reduce((sum, group) => sum + (group.count ?? 0), 0);
  const files = provider.data.files ?? {};
  const counts = deep.data.counts ?? {};
  process.stdout.write('\n========== RESULTADO DO FLUXO ==========\n');
  process.stdout.write(
    `Arquivos de texto examinados: ${files.scannedText ?? 'n/d'}\n`,
  );
  process.stdout.write(
    `Arquivos com referências: ${files.withReferences ?? 'n/d'}\n`,
  );
  process.stdout.write(`Correspondências por grupos de referência: ${refs}\n`);
  process.stdout.write(
    `Deep scan: ${counts.FAIL ?? 0} FAIL; ${counts.WARN ?? 0} WARN\n`,
  );
  process.stdout.write(
    `Inventário completo: ${path.relative(root, inventoryPath)}\n`,
  );
  process.stdout.write(
    `Inventário profundo: ${path.relative(root, deepScanPath)}\n\n`,
  );

  const lines = [
    '# Imperio Pro — plano acionável de migração',
    '',
    '> Gerado automaticamente a partir dos inventários. Esta etapa não altera referências do código de produto.',
    '',
    '## Resumo',
    '',
    '- Arquivos de texto examinados: ' + (files.scannedText ?? 'n/d'),
    '- Arquivos com referências: ' + (files.withReferences ?? 'n/d'),
    '- Correspondências por grupos (podem se sobrepor): ' + refs,
    '- Deep scan: ' +
      (counts.FAIL ?? 0) +
      ' FAIL; ' +
      (counts.WARN ?? 0) +
      ' WARN',
    '',
    '## Decisões de migração',
    '',
    '- Corrigir primeiro findings FAIL de identidade/branding/automação inválida, após conferir contexto e diff.',
    '- Revisar para migrar referências de identidade antiga, instalações, links, imagens de builder e registries legados, uma por uma.',
    '- Preservar até existir substituto validado: APIs/SDKs/modelos Gemini, Google Cloud/Vertex, autenticação, arquivos legados .gemini/GEMINI.md (fallback de leitura dual; canônico .imperio/IMPERIO.md) e manifests imperio-extension.json (canônico) e gemini-extension.json legado (fallback de leitura) que ainda tenham consumidores.',
    '- Não remover fallback de segredo: GEMINI_CLI_ROBOT_GITHUB_PAT até pessoa autorizada confirmar IMPERIO_PRO_ROBOT_GITHUB_PAT nos secrets e os workflows dependentes passarem.',
    '',
    '## Findings profundos por arquivo e linha',
    '',
  ];
  for (const finding of deep.data.findings ?? []) {
    lines.push(
      '- [' +
        finding.level +
        '] ' +
        finding.file +
        ':' +
        finding.line +
        ' — ' +
        finding.label +
        '. ' +
        finding.rationale,
    );
    lines.push(
      '  - Trecho: ' +
        String(finding.excerpt ?? '').replaceAll(String.fromCharCode(96), "'"),
    );
  }
  lines.push('', '## Alertas de configuração', '');
  for (const alert of alerts) {
    lines.push('### ' + alert.label + ' (' + alert.count + ')', '');
    for (const match of alert.matches ?? [])
      lines.push('- ' + String(match).replaceAll(String.fromCharCode(96), "'"));
    lines.push('');
  }
  lines.push('## Inventário completo por grupo', '');
  for (const group of groups) {
    lines.push(
      '### ' +
        group.name +
        ' — ' +
        group.count +
        ' linhas em ' +
        group.files +
        ' arquivos',
      '',
    );
    for (const match of group.matches ?? [])
      lines.push('- ' + String(match).replaceAll(String.fromCharCode(96), "'"));
    lines.push('');
  }
  lines.push('## Critério de encerramento', '');
  lines.push(
    'Aplicar correções em lotes pequenos; inspecionar cada diff antes de validar; repetir a varredura; testar builds/workflows afetados. A migração só termina quando cada referência estiver corrigida ou tiver justificativa explícita de compatibilidade/integração ativa.',
    '',
  );
  fs.writeFileSync(planPath, lines.join('\n'), 'utf8');
  process.stdout.write(
    'Plano acionável: ' + path.relative(root, planPath) + '\n',
  );

  process.stdout.write(
    'IMPORTANTE: inventário e plano foram gerados; a migração do código de produto NÃO foi aplicada por esta etapa.\n',
  );
  process.stdout.write(
    'Próxima fase: classificar cada referência por arquivo/linha e aplicar substituições específicas, preservando integrações ativas e segredos sem confirmação.\n',
  );
}

main().catch((error) => {
  process.stderr.write(`Erro: ${error.message}\n`);
  process.exitCode = 1;
});
