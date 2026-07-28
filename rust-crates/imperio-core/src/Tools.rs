use anyhow::Result;
use serde_json::Value;
use std::collections::HashMap;
use std::any::Any;
use std::sync::Arc;
use tokio::sync::mpsc;

pub trait AnyToolInvocation: Any + Send {
    fn as_any(&self) -> &dyn Any;
    fn as_any_mut(&mut self) -> &mut dyn Any;
    fn params(&self) -> &HashMap<String, Value>;
    fn set_params(&mut self, params: HashMap<String, Value>);
    async fn execute(&mut self, signal: Arc<tokio::sync::Notify>, live_output_callback: Option<mpsc::Sender<OutputChunk>>, shell_execution_config: Option<ShellExecutionConfig>) -> Result<ToolResult>;
}

pub trait AnyDeclarativeTool: Send + Sync {
    fn build(&self, params: HashMap<String, Value>) -> Result<Box<dyn AnyToolInvocation>>;
}

pub struct ShellToolInvocation;
impl ShellToolInvocation {
    pub async fn execute(&mut self, _signal: Arc<tokio::sync::Notify>, _live: Option<mpsc::Sender<OutputChunk>>, _cfg: Option<ShellExecutionConfig>, _pid: Option<Box<dyn FnOnce(u32) + Send>>) -> Result<ToolResult> {
        Ok(ToolResult::default())
    }
}

pub struct DiscoveredMCPToolInvocation {
    pub server_name: String,
    pub server_tool_name: String,
}

pub enum ToolErrorType { StopExecution, ExecutionFailed }
pub struct ToolError { pub error_type: ToolErrorType, pub message: String }

pub struct ToolResult {
    pub llm_content: LlmContent,
    pub return_display: Display,
    pub error: Option<ToolError>,
}
impl Default for ToolResult {
    fn default() -> Self { Self { llm_content: LlmContent::Text("".into()), return_display: Display::Text("".into()), error: None } }
}
impl ToolResult {
    pub fn append_to_llm_content(&mut self, s: String) {
        if let LlmContent::Text(ref mut t) = self.llm_content { t.push_str(&s); }
    }
}
