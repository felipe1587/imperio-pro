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
  main { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:14px; padding:16px; }
  section { background:#0d1626; border:1px solid #1e3a5f; border-radius:12px; padding:14px; min-height:90px; }
  ul { margin:0; padding-left:18px; } li { margin:4px 0; word-break:break-word; }
  .muted { color:#8fa3bf; } .ok { color:#4ade80; } .warn { color:#fbbf24; } .bad { color:#f87171; }
  .big { font-size:26px; font-weight:700; }
  button { background:#2563eb; color:#fff; border:0; border-radius:8px; padding:8px 14px; cursor:pointer; }
  code { color:#93c5fd; }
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
function token() {
  let t = sessionStorage.getItem('imperio-panel-token');
  if (!t) {
    t = prompt('Token do servidor (CODER_AGENT_AUTH_TOKEN):') || '';
    sessionStorage.setItem('imperio-panel-token', t);
  }
  return t;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list = (items, empty) => items.length
  ? '<ul>' + items.join('') + '</ul>'
  : '<p class="muted">' + empty + '</p>';
function render(s) {
  const a = s.agents[0] || {};
  grid.innerHTML = [
    '<section><h2>Agentes ativos</h2><div class="big">' + esc(a.activeTasks ?? 0) +
      '</div><p>' + esc(a.name) + ' — <span class="' +
      (a.state === 'working' ? 'warn' : 'ok') + '">' +
      (a.state === 'working' ? 'trabalhando' : 'ocioso') + '</span></p></section>',
    '<section><h2>Tarefas em execução</h2>' + list(
      s.tasks.running.map(t => '<li><code>' + esc(t.id.slice(0,8)) + '</code> ' +
        esc(t.state) + ' · ' + esc(t.model) + '</li>'),
      'Nenhuma tarefa rodando.') +
      '<p class="muted">Total: ' + s.tasks.total + ' · ' +
      esc(Object.entries(s.tasks.byState).map(([k,v]) => k + ': ' + v).join(' · ') || '—') +
      '</p></section>',
    '<section><h2>Aprovações pendentes</h2><div class="big ' +
      (s.approvals.pending.length ? 'warn' : 'ok') + '">' + s.approvals.pending.length +
      '</div><p class="muted">Modo: ' + esc(s.approvals.mode) + '</p>' + list(
      s.approvals.pending.map(t => '<li><code>' + esc(t.id.slice(0,8)) +
        '</code> aguardando você</li>'), '') + '</section>',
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
      '<li>Tempo no ar: ' + s.resources.uptimeSeconds + 's</li></ul></section>',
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
}
async function load() {
  try {
    const res = await fetch('/panel/state', {
      headers: { Authorization: 'Bearer ' + token() },
    });
    if (res.status === 401) {
      sessionStorage.removeItem('imperio-panel-token');
      updated.textContent = 'token inválido — recarregue a página';
      return;
    }
    render(await res.json());
  } catch (e) {
    updated.textContent = 'erro ao carregar: ' + e.message;
  }
}
document.getElementById('refresh').onclick = load;
load();
setInterval(load, 3000);
</script>
</body>
</html>`;
