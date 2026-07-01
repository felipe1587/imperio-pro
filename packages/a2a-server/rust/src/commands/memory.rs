use super::command_registry::Command;
use super::types::CommandExecutionResponse;

pub struct MemoryCommand;

impl MemoryCommand {
    pub fn new() -> Self {
        Self
    }
}

impl Command for MemoryCommand {
    fn name(&self) -> &str {
        "memory"
    }

    fn execute(&self) -> CommandExecutionResponse {
        CommandExecutionResponse {
            name: "memory".into(),
            data: "memory command ready".into(),
            success: true,
            message: Some("memory initialized".into()),
            metadata: std::collections::HashMap::new(),
        }
    }
}

pub struct ShowMemoryCommand;
pub struct RefreshMemoryCommand;
pub struct ListMemoryCommand;
pub struct AddMemoryCommand;
