/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  ImperioPart,
  ImperioPartLike,
} from "../providers/imperio/imperioTypes.js";
import type { ContentPart } from "./types.js";
import { debugLogger } from "../utils/debugLogger.js";

/**
 * Serialize a value that cannot be represented structurally, without
 * throwing on circular references or BigInt leaves (which previously
 * crashed the whole conversion) and without returning `undefined`
 * where a text part is required.
 */
function safeSerialize(value: unknown): string {
  try {
    const serialized = JSON.stringify(value);
    return serialized ?? String(value);
  } catch {
    return "[unserializable part]";
  }
}

function unknownPart(part: unknown): ContentPart {
  return {
    type: "text",
    text: safeSerialize(part),
    _meta: { partType: "unknown" },
  };
}

/**
 * Converts Império part objects to framework-agnostic ContentPart objects.
 * Handles text, thought, inlineData, fileData parts and serializes unknown
 * part types to text to avoid silent data loss. A part whose declared
 * fields have the wrong runtime shape (non-string text, media without
 * data/URI) is serialized as unknown instead of being cast into a
 * ContentPart that lies about its contents.
 */
export function imperioPartsToContentParts(
  parts: ImperioPartLike[],
): ContentPart[] {
  const result: ContentPart[] = [];
  for (const part of parts) {
    if (!part || typeof part !== "object") {
      result.push(unknownPart(part));
    } else if (typeof part.text === "string") {
      if (part.thought) {
        result.push({
          type: "thought",
          thought: part.text,
          ...(typeof part.thoughtSignature === "string"
            ? { thoughtSignature: part.thoughtSignature }
            : {}),
        });
      } else {
        result.push({ type: "text", text: part.text });
      }
    } else if (
      part.inlineData &&
      typeof part.inlineData.data === "string" &&
      part.inlineData.data
    ) {
      result.push({
        type: "media",
        data: part.inlineData.data,
        mimeType:
          typeof part.inlineData.mimeType === "string"
            ? part.inlineData.mimeType
            : "application/octet-stream",
      });
    } else if (
      part.fileData &&
      typeof part.fileData.fileUri === "string" &&
      part.fileData.fileUri
    ) {
      result.push({
        type: "media",
        uri: part.fileData.fileUri,
        mimeType:
          typeof part.fileData.mimeType === "string"
            ? part.fileData.mimeType
            : undefined,
      });
    } else if (part.functionCall) {
      continue; // Skip function calls, they are emitted as distinct tool_request events
    } else if (part.functionResponse) {
      continue; // Skip function responses, they are tied to tool_response events
    } else {
      // Fallback: serialize any unrecognized part type to text
      result.push(unknownPart(part));
    }
  }
  return result;
}

/**
 * Converts framework-agnostic ContentPart objects to Império part objects.
 */
export function contentPartsToImperioParts(
  content: ContentPart[],
): ImperioPart[] {
  const result: ImperioPart[] = [];
  for (const part of content) {
    switch (part.type) {
      case "text":
        result.push({ text: part.text });
        break;
      case "thought":
        result.push({
          text: part.thought,
          thought: true,
          ...(typeof part.thoughtSignature === "string"
            ? { thoughtSignature: part.thoughtSignature }
            : {}),
        });
        break;
      case "media": {
        // Preserve both representations when both are present; the
        // previous data-wins branch silently dropped the URI.
        const media: ImperioPart = {};
        if (part.data) {
          media.inlineData = {
            data: part.data,
            mimeType: part.mimeType ?? "application/octet-stream",
          };
        }
        if (part.uri) {
          media.fileData = { fileUri: part.uri, mimeType: part.mimeType };
        }
        if (media.inlineData || media.fileData) {
          result.push(media);
        }
        break;
      }
      case "reference":
        // References are converted to text for the model
        result.push({ text: part.text });
        break;
      default: {
        const _exhaustiveCheck: never = part;
        void _exhaustiveCheck;
        // Log only the variant name: the payload may carry private
        // content, and stringifying it can throw on circular data.
        const variant = (part as { type?: unknown } | null)?.type;
        debugLogger.warn(
          `Unhandled ContentPart type: ${String(variant)} fallback to serialization`,
        );
        // Serialize unknown ContentPart variants instead of dropping them
        result.push({ text: safeSerialize(part) });
        break;
      }
    }
  }
  return result;
}

/**
 * Builds the data record for a tool_response AgentEvent, preserving
 * all available metadata from the ToolCallResponseInfo.
 */
export function buildToolResponseData(response: {
  data?: Record<string, unknown>;
  errorType?: string;
  outputFile?: string;
  contentLength?: number;
}): Record<string, unknown> | undefined {
  const parts: Record<string, unknown> = {};
  if (response.data) {
    // defineProperty, not Object.assign: a `__proto__` key in tool
    // data must land as an own data property, not mutate the result
    // object's prototype.
    for (const [key, value] of Object.entries(response.data)) {
      Object.defineProperty(parts, key, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
  }
  if (response.errorType) parts["errorType"] = response.errorType;
  if (response.outputFile) parts["outputFile"] = response.outputFile;
  if (
    response.contentLength !== undefined &&
    Number.isInteger(response.contentLength) &&
    response.contentLength >= 0
  ) {
    parts["contentLength"] = response.contentLength;
  }
  return Object.keys(parts).length > 0 ? parts : undefined;
}
