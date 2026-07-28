// rust-crates/imperio-core/src/core/imperio_chat.rs
// SPDX-License-Identifier: Apache-2.0
// Copyright 2025 Imperio

use anyhow::{anyhow, Result};
use std::sync::Arc;
use tokio::sync::{mpsc, Mutex};
use tokio_stream::{Stream, StreamExt};

use crate::config::{Config, ModelConfigKey, resolve_model, is_gemini2_model, is_preview_model};
use crate::content_generator::ContentGenerator;
use crate::core::core_tool_scheduler::CompletedToolCall;
use crate::llm::types::{
    Content, GenerateContentConfig, GenerateContentParameters, GenerateContentResponse, Part,
    PartListUnion, Tool, FinishReason,
};
use crate::llm::converter::to_parts;
use crate::services::chat_recording_service::{ChatRecordingService, ResumedSessionData};
use crate::telemetry::{log_content_retry, log_content_retry_failure, ContentRetryEvent, ContentRetryFailureEvent};
use crate::utils::events::core_events;
use crate::utils::message_inspectors::is_function_response;
use crate::utils::imperio_request::part_list_union_to_string;
use crate::utils::retry::{retry_with_backoff, is_retryable_error, DEFAULT_MAX_ATTEMPTS};
use crate::utils::token_calculation::estimate_token_count_sync;
use crate::utils::safe_json_stringify::safe_json_stringify;
use crate::availability::{apply_model_selection, create_availability_context_provider};
use crate::fallback::handle_fallback;
use crate::hooks::{AgentExecutionStoppedError, AgentExecutionBlockedError};

pub const SYNTHETIC_THOUGHT_SIGNATURE: &str = "skip_thought_signature_validator";

#[derive(Debug, Clone, Copy)]
pub enum StreamEventType {
    Chunk,
    Retry,
    AgentExecutionStopped,
    AgentExecutionBlocked,
}

#[derive(Debug)]
pub enum StreamEvent {
    Chunk { value: GenerateContentResponse },
    Retry,
    AgentExecutionStopped { reason: String },
    AgentExecutionBlocked { reason: String },
}

struct ContentRetryOptions {
    max_attempts: usize,
    initial_delay_ms: u64,
}

const INVALID_CONTENT_RETRY_OPTIONS: ContentRetryOptions = ContentRetryOptions {
    max_attempts: 2, // 1 initial + 1 retry
    initial_delay_ms: 500,
};

#[derive(Debug, thiserror::Error)]
pub enum ChatError {
    #[error("InvalidStreamError: {0} - Type: {1:?}")]
    InvalidStream(String, InvalidStreamType),
    #[error("AgentExecutionStoppedError: {0}")]
    AgentExecutionStopped(String),
    #[error("AgentExecutionBlockedError: {0}")]
    AgentExecutionBlocked(String),
}

#[derive(Debug)]
pub enum InvalidStreamType {
    NoFinishReason,
    NoResponseText,
    MalformedFunctionCall,
}

fn is_valid_non_thought_text_part(part: &Part) -> bool {
    part.text.is_some()
        &&!part.thought
        && part.function_call.is_none()
        && part.function_response.is_none()
        && part.inline_data.is_none()
        && part.file_data.is_none()
}

fn is_valid_content(content: &Content) -> bool {
    let parts = match &content.parts {
        Some(p) if!p.is_empty() => p,
        _ => return false,
    };
    for part in parts {
        if part.text.as_deref() == Some("") &&!part.thought {
            return false;
        }
    }
    true
}

fn validate_history(history: &[Content]) -> Result<()> {
    for content in history {
        if content.role!= "user" && content.role!= "model" {
            return Err(anyhow!("Role must be user or model, but got {}", content.role));
        }
    }
    Ok(())
}

fn extract_curated_history(comprehensive_history: &[Content]) -> Vec<Content> {
    if comprehensive_history.is_empty() {
        return vec![];
    }
    let mut curated = Vec::new();
    let mut i = 0;
    while i < comprehensive_history.len() {
        if comprehensive_history[i].role == "user" {
            curated.push(comprehensive_history[i].clone());
            i += 1;
        } else {
            let mut model_output = Vec::new();
            let mut is_valid = true;
            while i < comprehensive_history.len() && comprehensive_history[i].role == "model" {
                model_output.push(comprehensive_history[i].clone());
                if is_valid &&!is_valid_content(&comprehensive_history[i]) {
                    is_valid = false;
                }
                i += 1;
            }
            if is_valid {
                curated.extend(model_output);
            }
        }
    }
    curated
}

pub struct ImperioChat {
    send_promise: Arc<Mutex<()>>,
    chat_recording_service: ChatRecordingService,
    config: Arc<Config>,
    system_instruction: String,
    tools: Vec<Tool>,
    history: Arc<Mutex<Vec<Content>>>,
    last_prompt_token_count: usize,
}

impl ImperioChat {
    pub fn new(
        config: Arc<Config>,
        system_instruction: String,
        tools: Vec<Tool>,
        history: Vec<Content>,
        resumed_session_data: Option<ResumedSessionData>,
    ) -> Result<Self> {
        validate_history(&history)?;
        let mut chat_recording_service = ChatRecordingService::new(config.clone());
        chat_recording_service.initialize(resumed_session_data);

        let token_count = estimate_token_count_sync(
            &history.iter().flat_map(|c| c.parts.clone().unwrap_or_default()).collect::<Vec<_>>()
        );

        Ok(Self {
            send_promise: Arc::new(Mutex::new(())),
            chat_recording_service,
            config,
            system_instruction,
            tools,
            history: Arc::new(Mutex::new(history)),
            last_prompt_token_count: token_count,
        })
    }

    pub fn set_system_instruction(&mut self, sys_instr: String) {
        self.system_instruction = sys_instr;
    }

    pub async fn send_message_stream(
        &self,
        model_config_key: ModelConfigKey,
        message: PartListUnion,
        prompt_id: String,
        signal: Arc<tokio::sync::Notify>,
        display_content: Option<PartListUnion>,
    ) -> impl Stream<Item = Result<StreamEvent>> {
        let _guard = self.send_promise.lock().await;

        let user_content = create_user_content(message.clone());
        let { model } = self.config.model_config_service().get_resolved_config(model_config_key.clone());

        // Grava input do usuario
        if!is_function_response(&user_content) {
            let user_message_parts = user_content.parts.clone().unwrap_or_default();
            let user_message_content = part_list_union_to_string(&user_message_parts);

            let final_display_content = if let Some(dc) = display_content {
                let display_parts = to_parts(&dc);
                let display_str = part_list_union_to_string(&display_parts);
                if display_str!= user_message_content {
                    Some(display_parts)
                } else {
                    None
                }
            } else {
                None
            };

            self.chat_recording_service.record_message(
                model.clone(),
                "user",
                user_message_parts,
                final_display_content,
            );
        }

        // Adiciona ao historico
        self.history.lock().await.push(user_content.clone());
        let request_contents = self.get_history(true).await;

        let config = self.config.clone();
        let system_instruction = self.system_instruction.clone();
        let tools = self.tools.clone();
        let history_arc = self.history.clone();

        async_stream::stream! {
            let mut last_error: Option<anyhow::Error> = Some(anyhow!("Request failed after all retries."));
            let max_attempts = INVALID_CONTENT_RETRY_OPTIONS.max_attempts;

            for attempt in 0..max_attempts {
                if attempt > 0 {
                    yield Ok(StreamEvent::Retry);
                }

                let current_config_key = if attempt > 0 {
                    ModelConfigKey { is_retry: true,..model_config_key.clone() }
                } else {
                    model_config_key.clone()
                };

                match self.make_api_call_and_process_stream(
                    current_config_key,
                    request_contents.clone(),
                    prompt_id.clone(),
                    signal.clone(),
                    system_instruction.clone(),
                    tools.clone(),
                ).await {
                    Ok(mut stream) => {
                        while let Some(chunk) = stream.next().await {
                            match chunk {
                                Ok(c) => yield Ok(StreamEvent::Chunk { value: c }),
                                Err(e) => {
                                    last_error = Some(e);
                                    break;
                                }
                            }
                        }
                        if last_error.is_none() {
                            break;
                        }
                    }
                    Err(e) => {
                        if let Some(ChatError::AgentExecutionStopped(reason)) = e.downcast_ref() {
                            yield Ok(StreamEvent::AgentExecutionStopped { reason: reason.clone() });
                            return;
                        }
                        if let Some(ChatError::AgentExecutionBlocked(reason)) = e.downcast_ref() {
                            yield Ok(StreamEvent::AgentExecutionBlocked { reason: reason.clone() });
                            return;
                        }

                        let is_retryable = is_retryable_error(&e, config.get_retry_fetch_errors());
                        if!is_retryable || signal.is_notified() {
                            yield Err(e);
                            return;
                        }

                        if attempt < max_attempts - 1 {
                            let delay_ms = INVALID_CONTENT_RETRY_OPTIONS.initial_delay_ms * (attempt as u64 + 1);
                            log_content_retry(&config, ContentRetryEvent::new(attempt, "NETWORK_ERROR", delay_ms, model.clone()));
                            core_events.emit_retry_attempt(attempt + 1, max_attempts, delay_ms, e.to_string(), model.clone());
                            tokio::time::sleep(tokio::time::Duration::from_millis(delay_ms)).await;
                            continue;
                        }
                        yield Err(e);
                        return;
                    }
                }
            }
        }
    }

    async fn make_api_call_and_process_stream(
        &self,
        model_config_key: ModelConfigKey,
        request_contents: Vec<Content>,
        prompt_id: String,
        abort_signal: Arc<tokio::sync::Notify>,
        system_instruction: String,
        tools: Vec<Tool>,
    ) -> Result<impl Stream<Item = Result<GenerateContentResponse>>> {
        let contents_for_preview = self.ensure_active_loop_has_thought_signatures(request_contents.clone());

        let { model: availability_final_model, config: availability_config } =
            apply_model_selection(&self.config, model_config_key.clone());

        let mut model_to_use = resolve_model(availability_final_model);
        if self.config.get_active_model()!= model_to_use {
            model_to_use = resolve_model(self.config.get_active_model());
        }

        let config = GenerateContentConfig {
            system_instruction: Some(system_instruction),
            tools: Some(tools),
            abort_signal: Some(abort_signal),
           ..availability_config
        };

        let contents_to_use = if is_preview_model(&model_to_use) {
            contents_for_preview
        } else {
            request_contents
        };

        // Hooks BeforeModel
        if let Some(hook_system) = self.config.get_hook_system() {
            let before_result = hook_system.fire_before_model_event(&model_to_use, &config, &contents_to_use).await?;
            if before_result.stopped {
                return Err(ChatError::AgentExecutionStopped(before_result.reason.unwrap_or_default()).into());
            }
            if before_result.blocked {
                return Err(ChatError::AgentExecutionBlocked(before_result.reason.unwrap_or_default()).into());
            }
        }

        self.config.get_content_generator()
           .generate_content_stream(
                GenerateContentParameters {
                    model: model_to_use,
                    contents: contents_to_use,
                    config,
                },
                &prompt_id,
            )
           .await
    }

    async fn get_history(&self, _curated: bool) -> Vec<Content> {
        self.history.lock().await.clone()
    }

    fn ensure_active_loop_has_thought_signatures(&self, contents: Vec<Content>) -> Vec<Content> {
        // logica de assinatura de thought para preview models
        contents
    }
}

fn create_user_content(message: PartListUnion) -> Content {
    Content {
        role: "user".to_string(),
        parts: Some(to_parts(&message)),
    }
}
