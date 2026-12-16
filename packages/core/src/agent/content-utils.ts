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
  if (!Array.isArray(parts)) {
    throw new Error(
      "imperioPartsToContentParts received a non-array (fail-closed).",
    );
  }
  const result: ContentPart[] = [];
  for (const part of parts) {
    if (!part || typeof part !== "object") {
      result.push(unknownPart(part));
      continue;
    }
    // Emit every valid facet the part carries: a part with both text
    // and inline/file data previously kept only the first facet and
    // silently dropped the media (the mirror of the data+uri loss
    // fixed on the way back).
    const facets: ContentPart[] = [];
    if (typeof part.text === "string") {
      if (part.thought === true) {
        facets.push({
          type: "thought",
          thought: part.text,
          ...(typeof part.thoughtSignature === "string" &&
          part.thoughtSignature.trim()
            ? { thoughtSignature: part.thoughtSignature }
            : {}),
        });
      } else if (part.thought === undefined || part.thought === false) {
        facets.push({ type: "text", text: part.text });
        if (
          typeof part.thoughtSignature === "string" &&
          part.thoughtSignature.trim()
        ) {
          // A signature on a non-thought part has no facet to ride
          // on; preserve it as unknown instead of dropping the one
          // field thought-continuity checks key off.
          facets.push(
            unknownPart({ thoughtSignature: part.thoughtSignature }),
          );
        }
      } else {
        // A non-boolean thought flag (the string "false" from a JSON
        // round-trip is truthy) must not classify the text either
        // way; preserve it as unknown instead of guessing.
        facets.push(unknownPart({ text: part.text, thought: part.thought }));
      }
    }
    if (part.inlineData !== undefined) {
      if (
        part.inlineData &&
        typeof part.inlineData.data === "string" &&
        // Whitespace-only data/mimeType is empty, not a payload or
        // a media type: it previously produced a media part that
        // lied about carrying content. (Data with real content is
        // kept verbatim — wrapped base64 legitimately has spaces.)
        part.inlineData.data.trim()
      ) {
        facets.push({
          type: "media",
          data: part.inlineData.data,
          mimeType:
            typeof part.inlineData.mimeType === "string" &&
            part.inlineData.mimeType.trim()
              ? part.inlineData.mimeType.trim()
              : "application/octet-stream",
        });
      } else {
        // A malformed media facet next to a valid text facet used to
        // vanish silently; preserve it as unknown, same rule as a
        // part carrying only the malformed facet.
        facets.push(unknownPart({ inlineData: part.inlineData }));
      }
    }
    if (part.fileData !== undefined) {
      if (
        part.fileData &&
        typeof part.fileData.fileUri === "string" &&
        part.fileData.fileUri.trim()
      ) {
        facets.push({
          type: "media",
          uri: part.fileData.fileUri.trim(),
          mimeType:
            typeof part.fileData.mimeType === "string" &&
            part.fileData.mimeType.trim()
              ? part.fileData.mimeType.trim()
              : undefined,
        });
      } else {
        facets.push(unknownPart({ fileData: part.fileData }));
      }
    }
    if (facets.length > 0) {
      result.push(...facets);
    } else if (
      (part.functionCall &&
        typeof part.functionCall === "object" &&
        !Array.isArray(part.functionCall)) ||
      (part.functionResponse &&
        typeof part.functionResponse === "object" &&
        !Array.isArray(part.functionResponse))
    ) {
      // Skip function calls/responses, they are emitted as distinct
      // tool_request/tool_response events. A malformed (non-object)
      // function facet is not a tool event anyone emitted, so it
      // falls through to unknown instead of vanishing.
      continue;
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
  if (!Array.isArray(content)) {
    throw new Error(
      "contentPartsToImperioParts received a non-array (fail-closed).",
    );
  }
  const result: ImperioPart[] = [];
  for (const part of content) {
    if (!part || typeof part !== "object") {
      // Symmetric with the inbound direction: a malformed entry is
      // serialized as unknown text, not a TypeError on `.type`.
      result.push({ text: safeSerialize(part) });
      continue;
    }
    switch (part.type) {
      case "text":
        // A known variant with a malformed payload must not be cast
        // into a part that lies about its contents; serialize it as
        // unknown, same rule as the inbound direction.
        result.push(
          typeof part.text === "string"
            ? { text: part.text }
            : { text: safeSerialize(part) },
        );
        break;
      case "thought":
        if (typeof part.thought !== "string") {
          result.push({ text: safeSerialize(part) });
          break;
        }
        result.push({
          text: part.thought,
          thought: true,
          ...(typeof part.thoughtSignature === "string" &&
          part.thoughtSignature.trim()
            ? { thoughtSignature: part.thoughtSignature }
            : {}),
        });
        break;
      case "media": {
        // Preserve both representations when both are present; the
        // previous data-wins branch silently dropped the URI.
        const media: ImperioPart = {};
        if (
          (part.data !== undefined && typeof part.data !== "string") ||
          (part.uri !== undefined && typeof part.uri !== "string") ||
          (part.mimeType !== undefined && typeof part.mimeType !== "string")
        ) {
          result.push({ text: safeSerialize(part) });
          break;
        }
        // Whitespace-only data/uri/mimeType is empty (same rule as
        // the inbound direction): it must not become an inline/file
        // part carrying a blank payload, URI, or media type.
        const mimeType = part.mimeType?.trim() || undefined;
        if (part.data?.trim()) {
          media.inlineData = {
            data: part.data,
            mimeType: mimeType || "application/octet-stream",
          };
        }
        if (part.uri?.trim()) {
          media.fileData = {
            fileUri: part.uri.trim(),
            mimeType,
          };
        }
        if (media.inlineData || media.fileData) {
          result.push(media);
        }
        break;
      }
      case "reference":
        // References are converted to text for the model
        result.push(
          typeof part.text === "string"
            ? { text: part.text }
            : { text: safeSerialize(part) },
        );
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
  if (!response || typeof response !== "object") {
    return undefined;
  }
  const parts: Record<string, unknown> = {};
  if (
    response.data &&
    typeof response.data === "object" &&
    !Array.isArray(response.data)
  ) {
    // defineProperty, not Object.assign: a `__proto__` key in tool
    // data must land as an own data property, not mutate the result
    // object's prototype. The reserved metadata keys are skipped
    // here: only the validated fields below may set them, so a
    // malformed `data.errorType` cannot bypass that validation.
    for (const [key, value] of Object.entries(response.data)) {
      if (
        key === "errorType" ||
        key === "outputFile" ||
        key === "contentLength"
      ) {
        continue;
      }
      Object.defineProperty(parts, key, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
  }
  // Same rule as contentLength below: a malformed metadata field is
  // omitted, never forwarded as a value that lies about its type.
  // Whitespace-only is empty (same rule as every other field here):
  // it previously forwarded a metadata value that says nothing.
  if (typeof response.errorType === "string" && response.errorType.trim()) {
    parts["errorType"] = response.errorType.trim();
  }
  if (typeof response.outputFile === "string" && response.outputFile.trim()) {
    parts["outputFile"] = response.outputFile.trim();
  }
  if (
    response.contentLength !== undefined &&
    Number.isInteger(response.contentLength) &&
    response.contentLength >= 0
  ) {
    parts["contentLength"] = response.contentLength;
  }
  return Object.keys(parts).length > 0 ? parts : undefined;
}
