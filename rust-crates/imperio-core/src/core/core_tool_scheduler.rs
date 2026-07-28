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
        result_display: Display::Text(msg.clone()),
        error_type,
        content_length: msg.len(),
    }
}

pub struct CoreToolSchedulerOptions {
    pub config: Arc<Config>,
    pub output_update_handler: Option<OutputUpdateHandler>,
    pub on_all_tool_calls_complete: Option<AllToolCallsCompleteHandler>,
    pub on_tool_calls_update: Option<ToolCallsUpdateHandler>,
    pub get_preferred_editor: Box<dyn Fn() -> Option<EditorType> + Send + Sync>,
}

pub struct CoreToolScheduler {
    tool_calls: Arc<Mutex<Vec<ToolCall>>>,
    output_update_handler: Option<OutputUpdateHandler>,
    on_all_tool_calls_complete: Option<AllToolCallsCompleteHandler>,
    on_tool_calls_update: Option<ToolCallsUpdateHandler>,
    get_preferred_editor: Box<dyn Fn() -> Option<EditorType> + Send + Sync>,
    config: Arc<Config>,
    is_finalizing_tool_calls: Arc<Mutex<bool>>,
    is_scheduling: Arc<Mutex<bool>>,
    is_cancelling: Arc<Mutex<bool>>,
    request_queue: Arc<Mutex<Vec<QueuedRequest>>>,
    tool_call_queue: Arc<Mutex<Vec<ToolCall>>>,
    completed_tool_calls_for_batch: Arc<Mutex<Vec<CompletedToolCall>>>,
    tool_executor: ToolExecutor,
    tool_modifier: ToolModificationHandler,
}

struct QueuedRequest {
    request: Vec<ToolCallRequestInfo>,
    signal: Arc<Notify>,
    resolve: tokio::sync::oneshot::Sender<()>,
    reject: tokio::sync::oneshot::Sender<anyhow::Error>,
}

impl CoreToolScheduler {
    // WeakMap static para evitar subscrições duplicadas
    static SUBSCRIBED_BUSES: once_cell::sync::Lazy<Mutex<HashMap<usize, ()>>> =
        once_cell::sync::Lazy::new(|| Mutex::new(HashMap::new()));

    pub fn new(options: CoreToolSchedulerOptions) -> Self {
        let config = options.config.clone();
        let tool_executor = ToolExecutor::new(config.clone());
        let tool_modifier = ToolModificationHandler::new();

        let message_bus = config.get_message_bus();
        let bus_id = Arc::as_ptr(&message_bus) as usize;

        // Garante 1 subscrição por MessageBus
        let mut subs = futures::executor::block_on(Self::SUBSCRIBED_BUSES.lock());
        if !subs.contains_key(&bus_id) {
            let bus_clone = message_bus.clone();
            message_bus.subscribe(MessageBusType::ToolConfirmationRequest, move |req: ToolConfirmationRequest| {
                let bus = bus_clone.clone();
                tokio::spawn(async move {
                    bus.publish(MessageBusType::ToolConfirmationResponse, serde_json::json!({
                        "correlationId": req.correlation_id,
                        "confirmed": false,
                        "requiresUserConfirmation": true,
                    })).await;
                });
            });
            subs.insert(bus_id, ());
        }
        drop(subs);

        Self {
            tool_calls: Arc::new(Mutex::new(Vec::new())),
            output_update_handler: options.output_update_handler,
            on_all_tool_calls_complete: options.on_all_tool_calls_complete,
            on_tool_calls_update: options.on_tool_calls_update,
            get_preferred_editor: options.get_preferred_editor,
            config,
            is_finalizing_tool_calls: Arc::new(Mutex::new(false)),
            is_scheduling: Arc::new(Mutex::new(false)),
            is_cancelling: Arc::new(Mutex::new(false)),
            request_queue: Arc::new(Mutex::new(Vec::new())),
            tool_call_queue: Arc::new(Mutex::new(Vec::new())),
            completed_tool_calls_for_batch: Arc::new(Mutex::new(Vec::new())),
            tool_executor,
            tool_modifier,
        }
    }

    fn notify_tool_calls_update(&self) {
        if let Some(handler) = &self.on_tool_calls_update {
            let calls = futures::executor::block_on(self.tool_calls.lock()).clone();
            handler(calls);
        }
    }

    async fn set_status_internal(
        &self,
        target_call_id: &str,
        new_status: Status,
        signal: &Arc<Notify>,
        auxiliary_data: Option<serde_json::Value>,
    ) {
        let mut calls = self.tool_calls.lock().await;
        *calls = calls
            .iter()
            .map(|current_call| {
                if current_call.request().call_id != target_call_id
                    || matches!(current_call.status(), Status::Success | Status::Error | Status::Cancelled)
                {
                    return current_call.clone();
                }

                match new_status {
                    Status::Success => {
                        let duration = current_call.start_time().map(|t| t.elapsed().as_millis() as u64);
                        ToolCall::Success(SuccessfulToolCall {
                            request: current_call.request().clone(),
                            tool: current_call.tool().clone(),
                            invocation: current_call.invocation().cloned(),
                            response: auxiliary_data.clone().unwrap().into(),
                            duration_ms: duration,
                            outcome: current_call.outcome(),
                        })
                    }
                    Status::Error => {
                        let duration = current_call.start_time().map(|t| t.elapsed().as_millis() as u64);
                        ToolCall::Error(ErroredToolCall {
                            request: current_call.request().clone(),
                            tool: current_call.tool().clone(),
                            response: auxiliary_data.clone().unwrap().into(),
                            duration_ms: duration,
                            outcome: current_call.outcome(),
                        })
                    }
                    Status::AwaitingApproval => ToolCall::Waiting(WaitingToolCall {
                        request: current_call.request().clone(),
                        tool: current_call.tool().clone(),
                        confirmation_details: auxiliary_data.clone().unwrap().into(),
                        start_time: current_call.start_time(),
                        outcome: current_call.outcome(),
                        invocation: current_call.invocation().cloned(),
                    }),
                    Status::Scheduled => ToolCall::Scheduled(ScheduledToolCall {
                        request: current_call.request().clone(),
                        tool: current_call.tool().clone(),
                        start_time: current_call.start_time(),
                        outcome: current_call.outcome(),
                        invocation: current_call.invocation().cloned(),
                    }),
                    Status::Cancelled => {
                        let duration = current_call.start_time().map(|t| t.elapsed().as_millis() as u64);
                        let reason = auxiliary_data.clone().unwrap().as_str().unwrap_or("").to_string();
                        let error_message = format!("[Operation Cancelled] Reason: {}", reason);
                        ToolCall::Cancelled(CancelledToolCall {
                            request: current_call.request().clone(),
                            tool: current_call.tool().clone(),
                            invocation: current_call.invocation().cloned(),
                            response: create_error_response(current_call.request(), anyhow!(error_message), None),
                            duration_ms: duration,
                            outcome: current_call.outcome(),
                        })
                    }
                    Status::Validating => ToolCall::Validating(ValidatingToolCall {
                        request: current_call.request().clone(),
                        tool: current_call.tool().clone(),
                        start_time: current_call.start_time(),
                        outcome: current_call.outcome(),
                        invocation: current_call.invocation().cloned(),
                    }),
                    Status::Executing => ToolCall::Executing(ExecutingToolCall {
                        request: current_call.request().clone(),
                        tool: current_call.tool().clone(),
                        start_time: current_call.start_time(),
                        outcome: current_call.outcome(),
                        invocation: current_call.invocation().cloned(),
                    }),
                }
            })
            .collect();
        drop(calls);
        self.notify_tool_calls_update();
    }

    fn build_invocation(
        &self,
        tool: Arc<dyn AnyDeclarativeTool>,
        args: serde_json::Value,
    ) -> Result<Box<dyn AnyToolInvocation>> {
        tool.build(args).map_err(|e| anyhow!(e))
    }

    pub async fn schedule(
        &self,
        request: Vec<ToolCallRequestInfo>,
        signal: Arc<Notify>,
    ) -> Result<()> {
        run_in_dev_trace_span("schedule", |_| async {
            let is_running = self.is_running().await;
            let is_scheduling = *self.is_scheduling.lock().await;
            if is_running || is_scheduling {
                let (tx, rx) = tokio::sync::oneshot::channel();
                let (err_tx, _err_rx) = tokio::sync::oneshot::channel();
                self.request_queue.lock().await.push(QueuedRequest {
                    request,
                    signal,
                    resolve: tx,
                    reject: err_tx,
                });
                return rx.await.map_err(|_| anyhow!("cancelled"));
            }
            self._schedule(request, signal).await
        })
        .await
    }

    pub async fn cancel_all(&self, _signal: Arc<Notify>) {
        let mut cancelling = self.is_cancelling.lock().await;
        if *cancelling {
            return;
        }
        *cancelling = true;
        drop(cancelling);

        let mut calls = self.tool_calls.lock().await;
        if let Some(active) = calls.first() {
            if matches!(
                active.status(),
                Status::AwaitingApproval | Status::Executing | Status::Scheduled | Status::Validating
            ) {
                let call_id = active.request().call_id.clone();
                drop(calls);
                self.set_status_internal(&call_id, Status::Cancelled, &_signal, Some(serde_json::json!("User cancelled the operation."))).await;
            }
        }
        self._cancel_all_queued_calls().await;
        self.check_and_notify_completion(_signal).await;
    }

    async fn _schedule(&self, request: Vec<ToolCallRequestInfo>, signal: Arc<Notify>) -> Result<()> {
        *self.is_scheduling.lock().await = true;
        *self.is_cancelling.lock().await = false;

        let registry = self.config.get_tool_registry();
        let mut new_calls = Vec::new();

        for req_info in request {
            let tool = match registry.get_tool(&req_info.name) {
                Some(t) => t,
                None => {
                    let suggestion = get_tool_suggestion(&req_info.name, registry.get_all_tool_names());
                    let err = anyhow!("Tool \"{}\" not found. {}", req_info.name, suggestion);
                    new_calls.push(ToolCall::Error(ErroredToolCall {
                        request: req_info,
                        tool: Arc::new(crate::tools::NoOpTool),
                        response: create_error_response(&req_info, err, Some(ToolErrorType::ToolNotRegistered)),
                        duration_ms: Some(0),
                    }));
                    continue;
                }
            };

            match self.build_invocation(tool.clone(), req_info.args.clone()) {
                Ok(invocation) => new_calls.push(ToolCall::Validating(ValidatingToolCall {
                    request: req_info,
                    tool,
                    invocation: Some(invocation),
                    start_time: Some(std::time::Instant::now()),
                    outcome: None,
                })),
                Err(e) => new_calls.push(ToolCall::Error(ErroredToolCall {
                    request: req_info.clone(),
                    tool,
                    response: create_error_response(&req_info, e, Some(ToolErrorType::InvalidToolParams)),
                    duration_ms: Some(0),
                })),
            }
        }

        self.tool_call_queue.lock().await.extend(new_calls);
        self._process_next_in_queue(signal).await?;
        *self.is_scheduling.lock().await = false;
        Ok(())
    }

    async fn _process_next_in_queue(&self, signal: Arc<Notify>) -> Result<()> {
        let mut queue = self.tool_call_queue.lock().await;
        if !self.tool_calls.lock().await.is_empty() || queue.is_empty() {
            return Ok(());
        }

        if signal.is_notified() {
            self._cancel_all_queued_calls().await;
            self.check_and_notify_completion(signal).await;
            return Ok(());
        }

        let tool_call = queue.remove(0);
        *self.tool_calls.lock().await = vec![tool_call.clone()];
        self.notify_tool_calls_update();

        if matches!(tool_call.status(), Status::Error) {
            self.check_and_notify_completion(signal).await;
            return Ok(());
        }

        if let ToolCall::Validating(v) = tool_call {
            let req_info = v.request.clone();
            if signal.is_notified() {
                self.set_status_internal(&req_info.call_id, Status::Cancelled, &signal, Some(serde_json::json!("Tool call cancelled by user.")).await;
                self.check_and_notify_completion(signal).await;
                return Ok(());
            }

            // Policy Check
            let policy_engine = self.config.get_policy_engine();
            let server_name = v.tool.as_any().downcast_ref::<DiscoveredMCPTool>().map(|t| t.server_name.clone());
            let (decision, rule) = policy_engine.check(&req_info, server_name).await?;

            match decision {
                PolicyDecision::Deny => {
                    let (msg, err_type) = get_policy_denial_error(&self.config, rule);
                    self.set_status_internal(&req_info.call_id, Status::Error, &signal, Some(serde_json::to_value(create_error_response(&req_info, anyhow!(msg), Some(err_type)))?)).await;
                }
                PolicyDecision::Allow => {
                    self.set_tool_call_outcome(&req_info.call_id, ToolConfirmationOutcome::ProceedAlways).await;
                    self.set_status_internal(&req_info.call_id, Status::Scheduled, &signal, None).await;
                }
                PolicyDecision::AskUser => {
                    // ... resto da lógica de confirmação
                }
            }
        }
        Ok(())
    }

    async fn is_running(&self) -> bool {
        *self.is_finalizing_tool_calls.lock().await
            || self.tool_calls.lock().await.iter().any(|c| matches!(c.status(), Status::Executing | Status::AwaitingApproval))
    }

    async fn _cancel_all_queued_calls(&self) {}
    async fn check_and_notify_completion(&self, _signal: Arc<Notify>) {}
    async fn set_tool_call_outcome(&self, _call_id: &str, _outcome: ToolConfirmationOutcome) {}
}

fn get_policy_denial_error(_config: &Config, _rule: Option<String>) -> (String, ToolErrorType) {
    ("Policy denied".into(), ToolErrorType::PolicyDenied)
}
