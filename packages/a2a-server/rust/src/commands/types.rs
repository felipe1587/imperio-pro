use std::collections::HashMap;

#[derive(Debug, Clone, Default)]
pub struct CommandContext {
    pub workspace_path: Option<String>,
    pub task_id: Option<String>,
    pub context_id: Option<String>,
    pub model: Option<String>,
    pub auto_execute: Option<bool>,
}

#[derive(Debug, Clone)]
pub struct CommandArgument {
    pub name: String,
    pub description: String,
    pub required: bool,
    pub default_value: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub struct CommandMetadata {
    pub category: Option<String>,
    pub version: Option<String>,
    pub experimental: bool,
    pub hidden: bool,
}

#[derive(Debug, Clone)]
pub struct CommandExecutionResponse {
    pub name: String,
    pub data: String,
    pub success: bool,
    pub message: Option<String>,
    pub metadata: HashMap<String, String>,
}

impl CommandExecutionResponse {
    pub fn new(name: impl Into<String>, data: impl Into<String>) -> Self {
        Self {
            name: name.into(),
            data: data.into(),
            success: false,
            message: None,
            metadata: HashMap::new(),
        }
    }
}

#[derive(Debug, Clone)]
pub enum CommandExecutionStatus {
    Unspecified,
    Started,
    FailedToStart,
    AwaitingShellConfirmation,
    AwaitingActionConfirmation,
}
