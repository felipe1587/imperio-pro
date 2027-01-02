/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * Runtime helpers for the unified panel: safe approval summaries,
 * atomic checkpoint files and memoized state building. Kept apart
 * from the HTTP layer so they can be unit-tested without the server.
 */

/** Hard cap for any single string shown in the panel payload. */
export const PANEL_TEXT_CAP = 500;
/** Cap for the approval summary (command/diff/args preview). */
export const APPROVAL_SUMMARY_CAP = 600;

export function capText(value: unknown, cap = PANEL_TEXT_CAP): string {
  const text = typeof value === 'string' ? value : String(value ?? '');
  if (text.length <= cap) return text;
  const notice = `… [truncado: ${text.length} caracteres no total]`;
  return text.slice(0, Math.max(0, cap - notice.length)) + notice;
}

const SECRET_KEY =
  /(token|secret|password|passwd|api[-_]?key|auth|credential)/i;

/** JSON preview of tool args with secret-looking values redacted. */
function redactValue(key: string, value: unknown, depth = 0): unknown {
  if (SECRET_KEY.test(key)) return '[redigido]';
  if (depth > 3) return '[…]';
  if (Array.isArray(value)) {
    return value.slice(0, 10).map((v) => redactValue('', v, depth + 1));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      Object.entries(value as Record<string, unknown>)
        .slice(0, 20)
        .map(([k, v]) => [k, redactValue(k, v, depth + 1)]),
    );
  }
  return typeof value === 'string' ? capText(value, 120) : value;
}
function summarizeArgs(entries: Array<[string, unknown]>): string {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of entries) {
    safe[key] = redactValue(key, value);
  }
  try {
    return capText(JSON.stringify(safe), 300);
  } catch {
    return '[argumentos não serializáveis]';
  }
}

/**
 * Safe, bounded summary of what an approval will actually do, built
 * from the confirmation details the task already holds. The user
 * must never approve blind: command, edited file + diff preview or
 * MCP tool + args, always truncated. Rendering escapes it again.
 */
export function summarizeApproval(details: {
  type: string;
  title?: string;
  [key: string]: unknown;
}): string {
  const str = (key: string): string => {
    const value = details[key];
    return typeof value === 'string' ? value : '';
  };
  switch (details.type) {
    case 'exec':
    case 'sandbox_expansion': {
      const command = str('command');
      return command
        ? capText(`Comando: ${command}`, APPROVAL_SUMMARY_CAP)
        : capText(details.title ?? 'Executar comando', APPROVAL_SUMMARY_CAP);
    }
    case 'edit': {
      const file = str('filePath') || str('fileName');
      const diff = str('fileDiff');
      const diffLines = diff ? diff.split('\n') : [];
      const preview = diffLines.slice(0, 12).join('\n');
      const more =
        diffLines.length > 12
          ? `\n… (+${diffLines.length - 12} linhas de diff)`
          : '';
      return capText(
        `Editar: ${file}${preview ? `\n${preview}${more}` : ''}`,
        APPROVAL_SUMMARY_CAP,
      );
    }
    case 'mcp': {
      const tool = str('toolDisplayName') || str('toolName');
      const server = str('serverName');
      const rawArgs = details['toolArgs'];
      const args =
        rawArgs && typeof rawArgs === 'object' && !Array.isArray(rawArgs)
          ? summarizeArgs(Object.entries(rawArgs))
          : '';
      return capText(
        `Ferramenta MCP: ${server ? `${server}/` : ''}${tool}${args ? ` ${args}` : ''}`,
        APPROVAL_SUMMARY_CAP,
      );
    }
    case 'info': {
      const prompt = str('prompt');
      return capText(
        prompt || details.title || 'Confirmar',
        APPROVAL_SUMMARY_CAP,
      );
    }
    case 'ask_user': {
      const rawQuestions = details['questions'];
      const questions = Array.isArray(rawQuestions)
        ? rawQuestions
            .map((q: unknown) => {
              if (q && typeof q === 'object' && 'question' in q) {
                const text = q.question;
                return typeof text === 'string' ? text : '';
              }
              return '';
            })
            .filter(Boolean)
            .join(' · ')
        : '';
      return capText(
        questions || details.title || 'Responder perguntas',
        APPROVAL_SUMMARY_CAP,
      );
    }
    case 'exit_plan_mode': {
      const plan = str('planPath');
      return capText(
        plan
          ? `Sair do modo plano: ${plan}`
          : (details.title ?? 'Sair do modo plano'),
        APPROVAL_SUMMARY_CAP,
      );
    }
    default:
      return capText(details.title ?? details.type, APPROVAL_SUMMARY_CAP);
  }
}

/**
 * Atomic JSON write (tmp + rename) for panel checkpoints. Never
 * throws: persistence is a resume aid, not a reason to fail a
 * transition that already happened in memory.
 */
export function writeJsonAtomic(file: string, data: unknown): boolean {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, file);
    return true;
  } catch {
    return false;
  }
}

/** Reads a JSON checkpoint; missing/corrupt file reads as null. */
export function readJsonSafe<T>(file: string): T | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    return null;
  }
}

export interface MemoizedState<T> {
  get: () => Promise<T>;
  invalidate: () => void;
}

/**
 * Shares one state build across concurrent panel consumers (SSE
 * ticks + polling + manual refresh) and caches it briefly, so N
 * open tabs do not trigger N full scans.
 */
export function memoizePanelState<T>(
  build: () => Promise<T>,
  ttlMs = 1500,
  now: () => number = Date.now,
): MemoizedState<T> {
  let cached: { value: T; at: number } | null = null;
  let inFlight: Promise<T> | null = null;
  return {
    get: () => {
      if (cached && now() - cached.at < ttlMs) {
        return Promise.resolve(cached.value);
      }
      if (!inFlight) {
        inFlight = build()
          .then((value) => {
            cached = { value, at: now() };
            return value;
          })
          .finally(() => {
            inFlight = null;
          });
      }
      return inFlight;
    },
    invalidate: () => {
      cached = null;
    },
  };
}
