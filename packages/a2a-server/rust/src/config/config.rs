use super::settings::Settings;

#[derive(Debug, Clone, Default)]
pub struct AgentSettings {
    pub workspace_path: String,
    pub auto_execute: bool,
    pub allowed_tools: Vec<String>,
    pub blocked_tools: Vec<String>,
    pub mcp_servers: Vec<String>,
    pub enable_thought_streaming: bool,
    pub enable_tool_streaming: bool,
    pub enable_checkpointing: bool,
}

#[derive(Debug, Clone, Default)]
pub struct Config {
    pub settings: Settings,
    pub agent: AgentSettings,
}

impl Config {
    pub fn new(settings: Settings) -> Self {
        Self {
            settings,
            agent: AgentSettings::default(),
        }
    }
}
