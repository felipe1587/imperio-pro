#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const rootPath = fileURLToPath(root);
const groups = [
  {
    name: 'Gemini API / SDK / modelo',
    pattern:
      /@google\/genai|GEMINI_API_KEY|GEMINI_MODEL|GOOGLE_GENAI_USE_VERTEXAI|generativelanguage\.googleapis\.com|GoogleGenAI|Gemini API/,
  },
  {
    name: 'Chamadas de geração de conteúdo',
    pattern: /\.generateContent(?:Stream)?\s*\(|generateContent\s*\(/,
  },
  {
    name: 'Google Cloud / Vertex / autenticação',
    pattern:
      /@google-cloud\/|google-auth-library|googleapis\.com|GOOGLE_CLOUD_PROJECT|GOOGLE_CLOUD_LOCATION|GCP_WIF|Vertex AI|USE_VERTEX_AI/,
  },
  {
    name: 'Identificadores legados de runtime e armazenamento',
    pattern: /GEMINI_CLI_|\.gemini|GEMINI\.md|gemini-extension\.json|geminiignore/,
  },

  {
    name: 'Identificadores legados de telemetria/protocolo',
    pattern: /gemini_cli\.|gemini_cli_key|proxy_client=geminicli|console_type\s*:\s*['"]GEMINI_CLI['"]/i,
  },
  {
    name: 'Identidade antiga do CLI/repositório',
    pattern:
      /google-gemini|@google\/gemini-cli|google-github-actions\/run-gemini-cli|gemini-cli-robot|gemini-cli-bundle|gemini-darwin|google-gemini-cli/,
  },
  {
    name: 'Links, pacotes e integrações Google/Gemini',
    pattern:
      /https?:\/\/[^\s'"`)]*(?:googleapis\.com|google\.com|googleusercontent\.com|appspot\.com|pkg\.dev)|@google(?:\/|\b)|gemini-code-dev|wombat-dressing-room/,
  },
];

const alerts = [
  {
    label: 'WARN registro privado Wombat',
    pattern: /wombat-dressing-room\.appspot\.com/i,
  },
  {
    label: 'WARN imagem builder Google Gemini compartilhada',
    pattern: /gemini-code-dev\/gemini-code-containers\/gemini-code-builder/i,
  },
  {
    label: 'WARN fallback para segredo legado de automação',
    pattern: /GEMINI_CLI_ROBOT_GITHUB_PAT/,
  },
  {
    label: 'WARN redirecionamento de registry @google',
    pattern: /@google\s*:\s*registry\s*=|@google\/[^\s]+\s*:\s*registry\s*=/i,
  },
];

const excluded = [
  /^\.git\//,
  /^node_modules\//,
  /^vendor\//,
  /^dist\//,
  /^build\//,
  /^memory-tests\/fixtures\//,
  /^memory-tests\/large-chat-session\.json$/,
  /^scripts\/scan-provider-references\.mjs$/,
  /^scripts\/audit-imperio-migration\.mjs$/,
  /^scripts\/deep-migration-scan\.mjs$/,
  /^scripts\/generate-migration-audit-report\.mjs$/,
  /^docs\/migration\/IMPERIO_PRO_MIGRATION_AUDIT_2026-10-27\.md$/,
];

let files;
try {
  const listed = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
    cwd: rootPath,
    encoding: 'utf8',
  });
  files = listed.split('\0').filter(Boolean);
} catch (error) {
  console.error(`Não foi possível listar arquivos do repositório: ${error.message}`);
  process.exit(1);
}

const results = new Map(groups.map(({ name }) => [name, []]));
const alertResults = new Map(alerts.map(({ label }) => [label, []]));
let scanned = 0;
let binary = 0;
let unreadable = 0;
const scannedPaths = new Set();
const referencePaths = new Set();
const showDetails = process.argv.includes('--details');
const jsonOutput = process.argv.includes('--json');

for (const path of files) {
  if (excluded.some((pattern) => pattern.test(path))) continue;

  let buffer;
  try {
    buffer = readFileSync(new URL(path, root));
  } catch {
    unreadable += 1;
    continue;
  }
  if (buffer.includes(0)) {
    binary += 1;
    continue;
  }
  let content;
  try {
    content = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    binary += 1;
    continue;
  }
  scanned += 1;
  scannedPaths.add(path);

  const lines = content.split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    for (const { name, pattern } of groups) {
      if (pattern.test(line)) {
        results.get(name).push(`${path}:${index + 1}: ${line.trim()}`);
        referencePaths.add(path);
      }
    }
    for (const { label, pattern } of alerts) {
      if (pattern.test(line)) alertResults.get(label).push(`${path}:${index + 1}: ${line.trim()}`);
    }
  }
}

const groupSummary = groups.map(({ name }) => {
  const matches = results.get(name);
  const files = [...new Set(matches.map((match) => match.slice(0, match.indexOf(':'))))];
  return { name, count: matches.length, files: files.length, matches };
});
const alertSummary = alerts.map(({ label }) => ({ label, count: alertResults.get(label).length, matches: alertResults.get(label) }));
const report = {
  mode: 'read-only-provider-reference-scan',
  generatedAt: new Date().toISOString(),
  files: { scannedText: scanned, binarySkipped: binary, unreadable, withReferences: referencePaths.size, withoutMatches: scannedPaths.size - referencePaths.size },
  alerts: alertSummary,
  groups: groupSummary,
};
if (jsonOutput) {
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
} else {
  console.log(`Varredura de referências Gemini/Google: ${scanned} arquivos de texto; ${binary} binários ignorados; ${unreadable} arquivos indisponíveis`);
  console.log(`Arquivos com referências encontradas: ${referencePaths.size}; sem correspondências nos padrões: ${scannedPaths.size - referencePaths.size}`);
  let alertCount = 0;
  for (const { label } of alerts) {
    const matches = alertResults.get(label);
    alertCount += matches.length;
    if (matches.length) {
      console.log(`\n${label}: ${matches.length} ocorrências`);
      for (const match of matches) console.log(`  ${match}`);
    }
  }
  if (!alertCount) console.log('\nAlertas de configuração: nenhum');
  for (const { name } of groups) {
    const matches = results.get(name);
    const uniqueFiles = new Set(matches.map((match) => match.slice(0, match.indexOf(':'))));
    console.log(`\n${name}: ${matches.length} linhas em ${uniqueFiles.size} arquivos`);
    if (showDetails) for (const match of matches) console.log(`  ${match}`);
  }
}
