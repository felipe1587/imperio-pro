use crate::agente::types::{
    BaseAgentDefinition,
    LocalAgentDefinition,
    PromptConfig,
    RunConfig,
};

pub fn generalist_agent() -> LocalAgentDefinition {
    LocalAgentDefinition {
        base: BaseAgentDefinition {
            name: "generalist".to_string(),
            display_name: Some("Generalist Agent".to_string()),
            description: "A general-purpose AI agent with access to all tools. Use it for complex tasks that don't fit into other specialized agents.".to_string(),
            experimental: true,
        },

        prompt: PromptConfig {
            system_prompt: Some(
                "A general-purpose AI agent with access to all available capabilities."
                    .to_string(),
            ),
            query: Some("${request}".to_string()),
        },

        run: RunConfig {
            max_time_minutes: Some(10),
            max_turns: Some(20),
        },
    }
}
