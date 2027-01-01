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
    specialistsSection(s),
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
      chart(s.resources.history.map(h => h.systemUsedPercent), '#4ade80', 'Memória do sistema (%)') +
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
        '" stroke="#2563eb" stroke-opacity=".45" stroke-width=".5"/>';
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
    '<svg viewBox="0 0 100 100" style="width:100%;max-height:340px;background:#050b16;border:1px solid #1e3a5f;border-radius:10px">' +
    edges + nodes + '</svg>' +
    '<h3>Módulos</h3>' + list(mods.map(m =>
      '<li><code>' + esc(m.name) + '</code> ' + m.files + ' arq · ' + m.lines +
      ' linhas' + (m.dependsOn.length
        ? ' <span class="muted">depende de ' + esc(m.dependsOn.join(', ')) + '</span>' : '') +
      '</li>'), 'Sem módulos mapeados.') +
    '<h3>Funcionalidades → arquivos</h3>' + list(it.features.slice(0, 12).map(f =>
      '<li><code>' + esc(f.name) + '</code> <span class="muted">' + f.files +
      ' arquivos</span></li>'), 'Sem funcionalidades mapeadas.') +
    '<h3>Riscos e duplicações (' + it.issues.length + ')</h3>' + list(
      it.issues.slice(0, 15).map(i =>
        '<li><span class="' + (sev[i.severity] || 'muted') + '">' +
        esc(i.severity) + '</span> ' + esc(i.message) + '</li>'),
      'Nenhum risco arquitetural detectado.') +
    (it.decisions.length
      ? '<h3>Histórico de decisões</h3>' + list(it.decisions.slice(-8).map(d =>
          '<li>' + esc(d) + '</li>'), '')
      : '') +
    '</section>';
}
function specialistsSection(s) {
  if (!s.specialists) return '';
  const stateLabel = { pending:'aguardando', running:'trabalhando',
    done:'concluído', failed:'falhou', blocked:'bloqueado' };
  const cards = s.specialists.agents.map((a, i) =>
    (i ? '<div class="arrow">→</div>' : '') +
    '<div class="agent-card" style="border-top-color:' + esc(a.color) + '">' +
    '<h3>' + esc(a.displayName) + '</h3>' +
    '<div class="muted">Etapa ' + a.stage + ' · ' +
    esc(stateLabel[a.state] || a.state) +
    (a.readOnly ? ' · somente leitura' : '') + '</div>' +
    '<p class="muted">' + esc(a.responsibility) + '</p>' +
    '<div class="bar"><div style="width:' + a.progress +
    '%;background:' + esc(a.color) + '"></div></div>' +
    '<div class="muted">' + a.progress + '%</div>' +
    (a.summary ? '<p>' + esc(a.summary) + '</p>' : '') +
    '</div>').join('');
  return '<section class="wide"><h2>Central de agentes especializados — ' +
    s.specialists.overallProgress + '%</h2>' +
    '<p class="muted">' + esc(s.specialists.objective) + '</p>' +
    '<div class="flow">' + cards + '</div>' +
    agendaHtml(s.specialists) +
    '<p class="muted">Fluxo: arquiteto → programador → segurança, testes, ' +
    'documentação e otimização → supervisor. O supervisor só aprova ' +
    'depois de segurança + testes; aprovações do usuário continuam ' +
    'sendo suas, na seção de aprovações.</p></section>';
}
function agendaHtml(sp) {
  if (!sp.agenda) return '';
  const list = (title, items, fmt) => items.length
    ? '<h3>' + title + ' (' + items.length + ')</h3><ul>' +
      items.map(fmt).join('') + '</ul>' : '';
  const item = (i, extra) => '<li>' + esc(i.title) +
    ' <span class="muted">[' + esc(i.owner) + ']' +
    (extra ? ' ' + esc(extra) : '') + '</span></li>';
  return '<h3>Agenda da entrega e memória dos agentes</h3>' +
    (sp.memory ? '<p class="muted">Memória: ' + sp.memory.entries +
      ' registros · ' + sp.memory.lessons + ' lições aprendidas · ' +
      sp.memory.openErrors + ' erros abertos (não repetir)</p>' : '') +
    list('Resolvido e conferido', sp.agenda.resolved,
      (i) => item(i, 'conferido por ' + (i.verifiedBy || '?'))) +
    list('Feito, aguardando conferência', sp.agenda.done,
      (i) => item(i, i.evidence || '')) +
    list('Falta', sp.agenda.pending, (i) => item(i, i.status)) +
    list('Bloqueado', sp.agenda.blocked,
      (i) => item(i, i.evidence || ''));
}
function chart(values, color, label) {
  if (!values || values.length < 2)
    return '<p class="muted">' + esc(label) + ': coletando histórico…</p>';
  const max = Math.max(...values, 1), min = Math.min(...values, 0);
  const pts = values.map((v, i) =>
    (i / (values.length - 1) * 100).toFixed(1) + ',' +
    (54 - (v - min) / (max - min || 1) * 50).toFixed(1)).join(' ');
  return '<div class="muted">' + esc(label) + ' · agora: ' +
    esc(values[values.length - 1]) + '</div>' +
    '<svg class="chart" viewBox="0 0 100 56" preserveAspectRatio="none">' +
    '<polyline fill="none" stroke="' + color + '" stroke-width="1.6" points="' +
    pts + '"/></svg>';
}
async function decide(taskId, callId, outcome, btn) {
  if (!confirm(outcome === 'cancel'
      ? 'Rejeitar esta ação do agente?'
      : 'Aprovar esta ação do agente?')) return;
  btn.disabled = true;
  try {
    const res = await fetch('/panel/approvals', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token(),
                 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId, callId, outcome }),
    });
    if (!res.ok) alert('Erro: ' + res.status);
    load();
  } catch (e) { alert('Erro: ' + e.message); btn.disabled = false; }
}
grid.addEventListener('click', (ev) => {
  const a = ev.target.closest('[data-approve]');
  const r = ev.target.closest('[data-reject]');
  if (a) { const [t, c] = a.dataset.approve.split('|'); decide(t, c, 'proceed_once', a); }
  if (r) { const [t, c] = r.dataset.reject.split('|'); decide(t, c, 'cancel', r); }
});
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
let polling = null;
function startPolling() {
  if (!polling) { load(); polling = setInterval(load, 3000); }
}
async function stream() {
  try {
    const res = await fetch('/panel/events', {
      headers: { Authorization: 'Bearer ' + token() },
    });
    if (!res.ok || !res.body) throw new Error('sem stream');
    const reader = res.body.getReader();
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
    updated.textContent = 'tempo real indisponível, atualizando por polling';
    startPolling();
  }
}
stream();
</script>
</body>
</html>`;
