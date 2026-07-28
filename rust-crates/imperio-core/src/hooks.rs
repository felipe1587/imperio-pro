use anyhow::Result;
use serde_json::Value;
use std::collections::HashMap;

#[derive(Clone)]
pub struct McpToolContext {
    pub server_name: String,
    pub tool_name: String,
    pub command: Option<String>,
    pub args: Option<Vec<String>>,
    pub cwd: Option<String>,
    pub url: Option<String>,
    pub tcp: Option<String>,
}

pub struct BlockingError {
    pub blocked: bool,
    pub reason: String,
}

pub struct BeforeToolHookOutput {
    stop: bool,
    reason: String,
    blocking_error: Option<BlockingError>,
    modified_input: Option<HashMap<String, Value>>,
}

impl BeforeToolHookOutput {
    pub fn should_stop_execution(&self) -> bool { self.stop }
    pub fn get_effective_reason(&self) -> String { self.reason.clone() }
    pub fn get_blocking_error(&self) -> Option<BlockingError> { self.blocking_error.clone() }
    pub fn get_modified_tool_input(&self) -> Option<HashMap<String, Value>> { self.modified_input.clone() }
}

pub struct AfterToolHookOutput {
    stop: bool,
    reason: String,
    blocking_error: Option<BlockingError>,
    additional_context: Option<String>,
}

impl AfterToolHookOutput {
    pub fn should_stop_execution(&self) -> bool { self.stop }
    pub fn get_effective_reason(&self) -> String { self.reason.clone() }
    pub fn get_blocking_error(&self) -> Option<BlockingError> { self.blocking_error.clone() }
    pub fn get_additional_context(&self) -> Option<String> { self.additional_context.clone() }
}

pub struct HookSystem;

impl HookSystem {
    pub async fn fire_before_tool_event(&self, _name: &str, _input: &HashMap<String, Value>, _ctx: Option<McpToolContext>) -> Result<BeforeToolHookOutput> {
        Ok(BeforeToolHookOutput { stop: false, reason: String::new(), blocking_error: None, modified_input: None })
    }
    pub async fn fire_after_tool_event(&self, _name: &str, _input: &HashMap<String, Value>, _result: &ToolResult, _ctx: Option<McpToolContext>) -> Result<AfterToolHookOutput> {
        Ok(AfterToolHookOutput { stop: false, reason: String::new(), blocking_error: None, additional_context: None })
    }
  }
