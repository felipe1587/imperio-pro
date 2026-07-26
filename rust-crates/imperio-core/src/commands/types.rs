use serde_json::Value;
use std::collections::HashMap;

#[derive(Debug)]
pub enum CommandActionReturn {
    Tool {
        tool_name: String,
        tool_args: HashMap<String, Value>,
    },
    Message {
        message_type: String,
        content: String,
    },
    SubmitPrompt {
        content: String,
    },
    LoadHistory,
}

#[derive(Debug)]
pub struct MessageActionReturn {
    pub message_type: String,
    pub content: String,
}
