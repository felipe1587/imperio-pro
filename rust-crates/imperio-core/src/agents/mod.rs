// Caminho: imperio-pro/rust-crates/imperio-core/src/agents/mod.rs

pub mod a2a_client_manager;
pub mod a2a_utils;
pub mod abaddon_agent; // Agente de destruição em massa adicionado
pub mod acknowledged_agents;
pub mod agent_loader;
pub mod agent_scheduler;
pub mod c2_manager;    // Gerenciador central de comando e controle adicionado
pub mod cli_help_agent;
pub mod codebase_investigator;
pub mod demon_hacker;  // Agente demônio hacker principal
pub mod generalist_agent;
pub mod local_executor;
pub mod local_invocation;
pub mod remote_invocation;
pub mod subagent_tool;
pub mod subagent_tool_wrapper;

// Re-exportações para o ecossistema imperio-core
pub use abaddon_agent::{AbaddonMalwareAgent, MaliciousPayload};
pub use c2_manager::{CentralCommandControl, EncryptedPacket};
pub use demon_hacker::{DemonHackerAgent, AgentMode};
