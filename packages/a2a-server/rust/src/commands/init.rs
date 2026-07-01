use crate::commands::command_registry::Command;
use super::types::{CommandContext, CommandExecutionResponse};

pub struct InitCommand;

impl InitCommand {
    pub fn new() -> Self {
        Self
    }

    pub fn execute(
        &self,
        _context: &CommandContext,
        _args: Vec<String>,
    ) -> CommandExecutionResponse {
        CommandExecutionResponse::new(
            "init",
            "Imperio workspace initialization command ready",
        )
    }
}

impl Command for InitCommand {
    fn name(&self) -> &str {
        "init"
    }

    fn execute(&self) -> CommandExecutionResponse {
        CommandExecutionResponse {
            name: "init".into(),
            data: "init command ready".into(),
            success: true,
            message: Some("initialized".into()),
            metadata: std::collections::HashMap::new(),
        }
    }
}
