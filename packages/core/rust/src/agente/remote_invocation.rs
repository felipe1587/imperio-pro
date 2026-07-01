use std::collections::HashMap;
use std::sync::{Arc, OnceLock};

use tokio::sync::Mutex;
use uuid::Uuid;

use crate::agente::a2a_client_manager::{
    A2AClientManager,
    Message,
    Part,
    TextPart,
    SendMessageResult,
};

use crate::agente::types::{
    AgentInputs,
    RemoteAgentDefinition,
    DEFAULT_QUERY_STRING,
};

#[derive(Debug, Clone, Default)]
struct SessionState {
    context_id: Option<String>,
    task_id: Option<String>,
}

static SESSION_STATE: OnceLock<
    Arc<Mutex<HashMap<String, SessionState>>>
> = OnceLock::new();

fn session_state() -> &'static Arc<Mutex<HashMap<String, SessionState>>> {
    SESSION_STATE.get_or_init(|| {
        Arc::new(Mutex::new(HashMap::new()))
    })
}

pub struct RemoteAgentInvocation {
    definition: RemoteAgentDefinition,
    params: AgentInputs,
    context_id: Option<String>,
    task_id: Option<String>,
}

impl RemoteAgentInvocation {

    pub fn new(
        definition: RemoteAgentDefinition,
        params: AgentInputs,
    ) -> Result<Self, String> {

        let query = params
            .get("query")
            .and_then(|v| v.as_str())
            .unwrap_or(DEFAULT_QUERY_STRING);

        if query.is_empty() {
            return Err(format!(
                "Remote agent '{}' requires a string 'query' input.",
                definition.base.name
            ));
        }

        Ok(Self {
            definition,
            params,
            context_id: None,
            task_id: None,
        })
    }

    pub fn description(&self) -> String {
        format!(
            "Calling remote agent {}",
            self.definition
                .base
                .display_name
                .clone()
                .unwrap_or_else(|| self.definition.base.name.clone())
        )
    }
}

impl RemoteAgentInvocation {

    pub async fn execute(
        &mut self,
    ) -> Result<SendMessageResult, String> {

        let manager = A2AClientManager::get_instance();

        {
            let sessions = session_state().lock().await;

            if let Some(state) = sessions.get(&self.definition.base.name) {
                self.context_id = state.context_id.clone();
                self.task_id = state.task_id.clone();
            }
        }

        let query = self
            .params
            .get("query")
            .and_then(|v| v.as_str())
            .unwrap_or(DEFAULT_QUERY_STRING);

        let message = Message {
            kind: "message".to_string(),
            role: "user".to_string(),
            message_id: Uuid::new_v4().to_string(),
            parts: vec![
                Part::Text(TextPart {
                    text: query.to_string(),
                })
            ],
            context_id: self.context_id.clone(),
            task_id: self.task_id.clone(),
        };

        manager
            .send_message(
                &self.definition.base.name,
                message,
                true,
            )
            .await
    }
}
