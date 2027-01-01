/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import os from 'node:os';

/**
 * Lightweight in-memory resource history for the panel charts.
 * Bounded ring buffer: at one sample every few seconds this keeps
 * roughly the last ten minutes without any persistence or cost.
 */

export interface ResourceSample {
  timestamp: string;
  rssMb: number;
  heapUsedMb: number;
  systemUsedPercent: number;
  load1: number;
}

const mb = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;

export class ResourceHistory {
  private samples: ResourceSample[] = [];
  private lastSampleAt = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly capacity = 120,
    private readonly minIntervalMs = 4000,
  ) {}

  /** Records a sample unless the previous one is too recent. */
  maybeSample(now = Date.now()): ResourceSample[] {
    if (now - this.lastSampleAt >= this.minIntervalMs) {
      this.lastSampleAt = now;
      const mem = process.memoryUsage();
      const total = os.totalmem();
      const free = os.freemem();
      this.samples.push({
        timestamp: new Date(now).toISOString(),
        rssMb: mb(mem.rss),
        heapUsedMb: mb(mem.heapUsed),
        systemUsedPercent:
          total > 0 ? Math.round(((total - free) / total) * 1000) / 10 : 0,
        load1: Math.round(os.loadavg()[0] * 100) / 100,
      });
      if (this.samples.length > this.capacity) {
        this.samples.splice(0, this.samples.length - this.capacity);
      }
    }
    return this.list();
  }

  list(): ResourceSample[] {
    return [...this.samples];
  }

  get size(): number {
    return this.samples.length;
  }
}
