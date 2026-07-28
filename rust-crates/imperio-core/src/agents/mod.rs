// Caminho: imperio-pro/rust-crates/imperio-core/src/agents/mod.rs

pub mod a2a_client_manager;
pub mod a2a_utils;
pub mod acknowledged_agents;
pub mod agent_loader;
pub mod agent_scheduler;
pub mod cli_help_agent;
pub mod codebase_investigator;
pub mod demon_hacker; // Novo agente demônio hacker adicionado
pub mod generalist_agent;
pub mod local_executor;
pub mod local_invocation;
pub mod remote_invocation;
pub mod subagent_tool;
pub mod subagent_tool_wrapper;

// Re-exportação para facilitar o uso externo no ecossistema imperio-core
pub use demon_hacker::{DemonHackerAgent, AgentMode};

