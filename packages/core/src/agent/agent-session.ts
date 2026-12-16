/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  AgentProtocol,
  AgentSend,
  AgentEvent,
  Unsubscribe,
} from './types.js';

/**
 * AgentSession is a wrapper around AgentProtocol that provides a more
 * convenient API for consuming agent activity as an AsyncIterable.
 */
export class AgentSession implements AgentProtocol {
  private _protocol: AgentProtocol;

  constructor(protocol: AgentProtocol) {
    // A malformed protocol used to crash on first use, far from the
    // wiring bug; refuse it at construction (fail-closed).
    if (
      !protocol ||
      typeof protocol !== 'object' ||
      typeof protocol.send !== 'function' ||
      typeof protocol.subscribe !== 'function' ||
      typeof protocol.abort !== 'function' ||
      !Array.isArray(protocol.events)
    ) {
      throw new Error(
        'AgentSession requires a protocol with send/subscribe/abort ' +
          'and an events array (fail-closed).',
      );
    }
    this._protocol = protocol;
  }

  async send(payload: AgentSend): Promise<{ streamId: string | null }> {
    const result = await this._protocol.send(payload);
    // sendStream keys its whole lifecycle off this value: a blank or
    // non-string streamId previously fell into the "follow any active
    // stream" branch (or waited forever) instead of failing here.
    if (
      !result ||
      typeof result !== 'object' ||
      (result.streamId !== null &&
        (typeof result.streamId !== 'string' || !result.streamId.trim()))
    ) {
      throw new Error(
        'Agent protocol returned an invalid streamId (fail-closed).',
      );
    }
    return result;
  }

  subscribe(callback: (event: AgentEvent) => void): Unsubscribe {
    if (typeof callback !== 'function') {
      throw new Error(
        'AgentSession.subscribe requires a callback (fail-closed).',
      );
    }
    const unsubscribe = this._protocol.subscribe(callback);
    if (typeof unsubscribe !== 'function') {
      throw new Error(
        'Agent protocol subscribe did not return an unsubscribe ' +
          'function (fail-closed).',
      );
    }
    return unsubscribe;
  }

  async abort(): Promise<void> {
    return this._protocol.abort();
  }

  get events(): readonly AgentEvent[] {
    // Copy, not the protocol's live list: a caller mutating the
    // returned array must not rewrite session history.
    return [...this._protocol.events];
  }

  /**
   * Sends a payload to the agent and returns an AsyncIterable that yields
   * events for the resulting stream.
   *
   * @param payload The payload to send to the agent.
   */
  async *sendStream(payload: AgentSend): AsyncIterable<AgentEvent> {
    const result = await this.send(payload);
    const streamId = result.streamId;

    if (streamId === null) {
      return;
    }

    yield* this.stream({ streamId });
  }

  /**
   * Returns an AsyncIterable that yields events from the agent session,
   * optionally replaying events from history or reattaching to an existing stream.
   *
   * @param options Options for replaying or reattaching to the event stream.
   */
  async *stream(
    options: {
      eventId?: string;
      streamId?: string;
    } = {},
  ): AsyncIterable<AgentEvent> {
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
      throw new Error(
        'AgentSession.stream options must be an object (fail-closed).',
      );
    }
    for (const key of ['eventId', 'streamId'] as const) {
      const value = options[key];
      if (
        value !== undefined &&
        (typeof value !== 'string' || !value.trim())
      ) {
        throw new Error(
          `AgentSession.stream ${key} must be a non-empty string (fail-closed).`,
        );
      }
    }
    let resolve: (() => void) | undefined;
    let next = new Promise<void>((res) => {
      resolve = res;
    });

    let eventQueue: AgentEvent[] = [];
    const earlyEvents: AgentEvent[] = [];
    let done = false;
    let trackedStreamId = options.streamId;
    let started = false;
    let agentActivityStarted = false;

    // Event IDs already queued. Subscribing before the history
    // snapshot (below) means an event emitted in between is present
    // in BOTH the snapshot and the early-events buffer; without this
    // it was yielded twice.
    const queuedEventIds = new Set<string>();
    const queueVisibleEvent = (event: AgentEvent): void => {
      if (
        done ||
        !event ||
        typeof event !== 'object' ||
        typeof event.type !== 'string'
      ) {
        return;
      }
      if (trackedStreamId && event.streamId !== trackedStreamId) {
        return;
      }
      if (typeof event.id === 'string') {
        if (queuedEventIds.has(event.id)) {
          return;
        }
        queuedEventIds.add(event.id);
      }

      if (!agentActivityStarted) {
        if (event.type !== 'agent_start') {
          return;
        }
        trackedStreamId = event.streamId;
        agentActivityStarted = true;
      }

      if (!trackedStreamId) {
        return;
      }

      eventQueue.push(event);
      if (event.type === 'agent_end' && event.streamId === trackedStreamId) {
        done = true;
      }
    };

    // 1. Subscribe early to avoid missing any events that occur during replay setup
    const unsubscribe = this.subscribe((event) => {
      if (done) return;

      if (!started) {
        earlyEvents.push(event);
        return;
      }

      queueVisibleEvent(event);

      const currentResolve = resolve;
      next = new Promise<void>((r) => {
        resolve = r;
      });
      currentResolve?.();
    });

    try {
      const currentEvents = [...this._protocol.events];
      let replayStartIndex = -1;

      if (options.eventId) {
        const index = currentEvents.findIndex((e) => e.id === options.eventId);
        if (index === -1) {
          throw new Error(`Unknown eventId: ${options.eventId}`);
        }

        const resumeEvent = currentEvents[index];
        if (options.streamId && resumeEvent.streamId !== options.streamId) {
          // Both selectors given but disagreeing: previously the
          // streamId was silently ignored and a different stream
          // than the caller asked for was yielded.
          throw new Error(
            `eventId ${options.eventId} belongs to stream ` +
              `${resumeEvent.streamId}, not ${options.streamId} (fail-closed).`,
          );
        }
        trackedStreamId = resumeEvent.streamId;
        const firstAgentStartIndex = currentEvents.findIndex(
          (event) =>
            event.type === 'agent_start' && event.streamId === trackedStreamId,
        );

        if (resumeEvent.type === 'agent_end') {
          replayStartIndex = index + 1;
          agentActivityStarted = true;
          done = true;
        } else if (
          firstAgentStartIndex !== -1 &&
          firstAgentStartIndex <= index
        ) {
          replayStartIndex = index + 1;
          agentActivityStarted = true;
        } else if (firstAgentStartIndex !== -1) {
          // A pre-agent_start cursor can be resumed once the corresponding
          // agent activity is already present in history. Because stream()
          // yields only agent_start -> agent_end, replay begins at agent_start
          // rather than at the original pre-start event.
          replayStartIndex = firstAgentStartIndex;
        } else {
          // Consumers can only resume by eventId once the corresponding stream
          // has entered the agent_start -> agent_end lifecycle in history.
          // Without a recorded agent_start, this wrapper cannot distinguish
          // "agent activity may start later" from "this send was acknowledged
          // without agent activity" without risking an infinite wait.
          throw new Error(
            `Cannot resume from eventId ${options.eventId} before agent_start for stream ${trackedStreamId}`,
          );
        }
      } else if (options.streamId) {
        const index = currentEvents.findIndex(
          (e) => e.type === 'agent_start' && e.streamId === options.streamId,
        );
        if (index !== -1) {
          replayStartIndex = index;
        }
      } else {
        const activeStarts = currentEvents.filter(
          (e) => e.type === 'agent_start',
        );
        for (let i = activeStarts.length - 1; i >= 0; i--) {
          const start = activeStarts[i];
          if (
            !currentEvents.some(
              (e) => e.type === 'agent_end' && e.streamId === start.streamId,
            )
          ) {
            trackedStreamId = start.streamId;
            replayStartIndex = currentEvents.findIndex(
              (e) => e.id === start.id,
            );
            break;
          }
        }
      }

      if (replayStartIndex !== -1) {
        for (let i = replayStartIndex; i < currentEvents.length; i++) {
          const event = currentEvents[i];
          queueVisibleEvent(event);
          if (done) break;
        }
      }
      started = true;

      // Process events that arrived while we were replaying
      for (const event of earlyEvents) {
        if (done) break;
        queueVisibleEvent(event);
      }

      while (true) {
        if (eventQueue.length > 0) {
          const eventsToYield = eventQueue;
          eventQueue = [];
          for (const event of eventsToYield) {
            yield event;
          }
          continue;
        }

        if (done) break;
        await next;
      }
    } finally {
      unsubscribe();
    }
  }
}
