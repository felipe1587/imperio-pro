/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ImperioContent } from '../providers/imperio/imperioTypes.js';

/**
 * A durable wrapper for Império content that carries a stable ID.
 * This ID is preserved across all transformations and is used as the
 * anchor for context graph node identity. The content shape is
 * Império-owned (`ImperioContent`); no legacy provider SDK type is
 * imported here.
 */
export interface HistoryTurn {
  readonly id: string;
  readonly content: ImperioContent;
}

/**
 * Validate the identity invariant this class exists to own: every turn
 * carries a non-empty durable ID, and no two turns share one. A missing
 * or duplicated ID makes the context-graph anchor ambiguous, so it is
 * refused (fail-closed) instead of being stored and mis-anchored later.
 */
function validateTurn(turn: HistoryTurn): void {
  if (
    !turn ||
    typeof turn !== 'object' ||
    typeof turn.id !== 'string' ||
    // A padded ID (" turn-1 ") is a different anchor spelling than
    // the same ID unpadded; storing both makes identity ambiguous.
    // Control characters inside an ID (a newline from a bad import)
    // corrupt every log/graph line the anchor is written to.
    !turn.id ||
    turn.id !== turn.id.trim() ||
    // eslint-disable-next-line no-control-regex -- intentional control-character matching
    /[\0-\x1f\x7f]/.test(turn.id) ||
    !turn.content ||
    typeof turn.content !== 'object' ||
    Array.isArray(turn.content) ||
    (turn.content.role !== undefined &&
      (typeof turn.content.role !== 'string' ||
        // Same spelling rule as the ID: a padded or multi-word role
        // (" user ", "user model") is not a role any provider
        // recognizes, and storing it defers the failure to send time.
        // `\S` alone let control characters through ("user\0model"
        // is one "word" to it), which the ID rule already refuses.
        // eslint-disable-next-line no-control-regex -- intentional control-character matching
        !/^[^\s\0-\x1f\x7f]+$/.test(turn.content.role))) ||
    (turn.content.parts !== undefined && !isDensePartList(turn.content.parts))
  ) {
    throw new Error(
      'AgentChatHistory received a turn without a durable ID or ' +
        'content; refusing to store it (fail-closed).',
    );
  }
}

function isDensePartList(parts: unknown): boolean {
  if (!Array.isArray(parts)) {
    return false;
  }
  // Index loop: `some` skips holes, so a sparse parts list stored a
  // missing part that serializes as `null` later.
  for (let i = 0; i < parts.length; i++) {
    const part: unknown = parts[i];
    if (
      !(i in parts) ||
      !part ||
      typeof part !== 'object' ||
      Array.isArray(part)
    ) {
      return false;
    }
  }
  return true;
}

function validateTurns(turns: readonly HistoryTurn[]): Set<string> {
  if (!Array.isArray(turns)) {
    throw new Error(
      'AgentChatHistory received a non-array history; refusing to ' +
        'store it (fail-closed).',
    );
  }
  const seen = new Set<string>();
  for (const turn of turns) {
    validateTurn(turn);
    if (seen.has(turn.id)) {
      throw new Error(
        `AgentChatHistory received duplicate turn ID "${turn.id}"; ` +
          'refusing to store an ambiguous history anchor (fail-closed).',
      );
    }
    seen.add(turn.id);
  }
  return seen;
}

/**
 * The 'Strong Owner' of chat history turns.
 * It ensures that every turn in the session is associated with a durable ID.
 */
export class AgentChatHistory {
  private history: HistoryTurn[] = [];
  /**
   * IDs currently stored, kept in step with `history` so `push`
   * validates one turn instead of rescanning the whole history
   * (previously O(n) per push, O(n²) over a long session).
   */
  private ids = new Set<string>();

  constructor(initialTurns: HistoryTurn[] = []) {
    this.ids = validateTurns(initialTurns);
    // Copy each turn, not just the list: storing the caller's turn
    // objects let a later `turn.id = …` rewrite the durable anchor
    // (or duplicate it) behind validation's back. Content objects
    // are shared by design (see getContents); the turn wrapper and
    // its ID are owned here.
    this.history = initialTurns.map((turn) => ({ ...turn }));
  }

  /**
   * Adds a new turn to the history.
   * Every turn must have a durable ID, usually provided by the ChatRecordingService.
   */
  push(turn: HistoryTurn) {
    validateTurn(turn);
    if (this.ids.has(turn.id)) {
      throw new Error(
        `AgentChatHistory received duplicate turn ID "${turn.id}"; ` +
          'refusing to store an ambiguous history anchor (fail-closed).',
      );
    }
    this.ids.add(turn.id);
    this.history.push({ ...turn });
  }

  /**
   * Overwrites the entire history with a new list of turns.
   */
  set(turns: readonly HistoryTurn[]) {
    this.ids = validateTurns(turns);
    this.history = turns.map((turn) => ({ ...turn }));
  }

  clear() {
    this.history = [];
    this.ids.clear();
  }

  /**
   * Rolls back the history to a specified length.
   * Useful when a stream fails and we need to remove the un-responded turn(s).
   * Out-of-bounds lengths are a no-op (existing contract); a fractional
   * or non-finite length is refused instead of being silently truncated
   * by `slice`, which could drop a turn the caller meant to keep.
   */
  rollback(length: number) {
    if (!Number.isInteger(length)) {
      throw new Error(
        `AgentChatHistory rollback length must be an integer, got ` +
          `${String(length)} (fail-closed).`,
      );
    }
    if (length >= 0 && length <= this.history.length) {
      // Rolled-back IDs are released: re-adding a turn after a
      // failed stream reuses its ID legitimately.
      for (const removed of this.history.slice(length)) {
        this.ids.delete(removed.id);
      }
      this.history = this.history.slice(0, length);
    }
  }

  get(): readonly HistoryTurn[] {
    // Copy, not the live array: this class is the strong owner, so a
    // caller mutating the returned list must not rewrite history
    // behind its back (the `readonly` type alone does not stop that).
    return this.history.map((turn) => ({ ...turn }));
  }

  /**
   * Returns a copy of the raw Império content list for API consumption.
   */
  getContents(): ImperioContent[] {
    return this.history.map((h) => h.content);
  }

  map<U>(
    callback: (value: HistoryTurn, index: number, array: HistoryTurn[]) => U,
  ): U[] {
    return this.history.map((turn) => ({ ...turn })).map(callback);
  }

  flatMap<U>(
    callback: (
      value: HistoryTurn,
      index: number,
      array: HistoryTurn[],
    ) => U | readonly U[],
  ): U[] {
    return this.history.map((turn) => ({ ...turn })).flatMap(callback);
  }

  get length(): number {
    return this.history.length;
  }
}
