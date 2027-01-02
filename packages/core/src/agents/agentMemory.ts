/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Memória reforçada + agenda compartilhada dos agentes do Império Pro.
 *
 * Não duplica o que já existe: a memória hierárquica de projeto
 * (config/memory.ts, IMPERIO.md) continua sendo o contexto do usuário;
 * compressão de contexto e checkpoint de sessão continuam como estão.
 * O que faltava era memória POR AGENTE que sobrevive à sessão
 * (decisões, erros, correções aprendidas, arquivos tocados) e uma
 * agenda única da entrega (feito / falta / resolvido, com dono e
 * evidência) para nada passar batido entre especialistas.
 *
 * Blindagem:
 * - Item da agenda só fecha com evidência registrada.
 * - Quem fez NÃO confere o próprio item: verificação cruzada exige
 *   verificador diferente do dono.
 * - Erro registrado vira lição: recall() devolve erros/lições do
 *   agente para entrar no prompt da próxima execução (não repetir).
 * - Persistência em arquivo JSON com escrita atômica (tmp + rename),
 *   teto por agente com compactação que preserva lições e erros
 *   não resolvidos (o esquecimento é do ruído, não do aprendizado).
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

export type MemoryEntryKind = 'decision' | 'error' | 'lesson' | 'file' | 'note';

export interface MemoryEntry {
  id: string;
  agentId: string;
  kind: MemoryEntryKind;
  text: string;
  evidence?: string;
  /** Erro já corrigido/aprendido deixa de bloquear, mas fica registrado. */
  resolved?: boolean;
  createdAt: string;
}

export type AgendaStatus = 'todo' | 'doing' | 'done' | 'resolved' | 'blocked';

export interface AgendaItem {
  id: string;
  title: string;
  owner: string;
  status: AgendaStatus;
  evidence?: string;
  /** Quem conferiu (nunca o próprio dono). */
  verifiedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryFile {
  version: 1;
  entries: MemoryEntry[];
  agenda: AgendaItem[];
}

/** Teto de entradas por agente; lições/erros abertos nunca são cortados. */
export const MAX_ENTRIES_PER_AGENT = 500;

function isMemoryFile(value: unknown): value is MemoryFile {
  if (typeof value !== 'object' || value === null) return false;
  const data: Record<string, unknown> = { ...value };
  return (
    data['version'] === 1 &&
    Array.isArray(data['entries']) &&
    Array.isArray(data['agenda'])
  );
}

let seq = 0;
const nextId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export class AgentMemoryStore {
  private entries: MemoryEntry[] = [];
  private agenda: AgendaItem[] = [];

  /** Sem filePath, funciona só em memória (testes/painel). */
  constructor(private readonly filePath?: string) {
    this.load();
  }

  private load(): void {
    if (!this.filePath) return;
    try {
      const data: unknown = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      if (isMemoryFile(data)) {
        // Itens inválidos são descartados um a um: arquivo meio
        // corrompido não derruba recall/agenda depois.
        this.entries = data.entries.filter(
          (e) =>
            e &&
            typeof e.id === 'string' &&
            typeof e.agentId === 'string' &&
            typeof e.text === 'string',
        );
        this.agenda = data.agenda.filter(
          (a) =>
            a &&
            typeof a.id === 'string' &&
            typeof a.title === 'string' &&
            typeof a.owner === 'string' &&
            ['todo', 'doing', 'done', 'blocked', 'resolved'].includes(a.status),
        );
      }
    } catch {
      // Arquivo ausente/corrompido: começa limpo, nunca derruba o agente.
    }
  }

  private persist(): void {
    if (!this.filePath) return;
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
      const data: MemoryFile = {
        version: 1,
        entries: this.entries,
        agenda: this.agenda,
      };
      fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
      fs.renameSync(tmp, this.filePath);
    } catch {
      // Persistência é apoio à retomada: falha de disco (permissão,
      // caminho inválido, disco cheio) nunca derruba o agente; a
      // memória em RAM continua valendo nesta sessão.
    }
  }

  /** Registra na memória do agente (decisão, erro, lição, arquivo, nota). */
  remember(
    agentId: string,
    kind: MemoryEntryKind,
    text: string,
    evidence?: string,
  ): MemoryEntry {
    const entry: MemoryEntry = {
      id: nextId('mem'),
      agentId,
      kind,
      text,
      evidence,
      resolved: kind === 'error' ? false : undefined,
      createdAt: new Date().toISOString(),
    };
    this.entries.push(entry);
    this.compact(agentId);
    this.persist();
    return entry;
  }

  /** Marca um erro como resolvido e guarda a lição aprendida. */
  resolveError(entryId: string, lesson: string): boolean {
    const entry = this.entries.find((e) => e.id === entryId);
    if (!entry || entry.kind !== 'error') return false;
    entry.resolved = true;
    this.remember(entry.agentId, 'lesson', lesson, `erro ${entryId}`);
    return true;
  }

  /**
   * Compactação anti-esquecimento: acima do teto, corta o ruído mais
   * antigo (notas, arquivos, erros já resolvidos e decisões antigas).
   * Lições e erros não resolvidos ficam sempre — só eles podem fazer
   * o agente passar do teto, porque são o aprendizado que não se perde.
   */
  private compact(agentId: string): void {
    const mine = this.entries.filter((e) => e.agentId === agentId);
    if (mine.length <= MAX_ENTRIES_PER_AGENT) return;
    const removable = mine.filter(
      (e) =>
        e.kind === 'note' ||
        e.kind === 'file' ||
        e.kind === 'decision' ||
        (e.kind === 'error' && e.resolved),
    );
    const excess = mine.length - MAX_ENTRIES_PER_AGENT;
    const drop = new Set(removable.slice(0, excess).map((e) => e.id));
    this.entries = this.entries.filter((e) => !drop.has(e.id));
  }

  /**
   * O que o agente precisa lembrar antes de trabalhar de novo:
   * lições, erros abertos e decisões recentes, em texto p/ prompt.
   */
  recall(agentId: string, limit = 30): string {
    const mine = this.entries.filter((e) => e.agentId === agentId);
    const lessons = mine.filter((e) => e.kind === 'lesson');
    const openErrors = mine.filter((e) => e.kind === 'error' && !e.resolved);
    const decisions = mine.filter((e) => e.kind === 'decision').slice(-10);
    const lines: string[] = [];
    if (openErrors.length) {
      lines.push('Erros seus ainda não resolvidos (não repita):');
      lines.push(...openErrors.slice(-limit).map((e) => `- ${e.text}`));
    }
    if (lessons.length) {
      lines.push('Lições aprendidas (aplique sempre):');
      lines.push(...lessons.slice(-limit).map((e) => `- ${e.text}`));
    }
    if (decisions.length) {
      lines.push('Decisões recentes suas:');
      lines.push(...decisions.map((e) => `- ${e.text}`));
    }
    return lines.join('\n');
  }

  entriesFor(agentId: string): MemoryEntry[] {
    return structuredClone(this.entries.filter((e) => e.agentId === agentId));
  }

  openErrors(agentId?: string): MemoryEntry[] {
    return this.entries.filter(
      (e) =>
        e.kind === 'error' &&
        !e.resolved &&
        (!agentId || e.agentId === agentId),
    );
  }

  // ---- Agenda compartilhada da entrega ----

  /**
   * Agenda idempotente: item equivalente (mesmo dono + mesmo título)
   * já existente é reaproveitado em vez de duplicado. É o que faz
   * construtor/restauração sobre memória viva não inflar a agenda.
   */
  addAgenda(title: string, owner: string): AgendaItem {
    const existing = this.agenda.find(
      (a) => a.owner === owner && a.title === title && a.status !== 'resolved',
    );
    if (existing) return existing;
    const now = new Date().toISOString();
    const item: AgendaItem = {
      id: nextId('agenda'),
      title,
      owner,
      status: 'todo',
      createdAt: now,
      updatedAt: now,
    };
    this.agenda.push(item);
    this.persist();
    return item;
  }

  private findAgenda(id: string): AgendaItem {
    const item = this.agenda.find((a) => a.id === id);
    if (!item) throw new Error(`Item de agenda inexistente: ${id}`);
    return item;
  }

  /**
   * Máquina de estados da agenda: todo/blocked/done -> doing (done
   * reabre p/ reexecução), mas resolved é terminal — start nunca
   * reabre item já conferido por outro agente.
   */
  startAgenda(id: string): AgendaItem {
    const item = this.findAgenda(id);
    if (item.status === 'resolved') return item;
    item.status = 'doing';
    item.updatedAt = new Date().toISOString();
    this.persist();
    return item;
  }

  /**
   * Fecha item só com evidência — nada passa batido sem prova.
   * Item resolved é terminal: complete não sobrescreve a evidência
   * nem quem conferiu.
   */
  completeAgenda(id: string, evidence: string): AgendaItem {
    if (!evidence.trim()) {
      throw new Error('Agenda não fecha sem evidência do que foi feito.');
    }
    const item = this.findAgenda(id);
    if (item.status === 'resolved') return item;
    item.status = 'done';
    item.evidence = evidence;
    item.updatedAt = new Date().toISOString();
    this.persist();
    return item;
  }

  /**
   * Verificação cruzada: quem fez não confere. Só item done vira
   * resolved, e só por outro agente.
   */
  verifyAgenda(id: string, verifier: string): AgendaItem {
    const item = this.findAgenda(id);
    if (item.status !== 'done') {
      throw new Error('Só item concluído (done) pode ser verificado.');
    }
    if (verifier === item.owner) {
      throw new Error(
        'Verificação cruzada: quem fez não confere o próprio item.',
      );
    }
    item.status = 'resolved';
    item.verifiedBy = verifier;
    item.updatedAt = new Date().toISOString();
    this.persist();
    return item;
  }

  blockAgenda(id: string, reason: string): AgendaItem {
    const item = this.findAgenda(id);
    // Resolved é terminal: bloqueio tardio não derruba item conferido.
    if (item.status === 'resolved') return item;
    item.status = 'blocked';
    item.evidence = reason;
    item.updatedAt = new Date().toISOString();
    this.persist();
    return item;
  }

  agendaItems(): AgendaItem[] {
    return structuredClone(this.agenda);
  }

  /** Resumo feito/falta/resolvido para coordenador e painel. */
  agendaSummary(): {
    done: AgendaItem[];
    pending: AgendaItem[];
    resolved: AgendaItem[];
    blocked: AgendaItem[];
  } {
    return {
      done: this.agenda.filter((a) => a.status === 'done'),
      pending: this.agenda.filter(
        (a) => a.status === 'todo' || a.status === 'doing',
      ),
      resolved: this.agenda.filter((a) => a.status === 'resolved'),
      blocked: this.agenda.filter((a) => a.status === 'blocked'),
    };
  }

  /** Snapshot serializável (checkpoint/painel). */
  snapshot(): MemoryFile {
    return structuredClone({
      version: 1 as const,
      entries: this.entries,
      agenda: this.agenda,
    });
  }

  static fromSnapshot(data: MemoryFile, filePath?: string): AgentMemoryStore {
    const store = new AgentMemoryStore(filePath);
    // Cópias: mutar o store restaurado não altera o snapshot/checkpoint.
    store.entries = (data.entries ?? []).map((e) => ({ ...e }));
    store.agenda = (data.agenda ?? []).map((a) => ({ ...a }));
    return store;
  }
}
