use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

#[derive(Clone)]
pub struct AgentSchedulingOptions {
    pub scheduler_id: String,
    pub parent_call_id: Option<String>,
    pub cancelled: Arc<AtomicBool>,
}

#[derive(Debug, Clone)]
pub struct ToolCallRequest {
    pub tool_name: String,
    pub arguments: String,
}

#[derive(Debug, Clone)]
pub struct CompletedToolCall {
    pub tool_name: String,
    pub success: bool,
    pub output: String,
}

pub struct AgentScheduler {
    options: AgentSchedulingOptions,
}

impl AgentScheduler {

    pub fn new(
        options: AgentSchedulingOptions,
    ) -> Self {
        Self { options }
    }

    pub fn cancel(&self) {
        self.options
            .cancelled
            .store(true, Ordering::SeqCst);
    }

    pub fn is_cancelled(&self) -> bool {
        self.options
            .cancelled
            .load(Ordering::SeqCst)
    }

    pub async fn schedule(
        &self,
        requests: Vec<ToolCallRequest>,
    ) -> Vec<CompletedToolCall> {

        requests
            .into_iter()
            .map(|request| {

                if self.is_cancelled() {
                    return CompletedToolCall {
                        tool_name: request.tool_name,
                        success: false,
                        output: "Execution cancelled".into(),
                    };
                }

                CompletedToolCall {
                    tool_name: request.tool_name,
                    success: true,
                    output: request.arguments,
                }
            })
            .collect()
    }
}
