// rust-crates/imperio-core/src/core/tool_executor_with_hooks.rs
// SPDX-License-Identifier: Apache-2.0
// Copyright 2025 Imperio

use anyhow::{anyhow, Result};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::mpsc;

use crate::config::Config;
use crate::core::hooks::{BeforeToolHookOutput, HookSystem, McpToolContext}; // <- arrumado
use crate::tools::{
    AnyDeclarativeTool, AnyToolInvocation, ToolErrorType, ToolResult, ToolError, Display, LlmContent, ShellToolInvocation,
    DiscoveredMCPToolInvocation,
};
use crate::utils::debug_logger::debug;
use crate::types::{AnsiOutput, ShellExecutionConfig};

/// Extrai contexto MCP de uma invocação de tool se for uma tool MCP
fn extract_mcp_context(
    invocation: &dyn AnyToolInvocation,
    config: &Config,
) -> Option<McpToolContext> {
    let mcp_invocation = invocation.as_any().downcast_ref::<DiscoveredMCPToolInvocation>()?;

    // Pega config do servidor
    let mcp_servers = config
      .mcp_client_manager()
      .map(|m| m.get_servers())
      .unwrap_or_else(|| config.get_mcp_servers().clone());

    let server_config = mcp_servers.get(&mcp_invocation.server_name)?;

    Some(McpToolContext {
        server_name: mcp_invocation.server_name.clone(),
        tool_name: mcp_invocation.server_tool_name.clone(),
        // Apenas detalhes não sensíveis de conexão
        command: server_config.command.clone(),
        args: server_config.args.clone(),
        cwd: server_config.cwd.clone(),
        url: server_config.url.clone().or(server_config.http_url.clone()),
        tcp: server_config.tcp,
    })
}

/// Executa uma tool com hooks BeforeTool e AfterTool
#[allow(clippy::too_many_arguments)]
pub async fn execute_tool_with_hooks(
    mut invocation: Box<dyn AnyToolInvocation>,
    tool_name: String,
    signal: Arc<tokio::sync::Notify>,
    tool: Arc<dyn AnyDeclarativeTool>,
    mut live_output_callback: Option<mpsc::Sender<OutputChunk>>,
    shell_execution_config: Option<ShellExecutionConfig>,
    set_pid_callback: Option<Box<dyn FnOnce(u32) + Send>>,
    config: Option<&Config>,
) -> Result<ToolResult> {
    let mut tool_input: HashMap<String, serde_json::Value> = invocation.params().clone();
    let mut input_was_modified = false;
    let mut modified_keys: Vec<String> = Vec::new();

    // Extrai contexto MCP se for uma tool MCP
    let mcp_context = config.and_then(|c| extract_mcp_context(invocation.as_ref(), c));

    if let Some(cfg) = config {
        if let Some(hook_system) = cfg.get_hook_system() {
            let before_output = hook_system
              .fire_before_tool_event(&tool_name, &tool_input, mcp_context.clone())
              .await?;

            // Hook pediu pra parar a execução inteira do agente
            if before_output.should_stop_execution() {
                let reason = before_output.get_effective_reason();
                return Ok(ToolResult {
                    llm_content: LlmContent::Text(format!("Agent execution stopped by hook: {}", reason)),
                    return_display: Display::Text(format!("Agent execution stopped by hook: {}", reason)),
                    error: Some(ToolError {
                        error_type: ToolErrorType::StopExecution,
                        message: reason,
                    }),
                });
            }

            // Hook bloqueou a execução da tool
            if let Some(blocking_error) = before_output.get_blocking_error() {
                if blocking_error.blocked {
                    return Ok(ToolResult {
                        llm_content: LlmContent::Text(format!("Tool execution blocked: {}", blocking_error.reason)),
                        return_display: Display::Text(format!("Tool execution blocked: {}", blocking_error.reason)),
                        error: Some(ToolError {
                            error_type: ToolErrorType::ExecutionFailed,
                            message: blocking_error.reason,
                        }),
                    });
                }
            }

            // Hook pediu pra modificar o input da tool
            if let Some(modified_input) = before_output.get_modified_tool_input() {
                tool_input.extend(modified_input.clone());
                invocation.set_params(tool_input.clone());
                debug(&format!("Tool input modified by hook for {}", tool_name));
                input_was_modified = true;
                modified_keys = modified_input.keys().cloned().collect();

                // Recria a invocação com os novos parâmetros pra atualizar estado derivado
                invocation = tool
                  .build(tool_input.clone())
                  .map_err(|e| anyhow!("Tool parameter modification by hook failed validation: {}", e))?;
            }
        }
    }

    // Executa a tool de fato
    let mut tool_result = if let Some(pid_cb) = set_pid_callback {
        if let Some(shell_inv) = invocation.as_any_mut().downcast_mut::<ShellToolInvocation>() {
            shell_inv
              .execute(signal, live_output_callback.take(), shell_execution_config, Some(pid_cb))
              .await?
        } else {
            invocation.execute(signal, live_output_callback, shell_execution_config).await?
        }
    } else {
        invocation.execute(signal, live_output_callback, shell_execution_config).await?
    };

    // Adiciona notificação se parâmetros foram modificados
    if input_was_modified {
        let modification_msg = format!(
            "\n\n[System] Tool input parameters ({}) were modified by a hook before execution.",
            modified_keys.join(", ")
        );
        tool_result.append_to_llm_content(modification_msg);
    }

    // Hook After
    if let Some(cfg) = config {
        if let Some(hook_system) = cfg.get_hook_system() {
            let after_output = hook_system
              .fire_after_tool_event(
                    &tool_name,
                    &tool_input,
                    &tool_result,
                    mcp_context,
                )
              .await?;

            if after_output.should_stop_execution() {
                let reason = after_output.get_effective_reason();
                return Ok(ToolResult {
                    llm_content: LlmContent::Text(format!("Agent execution stopped by hook: {}", reason)),
                    return_display: Display::Text(format!("Agent execution stopped by hook: {}", reason)),
                    error: Some(ToolError {
                        error_type: ToolErrorType::StopExecution,
                        message: reason,
                    }),
                });
            }

            if let Some(blocking_error) = after_output.get_blocking_error() {
                if blocking_error.blocked {
                    return Ok(ToolResult {
                        llm_content: LlmContent::Text(format!("Tool result blocked: {}", blocking_error.reason)),
                        return_display: Display::Text(format!("Tool result blocked: {}", blocking_error.reason)),
                        error: Some(ToolError {
                            error_type: ToolErrorType::ExecutionFailed,
                            message: blocking_error.reason,
                        }),
                    });
                }
            }

            if let Some(additional_context) = after_output.get_additional_context() {
                let wrapped_context = format!("\n\n<hook_context>{}</hook_context>", additional_context);
                tool_result.append_to_llm_content(wrapped_context);
            }
        }
    }

    Ok(tool_result)
}

/// Helper para chunks de output ao vivo
pub enum OutputChunk {
    Text(String),
    Ansi(AnsiOutput),
    }
