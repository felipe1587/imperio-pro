// rust-crates/imperio-core/src/core_tool_scheduler.rs
// SPDX-License-Identifier: Apache-2.0
// Copyright 2025 Imperio

use anyhow::{anyhow, Result};
use std::collections::HashMap;
use std::sync::{Arc, Weak};
use tokio::sync::{mpsc, Mutex, Notify};
use uuid::Uuid;

use crate::config::Config;
use crate::confirmation_bus::{MessageBus, MessageBusType, ToolConfirmationRequest};
use crate::policy::{PolicyDecision, PolicyEngine};
use crate::scheduler::tool_executor::ToolExecutor;
use crate::scheduler::tool_modifier::ToolModificationHandler;
use crate::telemetry::{log_tool_call, run_in_dev_trace_span, ToolCallEvent};
use crate::tools::{
    AnyDeclarativeTool, AnyToolInvocation, ToolCallConfirmationDetails, ToolConfirmationOutcome,
    ToolErrorType, ToolRegistry, ToolResultDisplay,
};
use crate::tools::mcp_tool::DiscoveredMCPTool;
use crate::utils::{editor::EditorType, tool_utils::get_tool_suggestion};
use crate::core::tool_executor_with_hooks::execute_tool_with_hooks;

/// Re-exports dos tipos do scheduler
pub use crate::scheduler::types::{
    AllToolCallsCompleteHandler, CancelledToolCall, CompletedToolCall, ConfirmHandler,
    ErroredToolCall, ExecutingToolCall, OutputUpdateHandler, ScheduledToolCall, Status,
    SuccessfulToolCall, ToolCall, ToolCallRequestInfo, ToolCallResponseInfo, ToolCallsUpdateHandler,
    ValidatingToolCall, WaitingToolCall,
};

fn create_error_response(
    request: &ToolCallRequestInfo,
    error: anyhow::Error,
    error_type: Option<ToolErrorType>,
) -> ToolCallResponseInfo {
    let msg = error.to_string();
    ToolCallResponseInfo {
        call_id: request.call_id.clone(),
        error: Some(error),
        response_parts: vec![serde_json::json!({
            "functionResponse": {
                "id": request.call_id,
                "name": request.name,
                "response": { "error": msg }
            }
        })],
        result_display: ToolResultDisplay::Text(msg.clone()),
        error_type,
        content_length: msg.len(),
    }
}

pub struct CoreToolSchedulerOptions
