/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { AgentChatHistory, type HistoryTurn } from './agentChatHistory.js';

describe('AgentChatHistory', () => {
  const dummyTurns: HistoryTurn[] = [
    {
      id: 'turn-1',
      content: { role: 'user', parts: [{ text: 'Hello' }] },
    },
    {
      id: 'turn-2',
      content: { role: 'model', parts: [{ text: 'Hi there' }] },
    },
    {
      id: 'turn-3',
      content: { role: 'user', parts: [{ text: 'How are you?' }] },
    },
  ];

  it('should initialize with empty history by default', () => {
    const history = new AgentChatHistory();
    expect(history.length).toBe(0);
    expect(history.get()).toEqual([]);
  });

  it('should initialize with provided turns', () => {
    const history = new AgentChatHistory(dummyTurns);
    expect(history.length).toBe(3);
    expect(history.get()).toEqual(dummyTurns);
  });

  it('should push new turns', () => {
    const history = new AgentChatHistory();
    history.push(dummyTurns[0]);
    expect(history.length).toBe(1);
    expect(history.get()[0]).toEqual(dummyTurns[0]);
  });

  it('should set and overwrite history turns', () => {
    const history = new AgentChatHistory(dummyTurns.slice(0, 1));
    expect(history.length).toBe(1);
    history.set(dummyTurns);
    expect(history.length).toBe(3);
    expect(history.get()).toEqual(dummyTurns);
  });

  it('should clear history', () => {
    const history = new AgentChatHistory(dummyTurns);
    expect(history.length).toBe(3);
    history.clear();
    expect(history.length).toBe(0);
    expect(history.get()).toEqual([]);
  });

  describe('rollback', () => {
    it('should roll back history to a specified length', () => {
      const history = new AgentChatHistory(dummyTurns);
      history.rollback(1);
      expect(history.length).toBe(1);
      expect(history.get()).toEqual([dummyTurns[0]]);
    });

    it('should roll back to 0', () => {
      const history = new AgentChatHistory(dummyTurns);
      history.rollback(0);
      expect(history.length).toBe(0);
      expect(history.get()).toEqual([]);
    });

    it('should do nothing if rollback length is out of bounds (negative)', () => {
      const history = new AgentChatHistory(dummyTurns);
      history.rollback(-1);
      expect(history.length).toBe(3);
      expect(history.get()).toEqual(dummyTurns);
    });

    it('should do nothing if rollback length is out of bounds (greater than current history length)', () => {
      const history = new AgentChatHistory(dummyTurns);
      history.rollback(5);
      expect(history.length).toBe(3);
      expect(history.get()).toEqual(dummyTurns);
    });
  });

  it('should return raw Império content array via getContents()', () => {
    const history = new AgentChatHistory(dummyTurns);
    expect(history.getContents()).toEqual(
      dummyTurns.map((turn) => turn.content),
    );
  });

  it('should support mapping and flatMapping operations', () => {
    const history = new AgentChatHistory(dummyTurns);
    const mappedIds = history.map((turn) => turn.id);
    expect(mappedIds).toEqual(['turn-1', 'turn-2', 'turn-3']);

    const flatMappedParts = history.flatMap((turn) => turn.content.parts || []);
    expect(flatMappedParts).toEqual([
      { text: 'Hello' },
      { text: 'Hi there' },
      { text: 'How are you?' },
    ]);
  });

  it('refuses turns without a durable ID and duplicate IDs', () => {
    const history = new AgentChatHistory(dummyTurns.slice(0, 1));
    expect(() =>
      history.push({ id: '  ', content: { role: 'user', parts: [] } }),
    ).toThrow(/fail-closed/);
    // Duplicate anchor: two turns with one ID is ambiguous identity.
    expect(() => history.push(dummyTurns[0])).toThrow(/duplicate/);
    expect(() => new AgentChatHistory([dummyTurns[0], dummyTurns[0]])).toThrow(
      /duplicate/,
    );
    expect(() => history.set([dummyTurns[1], dummyTurns[1]])).toThrow(
      /duplicate/,
    );
    expect(history.length).toBe(1);
  });

  it('get() returns a copy the caller cannot use to rewrite history', () => {
    const history = new AgentChatHistory(dummyTurns);
    const leaked = history.get() as HistoryTurn[];
    leaked.pop();
    leaked.push({ id: 'injected', content: { role: 'user', parts: [] } });
    expect(history.length).toBe(3);
    expect(history.map((turn) => turn.id)).toEqual([
      'turn-1',
      'turn-2',
      'turn-3',
    ]);
  });

  it('refuses a fractional rollback instead of silently truncating', () => {
    const history = new AgentChatHistory(dummyTurns);
    expect(() => history.rollback(1.5)).toThrow(/fail-closed/);
    expect(() => history.rollback(Number.NaN)).toThrow(/fail-closed/);
    expect(history.length).toBe(3);
  });
});

describe('AgentChatHistory ownership regressions (frente C)', () => {
  it('mutating a pushed or returned turn cannot rewrite the durable ID', () => {
    const history = new AgentChatHistory();
    const turn: HistoryTurn = {
      id: 'turn-1',
      content: { role: 'user', parts: [{ text: 'Hello' }] },
    };
    history.push(turn);
    (turn as { id: string }).id = 'turn-2';
    const leaked = history.get()[0] as { id: string };
    leaked.id = 'turn-3';
    history.map((mapped) => {
      (mapped as { id: string }).id = 'turn-4';
      return mapped.id;
    });
    expect(history.map((t) => t.id)).toEqual(['turn-1']);
    // The original ID is still taken; the mutated spellings are not.
    expect(() =>
      history.push({ id: 'turn-1', content: { role: 'user', parts: [] } }),
    ).toThrow(/duplicate/);
  });

  it('refuses malformed content shapes instead of storing them', () => {
    const history = new AgentChatHistory();
    for (const content of [
      [],
      { role: 42, parts: [] },
      { role: 'user', parts: 'hello' },
    ]) {
      expect(() =>
        history.push({
          id: 'turn-x',
          content: content as never,
        }),
      ).toThrow(/fail-closed/);
    }
    expect(history.length).toBe(0);
  });
});

describe('AgentChatHistory regressions (frente B)', () => {
  it('refuses padded IDs, blank roles, malformed parts and non-array histories', () => {
    const history = new AgentChatHistory();
    for (const turn of [
      { id: ' turn-1 ', content: { role: 'user', parts: [] } },
      { id: 'turn-1', content: { role: '  ', parts: [] } },
      { id: 'turn-1', content: { role: 'user', parts: [null] } },
      { id: 'turn-1', content: { role: 'user', parts: [['x']] } },
    ]) {
      expect(() => history.push(turn as never)).toThrow(/fail-closed/);
    }
    expect(() => history.set(null as never)).toThrow(/fail-closed/);
    expect(() => new AgentChatHistory(null as never)).toThrow(/fail-closed/);
    expect(history.length).toBe(0);
  });

  it('rollback and clear release IDs for legitimate reuse', () => {
    const history = new AgentChatHistory();
    history.push({ id: 'turn-1', content: { role: 'user', parts: [] } });
    history.push({ id: 'turn-2', content: { role: 'model', parts: [] } });
    history.rollback(1);
    // turn-2 was rolled back (failed stream): its ID is free again,
    // turn-1 is still taken.
    history.push({ id: 'turn-2', content: { role: 'model', parts: [] } });
    expect(() =>
      history.push({ id: 'turn-1', content: { role: 'user', parts: [] } }),
    ).toThrow(/duplicate/);
    history.clear();
    history.push({ id: 'turn-1', content: { role: 'user', parts: [] } });
    expect(history.length).toBe(1);
    history.set([{ id: 'turn-9', content: { role: 'user', parts: [] } }]);
    history.push({ id: 'turn-1', content: { role: 'user', parts: [] } });
    expect(history.map((t) => t.id)).toEqual(['turn-9', 'turn-1']);
  });
});

describe('AgentChatHistory regressions (coração/legado)', () => {
  it('refuses control characters in IDs and padded or multi-word roles', () => {
    const history = new AgentChatHistory();
    expect(() =>
      history.push({
        id: 'turn-1\ninjected',
        content: { role: 'user', parts: [] },
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      history.push({
        id: 'turn-1',
        content: { role: ' user ', parts: [] },
      }),
    ).toThrow(/fail-closed/);
    expect(() =>
      history.push({
        id: 'turn-1',
        content: { role: 'user model', parts: [] },
      }),
    ).toThrow(/fail-closed/);
    expect(history.length).toBe(0);
    history.push({ id: 'turn-1', content: { role: 'user', parts: [] } });
    expect(history.length).toBe(1);
  });
});

describe('AgentChatHistory regressions (frente B, ciclo atual)', () => {
  it('refuses control characters inside a role', () => {
    const history = new AgentChatHistory();
    expect(() =>
      history.push({
        id: 'turn-1',
        content: { role: 'user\u0000model', parts: [] },
      }),
    ).toThrow(/fail-closed/);
    expect(history.length).toBe(0);
  });
});

describe('AgentChatHistory regressions (frente B, novo ciclo)', () => {
  it('refuses a sparse parts list instead of storing a missing part', () => {
    const parts: unknown[] = [];
    parts.length = 2;
    parts[1] = { text: 'hi' };
    const history = new AgentChatHistory();
    expect(() =>
      history.push({
        id: 'turn-1',
        content: { role: 'user', parts } as never,
      }),
    ).toThrow(/fail-closed/);
    expect(history.length).toBe(0);
  });
});
