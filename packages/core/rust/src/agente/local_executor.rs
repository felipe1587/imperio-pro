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
        next_message: serde_json::Value,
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

    fn emit_activity(
        &self,
        activity: SubagentActivityEvent,
    ) {
        (self.on_activity)(activity);
    }

    fn emit_event(
        &self,
        event_type: impl Into<String>,
        data: serde_json::Map<String, serde_json::Value>,
    ) {
        self.emit_activity(SubagentActivityEvent {
            agent_name: self.definition.base.name.clone(),
            event_type: event_type.into(),
            data: data.into_iter().collect(),
        });
    }

    fn emit_thought(
        &self,
        text: impl Into<String>,
    ) {
        self.emit_activity(SubagentActivityEvent::ThoughtChunk {
            text: text.into(),
        });
    }



    pub async fn create(
        definition: LocalAgentDefinition,
        on_activity: Option<ActivityCallback>,
    ) -> Result<Self> {
        Ok(Self {
            definition,
            on_activity,
        })
    }

    async fn try_compress_chat(
        &self,
        _prompt_id: &str,
    ) -> anyhow::Result<()> {
        Ok(())
    }

    async fn call_model(
        &self,
        _message: serde_json::Value,
    ) -> anyhow::Result<serde_json::Value> {
        Ok(serde_json::Value::Null)
    }

    fn check_cancelled(&self) -> Result<()> {
        Ok(())
    }

    async fn execute_turn(
        &self,
        message: serde_json::Value,
        turn: usize,
    ) -> Result<AgentTurnResult> {
        self.check_cancelled()?;

        self.try_compress_chat(&format!(
            "{}:{}",
            self.definition.base.name,
            turn
        ))
        .await?;

        self.emit_event(
            "turn_started",
            serde_json::Map::new(),
        );

        self.emit_thought("processing agent turn");

        let response = self.call_model(message).await?;

        if response.is_null() {
            return Ok(AgentTurnResult::Continue {
                next_message: serde_json::Value::Null,
            });
        }

        Ok(AgentTurnResult::Stop {
            terminate_reason: AgentTerminateMode::Completed,
            final_result: Some(response.to_string()),
        })
    }

    pub async fn run(
        &self,
        _inputs: AgentInputs,
    ) -> Result<OutputObject> {
        let mut turn = 0usize;

        loop {
            if turn >= DEFAULT_MAX_TURNS {
                return Ok(OutputObject {
                    result: String::from("Maximum number of turns reached."),
                    terminate_reason: AgentTerminateMode::MaxTurns,
                });
            }

            turn += 1;

        if let Some(cb) = &self.on_activity {
            cb(SubagentActivityEvent {
                event_type: "executor_started".to_string(),
                payload: Value::Null,
            });
        }

        let mut turn = 0usize;
        let mut message = serde_json::Value::Null;

        while turn < DEFAULT_MAX_TURNS {
            let outcome = self.execute_turn(message.clone(), turn).await?;

            match outcome {
                AgentTurnResult::Continue { next_message } => {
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
            result: String::new(),
            terminate_reason: AgentTerminateMode::Timeout,
        })
    }
}

