/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  LegacyGoogleJwtInput as JWTInput,
} from '../providers/legacy-google/googleAuthLibrary.js';
import {
  hrTimeToMilliseconds,
  ExportResultCode,
  type ExportResult,
} from '@opentelemetry/core';
import type {
  ReadableLogRecord,
  LogRecordExporter,
} from '@opentelemetry/sdk-logs';
import type {
  PushMetricExporter,
  ResourceMetrics,
} from '@opentelemetry/sdk-metrics';
import type {
  ReadableSpan,
  SpanExporter,
} from '@opentelemetry/sdk-trace-base';

/**
 * Legacy GCP-direct telemetry exporters, isolated behind dynamic imports.
 *
 * Importing this module (directly or through the telemetry barrel) loads
 * no `@google-cloud/*` package: each exporter loads its optional package
 * only on first export, and fails that export closed when the package is
 * absent. The default/OTLP telemetry path never touches this code.
 */

function loadFailure(packageName: string, error: unknown): Error {
  return new Error(
    `Legacy GCP telemetry requires the optional "${packageName}" package, ` +
      'which could not be loaded. Install it or use the OTLP telemetry target.',
    { cause: error },
  );
}

/**
 * Google Cloud Trace exporter delegating to the official trace exporter,
 * loaded lazily on first export.
 */
export class GcpTraceExporter implements SpanExporter {
  private innerPromise?: Promise<SpanExporter>;

  constructor(
    private readonly projectId?: string,
    private readonly credentials?: JWTInput,
  ) {}

  private getInner(): Promise<SpanExporter> {
    if (!this.innerPromise) {
      this.innerPromise = import(
        '@google-cloud/opentelemetry-cloud-trace-exporter'
      )
        .then(
          ({ TraceExporter }) =>
            new TraceExporter({
              projectId: this.projectId,
              credentials: this.credentials,
              resourceFilter: /^gcp\./,
            }),
        )
        .catch((error: unknown) => {
          this.innerPromise = undefined;
          throw loadFailure(
            '@google-cloud/opentelemetry-cloud-trace-exporter',
            error,
          );
        });
    }
    return this.innerPromise;
  }

  export(
    spans: ReadableSpan[],
    resultCallback: (result: ExportResult) => void,
  ): void {
    void this.getInner()
      .then((inner) => inner.export(spans, resultCallback))
      .catch((error: unknown) => {
        resultCallback({
          code: ExportResultCode.FAILED,
          error: error instanceof Error ? error : new Error(String(error)),
        });
      });
  }

  async shutdown(): Promise<void> {
    if (this.innerPromise) {
      await (await this.innerPromise).shutdown();
    }
  }

  async forceFlush(): Promise<void> {
    return Promise.resolve();
  }
}

/**
 * Google Cloud Monitoring exporter delegating to the official metrics
 * exporter, loaded lazily on first export.
 */
export class GcpMetricExporter implements PushMetricExporter {
  private innerPromise?: Promise<PushMetricExporter>;

  constructor(
    private readonly projectId?: string,
    private readonly credentials?: JWTInput,
  ) {}

  private getInner(): Promise<PushMetricExporter> {
    if (!this.innerPromise) {
      this.innerPromise = import(
        '@google-cloud/opentelemetry-cloud-monitoring-exporter'
      )
        .then(
          ({ MetricExporter }) =>
            new MetricExporter({
              projectId: this.projectId,
              credentials: this.credentials,
              prefix: 'custom.googleapis.com/gemini_cli',
            }),
        )
        .catch((error: unknown) => {
          this.innerPromise = undefined;
          throw loadFailure(
            '@google-cloud/opentelemetry-cloud-monitoring-exporter',
            error,
          );
        });
    }
    return this.innerPromise;
  }

  export(
    metrics: ResourceMetrics,
    resultCallback: (result: ExportResult) => void,
  ): void {
    void this.getInner()
      .then((inner) => {
        inner.export(metrics, (result: ExportResult) => {
          if (result.code === ExportResultCode.FAILED && result.error) {
            // Suppress errors related to writing too frequently, as they are
            // expected when the CLI shuts down quickly after a periodic export.
            const errorMessage = result.error.message || String(result.error);
            if (
              process.env['IMPERIO_PRO_STRICT_TELEMETRY_LIMITS'] === 'true' &&
              errorMessage.includes(
                'written more frequently than the maximum sampling period',
              )
            ) {
              resultCallback({ code: ExportResultCode.SUCCESS });
              return;
            }
          }
          resultCallback(result);
        });
      })
      .catch((error: unknown) => {
        resultCallback({
          code: ExportResultCode.FAILED,
          error: error instanceof Error ? error : new Error(String(error)),
        });
      });
  }

  async forceFlush(): Promise<void> {
    if (this.innerPromise) {
      await (await this.innerPromise).forceFlush();
    }
  }

  async shutdown(): Promise<void> {
    if (this.innerPromise) {
      await (await this.innerPromise).shutdown();
    }
  }
}

/**
 * Deeply truncates strings in an object to prevent GCP log size limit errors.
 */
function truncateLogPayload(payload: unknown, limit = 200000): unknown {
  if (typeof payload === 'string') {
    return payload.length > limit
      ? payload.substring(0, limit) + '... (truncated due to size)'
      : payload;
  }
  if (Array.isArray(payload)) {
    return payload.map((item) => truncateLogPayload(item, limit));
  }
  if (payload !== null && typeof payload === 'object') {
    const truncatedObj: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload)) {
      // Keys are also strings, but usually small. Truncate values.
      truncatedObj[key] = truncateLogPayload(value, limit);
    }
    return truncatedObj;
  }
  return payload;
}

/**
 * Google Cloud Logging exporter that uses the Cloud Logging client
 */
interface GcpLogClient {
  projectId: string;
  log(name: string): {
    entry(
      metadata: Record<string, unknown>,
      payload: Record<string, unknown>,
    ): unknown;
    write(entries: unknown[]): Promise<unknown>;
  };
}

export class GcpLogExporter implements LogRecordExporter {
  private loggingPromise?: Promise<GcpLogClient>;
  private pendingWrites: Array<Promise<void>> = [];

  constructor(
    private readonly projectId?: string,
    private readonly credentials?: JWTInput,
  ) {}

  private getLogging(): Promise<GcpLogClient> {
    if (!this.loggingPromise) {
      this.loggingPromise = import('@google-cloud/logging')
        .then(
          ({ Logging }) =>
            new Logging({
              projectId: this.projectId,
              credentials: this.credentials,
            }) as unknown as GcpLogClient,
        )
        .catch((error: unknown) => {
          this.loggingPromise = undefined;
          throw loadFailure('@google-cloud/logging', error);
        });
    }
    return this.loggingPromise;
  }

  export(
    logs: ReadableLogRecord[],
    resultCallback: (result: ExportResult) => void,
  ): void {
    void this.exportAsync(logs, resultCallback);
  }

  private async exportAsync(
    logs: ReadableLogRecord[],
    resultCallback: (result: ExportResult) => void,
  ): Promise<void> {
    try {
      const logging = await this.getLogging();
      const logClient = logging.log('gemini_cli');
      const entries = logs.map((log) => {
        const rawPayload = {
          ...log.attributes,
          ...log.resource?.attributes,
          message: log.body,
        };

        const isStrictTelemetry =
          process.env['IMPERIO_PRO_STRICT_TELEMETRY_LIMITS'] === 'true';

        let finalPayload: unknown = rawPayload;

        if (isStrictTelemetry) {
          // Enforce a strict cap on the entire payload to avoid 256KB limit crashes in CI.
          let safePayload = truncateLogPayload(rawPayload, 10000);
          let payloadString = JSON.stringify(safePayload);

          if (payloadString && payloadString.length > 100000) {
            // If still too large, apply a stricter limit
            safePayload = truncateLogPayload(rawPayload, 2000);
            payloadString = JSON.stringify(safePayload);

            if (payloadString && payloadString.length > 100000) {
              safePayload = truncateLogPayload(rawPayload, 5000);
              payloadString = JSON.stringify(safePayload);

              if (payloadString && payloadString.length > 100000) {
                // Fallback: strip structure and send a truncated raw string
                safePayload = {
                  _warning: 'Payload heavily truncated due to strict limits',
                  data: payloadString.substring(0, 50000) + '... (truncated)',
                };
              }
            }
          }
          finalPayload = safePayload;
        }

        const entry = logClient.entry(
          {
            severity: this.mapSeverityToCloudLogging(log.severityNumber),
            timestamp: new Date(hrTimeToMilliseconds(log.hrTime)),
            resource: {
              type: 'global',
              labels: {
                project_id: logging.projectId,
              },
            },
          },
          // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
          finalPayload as Record<string, unknown>,
        );
        return entry;
      });

      const writePromise = logClient
        .write(entries)
        .then(() => {
          resultCallback({ code: ExportResultCode.SUCCESS });
        })
        .catch((error: Error) => {
          resultCallback({
            code: ExportResultCode.FAILED,
            error,
          });
        })
        .finally(() => {
          const index = this.pendingWrites.indexOf(writePromise);
          if (index > -1) {
            // eslint-disable-next-line @typescript-eslint/no-floating-promises
            this.pendingWrites.splice(index, 1);
          }
        });
      this.pendingWrites.push(writePromise);
    } catch (error) {
      resultCallback({
        code: ExportResultCode.FAILED,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        error: error as Error,
      });
    }
  }

  async forceFlush(): Promise<void> {
    if (this.pendingWrites.length > 0) {
      await Promise.all(this.pendingWrites);
    }
  }

  async shutdown(): Promise<void> {
    await this.forceFlush();
    this.pendingWrites = [];
  }

  private mapSeverityToCloudLogging(severityNumber?: number): string {
    if (!severityNumber) return 'DEFAULT';

    // Map OpenTelemetry severity numbers to Cloud Logging severity levels
    // https://opentelemetry.io/docs/specs/otel/logs/data-model/#field-severitynumber
    if (severityNumber >= 21) return 'CRITICAL';
    if (severityNumber >= 17) return 'ERROR';
    if (severityNumber >= 13) return 'WARNING';
    if (severityNumber >= 9) return 'INFO';
    if (severityNumber >= 5) return 'DEBUG';
    return 'DEFAULT';
  }
}
