export interface AgentSettings {
  kind: CoderAgentEvent.StateAgentSettingsEvent;

  workspacePath: string;

  autoExecute?: boolean;

  allowedTools?: string[];

  blockedTools?: string[];

  mcpServers?: string[];

  approvalMode?: ApprovalMode;

  enableThoughtStreaming?: boolean;

  enableToolStreaming?: boolean;

  enableCheckpointing?: boolean;
}
