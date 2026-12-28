/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { cpus, freemem, totalmem } from 'node:os';
import { dirname, join } from 'node:path';
import { detectGpus, type GpuInfo } from './models.js';

/**
 * Local job control for generation/render tasks: a queue with cancellation
 * (AbortController), persisted state for recovery after interruption, and
 * resource sampling (CPU/memory/GPU) with no external service involved.
 */
export type JobStatus =
  | 'queued'
  | 'running'
  | 'done'
  | 'failed'
  | 'cancelled'
  | 'interrupted';

export interface JobRecord {
  id: string;
  kind: 'generation' | 'render';
  label: string;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  detail?: string;
}

export interface ResourceSample {
  at: string;
  cpuCount: number;
  loadAverage1m: number;
  memoryTotalBytes: number;
  memoryFreeBytes: number;
  processRssBytes: number;
  gpu: GpuInfo[];
}

export async function sampleResources(): Promise<ResourceSample> {
  const { loadavg } = await import('node:os');
  return {
    at: new Date().toISOString(),
    cpuCount: cpus().length,
    loadAverage1m: loadavg()[0],
    memoryTotalBytes: totalmem(),
    memoryFreeBytes: freemem(),
    processRssBytes: process.memoryUsage().rss,
    gpu: await detectGpus(),
  };
}

export class JobQueue {
  private readonly controllers = new Map<string, AbortController>();
  private records: JobRecord[] = [];
  private running = 0;
  private readonly pending: Array<() => void> = [];

  constructor(
    private readonly statePath: string,
    private readonly concurrency = 2,
  ) {}

  private async persist(): Promise<void> {
    await mkdir(dirname(this.statePath), { recursive: true });
    await writeFile(
      this.statePath,
      JSON.stringify({ version: 1, jobs: this.records }, null, 2) + '\n',
    );
  }

  /**
   * Loads persisted state. Jobs left "running" by an interruption become
   * "interrupted" so the owner can resume them instead of losing track.
   */
  async recover(): Promise<JobRecord[]> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      const raw = JSON.parse(await readFile(this.statePath, 'utf8')) as {
        jobs: JobRecord[];
      };
      this.records = raw.jobs ?? [];
    } catch {
      this.records = [];
    }
    let changed = false;
    for (const record of this.records) {
      if (record.status === 'running' || record.status === 'queued') {
        record.status = 'interrupted';
        record.updatedAt = new Date().toISOString();
        changed = true;
      }
    }
    if (changed) await this.persist();
    return this.records;
  }

  list(): JobRecord[] {
    return [...this.records];
  }

  cancel(id: string): boolean {
    const controller = this.controllers.get(id);
    if (!controller) return false;
    controller.abort();
    return true;
  }

  async run<T>(
    id: string,
    kind: JobRecord['kind'],
    label: string,
    task: (signal: AbortSignal) => Promise<T>,
  ): Promise<T> {
    const record: JobRecord = {
      id,
      kind,
      label,
      status: 'queued',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.records = this.records.filter((existing) => existing.id !== id);
    this.records.push(record);
    await this.persist();
    if (this.running >= this.concurrency) {
      await new Promise<void>((resolve) => this.pending.push(resolve));
    }
    const controller = new AbortController();
    this.controllers.set(id, controller);
    this.running++;
    record.status = 'running';
    record.updatedAt = new Date().toISOString();
    await this.persist();
    try {
      const result = await task(controller.signal);
      record.status = controller.signal.aborted ? 'cancelled' : 'done';
      return result;
    } catch (error) {
      record.status = controller.signal.aborted ? 'cancelled' : 'failed';
      record.detail = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      record.updatedAt = new Date().toISOString();
      this.controllers.delete(id);
      this.running--;
      await this.persist();
      this.pending.shift()?.();
    }
  }
}

export function jobStatePath(workDir: string): string {
  return join(workDir, 'jobs.json');
}

/** Samples resources on an interval until stopped; used during renders. */
export function startResourceMonitor(
  intervalMs: number,
  onSample: (sample: ResourceSample) => void,
): () => void {
  const timer = setInterval(() => {
    void sampleResources().then(onSample);
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
