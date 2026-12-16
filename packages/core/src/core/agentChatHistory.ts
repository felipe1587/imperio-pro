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
function validateTurns(turns: readonly HistoryTurn[]): void {
  const seen = new Set<string>();
  for (const turn of turns) {
    if (
      !turn ||
      typeof turn.id !== 'string' ||
      !turn.id.trim() ||
      !turn.content ||
      typeof turn.content !== 'object' ||
      Array.isArray(turn.content) ||
      (turn.content.role !== undefined &&
        typeof turn.content.role !== 'string') ||
      (turn.content.parts !== undefined &&
        !Array.isArray(turn.content.parts))
    ) {
      throw new Error(
        'AgentChatHistory received a turn without a durable ID or ' +
          'content; refusing to store it (fail-closed).',
      );
    }
    if (seen.has(turn.id)) {
      throw new Error(
        `AgentChatHistory received duplicate turn ID "${turn.id}"; ` +
          'refusing to store an ambiguous history anchor (fail-closed).',
      );
    }
    seen.add(turn.id);
  }
}

/**
 * The 'Strong Owner' of chat history turns.
 * It ensures that every turn in the session is associated with a durable ID.
 */
export class AgentChatHistory {
  private history: HistoryTurn[] = [];

  constructor(initialTurns: HistoryTurn[] = []) {
    validateTurns(initialTurns);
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
    validateTurns([...this.history, turn]);
    this.history.push({ ...turn });
  }

  /**
   * Overwrites the entire history with a new list of turns.
   */
  set(turns: readonly HistoryTurn[]) {
    validateTurns(turns);
    this.history = turns.map((turn) => ({ ...turn }));
  }

  clear() {
    this.history = [];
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
