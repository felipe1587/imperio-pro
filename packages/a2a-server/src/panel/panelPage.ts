/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Unified panel page (pt-BR). Self-contained HTML served by the A2A
 * server at GET /panel; it polls GET /panel/state with the same bearer
 * token the API already requires, so the user can control the whole
 * product from the browser instead of the terminal.
 */
export const PANEL_HTML = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Império Pro — Painel Unificado</title>
<style>
  :root { color-scheme: dark; }
  body { margin:0; font-family: system-ui, sans-serif; background:#050b16; color:#e6edf7; }
  header { padding:16px 20px; background:#0d1626; border-bottom:2px solid #2563eb;
           display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; }
  h1 { font-size:20px; margin:0; }
  h2 { font-size:15px; margin:0 0 10px; color:#93c5fd; }
  main { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr)); gap:14px; padding:16px; }
  section { background:#0d1626; border:1px solid #1e3a5f; border-radius:12px; padding:14px; min-height:90px; }
  ul { margin:0; padding-left:18px; } li { margin:4px 0; word-break:break-word; }
  .muted { color:#8fa3bf; } .ok { color:#4ade80; } .warn { color:#fbbf24; } .bad { color:#f87171; }
  .big { font-size:26px; font-weight:700; }
  button { background:#2563eb; color:#fff; border:0; border-radius:8px; padding:8px 14px; cursor:pointer; }
  button.reject { background:#7f1d1d; } button:disabled { opacity:.5; cursor:wait; }
  .approval { border:1px solid #1e3a5f; border-radius:8px; padding:10px; margin:8px 0; }
  .approval .actions { display:flex; gap:8px; margin-top:8px; }
  svg.chart { width:100%; height:56px; display:block; margin:6px 0; }
  code { color:#93c5fd; }
  section.wide { grid-column:1 / -1; }
  .flow { display:flex; flex-wrap:wrap; gap:10px; align-items:stretch; }
  .agent-card { flex:1 1 180px; background:#0a1424; border:1px solid #1e3a5f;
    border-top:3px solid #2563eb; border-radius:10px; padding:10px;
    box-shadow:0 0 14px rgba(37,99,235,.25); }
  .agent-card h3 { margin:0 0 4px; font-size:14px; }
  .bar { height:8px; background:#16263f; border-radius:4px; overflow:hidden; margin:8px 0 4px; }
  .bar > div { height:100%; background:#2563eb; transition:width .4s; }
  .arrow { align-self:center; color:#60a5fa; font-size:18px; }
  .cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:10px; }
  .card { background:#0a1424; border:1px solid #1e3a5f; border-radius:10px; padding:10px; }
  /* Catraca girando: sinal de que os agentes estão rodando. */
  .catraca-wrap { display:flex; align-items:center; gap:14px; flex-wrap:wrap;
    background:#0a1424; border:1px solid #1e3a5f; border-radius:10px;
    padding:10px 14px; margin:10px 0; }
  .catraca { width:54px; height:54px; border-radius:50%; flex:0 0 auto;
    background:conic-gradient(from 0deg, #2563eb 0 40deg, transparent 40deg 90deg,
      #60a5fa 90deg 130deg, transparent 130deg 180deg,
      #2563eb 180deg 220deg, transparent 220deg 270deg,
      #60a5fa 270deg 310deg, transparent 310deg 360deg);
    -webkit-mask:radial-gradient(circle, transparent 52%, #000 54%);
            mask:radial-gradient(circle, transparent 52%, #000 54%);
    filter:drop-shadow(0 0 8px rgba(37,99,235,.8)); }
  .catraca.girando { animation:catraca-gira 2.4s linear infinite; }
  .catraca.travada { animation:catraca-gira 2.4s linear infinite;
    background:conic-gradient(from 0deg, #f59e0b 0 40deg, transparent 40deg 90deg,
      #f87171 90deg 130deg, transparent 130deg 180deg,
      #f59e0b 180deg 220deg, transparent 220deg 270deg,
      #f87171 270deg 310deg, transparent 310deg 360deg);
    filter:drop-shadow(0 0 8px rgba(245,158,11,.8)); }
  .catraca.parada { opacity:.35; filter:none; }
  @keyframes catraca-gira { to { transform:rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .catraca, .pulse, .arrow.energia { animation:none !important; } .bar > div { transition:none; } }
  .pulse { display:inline-block; width:9px; height:9px; border-radius:50%;
    background:#4ade80; box-shadow:0 0 8px #4ade80; margin-right:6px;
    animation:pulso 1.2s ease-in-out infinite; }
  .pulse.travado { background:#f59e0b; box-shadow:0 0 8px #f59e0b; }
  @keyframes pulso { 50% { opacity:.35; } }
  .agent-card.trabalhando { box-shadow:0 0 18px rgba(74,222,128,.45); }
  .agent-card.travado { border-color:#f59e0b; box-shadow:0 0 18px rgba(245,158,11,.55); }
  .agent-card.apoiando { border-color:#a78bfa; box-shadow:0 0 18px rgba(167,139,250,.55); }
  .arrow.energia { color:#4ade80; text-shadow:0 0 10px #4ade80;
    animation:pulso 1s ease-in-out infinite; }
  .badge { display:inline-block; border-radius:999px; padding:1px 8px;
    font-size:11px; border:1px solid #1e3a5f; margin:2px 4px 2px 0; }
  .badge.apoio { border-color:#a78bfa; color:#c4b5fd; }
  .badge.travado { border-color:#f59e0b; color:#fbbf24; }
  input[type="text"], select { background:#0a1424; color:#e6edf7; border:1px solid #1e3a5f;
    border-radius:8px; padding:8px 10px; flex:1 1 220px; min-width:0; }
  .flow-controls { display:flex; gap:8px; flex-wrap:wrap; margin:10px 0; }
  pre.summary { white-space:pre-wrap; word-break:break-word; background:#0a1424;
    border:1px solid #1e3a5f; border-radius:8px; padding:8px; margin:8px 0 0;
    font-size:12px; max-height:180px; overflow:auto; }

  /* Visão IDE: explorador + editor + terminal + agentes/resultados. */
  .ide-grid { display:grid; grid-template-columns:230px 1fr 260px; gap:10px; }
  @media (max-width: 1100px) { .ide-grid { grid-template-columns:1fr; } }
  .ide-box { background:#0a1424; border:1px solid #1e3a5f; border-radius:10px;
    padding:10px; min-height:220px; box-shadow:0 0 14px rgba(37,99,235,.18); }
  .ide-box h3 { margin:0 0 8px; font-size:13px; color:#93c5fd; }
  .ide-tree { list-style:none; margin:0; padding:0; font-size:13px;
    max-height:340px; overflow:auto; }
  .ide-tree li { margin:2px 0; }
  .ide-tree button { background:none; color:#e6edf7; padding:2px 6px;
    border-radius:6px; text-align:left; width:100%; font-size:13px; }
  .ide-tree button:hover { background:#16263f; }
  .ide-tree button.open { background:#1d4ed8; }
  textarea.ide-editor { width:100%; box-sizing:border-box; min-height:300px;
    background:#050b16; color:#e6edf7; border:1px solid #1e3a5f;
    border-radius:8px; padding:10px; font-family:ui-monospace, monospace;
    font-size:12.5px; line-height:1.5; resize:vertical; }
  pre.ide-terminal { background:#020617; border:1px solid #1e3a5f;
    border-radius:8px; padding:10px; font-size:12px; max-height:220px;
    overflow:auto; white-space:pre-wrap; word-break:break-word; margin:8px 0 0; }
  pre.ide-diff { background:#050b16; border:1px solid #1e3a5f; border-radius:8px;
    padding:8px; font-size:12px; max-height:200px; overflow:auto;
    white-space:pre-wrap; word-break:break-word; }
  .diff-add { color:#4ade80; } .diff-del { color:#f87171; }
  .video-track { display:flex; gap:4px; margin:6px 0; }
  .video-track .video-clip { flex:1; min-width:0; overflow:hidden;
    background:#1e3a5f; color:#e6edf7; border:1px solid #2563eb;
    border-radius:6px; padding:6px 2px; font-size:11px; text-align:center; }
  .video-track.audio .video-clip { background:#14532d; border-color:#22c55e; }
  .video-track .video-clip.open { background:#1d4ed8; }
</style>
</head>
<body>
<header>
  <h1>👑 Império Pro — Painel Unificado</h1>
  <div><span id="updated" class="muted">carregando…</span>
  <button id="refresh">Atualizar</button></div>
</header>
<main id="grid"></main>
<script>
const grid = document.getElementById('grid');
const updated = document.getElementById('updated');
let cachedToken = sessionStorage.getItem('imperio-panel-token');
let tokenPrompted = false;
let authFailed = false;
function token() {
  if (cachedToken) return cachedToken;
  if (tokenPrompted) return '';
  tokenPrompted = true;
  cachedToken = prompt('Token do servidor (CODER_AGENT_AUTH_TOKEN):') || '';
  if (cachedToken) sessionStorage.setItem('imperio-panel-token', cachedToken);
  return cachedToken;
}
function noteAuthFailure(status) {
  if (status === 401) {
    authFailed = true;
    cachedToken = '';
    sessionStorage.removeItem('imperio-panel-token');
    updated.textContent = 'token inválido — recarregue a página para tentar de novo';
  } else if (status === 429) {
    updated.textContent = 'muitas requisições — aguardando para atualizar';
  }
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list = (items, empty) => items.length
  ? '<ul>' + items.join('') + '</ul>'
  : '<p class="muted">' + empty + '</p>';
const flowInputs = { objective: '', evidence: '' };
let ideCursor = 0;
const connectorInputs = { objective: '', connectorId: 'hostinger', kind: 'contract', agentId: 'programmer' };
let lastRenderHash = '';
function render(s) {
  const hashSource = { ...s, generatedAt: 0 };
  if (hashSource.resources) {
    hashSource.resources = { ...s.resources, uptimeSeconds: 0 };
  }
  const hash = JSON.stringify(hashSource);
  if (hash === lastRenderHash && grid.innerHTML) {
    updated.textContent = 'atualizado às ' +
      new Date(s.generatedAt).toLocaleTimeString('pt-BR');
    return;
  }
  lastRenderHash = hash;
  const active = document.activeElement;
  const activeId = active && active.id ? active.id : '';
  const a = s.agents[0] || {};
  grid.innerHTML = [
    '<section><h2>Agentes ativos</h2><div class="big">' + esc(a.activeTasks ?? 0) +
      '</div><p>' + esc(a.name) + ' — <span class="' +
      (a.state === 'working' ? 'warn' : 'ok') + '">' +
      (a.state === 'working' ? 'trabalhando' : 'ocioso') + '</span></p></section>',
    ideSection(s),
    videoSection(s),
    flowSection(s),
    specialistsSection(s),
    connectorsSection(s),
    intelligenceSection(s),
    '<section><h2>Tarefas em execução</h2>' + list(
      s.tasks.running.map(t => '<li><code>' + esc(t.id.slice(0,8)) + '</code> ' +
        esc(t.state) + ' · ' + esc(t.model) + '</li>'),
      'Nenhuma tarefa rodando.') +
      '<p class="muted">Total: ' + s.tasks.total + ' · ' +
      esc(Object.entries(s.tasks.byState).map(([k,v]) => k + ': ' + v).join(' · ') || '—') +
      '</p></section>',
    '<section><h2>Aprovações pendentes</h2><div class="big ' +
      (s.approvals.pending.length ? 'warn' : 'ok') + '">' + s.approvals.pending.length +
      '</div><p class="muted">Modo: ' + esc(s.approvals.mode) + '</p>' +
      (s.approvals.pending.length
        ? s.approvals.pending.map(a =>
            '<div class="approval"><strong>' + esc(a.title || a.type) + '</strong>' +
            '<br><span class="muted">tarefa <code>' + esc(a.taskId.slice(0,8)) +
            '</code> · ' + esc(a.type) + '</span>' +
            (a.summary ? '<pre class="summary">' + esc(a.summary) + '</pre>' : '') +
            '<div class="actions">' +
            '<button data-approve="' + esc(a.taskId) + '|' + esc(a.callId) + '">Aprovar</button>' +
            '<button class="reject" data-reject="' + esc(a.taskId) + '|' + esc(a.callId) + '">Rejeitar</button>' +
            '</div></div>').join('')
        : '<p class="muted">Nada aguardando você.</p>') + '</section>',
    '<section><h2>Modelos conectados</h2><p>Provider: <code>' + esc(s.models.provider) +
      '</code><br>Modelo configurado: <code>' + esc(s.models.configuredModel || '—') +
      '</code><br>Servidor local (' + esc(s.models.localEndpoint) + '): ' +
      (s.models.localReachable ? '<span class="ok">conectado</span>'
                               : '<span class="bad">não respondeu</span>') + '</p>' +
      list(s.models.localModels.map(m => '<li><code>' + esc(m) + '</code></li>'),
           'Nenhum modelo local listado.') + '</section>',
    '<section><h2>Consumo de recursos</h2><ul>' +
      '<li>Memória do processo: ' + s.resources.processMemoryMb.rss + ' MB (heap ' +
        s.resources.processMemoryMb.heapUsed + '/' + s.resources.processMemoryMb.heapTotal + ' MB)</li>' +
      '<li>Memória do sistema: ' + s.resources.systemMemoryMb.usedPercent + '% de ' +
        s.resources.systemMemoryMb.total + ' MB</li>' +
      '<li>CPUs: ' + s.resources.cpuCount + ' · carga: ' +
        esc(s.resources.loadAverage.join(' / ')) + '</li>' +
      '<li>Tempo no ar: ' + s.resources.uptimeSeconds + 's</li></ul>' +
      chart(s.resources.history.map(h => h.rssMb), '#60a5fa', 'Memória do processo (MB)') +
      chart(s.resources.history.map(h => h.systemUsedPercent), '#4ade80', 'Memória do sistema (%)', 100) +
      chart(s.resources.history.map(h => h.load1), '#fbbf24', 'Carga (load 1m)') +
      '</section>',
    '<section><h2>Ferramentas disponíveis (' + s.tools.length + ')</h2>' + list(
      s.tools.map(t => '<li><code>' + esc(t.name) + '</code> ' +
        '<span class="muted">' + esc(t.description) + '</span></li>'),
      'Nenhuma ferramenta registrada.') + '</section>',
    '<section><h2>Histórico de operações</h2>' + list(
      s.history.map(h => '<li><span class="muted">' +
        esc(new Date(h.timestamp).toLocaleTimeString('pt-BR')) + '</span> <code>' +
        esc(h.kind) + '</code> ' + esc(h.detail) + '</li>'),
      'Nenhuma operação ainda.') + '</section>',
    '<section><h2>Estado do ambiente</h2><ul>' +
      '<li>Node ' + esc(s.environment.nodeVersion) + ' · ' + esc(s.environment.platform) +
        '/' + esc(s.environment.arch) + ' · PID ' + s.environment.pid + '</li>' +
      '<li>Workspace: <code>' + esc(s.environment.workspace) + '</code></li>' +
      '<li>Confiança da pasta: ' + (s.environment.trusted
        ? '<span class="ok">confiável</span>' : '<span class="warn">não confiável</span>') + '</li>' +
      '<li>Sandbox de ferramentas: ' + (s.environment.sandboxEnabled
        ? '<span class="ok">ligado</span>' : '<span class="warn">desligado</span>') +
        '</li></ul></section>',
  ].join('');
  updated.textContent = 'atualizado às ' +
    new Date(s.generatedAt).toLocaleTimeString('pt-BR');
  if (activeId === 'ide-editor') {
    const el = document.getElementById(activeId);
    if (el) { el.focus(); const pos = Math.min(ideCursor, el.value.length);
      el.setSelectionRange(pos, pos); }
  }
  if (['flow-objective','flow-evidence','connector-objective'].includes(activeId)) {
    const el = document.getElementById(activeId);
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  }
}
const flowStateLabel = { idle:'ocioso', running:'rodando',
  'waiting-approval':'aguardando autorização',
  'waiting-executor':'aguardando executor', failed:'falhou',
  done:'concluído', cancelled:'cancelado', pending:'pendente',
  blocked:'bloqueado' };

const ideState = { loaded:false, dir:'', entries:[], truncated:false,
  file:'', content:'', hash:'', dirty:false, diff:null, scripts:[],
  script:'', output:'', result:null, running:false, error:'' };
async function ideGet(path) {
  const res = await fetch(path, { headers:{ Authorization:'Bearer ' + token() } });
  if (res.status === 401 || res.status === 429) noteAuthFailure(res.status);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('Erro: ' + res.status));
  return data;
}
async function ideLoadTree(dir) {
  try {
    const data = await ideGet('/panel/ide/tree?dir=' + encodeURIComponent(dir || ''));
    ideState.dir = data.dir; ideState.entries = data.entries;
    ideState.truncated = data.truncated; ideState.error = '';
  } catch (e) { ideState.error = e.message; }
  load();
}
async function ideInit() {
  if (ideState.loaded) return;
  ideState.loaded = true;
  try {
    const tree = await ideGet('/panel/ide/tree');
    ideState.dir = tree.dir; ideState.entries = tree.entries;
    ideState.truncated = tree.truncated;
    const sc = await ideGet('/panel/ide/scripts');
    ideState.scripts = sc.scripts;
    ideState.script = sc.scripts.includes('test') ? 'test' : (sc.scripts[0] || '');
  } catch (e) { ideState.error = e.message; }
  load();
}
async function ideOpen(file) {
  if (ideState.dirty && !confirm('Descartar alterações não salvas?')) return;
  try {
    const data = await ideGet('/panel/ide/file?path=' + encodeURIComponent(file));
    ideState.file = data.path; ideState.content = data.content;
    ideState.hash = data.hash; ideState.dirty = false; ideState.diff = null;
    ideState.error = '';
  } catch (e) { ideState.error = e.message; }
  load();
}
async function ideDiff() {
  try {
    ideState.diff = await panelPost('/panel/ide/diff',
      { path: ideState.file, content: ideState.content });
  } catch (e) { ideState.error = e.message; }
  load();
}
async function ideSave(btn) {
  if (!confirm('Salvar ' + ideState.file + ' no workspace?')) return;
  btn.disabled = true;
  try {
    const saved = await panelPost('/panel/ide/save', { path: ideState.file,
      content: ideState.content, expectedHash: ideState.hash });
    ideState.hash = saved.hash; ideState.dirty = false; ideState.diff = null;
    ideState.error = '';
  } catch (e) { ideState.error = e.message; }
  load();
}
async function ideRun(btn) {
  if (!ideState.script) return;
  ideState.running = true; ideState.output = 'executando ' + ideState.script + '…';
  load();
  try {
    const r = await panelPost('/panel/ide/run', { script: ideState.script });
    ideState.result = r;
    ideState.output = '$ npm run ' + r.script + '\n' + (r.output || '(sem saída)') +
      '\n[exit ' + (r.exitCode === null ? '—' : r.exitCode) + ' · ' +
      r.durationMs + 'ms' + (r.timedOut ? ' · timeout' : '') + ']';
  } catch (e) { ideState.output = 'erro: ' + e.message; }
  ideState.running = false;
  load();
}
function ideSection(s) {
  ideInit();
  const parent = ideState.dir.includes('/')
    ? ideState.dir.split('/').slice(0, -1).join('/') : '';
  const tree = '<ul class="ide-tree">' +
    (ideState.dir ? '<li><button data-ide-dir="' + esc(parent) +
      '">⬆ ..</button></li>' : '') +
    ideState.entries.map(e => '<li><button class="' +
      (ideState.file === e.path ? 'open' : '') + '" ' +
      (e.kind === 'dir' ? 'data-ide-dir="' : 'data-ide-file="') + esc(e.path) +
      '">' + (e.kind === 'dir' ? '📁 ' : '📄 ') + esc(e.name) +
      '</button></li>').join('') + '</ul>' +
    (ideState.truncated ? '<p class="muted">lista cortada</p>' : '');
  const diffHtml = ideState.diff
    ? '<pre class="ide-diff">' + ideState.diff.lines.map(l =>
        '<span class="' + (l.startsWith('+') ? 'diff-add'
          : l.startsWith('-') ? 'diff-del' : '') + '">' + esc(l) +
        '</span>').join('\n') + '</pre><p class="muted">+' +
        ideState.diff.added + ' / −' + ideState.diff.removed + ' linhas</p>'
    : '';
  const editor = ideState.file
    ? '<p><code>' + esc(ideState.file) + '</code>' +
      (ideState.dirty ? ' <span class="warn">● não salvo</span>' : '') + '</p>' +
      '<textarea class="ide-editor" id="ide-editor" spellcheck="false">' +
      esc(ideState.content) + '</textarea>' +
      '<div class="flow-controls"><button data-ide-diff="1">Ver diff</button>' +
      '<button data-ide-save="1">Salvar</button></div>' + diffHtml
    : '<p class="muted">Escolha um arquivo no explorador para editar. ' +
      'Arquivos protegidos (.env, chaves) não aparecem aqui.</p>';
  const agents = s.specialists && s.specialists.agents
    ? s.specialists.agents.map(a => '<li><span style="color:' + esc(a.color) +
        '">●</span> ' + esc(a.displayName) + ' <span class="muted">' +
        esc(a.state) + (a.currentFile ? ' · ' + esc(a.currentFile) : '') +
        '</span></li>').join('')
    : '';
  const health = s.intelligence
    ? '<p>Saúde arquitetural: <strong>' + s.intelligence.health.score +
      '/100 (' + esc(s.intelligence.health.grade) + ')</strong><br>' +
      '<span class="muted">' + s.intelligence.totals.files + ' arquivos · ' +
      s.intelligence.totals.lines + ' linhas · ' +
      s.intelligence.totals.links + ' ligações</span></p>'
    : '';
  const result = ideState.result
    ? '<p>Última execução: <code>' + esc(ideState.result.script) + '</code> ' +
      (ideState.result.exitCode === 0
        ? '<span class="ok">✓ passou</span>'
        : '<span class="bad">✕ exit ' + esc(ideState.result.exitCode) + '</span>') +
      ' <span class="muted">' + ideState.result.durationMs + 'ms</span></p>'
    : '<p class="muted">Nenhuma execução ainda.</p>';
  return '<section class="wide"><h2>💻 IDE — ambiente integrado de desenvolvimento</h2>' +
    (ideState.error ? '<p class="bad">' + esc(ideState.error) + '</p>' : '') +
    '<div class="ide-grid">' +
    '<div class="ide-box"><h3>📂 Arquivos' +
      (ideState.dir ? ' · ' + esc(ideState.dir) : '') + '</h3>' + tree + '</div>' +
    '<div class="ide-box"><h3>✏️ Editor</h3>' + editor + '</div>' +
    '<div class="ide-box"><h3>🤖 Agentes</h3><ul>' + agents + '</ul>' +
      '<h3>📊 Resultados</h3>' + health + result + '</div>' +
    '</div>' +
    '<div class="ide-box" style="margin-top:10px"><h3>⌨️ Terminal — execução e testes</h3>' +
    '<div class="flow-controls"><select id="ide-script">' +
    ideState.scripts.map(sc => '<option value="' + esc(sc) + '"' +
      (sc === ideState.script ? ' selected' : '') + '>npm run ' + esc(sc) +
      '</option>').join('') + '</select>' +
    '<button data-ide-run="1"' + (ideState.running ? ' disabled' : '') + '>' +
    (ideState.running ? 'Rodando…' : 'Executar') + '</button></div>' +
    '<p class="muted">Só scripts declarados no package.json do workspace, ' +
    'com timeout e saída limitada — sem shell livre pela web.</p>' +
    '<pre class="ide-terminal">' + esc(ideState.output || 'pronto.') + '</pre></div>' +
    '</section>';
}

const videoState = { loaded:false, data:null, project:'', sceneId:'',
  previewUrl:'', previewFor:'', error:'',
  inputs:{ location:'', action:'', duration:'10', charName:'', charDesc:'' } };
async function videoLoad(project) {
  try {
    const q = project ? '?project=' + encodeURIComponent(project) : '';
    videoState.data = await ideGet('/panel/video/state' + q);
    videoState.project = videoState.data.selected
      ? videoState.data.selected.path : '';
    if (videoState.data.selected && !videoState.data.selected.scenes
        .some(sc => sc.id === videoState.sceneId)) {
      videoState.sceneId = videoState.data.selected.scenes.length
        ? videoState.data.selected.scenes[0].id : '';
    }
    videoState.error = '';
  } catch (e) { videoState.error = e.message; }
  load();
}
function videoInit() {
  if (videoState.loaded) return;
  videoState.loaded = true;
  videoLoad('');
}
async function videoPreview(scene) {
  if (!scene || !scene.visualPresent) return;
  const key = scene.id + '|' + scene.visualPath;
  if (videoState.previewFor === key) return;
  videoState.previewFor = key;
  try {
    const res = await fetch('/panel/video/media?path=' +
      encodeURIComponent(scene.visualPath),
      { headers:{ Authorization:'Bearer ' + token() } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();
    if (videoState.previewUrl) URL.revokeObjectURL(videoState.previewUrl);
    videoState.previewUrl = URL.createObjectURL(blob);
    load();
  } catch (e) { videoState.error = 'preview: ' + e.message; }
}
async function videoPost(path, body, btn) {
  if (btn) btn.disabled = true;
  try {
    await panelPost(path, body);
    await videoLoad(videoState.project);
  } catch (e) { alert('Erro: ' + e.message); if (btn) btn.disabled = false; }
}
function videoSection(s) {
  videoInit();
  const d = videoState.data;
  let body = '';
  if (videoState.error) body += '<p class="bad">' + esc(videoState.error) + '</p>';
  if (!d) {
    body += '<p class="muted">Procurando projetos do Video Engine no workspace…</p>';
  } else if (!d.selected) {
    body += '<p class="muted">Nenhum projeto de vídeo no workspace ainda. ' +
      'Peça ao agente pra criar um (imperio video) — personagens, cenas, ' +
      'storyboard, timeline, continuidade, aprovações, renderização e ' +
      'modelos locais aparecem aqui, na mesma plataforma dos agentes.</p>';
  } else {
    const p = d.selected;
    const scene = p.scenes.find(sc => sc.id === videoState.sceneId) ||
      p.scenes[0];
    if (scene) videoPreview(scene);
    const projectSelect = d.projects.length > 1
      ? '<select id="video-project">' + d.projects.map(pr =>
          '<option value="' + esc(pr.path) + '"' +
          (pr.path === p.path ? ' selected' : '') + '>' + esc(pr.title) +
          ' (' + pr.scenes + ' cenas)</option>').join('') + '</select>'
      : '<strong>' + esc(p.title) + '</strong>';
    const script = scene
      ? '<p><strong>' + esc(scene.id) + '</strong> · ' + esc(scene.location) +
        (scene.camera ? ' · 🎥 ' + esc(scene.camera) : '') + '</p><p>' +
        esc(scene.action) + '</p>' +
        (scene.dialogue.length
          ? '<ul>' + scene.dialogue.map(l => '<li><code>' +
              esc(l.characterId) + '</code> “' + esc(l.text) + '”</li>').join('') + '</ul>'
          : '<p class="muted">Sem diálogo nesta cena.</p>')
      : '<p class="muted">Storyboard vazio — adicione a primeira cena abaixo.</p>';
    const preview = scene && scene.visualPresent && videoState.previewUrl
      ? (scene.visualKind === 'video'
          ? '<video controls style="width:100%;border-radius:8px" src="' +
            videoState.previewUrl + '"></video>'
          : '<img alt="referência da cena" style="width:100%;border-radius:8px" src="' +
            videoState.previewUrl + '"><p class="warn">Imagem parada é só ' +
            'referência — a cena final tem que ser vídeo em movimento.</p>')
      : '<p class="muted">Sem clipe gerado pra esta cena ainda. O agente gera ' +
        'o vídeo em movimento; nada de narrado com imagem parada.</p>';
    const characters = p.characters.length
      ? p.characters.map(c => '<li><strong>' + esc(c.name) + '</strong> ' +
          '<span class="muted">[' + esc(c.source) + ']</span><br>' +
          esc(c.description) +
          (c.wardrobe ? '<br><span class="muted">Figurino: ' +
            esc(c.wardrobe) + '</span>' : '') +
          '<br><span class="muted">' + c.references + ' referência(s)' +
          (c.voice ? ' · voz ' + esc(c.voice) : '') + '</span></li>').join('')
      : '<li class="muted">Nenhum personagem na biblioteca.</li>';
    const total = Math.max(p.plannedSeconds, 1);
    const approvalMark = { approved:'✅', rejected:'⛔', pending:'⏸' };
    const storyboard = p.scenes.map(sc =>
      '<div class="approval' + (scene && sc.id === scene.id ? ' open' : '') +
      '"><button data-video-scene="' + esc(sc.id) + '">' +
      approvalMark[sc.approval] + ' ' + esc(sc.id) + ' · ' +
      esc(sc.location) + ' (' + sc.durationSeconds + 's)</button>' +
      '<div class="muted">' + esc(sc.action) + '</div>' +
      '<div class="actions">' +
      '<button data-video-move="' + esc(sc.id) + '|up">⬆</button>' +
      '<button data-video-move="' + esc(sc.id) + '|down">⬇</button>' +
      '<button data-video-approve="' + esc(sc.id) + '">Aprovar cena</button>' +
      '<button class="reject" data-video-reject="' + esc(sc.id) +
      '">Rejeitar</button>' +
      '<button class="reject" data-video-remove="' + esc(sc.id) +
      '">Remover</button></div></div>').join('');
    const timeline = '<div class="video-track">' + p.scenes.map(sc =>
        '<button class="video-clip' +
        (scene && sc.id === scene.id ? ' open' : '') +
        '" style="flex:' + Math.max(sc.durationSeconds, 1) +
        '" data-video-scene="' + esc(sc.id) + '" title="' +
        esc(sc.location) + '">' + esc(sc.id) + '<br>' +
        sc.durationSeconds + 's</button>').join('') + '</div>' +
      '<div class="video-track audio">' + p.scenes.map(sc =>
        '<div class="video-clip" style="flex:' +
        Math.max(sc.durationSeconds, 1) + '">' +
        (sc.dialogue.length ? '🎙 ' + sc.dialogue.length + ' fala(s)' : '·') +
        '</div>').join('') + '</div>' +
      '<p class="muted">Linha do tempo: ' + p.plannedSeconds + 's de ' +
      p.targetDurationSeconds + 's · ' + p.width + '×' + p.height +
      ' · ' + p.fps + 'fps</p>';
    const continuity = (p.continuity.facts.length
        ? '<ul>' + p.continuity.facts.map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>'
        : '<p class="muted">Sem fatos de continuidade registrados.</p>') +
      (Object.keys(p.continuity.characterState).length
        ? '<ul>' + Object.entries(p.continuity.characterState).map(([k, v]) =>
            '<li><code>' + esc(k) + '</code>: ' + esc(v) + '</li>').join('') + '</ul>'
        : '') +
      (p.continuity.issues.length
        ? '<p class="warn">⚠️ ' + p.continuity.issues.length +
          ' ponto(s) de continuidade/prontidão:</p><ul>' +
          p.continuity.issues.map(i => '<li>' + esc(i) + '</li>').join('') + '</ul>'
        : '<p class="ok">✅ Continuidade sem problemas detectados.</p>');
    const models = d.models.length
      ? '<ul>' + d.models.map(m => '<li><code>' + esc(m.id) + '</code> ' +
          esc(m.kind) + ' · ' +
          (m.usable ? '<span class="ok">pronto</span>'
                    : '<span class="warn">pesos faltando/divergentes</span>') +
          (m.minVramMiB ? ' · VRAM mín. ' + m.minVramMiB + ' MiB' : '') +
          '<br><span class="muted">' + m.weights.map(w =>
            esc(w.path) + (w.present ? ' ✓' : ' ✗')).join(' · ') +
          '</span></li>').join('') + '</ul>'
      : '<p class="muted">Nenhum modelo local registrado. O agente registra ' +
        'o modelo que já está no seu disco (nada é baixado sem você).</p>';
    const jobs = d.jobs.length
      ? '<ul>' + d.jobs.map(j => '<li>' + esc(j.label) + ' — <strong>' +
          esc(j.status) + '</strong>' +
          (j.detail ? '<br><span class="muted">' + esc(j.detail) + '</span>' : '') +
          '</li>').join('') + '</ul>'
      : '<p class="muted">Nenhum job de geração/renderização ainda.</p>';
    body += '<div class="flow-controls">' + projectSelect +
      '<button data-video-refresh="1">Atualizar estúdio</button></div>' +
      '<div class="ide-grid">' +
      '<div class="ide-box"><h3>📝 Roteiro</h3>' + script + '</div>' +
      '<div class="ide-box"><h3>🎬 Preview</h3>' + preview + '</div>' +
      '<div class="ide-box"><h3>🎭 Personagens</h3><ul>' + characters +
      '</ul><div class="flow-controls">' +
      '<input id="video-char-name" placeholder="Nome" value="' +
      esc(videoState.inputs.charName) + '">' +
      '<input id="video-char-desc" placeholder="Descrição" value="' +
      esc(videoState.inputs.charDesc) + '">' +
      '<button data-video-add-char="1">Adicionar à biblioteca</button></div>' +
      (p.settings.length ? '<h3>🏙 Cenários</h3><ul>' + p.settings.map(st =>
        '<li><strong>' + esc(st.name) + '</strong> — ' + esc(st.description) +
        '</li>').join('') + '</ul>' : '') +
      (p.wardrobes.length ? '<h3>👕 Figurinos</h3><ul>' + p.wardrobes.map(w =>
        '<li><strong>' + esc(w.name) + '</strong> — ' + esc(w.description) +
        '</li>').join('') + '</ul>' : '') +
      '</div></div>' +
      '<div class="ide-box" style="margin-top:10px"><h3>🎞 Storyboard interativo — aprovação de cenas</h3>' +
      (storyboard || '<p class="muted">Nenhuma cena.</p>') +
      '<div class="flow-controls">' +
      '<input id="video-scene-location" placeholder="Local" value="' +
      esc(videoState.inputs.location) + '">' +
      '<input id="video-scene-action" placeholder="Ação da cena" value="' +
      esc(videoState.inputs.action) + '">' +
      '<input id="video-scene-duration" type="number" min="1" max="600" value="' +
      esc(videoState.inputs.duration) + '" style="width:70px">' +
      '<button data-video-add-scene="1">Adicionar cena</button></div></div>' +
      '<div class="ide-box" style="margin-top:10px"><h3>⏱ Linha do tempo</h3>' +
      timeline + '</div>' +
      '<div class="ide-grid" style="margin-top:10px">' +
      '<div class="ide-box"><h3>🧭 Controle de continuidade</h3>' +
      continuity + '</div>' +
      '<div class="ide-box"><h3>🖥 Modelos locais</h3>' + models + '</div>' +
      '<div class="ide-box"><h3>🎥 Renderização</h3>' +
      (p.readiness.canQueueRender
        ? '<p class="ok">✅ Todas as cenas aprovadas.</p>'
        : '<p class="warn">⏸ Aguardando aprovação: ' +
          esc(p.readiness.unapproved.join(', ') || 'nenhuma cena') + '</p>') +
      '<div class="flow-controls"><button data-video-render="1"' +
      (p.readiness.canQueueRender ? '' : ' disabled') +
      '>Renderizar (enfileirar no motor)</button></div>' + jobs +
      '<p class="muted">Publicar continua pedindo sua autorização nos ' +
      'conectores; renderizar só enfileira o job pro motor/agente.</p></div>' +
      '</div>';
  }
  return '<section class="wide"><h2>🎬 Estúdio de vídeo — produção audiovisual</h2>' +
    body + '</section>';
}
function flowSection(s) {
  const f = s.flow;
  const startControls = '<div class="flow-controls">' +
    '<input type="text" id="flow-objective" maxlength="500" ' +
    'placeholder="Objetivo do fluxo autônomo" value="' +
    esc(flowInputs.objective) + '">' +
    '<button data-flow-start="1">Iniciar fluxo</button></div>';
  if (!f) {
    return '<section class="wide"><h2>Fluxo autônomo</h2>' +
      '<p class="muted">Nenhum fluxo ainda. Etapas automáticas rodam sob ' +
      'política; publicar/merge sempre pede sua autorização.</p>' +
      startControls + '</section>';
  }
  const terminal = ['done', 'cancelled', 'failed'].includes(f.state);
  const icon = (st) => st === 'done' ? '<span class="ok">✓</span>'
    : st === 'running' || st === 'waiting-executor' ? '<span class="warn">●</span>'
    : st === 'waiting-approval' ? '<span class="warn">⏸</span>'
    : st === 'failed' || st === 'blocked' ? '<span class="bad">✕</span>'
    : '<span class="muted">○</span>';
  const steps = f.steps.map(st =>
    '<li>' + icon(st.state) + ' <strong>' + esc(st.label) + '</strong> ' +
    '<span class="muted">' + esc(flowStateLabel[st.state] || st.state) +
    ' · ' + esc(st.detail) + ' · ' + esc(st.owner) +
    (st.policy === 'approval' ? ' · pede autorização' : '') +
    (st.attempts > 1 ? ' · tentativa ' + st.attempts : '') + '</span>' +
    (st.evidence ? '<br><span class="muted">' + esc(st.evidence) + '</span>' : '') +
    '</li>').join('');
  const gate = f.waitingApproval
    ? '<div class="approval"><strong>Autorização pendente: ' +
      esc(f.waitingApproval) + '</strong><div class="actions">' +
      '<button data-flow-authorize="' + esc(f.waitingApproval) + '">Autorizar</button>' +
      '<button class="reject" data-flow-reject="' + esc(f.waitingApproval) + '">Negar</button>' +
      '</div></div>' : '';
  const waitingStep = f.steps.find(st => st.state === 'waiting-executor');
  const failedStep = f.steps.find(st => st.state === 'failed');
  const executorControls = waitingStep
    ? '<div class="approval"><strong>Aguardando executor: ' +
      esc(waitingStep.label) + '</strong>' +
      '<p class="muted">A etapa está estacionada aguardando o executor ' +
      '(sessão principal/agentes) concluir com evidência.</p>' +
      '<div class="flow-controls">' +
      '<input type="text" id="flow-evidence" maxlength="2000" ' +
      'placeholder="Evidência da conclusão (obrigatória)" value="' +
      esc(flowInputs.evidence) + '">' +
      '<button data-flow-complete="1">Concluir com evidência</button>' +
      '</div></div>' : '';
  const retryControls = failedStep
    ? '<div class="approval"><strong>Etapa falhou: ' + esc(failedStep.label) +
      '</strong><div class="actions">' +
      '<button data-flow-retry="1">Tentar de novo</button></div></div>' : '';
  return '<section class="wide"><h2>Fluxo autônomo — ' +
    esc(flowStateLabel[f.state] || f.state) + '</h2>' +
    '<p class="muted">' + esc(f.objective) + '</p>' +
    (terminal ? startControls : '') + executorControls + retryControls +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">' +
    '<div><h3>Pipeline</h3><ul>' + steps + '</ul>' + gate + '</div>' +
    '<div><h3>Atividade dos agentes</h3>' + list(
      f.activity.slice(0, 8).map(a => '<li><code>' + esc(a.owner) + '</code> ' +
        esc(a.detail) + ' <span class="muted">' +
        esc(new Date(a.timestamp).toLocaleTimeString('pt-BR')) + '</span></li>'),
      'Nenhuma atividade ainda.') +
    '<h3>Output</h3><pre style="white-space:pre-wrap">' +
    esc(f.output.slice(-8).join('\n') || '—') + '</pre></div></div>' +
    '<p class="muted">Etapas automáticas rodam sob política; publicar/merge sempre pede sua autorização.</p></section>';
}
function connectorsSection(s) {
  const connectors = s.connectors || [];
  if (!connectors.length) return '';
  const connected = connectors.filter(c => c.accessReleased).length;
  const byCategory = {};
  connectors.forEach(c => {
    (byCategory[c.category] = byCategory[c.category] || []).push(c);
  });
  const groups = Object.entries(byCategory).map(([category, items]) =>
    '<h3>' + esc(category) + '</h3><div class="cards">' + items.map(c =>
      '<div class="card"><strong>' + esc(c.name) + '</strong> ' +
      (c.accessReleased
        ? '<span class="ok">liberado pros agentes</span> <span class="muted">confirmado por você · via ' +
          esc(c.detectedVia || '') + '</span>'
        : c.state === 'connected'
          ? '<span class="warn">detectado, aguardando sua confirmação — agentes sem acesso</span>'
          : '<span class="muted">desligado — o agente conduz o cadastro/conexão, você só preenche seus dados e confirma</span>') +
      (c.state === 'connected' && !c.confirmedByUser
        ? '<div class="actions"><button data-connector-confirm="' + esc(c.id) +
          '">Confirmar e liberar agentes</button></div>'
        : c.confirmedByUser
          ? '<div class="actions"><button class="reject" data-connector-revoke="' +
            esc(c.id) + '">Revogar confirmação</button></div>'
          : '') +
      '<br><span class="muted">agentes: ' + esc(c.allowedAgents.join(', ')) +
      '<br>ações: ' + esc(c.actions.join(', ')) +
      (c.actions.some(a => a === 'publish' || a === 'pay')
        ? ' · <span class="warn">publicar/pagar sempre pede sua autorização</span>'
        : '') +
      '<br>' + esc(c.note) + '</span></div>').join('') + '</div>').join('');
  const tasks = s.connectorTasks || [];
  const taskLabel = { preparing:'agente preparando…',
    'awaiting-authorization':'aguardando sua autorização',
    authorized:'autorizado', executing:'agente executando…',
    done:'concluído', failed:'falhou', denied:'negado por você',
    cancelled:'cancelado' };
  const taskCards = tasks.slice().reverse().map(t =>
    '<div class="approval"><strong>' + esc(t.title) + '</strong> ' +
    '<span class="muted">' + esc(t.connectorName) + ' · ' + esc(t.kind) +
    ' · agente ' + esc(t.agentId) + ' · ' +
    esc(taskLabel[t.status] || t.status) + '</span>' +
    (t.quote ? '<br><span class="ok">Orçamento: ' + esc(t.quote.provider) +
      (t.quote.amount != null ? ' — ' + esc(t.quote.currency || '') + ' ' +
        esc(t.quote.amount) + (t.quote.period ? '/' + esc(t.quote.period) : '') : '') +
      '</span>' : '') +
    (t.preparation ? '<pre class="summary">' + esc(t.preparation) + '</pre>' : '') +
    (t.draft ? '<pre class="summary">Rascunho' +
      (t.draft.to ? ' para ' + esc(t.draft.to) : '') +
      (t.draft.subject ? '\nAssunto: ' + esc(t.draft.subject) : '') +
      '\n' + esc(t.draft.body) + '</pre>' : '') +
    (t.form && t.form.length ? '<br><span class="muted">Formulário: ' +
      t.form.map(f => esc(f.label) + (f.userOnly ? ' (você preenche)' :
        f.value ? ': ' + esc(f.value) : '')).join(' · ') + '</span>' : '') +
    (t.evidence ? '<br><span class="ok">Evidência: ' + esc(t.evidence) + '</span>' : '') +
    (t.error ? '<br><span class="bad">' + esc(t.error) + '</span>' : '') +
    (t.status === 'awaiting-authorization'
      ? '<div><label class="muted">Seus dados pro agente concluir (só o necessário; senha, documento, captcha e pagamento nunca aqui — só na plataforma/cofre):</label>' +
        '<input type="text" maxlength="2000" data-connector-userdata="' + esc(t.id) +
        '" placeholder="Ex.: nome, e-mail, domínio…" style="width:100%"></div>' +
        '<div class="actions">' +
        '<button data-connector-authorize="' + esc(t.id) + '">Preenchi — confirmar e autorizar</button>' +
        '<button class="reject" data-connector-reject="' + esc(t.id) + '">Negar</button></div>'
      : '') +
    (t.status === 'failed'
      ? '<div class="actions"><button data-connector-retry="' + esc(t.id) +
        '">Preparar de novo</button></div>'
      : '') +
    '</div>').join('');
  const options = (items, current) => items.map(([v, l]) =>
    '<option value="' + esc(v) + '"' + (v === current ? ' selected' : '') +
    '>' + esc(l) + '</option>').join('');
  const startForm = '<h3>Agente trabalha pra você (sem manual)</h3>' +
    '<p class="muted">O agente conduz tudo: pesquisa, orçamento, cadastro/conexão ' +
    'e rascunho. Você só preenche seus dados e confirma aqui. Antes da sua ' +
    'confirmação, nenhum agente acessa o conector; depois dela, ele fica ' +
    'liberado pros agentes trabalharem.</p>' +
    '<div class="flow-controls">' +
    '<select id="connector-id">' + options(connectors.map(c => [c.id, c.name]), connectorInputs.connectorId) + '</select>' +
    '<select id="connector-kind">' + options([['contract','contratar/orçamento'],['register','cadastrar conta/domínio'],['message','enviar mensagem/e-mail'],['publish','publicar'],['pay','pagar'],['write','escrever'],['read','consultar']], connectorInputs.kind) + '</select>' +
    '<select id="connector-agent">' + options([['programmer','programador'],['documentation_writer','documentação'],['architect','arquiteto'],['test_engineer','testes'],['optimizer','otimização']], connectorInputs.agentId) + '</select>' +
    '<input type="text" id="connector-objective" maxlength="500" ' +
    'placeholder="Objetivo (ex.: contratar hospedagem e registrar domínio)" value="' +
    esc(connectorInputs.objective) + '">' +
    '<button data-connector-start="1">Agente, prepara pra mim</button></div>' +
    (taskCards || '<p class="muted">Nenhuma tarefa de conector ainda.</p>');
  return '<section class="wide"><h2>Conectores — ' + connected + '/' +
    connectors.length + ' liberados pros agentes</h2>' +
    '<p class="muted">Fluxo: agente conduz o cadastro/conexão → pede seus dados → ' +
    'para na sua confirmação → só depois o conector libera pros agentes, que aí trabalham sozinhos sem pedir a cada ação (só publicar, pagar, contratar e enviar em seu nome pedem de novo). ' +
    'Credenciais só no cofre/env, nunca no painel.</p>' +
    startForm + groups + '</section>';
}
function intelligenceSection(s) {
  const it = s.intelligence;
  if (!it) return '';
  const sev = { high:'bad', medium:'warn', low:'muted' };
  // Grafo de módulos: nós em círculo, arestas de dependência.
  const mods = it.modules.slice(0, 14);
  const pos = {};
  mods.forEach((m, i) => {
    const ang = i / Math.max(mods.length, 1) * Math.PI * 2;
    pos[m.name] = [50 + 42 * Math.cos(ang), 50 + 42 * Math.sin(ang)];
  });
  let edges = '', nodes = '';
  mods.forEach((m) => {
    (m.dependsOn || []).forEach((d) => {
      if (pos[d]) edges += '<line x1="' + pos[m.name][0] + '" y1="' + pos[m.name][1] +
        '" x2="' + pos[d][0] + '" y2="' + pos[d][1] +
        '" stroke="#2563eb" stroke-opacity=".45" stroke-width=".5" marker-end="url(#dep-arrow)"/>';
    });
  });
  mods.forEach((m) => {
    const r = Math.min(7, 2 + Math.sqrt(m.files) / 3);
    nodes += '<circle cx="' + pos[m.name][0] + '" cy="' + pos[m.name][1] + '" r="' + r +
      '" fill="#0d1626" stroke="#60a5fa" stroke-width=".7"><title>' +
      esc(m.name) + ' · ' + m.files + ' arquivos</title></circle>' +
      '<text x="' + pos[m.name][0] + '" y="' + (pos[m.name][1] - r - 1.5) +
      '" fill="#93c5fd" font-size="3.2" text-anchor="middle">' +
      esc(m.name.replace('packages/', '')) + '</text>';
  });
  return '<section class="wide"><h2>Império Project Intelligence — saúde ' +
    it.health.score + '/100 (' + esc(it.health.grade) + ')</h2>' +
    '<p class="muted">' + it.totals.files + ' arquivos · ' + it.totals.lines +
    ' linhas · ' + it.totals.functions + ' funções · ' + it.totals.links +
    ' ligações · mapa atualizado às ' +
    esc(new Date(it.scannedAt).toLocaleTimeString('pt-BR')) +
    ' (persistente, incremental)</p>' +
    healthDonut(it.health.score, it.health.grade) +
    '<p class="muted">Grafo: ' + mods.length + ' de ' + it.modules.length +
    ' módulos · tamanho do nó = arquivos · seta = depende de</p>' +
    '<svg viewBox="0 0 100 100" style="width:100%;max-height:340px;background:#050b16;border:1px solid #1e3a5f;border-radius:10px" role="img" aria-label="Grafo de dependências entre módulos">' +
    '<defs><marker id="dep-arrow" viewBox="0 0 10 10" refX="9" refY="5" ' +
    'markerWidth="4" markerHeight="4" orient="auto-start-reverse">' +
    '<path d="M0,0 L10,5 L0,10 z" fill="#60a5fa"/></marker></defs>' +
    edges + nodes + '</svg>' +
    '<h3>Módulos</h3>' + list(mods.map(m =>
      '<li><code>' + esc(m.name) + '</code> ' + m.files + ' arq · ' + m.lines +
      ' linhas' + (m.dependsOn.length
        ? ' <span class="muted">depende de ' + esc(m.dependsOn.join(', ')) + '</span>' : '') +
      '</li>'), 'Sem módulos mapeados.') +
    '<h3>Funcionalidades → arquivos</h3>' + list(it.features.slice(0, 12).map(f =>
      '<li><code>' + esc(f.name) + '</code> <span class="muted">' + f.files +
      ' arquivos</span></li>'), 'Sem funcionalidades mapeadas.') +
    '<h3>Riscos e duplicações (' + (it.issuesTotal ?? it.issues.length) +
    (it.issuesTotal > it.issues.length
      ? ', mostrando ' + it.issues.length : '') + ')</h3>' + list(
      it.issues.slice(0, 15).map(i =>
        '<li><span class="' + (sev[i.severity] || 'muted') + '">' +
        esc(i.severity) + '</span> ' + esc(i.message) + '</li>'),
      'Nenhum risco arquitetural detectado.') +
    (it.decisions.length
      ? '<h3>Histórico de decisões (' +
        (it.decisionsTotal ?? it.decisions.length) + ')</h3>' +
        list(it.decisions.slice(-8).map(d =>
          '<li>' + esc(d) + '</li>'), '')
      : '') +
    '</section>';
}
function specialistsSection(s) {
  if (!s.specialists) return '';
  const stateLabel = { pending:'aguardando', running:'trabalhando',
    done:'concluído', failed:'falhou', blocked:'bloqueado' };
  const sp = s.specialists;
  const t = sp.turnstile || { spinning:false, activeAgents:[],
    stuckAgents:[], waitingAgents:[], energy:[] };
  const byId = {};
  sp.agents.forEach(a => { byId[a.id] = a; });
  const nameOf = (id) => (byId[id] ? byId[id].displayName : id);
  const ago = (iso) => {
    if (!iso) return 'sem heartbeat';
    const sec = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
    return sec < 60 ? 'há ' + sec + 's'
      : 'há ' + Math.round(sec / 60) + 'min';
  };
  // Confirmação de giro: animação contínua entre atualizações do SSE
  // (delay negativo pela hora atual, a catraca não reinicia a cada render).
  const delay = '-' + ((Date.now() / 1000) % 2.4).toFixed(2) + 's';
  const catracaClass = t.stuckAgents.length ? 'travada'
    : t.spinning ? 'girando' : 'parada';
  const catracaLabel = t.stuckAgents.length
    ? '<span class="warn">catraca com travamento — apoio em andamento</span>'
    : t.spinning
      ? '<span class="ok">catraca girando — agentes trabalhando</span>'
      : '<span class="muted">catraca parada — nenhum agente rodando</span>';
  const catraca = '<div class="catraca-wrap">' +
    '<div class="catraca ' + catracaClass + '" style="animation-delay:' +
    delay + '" role="img" aria-label="Catraca ' + catracaClass + '"></div>' +
    '<div><strong>' + catracaLabel + '</strong><br>' +
    '<span class="pulse' + (t.stuckAgents.length ? ' travado' : '') +
    '"></span>confirmação de giro: último heartbeat ' +
    esc(ago(t.lastHeartbeatAt)) +
    '<br><span class="muted">ativos: ' +
    esc(t.activeAgents.map(nameOf).join(', ') || 'nenhum') +
    ' · travados: ' + esc(t.stuckAgents.map(nameOf).join(', ') || 'nenhum') +
    ' · aguardando: ' + esc(t.waitingAgents.map(nameOf).join(', ') || 'nenhum') +
    '</span></div></div>';
  const energyTo = {};
  (t.energy || []).forEach(e => {
    if (e.active) energyTo[e.to] = e;
  });
  const cards = sp.agents.map((a, i) => {
    const stuck = t.stuckAgents.includes(a.id);
    const support = a.support && !a.support.resolvedAt ? a.support : null;
    const resolved = a.support && a.support.resolvedAt ? a.support : null;
    const cls = stuck ? ' travado'
      : support ? ' apoiando'
      : a.state === 'running' ? ' trabalhando' : '';
    const where = a.state === 'running' || a.currentModule || a.currentFile
      ? '<div><span class="badge">' + esc(a.currentModule || 'módulo —') +
        '</span>' +
        (a.currentFile ? '<span class="badge"><code>' + esc(a.currentFile) +
          '</code></span>' : '') + '</div>' +
        (a.activity ? '<div class="muted">' + esc(a.activity) + '</div>' : '')
      : '<div class="muted">parado em: ' +
        esc(stateLabel[a.state] || a.state) + '</div>';
    return (i ? '<div class="arrow' + (energyTo[a.id] ? ' energia' : '') +
        '" title="' + (energyTo[a.id]
          ? 'energia de ' + esc(nameOf(energyTo[a.id].from)) : '') +
        '">→</div>' : '') +
      '<div class="agent-card' + cls + '" style="border-top-color:' +
      esc(a.color) + '">' +
      '<h3>' + esc(a.displayName) + '</h3>' +
      '<div class="muted">Etapa ' + a.stage + ' · ' +
      esc(stateLabel[a.state] || a.state) +
      (a.readOnly ? ' · somente leitura' : '') +
      (a.optional ? ' · opcional, só com autorização' : '') + '</div>' +
      where +
      '<div class="muted">heartbeat ' + esc(ago(a.heartbeatAt)) + '</div>' +
      (stuck ? '<span class="badge travado">travado ' +
        esc(ago(a.stuckSince)) + ' — buscando informação com os outros</span>' : '') +
      (support ? '<span class="badge apoio">recebendo energia de ' +
        esc(nameOf(support.from)) + '</span><div class="muted">' +
        esc(support.reason) + '</div>' : '') +
      (resolved ? '<span class="badge apoio">apoio de ' +
        esc(nameOf(resolved.from)) + ' resolveu</span><div class="muted">' +
        esc(resolved.resolution || '') + '</div>' : '') +
      '<p class="muted">' + esc(a.responsibility) + '</p>' +
      '<div class="bar"><div style="width:' + a.progress +
      '%;background:' + esc(a.color) + '"></div></div>' +
      '<div class="muted">' + a.progress + '%</div>' +
      (a.summary ? '<p>' + esc(a.summary) + '</p>' : '') +
      '</div>';
  }).join('');
  return '<section class="wide"><h2>Central de agentes especializados — ' +
    sp.overallProgress + '%</h2>' +
    '<p class="muted">' + esc(sp.objective) + '</p>' +
    catraca +
    (sp.counterOffense ? '<p class="muted">Purple team — contra-ataque ' +
      'defensivo + ataque simulado autorizado: ' + sp.counterOffense.cycles +
      ' ciclo(s) (' + sp.counterOffense.incidents + ' incidente(s), ' +
      sp.counterOffense.simulations + ' simulação(ões)) · cobertura ' +
      'MITRE ATT&CK detectada ' + sp.counterOffense.attackCoveragePercent +
      '% · pontos cegos: ' +
      esc(sp.counterOffense.blindSpots.join(', ') || 'nenhum') +
      ' · tempo médio até conter: ' +
      (sp.counterOffense.averageMinutesToContain == null ? '—'
        : sp.counterOffense.averageMinutesToContain + 'min') +
      ' · regras de detecção candidatas: ' +
      sp.counterOffense.detectionRules + '</p>' : '') +
    '<div class="flow">' + cards + '</div>' +
    agendaHtml(sp) +
    '<p class="muted">Fluxo: arquiteto → programador → segurança, testes, ' +
    'documentação e otimização → supervisor. Simulação social é ' +
    'opcional e defensiva: só com autorização e escopo do usuário, ' +
    'envio sempre autorizado no painel. A catraca gira com o ' +
    'heartbeat de cada agente; se um travar, outro especialista entra ' +
    'apoiando em tempo real (energia roxa) até resolver. O supervisor ' +
    'só aprova depois de segurança + testes; aprovações do usuário ' +
    'continuam sendo suas, na seção de aprovações.</p></section>';
}
function agendaHtml(sp) {
  if (!sp.agenda) return '';
  const counts = sp.agenda.counts || {};
  const list = (title, items, fmt, total) => items.length
    ? '<h3>' + title + ' (' + (total ?? items.length) +
      (total > items.length ? ', mostrando ' + items.length : '') +
      ')</h3><ul>' + items.map(fmt).join('') + '</ul>' : '';
  const item = (i, extra) => '<li>' + esc(i.title) +
    ' <span class="muted">[' + esc(i.owner) + ']' +
    (extra ? ' ' + esc(extra) : '') + '</span></li>';
  return '<h3>Agenda da entrega e memória dos agentes</h3>' +
    stackedBar([
      { name:'resolvido', value:counts.resolved || 0, color:'#4ade80' },
      { name:'feito', value:counts.done || 0, color:'#2563eb' },
      { name:'falta', value:counts.pending || 0, color:'#64748b' },
      { name:'bloqueado', value:counts.blocked || 0, color:'#f87171' },
    ], 'Agenda') +
    (sp.memory ? '<p class="muted">Memória: ' + sp.memory.entries +
      ' registros · ' + sp.memory.lessons + ' lições aprendidas · ' +
      sp.memory.openErrors + ' erros abertos (não repetir)</p>' : '') +
    list('Resolvido e conferido', sp.agenda.resolved,
      (i) => item(i, 'conferido por ' + (i.verifiedBy || '?')), counts.resolved) +
    list('Feito, aguardando conferência', sp.agenda.done,
      (i) => item(i, i.evidence || ''), counts.done) +
    list('Falta', sp.agenda.pending, (i) => item(i, i.status), counts.pending) +
    list('Bloqueado', sp.agenda.blocked,
      (i) => item(i, i.evidence || ''), counts.blocked);
}
function chart(values, color, label, fixedMax) {
  const clean = (values || []).filter((v) => Number.isFinite(v));
  if (clean.length < 2)
    return '<p class="muted">' + esc(label) + ': coletando histórico…</p>';
  const max = fixedMax ?? Math.max(...clean);
  const min = fixedMax ? 0 : Math.min(...clean);
  const avg = clean.reduce((a, b) => a + b, 0) / clean.length;
  const span = max - min || 1;
  const y = (v) => (50 - (v - min) / span * 44).toFixed(1);
  const pts = clean.map((v, i) =>
    (i / (clean.length - 1) * 100).toFixed(1) + ',' + y(v)).join(' ');
  const fmt = (v) => Math.round(v * 10) / 10;
  const summary = label + ': agora ' + fmt(clean[clean.length - 1]) +
    ', mínimo ' + fmt(min) + ', média ' + fmt(avg) +
    ', máximo ' + fmt(max);
  return '<div class="muted">' + esc(summary) + '</div>' +
    '<svg class="chart" viewBox="0 0 100 56" preserveAspectRatio="none" ' +
    'role="img" aria-label="' + esc(summary) + '"><title>' +
    esc(summary) + '</title>' +
    '<line x1="0" y1="' + y(avg) + '" x2="100" y2="' + y(avg) +
    '" stroke="#475569" stroke-width=".5" stroke-dasharray="2 2"/>' +
    '<polygon fill="' + color + '" fill-opacity=".15" points="0,54 ' +
    pts + ' 100,54"/>' +
    '<polyline fill="none" stroke="' + color + '" stroke-width="1.6" vector-effect="non-scaling-stroke" points="' +
    pts + '"/></svg>';
}
function stackedBar(parts, label) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  if (!total) return '';
  const summary = label + ': ' +
    parts.map((p) => p.name + ' ' + p.value).join(', ');
  return '<div role="img" aria-label="' + esc(summary) + '" title="' +
    esc(summary) + '" style="display:flex;height:12px;border-radius:6px;' +
    'overflow:hidden;margin:8px 0;background:#16263f">' +
    parts.filter((p) => p.value > 0).map((p) =>
      '<div style="width:' + (p.value / total * 100).toFixed(1) +
      '%;background:' + p.color + '"></div>').join('') + '</div>' +
    '<p class="muted">' + esc(summary) + '</p>';
}
function healthDonut(score, grade) {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const c = 2 * Math.PI * 16;
  const color = s >= 80 ? '#4ade80' : s >= 60 ? '#fbbf24' : '#f87171';
  const summary = 'Saúde arquitetural ' + s + ' de 100, nota ' + grade;
  return '<svg viewBox="0 0 44 44" style="width:88px;height:88px" role="img" ' +
    'aria-label="' + esc(summary) + '"><title>' + esc(summary) + '</title>' +
    '<circle cx="22" cy="22" r="16" fill="none" stroke="#16263f" stroke-width="5"/>' +
    '<circle cx="22" cy="22" r="16" fill="none" stroke="' + color +
    '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' +
    (c * s / 100).toFixed(1) + ' ' + c.toFixed(1) +
    '" transform="rotate(-90 22 22)"/>' +
    '<text x="22" y="24" fill="#e6edf7" font-size="10" font-weight="700" ' +
    'text-anchor="middle">' + s + '</text>' +
    '<text x="22" y="31" fill="#8fa3bf" font-size="6" ' +
    'text-anchor="middle">' + esc(grade) + '</text></svg>';
}
async function panelPost(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token(),
               'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (res.status === 401 || res.status === 429) noteAuthFailure(res.status);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || ('Erro: ' + res.status));
  }
  return res.json().catch(() => ({}));
}
async function decide(taskId, callId, outcome, btn) {
  if (!confirm(outcome === 'cancel'
      ? 'Rejeitar esta ação do agente?'
      : 'Aprovar esta ação do agente?')) return;
  btn.disabled = true;
  try {
    await panelPost('/panel/approvals', { taskId, callId, outcome });
    load();
  } catch (e) { alert('Erro: ' + e.message); btn.disabled = false; }
}
async function flowDecide(step, approved, btn) {
  if (!confirm(approved
      ? 'Autorizar a etapa ' + step + ' do fluxo?'
      : 'Negar e cancelar o fluxo nesta etapa?')) return;
  btn.disabled = true;
  try {
    await panelPost('/panel/flow/authorize', { step, approved });
    load();
  } catch (e) { alert('Erro: ' + e.message); btn.disabled = false; }
}
async function flowStart(btn) {
  const objective = flowInputs.objective.trim();
  if (!objective) { alert('Informe o objetivo do fluxo.'); return; }
  btn.disabled = true;
  try {
    await panelPost('/panel/flow/start', { objective });
    flowInputs.objective = '';
    load();
  } catch (e) { alert('Erro: ' + e.message); btn.disabled = false; }
}
async function flowComplete(btn) {
  const evidence = flowInputs.evidence.trim();
  if (!evidence) { alert('Evidência obrigatória para concluir a etapa.'); return; }
  btn.disabled = true;
  try {
    await panelPost('/panel/flow/complete', { evidence });
    flowInputs.evidence = '';
    load();
  } catch (e) { alert('Erro: ' + e.message); btn.disabled = false; }
}
async function connectorStart(btn) {
  const objective = connectorInputs.objective.trim();
  if (!objective) { alert('Informe o objetivo da tarefa.'); return; }
  btn.disabled = true;
  try {
    await panelPost('/panel/connectors/task/start', {
      connectorId: connectorInputs.connectorId,
      kind: connectorInputs.kind,
      agentId: connectorInputs.agentId,
      objective,
    });
    connectorInputs.objective = '';
    load();
  } catch (e) { alert('Erro: ' + e.message); btn.disabled = false; }
}
async function connectorDecide(id, approved, btn) {
  if (!confirm(approved
      ? 'Confirmar e autorizar o agente a executar esta tarefa em seu nome?'
      : 'Negar e cancelar esta tarefa?')) return;
  const field = document.querySelector('[data-connector-userdata="' + id + '"]');
  const userData = approved && field ? field.value.trim() : '';
  btn.disabled = true;
  try {
    await panelPost('/panel/connectors/task/authorize',
      userData ? { id, approved, userData } : { id, approved });
    load();
  } catch (e) { alert('Erro: ' + e.message); btn.disabled = false; }
}
async function connectorConfirm(id, confirmed, btn) {
  if (!confirm(confirmed
      ? 'Confirmar esta conexão e liberar o conector pros agentes trabalharem?'
      : 'Revogar a confirmação? Os agentes perdem o acesso na hora.')) return;
  btn.disabled = true;
  try {
    await panelPost('/panel/connectors/confirm', { connectorId: id, confirmed });
    load();
  } catch (e) { alert('Erro: ' + e.message); btn.disabled = false; }
}
async function connectorRetry(id, btn) {
  btn.disabled = true;
  try {
    await panelPost('/panel/connectors/task/retry', { id });
    load();
  } catch (e) { alert('Erro: ' + e.message); btn.disabled = false; }
}
async function flowRetry(btn) {
  btn.disabled = true;
  try {
    await panelPost('/panel/flow/retry', {});
    load();
  } catch (e) { alert('Erro: ' + e.message); btn.disabled = false; }
}
grid.addEventListener('click', (ev) => {
  const a = ev.target.closest('[data-approve]');
  const r = ev.target.closest('[data-reject]');
  const fa = ev.target.closest('[data-flow-authorize]');
  const fr = ev.target.closest('[data-flow-reject]');
  const fs = ev.target.closest('[data-flow-start]');
  const fc = ev.target.closest('[data-flow-complete]');
  const ft = ev.target.closest('[data-flow-retry]');
  const cs = ev.target.closest('[data-connector-start]');
  const ca = ev.target.closest('[data-connector-authorize]');
  const cr = ev.target.closest('[data-connector-reject]');
  const ct = ev.target.closest('[data-connector-retry]');
  const cc = ev.target.closest('[data-connector-confirm]');
  const cv = ev.target.closest('[data-connector-revoke]');
  const idir = ev.target.closest('[data-ide-dir]');
  const ifile = ev.target.closest('[data-ide-file]');
  const idiff = ev.target.closest('[data-ide-diff]');
  const isave = ev.target.closest('[data-ide-save]');
  const irun = ev.target.closest('[data-ide-run]');
  const vscene = ev.target.closest('[data-video-scene]');
  const vmove = ev.target.closest('[data-video-move]');
  const vapprove = ev.target.closest('[data-video-approve]');
  const vreject = ev.target.closest('[data-video-reject]');
  const vremove = ev.target.closest('[data-video-remove]');
  const vaddscene = ev.target.closest('[data-video-add-scene]');
  const vaddchar = ev.target.closest('[data-video-add-char]');
  const vrender = ev.target.closest('[data-video-render]');
  const vrefresh = ev.target.closest('[data-video-refresh]');
  if (a) { const [t, c] = a.dataset.approve.split('|'); decide(t, c, 'proceed_once', a); }
  if (r) { const [t, c] = r.dataset.reject.split('|'); decide(t, c, 'cancel', r); }
  if (fa) flowDecide(fa.dataset.flowAuthorize, true, fa);
  if (fr) flowDecide(fr.dataset.flowReject, false, fr);
  if (fs) flowStart(fs);
  if (fc) flowComplete(fc);
  if (ft) flowRetry(ft);
  if (cs) connectorStart(cs);
  if (ca) connectorDecide(ca.dataset.connectorAuthorize, true, ca);
  if (cr) connectorDecide(cr.dataset.connectorReject, false, cr);
  if (ct) connectorRetry(ct.dataset.connectorRetry, ct);
  if (cc) connectorConfirm(cc.dataset.connectorConfirm, true, cc);
  if (cv) connectorConfirm(cv.dataset.connectorRevoke, false, cv);
  if (idir) ideLoadTree(idir.dataset.ideDir);
  if (ifile) ideOpen(ifile.dataset.ideFile);
  if (idiff) ideDiff();
  if (isave) ideSave(isave);
  if (irun) ideRun(irun);
  if (vscene) { videoState.sceneId = vscene.dataset.videoScene; load(); }
  if (vmove) { const [sid, dir] = vmove.dataset.videoMove.split('|');
    videoPost('/panel/video/storyboard', { project: videoState.project,
      action:{ kind:'move', sceneId:sid, direction:dir } }, vmove); }
  if (vapprove) videoPost('/panel/video/approval',
    { project: videoState.project, sceneId: vapprove.dataset.videoApprove,
      approval:'approved' }, vapprove);
  if (vreject) videoPost('/panel/video/approval',
    { project: videoState.project, sceneId: vreject.dataset.videoReject,
      approval:'rejected' }, vreject);
  if (vremove && confirm('Remover esta cena do storyboard?'))
    videoPost('/panel/video/storyboard', { project: videoState.project,
      action:{ kind:'remove', sceneId: vremove.dataset.videoRemove } }, vremove);
  if (vaddscene) videoPost('/panel/video/storyboard',
    { project: videoState.project, action:{ kind:'add',
      location: videoState.inputs.location, action: videoState.inputs.action,
      durationSeconds: Number(videoState.inputs.duration) || 10 } }, vaddscene);
  if (vaddchar) videoPost('/panel/video/character',
    { project: videoState.project, character:{ name: videoState.inputs.charName,
      description: videoState.inputs.charDesc } }, vaddchar);
  if (vrender && confirm('Enfileirar a renderização no Video Engine?'))
    videoPost('/panel/video/render',
      { project: videoState.project, confirm:true }, vrender);
  if (vrefresh) videoLoad(videoState.project);
});
grid.addEventListener('change', (ev) => {
  if (ev.target.id === 'connector-id') connectorInputs.connectorId = ev.target.value;
  if (ev.target.id === 'connector-kind') connectorInputs.kind = ev.target.value;
  if (ev.target.id === 'connector-agent') connectorInputs.agentId = ev.target.value;
  if (ev.target.id === 'ide-script') ideState.script = ev.target.value;
  if (ev.target.id === 'video-project') videoLoad(ev.target.value);
});
grid.addEventListener('input', (ev) => {
  if (ev.target.id === 'flow-objective') flowInputs.objective = ev.target.value;
  if (ev.target.id === 'flow-evidence') flowInputs.evidence = ev.target.value;
  if (ev.target.id === 'connector-objective') connectorInputs.objective = ev.target.value;
  if (ev.target.id === 'video-scene-location')
    videoState.inputs.location = ev.target.value;
  if (ev.target.id === 'video-scene-action')
    videoState.inputs.action = ev.target.value;
  if (ev.target.id === 'video-scene-duration')
    videoState.inputs.duration = ev.target.value;
  if (ev.target.id === 'video-char-name')
    videoState.inputs.charName = ev.target.value;
  if (ev.target.id === 'video-char-desc')
    videoState.inputs.charDesc = ev.target.value;
  if (ev.target.id === 'ide-editor') {
    ideState.content = ev.target.value;
    ideState.dirty = true;
    ideCursor = ev.target.selectionStart || 0;
  }
});
async function load() {
  if (authFailed) return;
  try {
    const res = await fetch('/panel/state', {
      headers: { Authorization: 'Bearer ' + token() },
    });
    if (res.status === 401 || res.status === 429) {
      noteAuthFailure(res.status);
      if (res.status === 401 && polling) {
        clearInterval(polling);
        polling = null;
      }
      return;
    }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    render(await res.json());
  } catch (e) {
    updated.textContent = 'erro ao carregar: ' + e.message;
  }
}
document.getElementById('refresh').onclick = load;
let polling = null;
function startPolling() {
  if (!polling && !authFailed) { load(); polling = setInterval(load, 5000); }
}
async function stream() {
  let reader = null;
  try {
    const res = await fetch('/panel/events', {
      headers: { Authorization: 'Bearer ' + token() },
    });
    if (res.status === 401 || res.status === 429) {
      noteAuthFailure(res.status);
      if (res.body) await res.body.cancel().catch(() => {});
      if (res.status === 429) startPolling();
      return;
    }
    if (!res.ok || !res.body) throw new Error('sem stream');
    reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split('\n\n');
      buffer = chunks.pop();
      for (const chunk of chunks) {
        const line = chunk.split('\n').find(l => l.startsWith('data: '));
        if (line) render(JSON.parse(line.slice(6)));
      }
    }
    throw new Error('stream encerrado');
  } catch (e) {
    if (reader) await reader.cancel().catch(() => {});
    if (!authFailed) {
      updated.textContent = 'tempo real indisponível, atualizando por polling';
      startPolling();
    }
  }
}
stream();
</script>
</body>
</html>`;
