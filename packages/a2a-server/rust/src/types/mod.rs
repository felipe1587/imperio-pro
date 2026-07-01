#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ImperioAgentEvent {
    ToolCallConfirmationEvent,
    ToolCallUpdateEvent,
    TextContentEvent,
    StateChangeEvent,
    StateAgentSettingsEvent,
    ThoughtEvent,
    CitationEvent,
}

impl ImperioAgentEvent {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::ToolCallConfirmationEvent => "tool-call-confirmation",
            Self::ToolCallUpdateEvent => "tool-call-update",
            Self::TextContentEvent => "text-content",
            Self::StateChangeEvent => "state-change",
            Self::StateAgentSettingsEvent => "agent-settings",
            Self::ThoughtEvent => "thought",
            Self::CitationEvent => "citation",
        }
    }
}

#[derive(Debug, Clone)]
pub struct AgentSettings {
    pub kind: ImperioAgentEvent,
    pub workspace_path: String,
    pub auto_execute: Option<bool>,
}

#[derive(Debug, Clone)]
pub struct ToolCallConfirmation {
    pub kind: ImperioAgentEvent,
}

#[derive(Debug, Clone)]
pub struct ToolCallUpdate {
    pub kind: ImperioAgentEvent,
}

#[derive(Debug, Clone)]
pub struct TextContent {
    pub kind: ImperioAgentEvent,
}

#[derive(Debug, Clone)]
pub struct StateChange {
    pub kind: ImperioAgentEvent,
}

#[derive(Debug, Clone)]
pub struct Thought {
    pub kind: ImperioAgentEvent,
}

#[derive(Debug, Clone)]
pub struct Citation {
    pub kind: ImperioAgentEvent,
}

#[derive(Debug, Clone)]
pub enum ToolConfirmationOutcome {
    Approved,
    Rejected,
}

#[derive(Debug, Clone)]
pub enum MCPServerStatus {
    Connected,
    Disconnected,
    Unknown,
}

#[derive(Debug, Clone)]
pub enum TaskState {
    Submitted,
    Working,
    Completed,
    Failed,
}


#[derive(Debug, Clone)]
pub struct ThoughtSummary {
    pub subject: String,
    pub description: String,
}

#[derive(Debug, Clone)]
pub struct ToolConfirmationResponse {
    pub outcome: ToolConfirmationOutcome,
    pub call_id: String,
}

#[derive(Debug, Clone)]
pub struct ToolMetadata {
    pub name: String,
    pub description: String,
    pub parameter_schema: String,
}

#[derive(Debug, Clone)]
pub struct MCPServerMetadata {
    pub name: String,
    pub status: MCPServerStatus,
    pub tools: Vec<ToolMetadata>,
}

#[derive(Debug, Clone)]
pub struct TaskMetadata {
    pub id: String,
    pub context_id: String,
    pub task_state: TaskState,
    pub model: String,
    pub mcp_servers: Vec<MCPServerMetadata>,
    pub available_tools: Vec<ToolMetadata>,
}

use std::collections::HashMap;

#[derive(Debug, Clone)]
pub struct PersistedStateMetadata {
    pub agent_settings: AgentSettings,
    pub task_state: TaskState,
}

pub type PersistedTaskMetadata = HashMap<String, String>;

pub const METADATA_KEY: &str = "__imperioPersistedState";

pub fn get_persisted_state(
    metadata: &PersistedTaskMetadata,
) -> Option<&String> {
    metadata.get(METADATA_KEY)
}

pub fn set_persisted_state(
    metadata: &mut PersistedTaskMetadata,
    state: String,
) {
    metadata.insert(METADATA_KEY.to_string(), state);
}
