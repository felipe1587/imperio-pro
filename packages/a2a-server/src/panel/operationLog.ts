/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * In-memory ring buffer of recent server operations, shown in the
 * unified panel as the operation history. Bounded so a long-running
 * server never grows it without limit.
 */
export interface OperationEntry {
  id: number;
  timestamp: string;
  kind: string;
  detail: string;
}

const MAX_ENTRIES = 200;

export class OperationLog {
  private entries: OperationEntry[] = [];
  private nextId = 1;

  record(kind: string, detail: string): OperationEntry {
    const entry: OperationEntry = {
      id: this.nextId++,
      timestamp: new Date().toISOString(),
      kind: kind.slice(0, 80),
      detail: detail.length > 500 ? detail.slice(0, 500) + '…' : detail,
    };
    this.entries.push(entry);
    if (this.entries.length > MAX_ENTRIES) {
      this.entries.splice(0, this.entries.length - MAX_ENTRIES);
    }
    return entry;
  }

  /** Most recent first. */
  list(limit = 50): OperationEntry[] {
    return this.entries.slice(-limit).reverse();
  }

  get size(): number {
    return this.entries.length;
  }
}
