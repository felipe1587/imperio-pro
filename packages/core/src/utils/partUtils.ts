/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  ImperioGenerateContentResponse,
  ImperioPartListUnion,
  ImperioPart,
  ImperioPartUnion,
} from '../providers/imperio/imperioTypes.js';

/**
 * Converts a ImperioPartListUnion into a string.
 * If verbose is true, includes summary representations of non-text parts.
 */
export function partToString(
  value: ImperioPartListUnion,
  options?: { verbose?: boolean },
): string {
  if (!value) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((part) => partToString(part, options)).join('');
  }

  // Cast to ImperioPart, assuming it might contain project-specific fields
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  const part = value as ImperioPart & {
    videoMetadata?: unknown;
    thought?: string;
    codeExecutionResult?: unknown;
    executableCode?: unknown;
  };

  if (options?.verbose) {
    if (part.videoMetadata !== undefined) {
      return `[Video Metadata]`;
    }
    if (part.thought !== undefined) {
      return `[Thought: ${part.thought}]`;
    }
    if (part.codeExecutionResult !== undefined) {
      return `[Code Execution Result]`;
    }
    if (part.executableCode !== undefined) {
      return `[Executable Code]`;
    }

    // Standard ImperioPart fields
    if (part.fileData !== undefined) {
      return `[File Data]`;
    }
    if (part.functionCall !== undefined) {
      return `[Function Call: ${part.functionCall.name}]`;
    }
    if (part.functionResponse !== undefined) {
      return `[Function Response: ${part.functionResponse.name}]`;
    }
    if (part.inlineData !== undefined) {
      const mimeType = part.inlineData.mimeType ?? 'unknown';
      const data = part.inlineData.data ?? '';
      const bytes = Math.ceil((data.length * 3) / 4);
      const kb = (bytes / 1024).toFixed(1);
      const category = mimeType.startsWith('audio/')
        ? 'Audio'
        : mimeType.startsWith('video/')
          ? 'Video'
          : mimeType.startsWith('image/')
            ? 'Image'
            : 'Media';
      return `[${category}: ${mimeType}, ${kb} KB]`;
    }
  }

  return part.text ?? '';
}

/**
 * Safely clones a ImperioPart object.
 * We use a local eslint-disable because the linter incorrectly identifies ImperioPart
 * as a class instance and warns about losing the prototype during spread.
 * In reality, ImperioParts in the GenAI SDK are plain data objects.
 */
export function cloneImperioPart(part: ImperioPart): ImperioPart {
  return { ...part };
}

/**
 * Safely updates a ImperioPart object with new fields.
 */
export function updateImperioPart(part: ImperioPart, updates: ImperioPartial<ImperioPart>): ImperioPart {
  return { ...part, ...updates };
}

/**
 * Safely clones a FunctionResponse object.
 */
export function cloneFunctionResponse(
  resp: NonNullable<ImperioPart['functionResponse']>,
): NonNullable<ImperioPart['functionResponse']> {
  // eslint-disable-next-line @typescript-eslint/no-misused-spread
  return { ...resp };
}

/**
 * Safely clones a FunctionCall object.
 */
export function cloneFunctionCall(
  call: NonNullable<ImperioPart['functionCall']>,
): NonNullable<ImperioPart['functionCall']> {
  return { ...call };
}

export function getResponseText(
  response: ImperioGenerateContentResponse,
): string | null {
  if (response.candidates && response.candidates.length > 0) {
    const candidate = response.candidates[0];

    if (
      candidate.content &&
      candidate.content.parts &&
      candidate.content.parts.length > 0
    ) {
      return candidate.content.parts
        .filter((part) => part.text && !part.thought)
        .map((part) => part.text)
        .join('');
    }
  }
  return null;
}

/**
 * Asynchronously maps over a ImperioPartListUnion, applying a transformation function
 * to the text content of each text-based part.
 *
 * @param parts The ImperioPartListUnion to process.
 * @param transform A function that takes a string of text and returns a Promise
 *   resolving to an array of new ImperioPartUnions.
 * @returns A Promise that resolves to a new array of ImperioPartUnions with the
 *   transformations applied.
 */
export async function flatMapTextImperioParts(
  parts: ImperioPartListUnion,
  transform: (text: string) => Promise<ImperioPartUnion[]>,
): Promise<ImperioPartUnion[]> {
  const result: ImperioPartUnion[] = [];
  const partArray = Array.isArray(parts)
    ? parts
    : typeof parts === 'string'
      ? [{ text: parts }]
      : [parts];

  for (const part of partArray) {
    let textToProcess: string | undefined;
    if (typeof part === 'string') {
      textToProcess = part;
    } else if ('text' in part) {
      textToProcess = part.text;
    }

    if (textToProcess !== undefined) {
      const transformedImperioParts = await transform(textToProcess);
      result.push(...transformedImperioParts);
    } else {
      // Pass through non-text parts unmodified.
      result.push(part);
    }
  }
  return result;
}

/**
 * Appends a string of text to the last text part of a prompt, or adds a new
 * text part if the last part is not a text part.
 *
 * @param prompt The prompt to modify.
 * @param textToAppend The text to append to the prompt.
 * @param separator The separator to add between existing text and the new text.
 * @returns The modified prompt.
 */
export function appendToLastTextImperioPart(
  prompt: ImperioPartUnion[],
  textToAppend: string,
  separator = '\n\n',
): ImperioPartUnion[] {
  if (!textToAppend) {
    return prompt;
  }

  if (prompt.length === 0) {
    return [{ text: textToAppend }];
  }

  const newPrompt = [...prompt];
  const lastImperioPart = newPrompt.at(-1);

  if (typeof lastImperioPart === 'string') {
    newPrompt[newPrompt.length - 1] = `${lastImperioPart}${separator}${textToAppend}`;
  } else if (lastImperioPart && 'text' in lastImperioPart) {
    newPrompt[newPrompt.length - 1] = {
      ...lastImperioPart,
      text: `${lastImperioPart.text}${separator}${textToAppend}`,
    };
  } else {
    newPrompt.push({ text: `${separator}${textToAppend}` });
  }

  return newPrompt;
}

/**
 * Type guard to determine if a ImperioPart is a TextImperioPart.
 */
export function isTextImperioPart(part: unknown): part is { text: string } {
  return (
    typeof part === 'object' &&
    part !== null &&
    'text' in part &&
    typeof (part as { text: unknown }).text === 'string'
  );
}
