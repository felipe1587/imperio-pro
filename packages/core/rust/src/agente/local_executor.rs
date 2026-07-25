use std::sync::Arc;

use anyhow::Result;
use serde_json::Value;

use crate::agente::types::{
    AgentInputs,
    AgentTerminateMode,
    LocalAgentDefinition,
    OutputObject,
    SubagentActivityEvent,
};

pub type ActivityCallback =
    Arc<dyn Fn(SubagentActivityEvent) + Send + Sync>;

const DEFAULT_MAX_TURNS: usize = 50;

pub enum AgentTurnResult {
    Continue {
        next_message: Value,
    },
    Stop {
        terminate_reason: AgentTerminateMode,
        final_result: Option<String>,
    },
}

pub struct LocalAgentExecutor {
    definition: LocalAgentDefinition,
    on_activity: Option<ActivityCallback>,
}

impl LocalAgentExecutor {

    pub fn new(definition: LocalAgentDefinition) -> Self {
        Self {
            definition,
            on_activity: None,
        }
    }

    fn emit_activity(
        &self,
        activity: SubagentActivityEvent,
    ) {
        if let Some(callback) = &self.on_activity {
            callback(activity);
        }
    }

    fn emit_event(
        &self,
        event_type: impl Into<String>,
        data: std::collections::HashMap<String, Value>,
    ) {
        self.emit_activity(SubagentActivityEvent {
            agent_name: self.definition.base.name.clone(),
            event_type: event_type.into(),
            data,
        });
    }

    async fn call_model(
        &self,
        _message: Value,
    ) -> Result<Value> {
        Ok(Value::Null)
    }

    async fn execute_turn(
        &self,
        message: Value,
        turn: usize,
    ) -> Result<AgentTurnResult> {

        self.emit_event(
            "turn_started",
            std::collections::HashMap::new(),
        );

        let response = self.call_model(message).await?;

        if response.is_null() && turn < DEFAULT_MAX_TURNS {
            return Ok(AgentTurnResult::Continue {
                next_message: Value::Null,
            });
        }

        Ok(AgentTurnResult::Stop {
            terminate_reason: AgentTerminateMode::MaxTurns,
            final_result: Some(response.to_string()),
        })
    }

    pub async fn run(
        &self,
        _inputs: AgentInputs,
    ) -> Result<OutputObject> {

        let mut turn = 0usize;
        let mut message = Value::Null;

        while turn < DEFAULT_MAX_TURNS {

            let result = self
                .execute_turn(message.clone(), turn)
                .await?;

            match result {

                AgentTurnResult::Continue {
                    next_message,
                } => {
                    message = next_message;
                    turn += 1;
                }

                AgentTurnResult::Stop {
                    terminate_reason,
                    final_result,
                } => {
                    return Ok(OutputObject {
                        result: final_result.unwrap_or_default(),
                        terminate_reason,
                    });
                }
            }
        }

        Ok(OutputObject {
            result: "Maximum number of turns reached.".into(),
            terminate_reason: AgentTerminateMode::MaxTurns,
        })
    }
}
