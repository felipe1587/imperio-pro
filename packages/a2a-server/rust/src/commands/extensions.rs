use super::command_registry::Command;
use super::types::{CommandContext, CommandExecutionResponse};

pub struct ExtensionsCommand;

impl ExtensionsCommand {
    pub fn new() -> Self {
        Self
    }

    pub fn execute(
        &self,
        _context: &CommandContext,
        _args: Vec<String>,
    ) -> CommandExecutionResponse {
        self.list()
    }

    fn list(&self) -> CommandExecutionResponse {
        CommandExecutionResponse::new(
            "extensions list",
            "extensions command ready",
        )
    }
}

pub struct ListExtensionsCommand;

impl Command for ExtensionsCommand {
    fn name(&self) -> &str {
        "extensions"
    }

    fn execute(&self) -> CommandExecutionResponse {
        self.list()
    }
}
