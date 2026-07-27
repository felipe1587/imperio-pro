use serde::{Deserialize, Serialize};
use std::time::SystemTime;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type")]
pub enum ConfirmationMessage {
    Request { id: String, payload: String },
    Response { id: String, success: bool, data: Option<String> },
}

#[derive(Debug, Clone)]
pub struct MessageMetadata {
    pub timestamp: SystemTime,
    pub source: String,
}
