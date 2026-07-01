use std::collections::HashMap;

use super::{
    extensions::ExtensionsCommand,
    init::InitCommand,
    memory::MemoryCommand,
    restore::RestoreCommand,
    types::CommandExecutionResponse,
};

pub trait Command {
    fn name(&self) -> &str;
    fn execute(&self) -> CommandExecutionResponse;
}

pub struct CommandRegistry {
    commands: HashMap<String, Box<dyn Command>>,
}

impl CommandRegistry {
    pub fn new() -> Self {
        let mut registry = Self {
            commands: HashMap::new(),
        };

        registry.initialize();
        registry
    }

    pub fn initialize(&mut self) {
        self.commands.clear();

        self.register(Box::new(MemoryCommand::new()));
        self.register(Box::new(ExtensionsCommand::new()));
        self.register(Box::new(InitCommand::new()));
        self.register(Box::new(RestoreCommand::new()));
    }

    pub fn execute(&self, name: &str) -> Option<CommandExecutionResponse> {
        self.commands.get(name).map(|cmd| cmd.execute())
    }

    pub fn register(&mut self, command: Box<dyn Command>) {
        self.commands
            .insert(command.name().to_string(), command);
    }
}
