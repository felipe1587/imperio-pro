use crate::agente::types::{
    BaseAgentDefinition,
    LocalAgentDefinition,
    PromptConfig,
    RunConfig,
};

pub fn codebase_investigator_agent() -> LocalAgentDefinition {
    LocalAgentDefinition {
        base: BaseAgentDefinition {
            name: "codebase_investigator".to_string(),
            display_name: Some(
                "Codebase Investigator Agent".to_string()
            ),
            description: "The specialized tool for codebase analysis, architectural mapping, and understanding system-wide dependencies.".to_string(),
            experimental: true,
        },

        prompt: PromptConfig {
            system_prompt: Some(
                "You are Codebase Investigator, a specialized AI agent for reverse-engineering complex software projects. Your purpose is to build a complete mental model of relevant files, dependencies, architecture and provide actionable insights.".to_string()
            ),
            query: Some(
                "Your task is to do a deep investigation of the codebase to find all relevant files, code locations, architectural mental map and insights for the following objective:\n<objective>\n${objective}\n</objective>".to_string()
            ),
        },

        run: RunConfig {
            max_time_minutes: Some(3),
            max_turns: Some(10),
        },
    }
}
