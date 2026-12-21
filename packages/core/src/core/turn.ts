/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  createImperioUserContent,
  type ImperioContent as Content,
  type ImperioPartListUnion as PartListUnion,
  type ImperioGenerateContentResponse as GenerateContentResponse,
  type ImperioFunctionCall as FunctionCall,
  type ImperioFunctionDeclaration as FunctionDeclaration,
  type ImperioLegacyFinishReason as FinishReason,
  type ImperioUsageMetadata as GenerateContentResponseUsageMetadata,
} from '../providers/contracts/conversation.js';
import type {
  ToolCallConfirmationDetails,
  ToolResult,
} from '../tools/tools.js';
import { getResponseText } from '../utils/partUtils.js';
import { reportError } from '../utils/errorReporting.js';
import { ragLogger, type RagSnippet } from '../utils/ragLogger.js';
import {
  getErrorMessage,
  UnauthorizedError,
  toFriendlyError,
} from '../utils/errors.js';
import { InvalidStreamError, type ImperioChat } from './imperioChat.js';
import { parseThought, type ThoughtSummary } from '../utils/thoughtUtils.js';
import type { ModelConfigKey } from '../services/modelConfigService.js';
import { getCitations } from '../utils/generateContentResponseUtilities.js';
import { LlmRole } from '../telemetry/types.js';
import { populateToolDisplay } from '../agent/tool-display-utils.js';

import {
  type ToolCallRequestInfo,
  type ToolCallResponseInfo,
} from '../scheduler/types.js';

export interface ServerTool {
  name: string;
  schema: FunctionDeclaration;
  // The execute method signature might differ slightly or be wrapped
  execute(
    params: Record<string, unknown>,
    signal?: AbortSignal,
  ): Promise<ToolResult>;
  shouldConfirmExecute(
    params: Record<string, unknown>,
    abortSignal: AbortSignal,
  ): Promise<ToolCallConfirmationDetails | false>;
}

export enum ImperioEventType {
  Content = 'content',
  ToolCallRequest = 'tool_call_request',
  ToolCallResponse = 'tool_call_response',
  ToolCallConfirmation = 'tool_call_confirmation',
  UserCancelled = 'user_cancelled',
  Error = 'error',
  ChatCompressed = 'chat_compressed',
  Thought = 'thought',
  MaxSessionTurns = 'max_session_turns',
  Finished = 'finished',
  LoopDetected = 'loop_detected',
  Citation = 'citation',
  Retry = 'retry',
  ContextWindowWillOverflow = 'context_window_will_overflow',
  InvalidStream = 'invalid_stream',
  ModelInfo = 'model_info',
  AgentExecutionStopped = 'agent_execution_stopped',
  AgentExecutionBlocked = 'agent_execution_blocked',
}

export type ServerImperioRetryEvent = {
  type: ImperioEventType.Retry;
};

export type ServerImperioAgentExecutionStoppedEvent = {
  type: ImperioEventType.AgentExecutionStopped;
  value: {
    reason: string;
    systemMessage?: string;
    contextCleared?: boolean;
  };
};

export type ServerImperioAgentExecutionBlockedEvent = {
  type: ImperioEventType.AgentExecutionBlocked;
  value: {
    reason: string;
    systemMessage?: string;
    contextCleared?: boolean;
  };
};

export type ServerImperioContextWindowWillOverflowEvent = {
  type: ImperioEventType.ContextWindowWillOverflow;
  value: {
    estimatedRequestTokenCount: number;
    remainingTokenCount: number;
  };
};

export type ServerImperioInvalidStreamEvent = {
  type: ImperioEventType.InvalidStream;
  value: {
    type:
      | 'NO_FINISH_REASON'
      | 'NO_RESPONSE_TEXT'
      | 'MALFORMED_FUNCTION_CALL'
      | 'UNEXPECTED_TOOL_CALL'
      | 'MAX_TOKENS_EXCEEDED'
      | 'SAFETY_BLOCKED'
      | 'RECITATION_BLOCKED'
      | 'OTHER_BLOCKED'
      | 'THINKING_ONLY_RESPONSE';
    message: string;
  };
};

export type ServerImperioModelInfoEvent = {
  type: ImperioEventType.ModelInfo;
  value: string;
};

export interface StructuredError {
  message: string;
  status?: number;
}

export interface ImperioErrorEventValue {
  error: unknown;
}

export interface ImperioFinishedEventValue {
  reason: FinishReason | undefined;
  usageMetadata: GenerateContentResponseUsageMetadata | undefined;
}

export interface ServerToolCallConfirmationDetails {
  request: ToolCallRequestInfo;
  details: ToolCallConfirmationDetails;
}

export type ServerImperioContentEvent = {
  type: ImperioEventType.Content;
  value: string;
  traceId?: string;
};

export type ServerImperioThoughtEvent = {
  type: ImperioEventType.Thought;
  value: ThoughtSummary;
  traceId?: string;
};

export type ServerImperioToolCallRequestEvent = {
  type: ImperioEventType.ToolCallRequest;
  value: ToolCallRequestInfo;
};

export type ServerImperioToolCallResponseEvent = {
  type: ImperioEventType.ToolCallResponse;
  value: ToolCallResponseInfo;
};

export type ServerImperioToolCallConfirmationEvent = {
  type: ImperioEventType.ToolCallConfirmation;
  value: ServerToolCallConfirmationDetails;
};

export type ServerImperioUserCancelledEvent = {
  type: ImperioEventType.UserCancelled;
};

export type ServerImperioErrorEvent = {
  type: ImperioEventType.Error;
  value: ImperioErrorEventValue;
};

export enum CompressionStatus {
  /** The compression was successful */
  COMPRESSED = 1,

  /** The compression failed due to the compression inflating the token count */
  COMPRESSION_FAILED_INFLATED_TOKEN_COUNT,

  /** The compression failed due to an error counting tokens */
  COMPRESSION_FAILED_TOKEN_COUNT_ERROR,

  /** The compression failed because the summary was empty */
  COMPRESSION_FAILED_EMPTY_SUMMARY,

  /** The compression was not necessary and no action was taken */
  NOOP,

  /** The compression was skipped due to previous failure, but content was truncated to budget */
  CONTENT_TRUNCATED,
}

export interface ChatCompressionInfo {
  originalTokenCount: number;
  newTokenCount: number;
  compressionStatus: CompressionStatus;
}

export type ServerImperioChatCompressedEvent = {
  type: ImperioEventType.ChatCompressed;
  value: ChatCompressionInfo | null;
};

export type ServerImperioMaxSessionTurnsEvent = {
  type: ImperioEventType.MaxSessionTurns;
};

export type ServerImperioFinishedEvent = {
  type: ImperioEventType.Finished;
  value: ImperioFinishedEventValue;
};

export type ServerImperioLoopDetectedEvent = {
  type: ImperioEventType.LoopDetected;
};

export type ServerImperioCitationEvent = {
  type: ImperioEventType.Citation;
  value: string;
};

// The original union type, now composed of the individual types
export type ImperioStreamEvent =
  | ServerImperioChatCompressedEvent
  | ServerImperioCitationEvent
  | ServerImperioContentEvent
  | ServerImperioErrorEvent
  | ServerImperioFinishedEvent
  | ServerImperioLoopDetectedEvent
  | ServerImperioMaxSessionTurnsEvent
  | ServerImperioThoughtEvent
  | ServerImperioToolCallConfirmationEvent
  | ServerImperioToolCallRequestEvent
  | ServerImperioToolCallResponseEvent
  | ServerImperioUserCancelledEvent
  | ServerImperioRetryEvent
  | ServerImperioContextWindowWillOverflowEvent
  | ServerImperioInvalidStreamEvent
  | ServerImperioModelInfoEvent
  | ServerImperioAgentExecutionStoppedEvent
  | ServerImperioAgentExecutionBlockedEvent;

// A turn manages the agentic loop turn within the server context.
/** @deprecated Use ImperioEventType. */
export { ImperioEventType as GeminiEventType };
/** @deprecated Use ImperioStreamEvent. */
export type ServerImperioStreamEvent = ImperioStreamEvent;

/** @deprecated Use ServerImperioRetryEvent. */
export type ServerGeminiRetryEvent = ServerImperioRetryEvent;
/** @deprecated Use ServerImperioAgentExecutionStoppedEvent. */
export type ServerGeminiAgentExecutionStoppedEvent =
  ServerImperioAgentExecutionStoppedEvent;
/** @deprecated Use ServerImperioAgentExecutionBlockedEvent. */
export type ServerGeminiAgentExecutionBlockedEvent =
  ServerImperioAgentExecutionBlockedEvent;
/** @deprecated Use ServerImperioContextWindowWillOverflowEvent. */
export type ServerGeminiContextWindowWillOverflowEvent =
  ServerImperioContextWindowWillOverflowEvent;
/** @deprecated Use ServerImperioInvalidStreamEvent. */
export type ServerGeminiInvalidStreamEvent = ServerImperioInvalidStreamEvent;
/** @deprecated Use ServerImperioModelInfoEvent. */
export type ServerGeminiModelInfoEvent = ServerImperioModelInfoEvent;
/** @deprecated Use ImperioErrorEventValue. */
export type GeminiErrorEventValue = ImperioErrorEventValue;
/** @deprecated Use ImperioFinishedEventValue. */
export type GeminiFinishedEventValue = ImperioFinishedEventValue;
/** @deprecated Use ServerImperioContentEvent. */
export type ServerGeminiContentEvent = ServerImperioContentEvent;
/** @deprecated Use ServerImperioThoughtEvent. */
export type ServerGeminiThoughtEvent = ServerImperioThoughtEvent;
/** @deprecated Use ServerImperioToolCallRequestEvent. */
export type ServerGeminiToolCallRequestEvent =
  ServerImperioToolCallRequestEvent;
/** @deprecated Use ServerImperioToolCallResponseEvent. */
export type ServerGeminiToolCallResponseEvent =
  ServerImperioToolCallResponseEvent;
/** @deprecated Use ServerImperioToolCallConfirmationEvent. */
export type ServerGeminiToolCallConfirmationEvent =
  ServerImperioToolCallConfirmationEvent;
/** @deprecated Use ServerImperioUserCancelledEvent. */
export type ServerGeminiUserCancelledEvent = ServerImperioUserCancelledEvent;
/** @deprecated Use ServerImperioErrorEvent. */
export type ServerGeminiErrorEvent = ServerImperioErrorEvent;
/** @deprecated Use ServerImperioMaxSessionTurnsEvent. */
export type ServerGeminiMaxSessionTurnsEvent =
  ServerImperioMaxSessionTurnsEvent;
/** @deprecated Use ServerImperioFinishedEvent. */
export type ServerGeminiFinishedEvent = ServerImperioFinishedEvent;
/** @deprecated Use ServerImperioLoopDetectedEvent. */
export type ServerGeminiLoopDetectedEvent = ServerImperioLoopDetectedEvent;
/** @deprecated Use ServerImperioCitationEvent. */
export type ServerGeminiCitationEvent = ServerImperioCitationEvent;
/** @deprecated Use ServerImperioStreamEvent. */
export type ServerGeminiStreamEvent = ServerImperioStreamEvent;

export class Turn {
  private callCounter = 0;

  readonly pendingToolCalls: ToolCallRequestInfo[] = [];
  private debugResponses: GenerateContentResponse[] = [];
  private pendingCitations = new Set<string>();
  private cachedResponseText: string | undefined = undefined;
  finishReason: FinishReason | undefined = undefined;
  private hasLoggedRagTrace = false;

  constructor(
    private readonly chat: ImperioChat,
    private readonly prompt_id: string,
  ) {}

  // The run method yields simpler events suitable for server logic
  async *run(
    modelConfigKey: ModelConfigKey,
    req: PartListUnion,
    signal: AbortSignal,
    options: {
      displayContent?: PartListUnion;
      role?: LlmRole;
      apiHistoryOverride?: Content[];
    } = {},
  ): AsyncGenerator<ServerImperioStreamEvent> {
    const { displayContent, role = LlmRole.MAIN, apiHistoryOverride } = options;
    try {
      // Note: This assumes `sendMessageStream` yields events like
      // { type: StreamEventType.RETRY } or { type: StreamEventType.CHUNK, value: GenerateContentResponse }
      const responseStream = await this.chat.sendMessageStream(
        modelConfigKey,
        req,
        this.prompt_id,
        signal,
        role,
        displayContent,
        apiHistoryOverride,
      );

      for await (const streamEvent of responseStream) {
        if (signal?.aborted) {
          yield { type: ImperioEventType.UserCancelled };
          return;
        }

        // Handle the new RETRY event
        if (streamEvent.type === 'retry') {
          yield { type: ImperioEventType.Retry };
          continue; // Skip to the next event in the stream
        }

        if (streamEvent.type === 'agent_execution_stopped') {
          yield {
            type: ImperioEventType.AgentExecutionStopped,
            value: { reason: streamEvent.reason },
          };
          return;
        }

        if (streamEvent.type === 'agent_execution_blocked') {
          yield {
            type: ImperioEventType.AgentExecutionBlocked,
            value: { reason: streamEvent.reason },
          };
          continue;
        }

        // Assuming other events are chunks with a `value` property
        const resp = streamEvent.value;
        if (!resp) continue; // Skip if there's no response body

        // Log RAG trace if enabled (only once per turn to avoid log bloat on streams)
        if (
          !this.hasLoggedRagTrace &&
          this.chat.context.config.getLogRagSnippets?.()
        ) {
          let ragStatus: string | undefined;
          let snippets: RagSnippet[] | undefined;

          if (
            typeof resp === 'object' &&
            resp !== null &&
            'metadata' in resp &&
            // eslint-disable-next-line no-restricted-syntax -- typeof check on untrusted external payload before any typed access (fail-closed validation)
            typeof resp['metadata'] === 'object' &&
            resp['metadata'] !== null
          ) {
            const metadata = resp['metadata'] as {
              ragStatus?: string;
              snippets?: RagSnippet[];
            };
            ragStatus = metadata.ragStatus;
            snippets = metadata.snippets;
          }

          if (ragStatus || snippets) {
            ragLogger.log({
              sessionId: this.chat.context.config.getSessionId(),
              ragStatus: ragStatus ?? 'UNKNOWN',
              snippets: snippets ?? [],
            });
            this.hasLoggedRagTrace = true;
          }
        }

        this.debugResponses.push(resp);

        const traceId = resp.responseId;

        const parts = resp.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) {
          if (part.thought) {
            const thought = parseThought(part.text ?? '');
            yield {
              type: ImperioEventType.Thought,
              value: thought,
              traceId,
            };
          }
        }

        const text = getResponseText(resp);
        if (text) {
          yield { type: ImperioEventType.Content, value: text, traceId };
        }

        // Handle function calls (requesting tool execution)
        const functionCalls = resp.functionCalls ?? [];
        for (const fnCall of functionCalls) {
          const event = this.handlePendingFunctionCall(fnCall, traceId);
          if (event) {
            yield event;
          }
        }

        for (const citation of getCitations(resp)) {
          this.pendingCitations.add(citation);
        }

        // Check if response was truncated or stopped for various reasons
        const finishReason = resp.candidates?.[0]?.finishReason;

        // This is the key change: Only yield 'Finished' if there is a finishReason.
        if (finishReason) {
          if (this.pendingCitations.size > 0) {
            yield {
              type: ImperioEventType.Citation,
              value: `Citations:\n${[...this.pendingCitations].sort().join('\n')}`,
            };
            this.pendingCitations.clear();
          }

          this.finishReason = finishReason;
          yield {
            type: ImperioEventType.Finished,
            value: {
              reason: finishReason,
              usageMetadata: resp.usageMetadata,
            },
          };
        }
      }
    } catch (e) {
      if (signal.aborted) {
        yield { type: ImperioEventType.UserCancelled };
        // Regular cancellation error, fail gracefully.
        return;
      }

      if (e instanceof InvalidStreamError) {
        yield {
          type: ImperioEventType.InvalidStream,
          value: {
            type: e.type,
            message: e.message,
          },
        };
        return;
      }

      const error = toFriendlyError(e);
      if (error instanceof UnauthorizedError) {
        throw error;
      }

      const contextForReport = [
        ...this.chat.getHistory(/*curated*/ true),
        createImperioUserContent(req),
      ];
      await reportError(
        error,
        'Error when talking to Imperio API',
        contextForReport,
        'Turn.run-sendMessageStream',
      );
      const status =
        typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        typeof (error as { status: unknown }).status === 'number'
          ? // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
            (error as { status: number }).status
          : undefined;
      const structuredError: StructuredError = {
        message: getErrorMessage(error),
        status,
      };
      await this.chat.maybeIncludeSchemaDepthContext(structuredError);
      yield { type: ImperioEventType.Error, value: { error: structuredError } };
      return;
    }
  }

  private handlePendingFunctionCall(
    fnCall: FunctionCall,
    traceId?: string,
  ): ServerImperioStreamEvent | null {
    const name = fnCall.name?.trim() || 'generic_tool';
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const args = (fnCall.args as Record<string, unknown>) || {};
    const rawCallId =
      fnCall.id ??
      (this.chat.context.config.isContextManagementEnabled()
        ? `synth_${this.prompt_id}_${Date.now()}_${this.callCounter++}`
        : `${name}_${Date.now()}_${this.callCounter++}`);

    const callId = rawCallId.startsWith(`${name}__`)
      ? rawCallId
      : `${name}__${rawCallId}`;

    // Mutate the function call object ID so that history consolidation inherits it
    fnCall.id = callId;

    const tool = this.chat.loopContext.toolRegistry.getTool(name);
    let display;
    if (tool) {
      let invocation;
      try {
        invocation = tool.build(args);
      } catch {
        // Ignore build errors for request display purposes
      }
      display = populateToolDisplay({
        name,
        invocation,
        displayName: tool.displayName,
      });

      // Fallback to static description if invocation failed or didn't provide one
      if (!display.description) {
        display.description = tool.description;
      }
    }

    const toolCallRequest: ToolCallRequestInfo = {
      callId,
      name,
      args,
      display,
      isClientInitiated: false,
      prompt_id: this.prompt_id,
      traceId,
    };

    this.pendingToolCalls.push(toolCallRequest);

    // Yield a request for the tool call, not the pending/confirming status
    return { type: ImperioEventType.ToolCallRequest, value: toolCallRequest };
  }

  getDebugResponses(): GenerateContentResponse[] {
    return this.debugResponses;
  }

  /**
   * Get the concatenated response text from all responses in this turn.
   * This extracts and joins all text content from the model's responses.
   * The result is cached since this is called multiple times per turn.
   */
  getResponseText(): string {
    if (this.cachedResponseText === undefined) {
      this.cachedResponseText = this.debugResponses
        .map((response) => getResponseText(response))
        .filter((text): text is string => text !== null)
        .join(' ');
    }
    return this.cachedResponseText;
  }
}
