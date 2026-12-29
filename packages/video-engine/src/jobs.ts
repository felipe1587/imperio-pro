/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { cpus, freemem, totalmem } from 'node:os';
import { dirname, join } from 'node:path';
import { detectGpus, type GpuInfo } from './models.js';

/**
 * Local job control for generation/render tasks: a queue with cancellation,
 * crash-safe persisted state and resource sampling. No remote service involved.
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

interface PersistedJobs {
  version: 1;
  jobs: JobRecord[];
}

interface PendingSlot {
  resolve: () => void;
  reject: (error: Error) => void;
  signal: AbortSignal;
  onAbort: () => void;
}

const JOB_STATUSES = new Set<JobStatus>([
  'queued',
  'running',
  'done',
  'failed',
  'cancelled',
  'interrupted',
]);

function isJobRecord(value: unknown): value is JobRecord {
  if (typeof value !== 'object' || value === null) return false;
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    (record.kind === 'generation' || record.kind === 'render') &&
    typeof record.label === 'string' &&
    typeof record.status === 'string' &&
    JOB_STATUSES.has(record.status as JobStatus) &&
    typeof record.createdAt === 'string' &&
    Number.isFinite(Date.parse(record.createdAt)) &&
    typeof record.updatedAt === 'string' &&
    Number.isFinite(Date.parse(record.updatedAt)) &&
    (record.detail === undefined || typeof record.detail === 'string')
  );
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
  private readonly pending: PendingSlot[] = [];
  private persistChain: Promise<void> = Promise.resolve();

  constructor(
    private readonly statePath: string,
    private readonly concurrency = 2,
  ) {
    if (!Number.isInteger(concurrency) || concurrency < 1) {
      throw new Error('Job concurrency must be a positive integer.');
    }
  }

  private persist(): Promise<void> {
    const snapshot: PersistedJobs = {
      version: 1,
      jobs: this.records.map((record) => ({ ...record })),
    };
    const operation = this.persistChain.then(async () => {
      await mkdir(dirname(this.statePath), { recursive: true });
      const temporaryPath = `${this.statePath}.${randomUUID()}.tmp`;
      try {
        await writeFile(
          temporaryPath,
          JSON.stringify(snapshot, null, 2) + '\n',
          { flag: 'wx' },
        );
        await rename(temporaryPath, this.statePath);
      } finally {
        await rm(temporaryPath, { force: true }).catch(() => undefined);
      }
    });
    this.persistChain = operation.catch(() => undefined);
    return operation;
  }

  /**
   * Loads only a recognized state schema. Corrupt or newer state is preserved
   * on disk and reported; recovery never silently replaces it with an empty queue.
   */
  async recover(): Promise<JobRecord[]> {
    let rawText: string;
    try {
      rawText = await readFile(this.statePath, 'utf8');
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        this.records = [];
        return [];
      }
      throw error;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch (error) {
      throw new Error(
        `Cannot recover job state: ${this.statePath} contains invalid JSON; original file was preserved.`,
        { cause: error },
      );
    }
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('version' in parsed) ||
      parsed.version !== 1 ||
      !('jobs' in parsed) ||
      !Array.isArray(parsed.jobs) ||
      !parsed.jobs.every(isJobRecord)
    ) {
      throw new Error(
        `Cannot recover job state: ${this.statePath} has an unsupported schema; original file was preserved.`,
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const jobs = parsed.jobs as JobRecord[];
    const ids = new Set<string>();
    for (const job of jobs) {
      if (ids.has(job.id)) {
        throw new Error(
          `Cannot recover job state: duplicate job id "${job.id}"; original file was preserved.`,
        );
      }
      ids.add(job.id);
    }
    this.records = jobs.map((job) => ({ ...job }));
    let changed = false;
    for (const record of this.records) {
      if (record.status === 'running' || record.status === 'queued') {
        record.status = 'interrupted';
        record.updatedAt = new Date().toISOString();
        changed = true;
      }
    }
    if (changed) await this.persist();
    return this.list();
  }

  list(): JobRecord[] {
    return this.records.map((record) => ({ ...record }));
  }

  cancel(id: string): boolean {
    const controller = this.controllers.get(id);
    if (!controller || controller.signal.aborted) return false;
    controller.abort();
    return true;
  }

  private async acquireSlot(signal: AbortSignal): Promise<void> {
    if (signal.aborted) throw new Error('Job cancelled while waiting in queue.');
    if (this.running < this.concurrency) {
      this.running++;
      return;
    }
    await new Promise<void>((resolve, reject) => {
      const waiter: PendingSlot = {
        resolve,
        reject,
        signal,
        onAbort: () => {
          const index = this.pending.indexOf(waiter);
          if (index >= 0) this.pending.splice(index, 1);
          reject(new Error('Job cancelled while waiting in queue.'));
        },
      };
      this.pending.push(waiter);
      signal.addEventListener('abort', waiter.onAbort, { once: true });
      if (signal.aborted) waiter.onAbort();
    });
  }

  private releaseSlot(): void {
    const next = this.pending.shift();
    if (next) {
      next.signal.removeEventListener('abort', next.onAbort);
      if (next.signal.aborted) {
        next.reject(new Error('Job cancelled while waiting in queue.'));
        this.releaseSlot();
        return;
      }
      // Transfer the occupied slot directly to the next waiter.
      next.resolve();
      return;
    }
    this.running = Math.max(0, this.running - 1);
  }

  async run<T>(
    id: string,
    kind: JobRecord['kind'],
    label: string,
    task: (signal: AbortSignal) => Promise<T>,
  ): Promise<T> {
    if (!id.trim()) throw new Error('Job id must not be empty.');
    if (this.records.some((record) => record.id === id)) {
      throw new Error(`Job id "${id}" has already been used; create a new id for a new execution.`);
    }
    const now = new Date().toISOString();
    const record: JobRecord = {
      id,
      kind,
      label,
      status: 'queued',
      createdAt: now,
      updatedAt: now,
    };
    this.records.push(record);
    const controller = new AbortController();
    this.controllers.set(id, controller);
    let acquired = false;
    try {
      await this.persist();
      await this.acquireSlot(controller.signal);
      acquired = true;
      record.status = 'running';
      record.updatedAt = new Date().toISOString();
      await this.persist();
      const result = await task(controller.signal);
      if (controller.signal.aborted) {
        throw new Error('Job cancelled before completion.');
      }
      record.status = 'done';
      return result;
    } catch (error) {
      record.status = controller.signal.aborted ? 'cancelled' : 'failed';
      record.detail = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      record.updatedAt = new Date().toISOString();
      this.controllers.delete(id);
      if (acquired) this.releaseSlot();
      await this.persist();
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
