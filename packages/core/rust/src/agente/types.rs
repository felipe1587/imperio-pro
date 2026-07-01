use serde::{Deserialize, Serialize};
use std::collections::HashMap;


#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AgentTerminateMode {
    Error,
    Timeout,
    Goal,
    MaxTurns,
    Aborted,
    ErrorNoCompleteTaskCall,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OutputObject {
    pub result: String,
    pub terminate_reason: AgentTerminateMode,
}


pub const DEFAULT_QUERY_STRING: &str = "Get Started!";
pub const DEFAULT_MAX_TURNS: u32 = 15;
pub const DEFAULT_MAX_TIME_MINUTES: u32 = 5;


pub type AgentInputs =
    HashMap<String, serde_json::Value>;


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RemoteAgentInputs {
    pub query: String,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubagentActivityEvent {
    pub agent_name: String,
    pub event_type: String,
    pub data: HashMap<String, serde_json::Value>,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AgentKind {
    Local,
    Remote,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BaseAgentDefinition {
    pub name: String,
    pub display_name: Option<String>,
    pub description: String,
    pub experimental: bool,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocalAgentDefinition {
    pub base: BaseAgentDefinition,
    pub prompt: PromptConfig,
    pub run: RunConfig,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RemoteAgentDefinition {
    pub base: BaseAgentDefinition,
    pub agent_card_url: String,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AgentDefinition {
    Local(LocalAgentDefinition),
    Remote(RemoteAgentDefinition),
}


#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct PromptConfig {
    pub system_prompt: Option<String>,
    pub query: Option<String>,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolConfig {
    pub tools: Vec<String>,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InputConfig {
    pub schema: serde_json::Value,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OutputConfig {
    pub output_name: String,
    pub description: String,
    pub schema: serde_json::Value,
}


#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct RunConfig {
    pub max_time_minutes: Option<u32>,
    pub max_turns: Option<u32>,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiscoveredAgent {
    pub name: String,
    pub kind: AgentKind,
    pub endpoint: Option<String>,
    pub skills: Vec<String>,
    pub discovered_at: i64,
}
