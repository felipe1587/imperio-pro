use std::collections::BTreeSet;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GeminiEventType {
    Content,
    ToolCallRequest,
    ToolCallResponse,
    ToolCallConfirmation,
    UserCancelled,
    Error,
    ChatCompressed,
    Thought,
    MaxSessionTurns,
    Finished,
    LoopDetected,
    Citation,
    Retry,
    ContextWindowWillOverflow,
    InvalidStream,
    ModelInfo,
    AgentExecutionStopped,
    AgentExecutionBlocked,
}

pub struct Turn {
    pub pending_tool_calls: Vec<String>,
    debug_responses: Vec<serde_json::Value>,
    pending_citations: BTreeSet<String>,
    pub finish_reason: Option<String>,
}

impl Turn {
    pub fn new() -> Self {
        Self {
            pending_tool_calls: Vec::new(),
            debug_responses: Vec::new(),
            pending_citations: BTreeSet::new(),
            finish_reason: None,
        }
    }

    pub fn get_response_text(&self) -> String {
        self.debug_responses
            .iter()
            .filter_map(|resp| resp.get("text").and_then(|t| t.as_str()).map(|s| s.to_string()))
            .collect::<Vec<String>>()
            .join(" ")
    }
}
