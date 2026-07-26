#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub enum AgentTerminateMode {
    #[serde(rename = "ERROR")]
    Error,
    #[serde(rename = "TIMEOUT")]
    Timeout,
    #[serde(rename = "GOAL")]
    Goal,
    #[serde(rename = "MAX_TURNS")]
    MaxTurns,
    #[serde(rename = "ABORTED")]
    Aborted,
    #[serde(rename = "ERROR_NO_COMPLETE_TASK_CALL")]
    ErrorNoCompleteTaskCall,
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct OutputObject {
    pub success: bool,
    pub message: Option<String>,
}
