use crate::agente::types::{
    BaseAgentDefinition,
    LocalAgentDefinition,
    PromptConfig,
    RunConfig,
};

pub fn cli_help_agent() -> LocalAgentDefinition {
    LocalAgentDefinition {
        base: BaseAgentDefinition {
            name: "cli_help".to_string(),
            display_name: Some("CLI Help Agent".to_string()),
            description: "CLI help agent.".to_string(),
            experimental: true,
        },
        prompt: PromptConfig {
            system_prompt: None,
            query: Some("${question}".to_string()),
        },
        run: RunConfig {
            max_time_minutes: Some(3),
            max_turns: Some(10),
        },
    }
}
