#!/usr/bin/env node
/**
 * Generate a complete, evidence-backed migration report from the current checkout.
 * Read-only scans only: no product-code changes, installs, publishing, or secret changes.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { execFileSync, spawnSync } from 'node:child_process';

const root = process.cwd();
const reportPath = path.join(root, 'docs/migration/IMPERIO_PRO_MIGRATION_AUDIT_2026-10-27.md');
const reportRelative = path.relative(root, reportPath).replaceAll(path.sep, '/');
const tick = String.fromCharCode(96);
const fence = tick.repeat(3);

function git(args) {
  try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return 'unavailable'; }
}
function run(label, script, args) {
  const r = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: false });
  const stdout = r.stdout || '';
  let data = null;
  let parseError = null;
  try { data = JSON.parse(stdout); } catch (e) { parseError = e.message; }
  return { label, script, args, exitCode: r.status ?? (r.error ? 127 : 1), stdout, stderr: r.stderr || '', data, parseError, spawnError: r.error?.message || null };
}

const checks = [
  run('Deep migration scan', 'scripts/deep-migration-scan.mjs', ['--json', '--details']),
  run('Migration audit', 'scripts/audit-imperio-migration.mjs', ['--json']),
  run('Provider reference inventory', 'scripts/scan-provider-references.mjs', ['--json']),
  run('Deep scanner self-test', 'scripts/deep-migration-scan.mjs', ['--json', '--self-test']),
];
const schemaErrors = {
  'Deep migration scan': (d) => !d || d.mode !== 'read-only-deep-scan' || !d.counts || typeof d.counts.FAIL !== 'number' || !d.files || typeof d.files.unreadable !== 'number' || !Array.isArray(d.findings),
  'Migration audit': (d) => !d || !d.counts || typeof d.counts.FAIL !== 'number' || !Array.isArray(d.findings),
  'Provider reference inventory': (d) => !d || d.mode !== 'read-only-provider-reference-scan' || !d.files || typeof d.files.unreadable !== 'number' || !Array.isArray(d.alerts) || !Array.isArray(d.groups),
  'Deep scanner self-test': (d) => !d || d.mode !== 'self-test' || typeof d.cases !== 'number' || typeof d.passed !== 'number' || typeof d.failed !== 'number' || !Array.isArray(d.failures),
};
for (const c of checks) {
  c.schemaError = schemaErrors[c.label]?.(c.data) ? 'A saída JSON não contém o esquema esperado para esta verificação.' : null;
}

const lines = [
  '# Imperio Pro — relatório completo de auditoria de migração',
  '',
  '- **Gerado em:** ' + new Date().toISOString(),
  '- **Repositório:** ' + git(['config', '--get', 'remote.origin.url']),
  '- **Branch:** ' + git(['branch', '--show-current']),
  '- **Commit:** ' + git(['rev-parse', 'HEAD']),
  '- **Working tree:** ' + (git(['status', '--short']) || 'limpo'),
  '- **Relatório:** ' + tick + reportRelative + tick,
  '',
  '> Relatório gerado pelos scanners no checkout atual. Uma referência encontrada não prova execução em runtime. Não remova referências em lote.',
  '',
  '## 1. Resumo da execução',
  '',
  '| Verificação | Código de saída | Resultado |',
  '|---|---:|---|',
];
for (const c of checks) {
  const result = c.exitCode === 0 && c.data !== null && !c.schemaError ? 'OK — execução e JSON disponíveis; avaliar achados abaixo' : 'FAIL — execução/JSON/esquema precisa de investigação';
  lines.push('| ' + c.label + ' (' + tick + c.script + ' ' + c.args.join(' ') + tick + ') | ' + c.exitCode + ' | ' + result + ' |');
}
lines.push('');

for (const c of checks) {
  lines.push('## ' + c.label, '');
  if (c.spawnError) lines.push('- **Erro ao iniciar:** ' + c.spawnError);
  if (c.parseError) lines.push('- **Erro ao interpretar JSON:** ' + c.parseError);
  if (c.schemaError) lines.push('- **Erro de esquema:** ' + c.schemaError);
  if (c.stderr.trim()) lines.push('- **stderr:**', fence + 'text', c.stderr.trim().slice(0, 12000), fence);
  const d = c.data;
  if (!d) {
    lines.push('**Sem dados estruturados disponíveis.**', fence + 'text', c.stdout.trim().slice(0, 12000) || '(sem stdout)', fence, '');
    continue;
  }
  if (c.label === 'Deep migration scan') {
    lines.push('- Arquivos descobertos: ' + (d.files?.discovered ?? 'n/d'));
    lines.push('- Arquivos de texto verificados: ' + (d.files?.scannedText ?? 'n/d'));
    lines.push('- Binários ignorados: ' + (d.files?.binarySkipped ?? 'n/d'));
    lines.push('- Arquivos grandes ignorados: ' + (d.files?.oversizedSkipped ?? 'n/d'));
    lines.push('- Arquivos indisponíveis: ' + (d.files?.unreadable ?? 'n/d'));
    lines.push('- Inventário de compatibilidade: ' + (d.compatibilityInventory?.files ?? 'n/d') + ' arquivos / ' + (d.compatibilityInventory?.matchingLines ?? 'n/d') + ' linhas (informativo).');
    lines.push('- Workflows com fallback de segredo legado: ' + (d.legacySecretFallback?.workflowCount ?? 'n/d'));
    lines.push('- Contagens: FAIL=' + (d.counts?.FAIL ?? 'n/d') + ', WARN=' + (d.counts?.WARN ?? 'n/d'), '', '### Achados detalhados', '');
    if (!d.findings?.length) lines.push('Nenhum achado dos padrões configurados.');
    for (const f of d.findings ?? []) {
      lines.push('- **' + f.level + ' — ' + f.id + ' — ' + f.label + '**');
      lines.push('  - Local: ' + tick + f.file + ':' + f.line + tick);
      lines.push('  - Evidência: ' + tick + String(f.excerpt ?? '').replaceAll(tick, '\\' + tick) + tick);
      lines.push('  - Interpretação/ação proposta: ' + f.rationale);
    }
    lines.push('');
  } else if (c.label === 'Migration audit') {
    lines.push('- Contagens: FAIL=' + (d.counts?.FAIL ?? 'n/d') + ', WARN=' + (d.counts?.WARN ?? 'n/d') + ', INFO=' + (d.counts?.INFO ?? 'n/d') + ', PASS=' + (d.counts?.PASS ?? 'n/d'), '');
    for (const f of d.findings ?? []) {
      lines.push('- **' + f.level + ' — ' + f.area + ' — ' + f.message + '**');
      if (f.detail) lines.push('  - Evidência/detalhe: ' + f.detail);
    }
    lines.push('');
  } else if (c.label === 'Provider reference inventory') {
    lines.push('- Arquivos texto verificados: ' + (d.files?.scannedText ?? 'n/d'));
    lines.push('- Binários ignorados: ' + (d.files?.binarySkipped ?? 'n/d'));
    lines.push('- Arquivos indisponíveis: ' + (d.files?.unreadable ?? 'n/d'));
    lines.push('- Arquivos com correspondências: ' + (d.files?.withReferences ?? 'n/d'), '', '### Alertas de configuração', '');
    for (const a of d.alerts ?? []) {
      lines.push('- **' + (a.count ? 'WARN' : 'PASS') + ' — ' + a.label + ': ' + a.count + ' ocorrência(s)**');
      for (const m of a.matches ?? []) lines.push('  - ' + tick + m.replaceAll(tick, '\\' + tick) + tick);
    }
    lines.push('', '### Inventário de referências por categoria', '');
    for (const g of d.groups ?? []) {
      lines.push('#### ' + g.name + ' — ' + g.count + ' linha(s) em ' + g.files + ' arquivo(s)');
      if (!g.matches?.length) lines.push('- Nenhuma ocorrência.');
      for (const m of g.matches ?? []) lines.push('- ' + tick + m.replaceAll(tick, '\\' + tick) + tick);
      lines.push('');
    }
  } else if (c.label === 'Deep scanner self-test') {
    lines.push('- Casos: ' + (d.cases ?? 'n/d'));
    lines.push('- Aprovados: ' + (d.passed ?? 'n/d'));
    lines.push('- Falhos: ' + (d.failed ?? 'n/d'));
    lines.push('- Segurança: ' + (d.safety ?? 'n/d'));
    if (d.failures?.length) lines.push('', 'Falhas:', ...d.failures.map((f) => '- ' + JSON.stringify(f)));
    lines.push('');
  }
}
lines.push(
  '## Limites de validação externa',
  '',
  '- Scanners não provam que secrets do GitHub estão configurados nem que tokens têm permissão.',
  '- Scanners não confirmam permissões do Artifact Registry/Cloud Build nem autenticação de publicação npm.',
  '- APIs/modelos Google/Gemini, arquivos .gemini, GEMINI.md e manifests de extensão podem ser compatibilidade ou integração ativa; avaliar consumidores antes de remover.',
  '- Scanners aprovados não provam o fluxo ponta a ponta. Depois de revisar o relatório, executar testes/build relevantes e validar workflows em ambiente seguro.',
  '- Este gerador não altera código de produto, secrets, releases, branches de destino ou configuração externa.',
  '',
  '## Critério de encerramento',
  '',
  'A auditoria só pode ser considerada completa quando as quatro verificações tiverem execução e saída verificáveis, WARN/FAIL estiverem classificados com decisão registrada, secrets/infra externos forem confirmados por pessoa autorizada e os testes de fluxo aplicáveis passarem. Até então, a migração funcional permanece **não comprovada**.',
  ''
);
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, lines.join('\n'), 'utf8');
process.stdout.write('Relatório atualizado: ' + reportRelative + '\n');
process.stdout.write('Verificações: ' + checks.map((c) => c.label + '=' + c.exitCode).join('; ') + '\n');
const executionFailure = checks.some((c) => c.exitCode !== 0 || c.data === null || c.schemaError !== null);
const blockingFinding = checks.some((c) => {
  if (!c.data) return false;
  if ((c.data.counts?.FAIL ?? 0) > 0) return true;
  if (['Deep migration scan', 'Provider reference inventory'].includes(c.label) && (c.data.files?.unreadable ?? 0) > 0) return true;
  if (c.label === 'Deep scanner self-test' && (c.data.failed ?? 0) > 0) return true;
  return false;
});
if (executionFailure || blockingFinding) {
  if (executionFailure) {
    process.stderr.write('Relatório gerado, mas uma ou mais verificações falharam ou não produziram JSON.\n');
  }
  if (blockingFinding) {
    process.stderr.write('Auditoria bloqueada: há achados FAIL, arquivos ilegíveis no deep scan ou falhas no self-test. Revisar o relatório antes de aprovar.\n');
  }
  process.exitCode = 1;
}
