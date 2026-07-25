use anyhow::Result;
use std::sync::{
    atomic::AtomicBool,
    Arc,
};

use crate::agente::scheduler::{
    AgentScheduler,
    AgentSchedulingOptions,
    ToolCallRequest,
    CompletedToolCall,
};



/// Rust equivalent of the TypeScript scheduleAgentTools helper.
///
/// Creates an agent-specific scheduler instance and executes
/// a batch of tool calls.
pub async fn schedule_agent_tools(
    scheduler_id: String,
    parent_call_id: Option<String>,
    requests: Vec<ToolCallRequest>,
) -> Result<Vec<CompletedToolCall>> {


    let options =
        AgentSchedulingOptions {

            scheduler_id,

            parent_call_id,

            cancelled:
                Arc::new(
                    AtomicBool::new(false)
                ),
        };



    let scheduler =
        AgentScheduler::new(options);



    let completed =
        scheduler
            .schedule(requests)
            .await;



    Ok(completed)
}
