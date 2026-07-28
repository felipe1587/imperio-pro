use anyhow::{anyhow, Result};
use std::sync::Arc;
use tokio::sync::Notify;
use crate::config::Config;
use crate::policy::PolicyDecision;
use crate::scheduler::types::{Status, ValidatingToolCall, ToolConfirmationOutcome, ToolErrorType, ToolCallRequestInfo, ToolCallResponseInfo};
use crate::tools::ToolResultDisplay;
use crate::tools::mcp_tool::DiscoveredMCPTool;

#[derive(Debug, Clone)]
pub struct CoreToolSchedulerOptions {}

impl CoreToolSchedulerOptions {
    pub fn new() -> Self { Self {} }
}

pub struct CoreToolScheduler {
    pub config: Arc<Config>,
}

impl CoreToolScheduler {
    pub fn new(config: Arc<Config>) -> Self { Self { config } }

    async fn set_status_internal(&self, _id: &str, _status: Status, _signal: &Arc<Notify>, _data: Option<serde_json::Value>) {}
    async fn check_and_notify_completion(&self, _signal: Arc<Notify>) {}
    async fn set_tool_call_outcome(&self, _id: &str, _outcome: ToolConfirmationOutcome) {}

    pub async fn handle_validating(&self, v: ValidatingToolCall, signal: Arc<Notify>) -> Result<()> {
        let req_info = v.request.clone();
        if signal.is_notified() {
            self.set_status_internal(&req_info.call_id, Status::Cancelled, &signal, Some(serde_json::json!("Tool call cancelled by user."))).await;
            self.check_and_notify_completion(signal).await;
            return Ok(());
        }
        let policy_engine = self.config.get_policy_engine();
        let server_name = v.tool.as_any().downcast_ref::<DiscoveredMCPTool>().map(|t| t.server_name.clone());
        let (decision, rule) = policy_engine.check(&req_info, server_name).await?;
        match decision {
            PolicyDecision::Deny => {
                let msg = "Policy denied".to_string();
                let err_type = ToolErrorType::PolicyDenied;
                let err_response = ToolCallResponseInfo { 
                    call_id: req_info.call_id.clone(), 
                    error: Some(anyhow!(msg.clone())), 
                    response_parts: vec![serde_json::json!({"functionResponse": {"id": req_info.call_id, "name": req_info.name, "response": { "error": msg }}})], 
                    result_display: ToolResultDisplay::Text(msg.clone()), 
                    error_type: Some(err_type), 
                    content_length: msg.len(), 
                };
                self.set_status_internal(&req_info.call_id, Status::Error, &signal, Some(serde_json::to_value(err_response)?)).await;
            }
            PolicyDecision::Allow => {
                self.set_tool_call_outcome(&req_info.call_id, ToolConfirmationOutcome::ProceedAlways).await;
                self.set_status_internal(&req_info.call_id, Status::Scheduled, &signal, None).await;
            }
            PolicyDecision::AskUser => {}
        }
        Ok(())
    }
}
