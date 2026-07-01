use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::{Arc, OnceLock};
use tokio::sync::Mutex;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentCard {
    pub name: String,
    pub description: Option<String>,
    pub url: Option<String>,
    pub skills: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Part {
    Text(TextPart),
    Data(DataPart),
    File(FilePart),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TextPart {
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DataPart {
    pub data: HashMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FilePart {
    pub name: Option<String>,
    pub uri: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Message {
    pub kind: String,
    pub role: String,
    pub message_id: String,
    pub parts: Vec<Part>,
    pub context_id: Option<String>,
    pub task_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TaskStatus {
    pub state: String,
    pub message: Option<Message>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Artifact {
    pub name: Option<String>,
    pub parts: Vec<Part>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Task {
    pub id: String,
    pub context_id: Option<String>,
    pub status: TaskStatus,
    pub artifacts: Vec<Artifact>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MessageSendParams {
    pub message: Message,
    pub blocking: bool,
}

#[derive(Debug, Clone)]
pub enum SendMessageResult {
    Message(Message),
    Task(Task),
}

#[derive(Debug, Default)]
pub struct A2AClientManager {
    agent_cards: Arc<Mutex<HashMap<String, AgentCard>>>,
}

static INSTANCE: OnceLock<A2AClientManager> = OnceLock::new();

impl A2AClientManager {
    pub fn get_instance() -> &'static A2AClientManager {
        INSTANCE.get_or_init(Self::default)
    }
}

pub fn extract_message_text(message: Option<&Message>) -> String {
    match message {
        Some(msg) => extract_parts_text(&msg.parts),
        None => String::new(),
    }
}

pub fn extract_part_text(part: &Part) -> String {
    match part {
        Part::Text(text) => text.text.clone(),

        Part::Data(data) => {
            format!("Data: {}", serde_json::to_string(&data.data).unwrap_or_default())
        }

        Part::File(file) => {
            if let Some(name) = &file.name {
                format!("File: {}", name)
            } else if let Some(uri) = &file.uri {
                format!("File: {}", uri)
            } else {
                "File: [binary/unnamed]".to_string()
            }
        }
    }
}

pub fn extract_parts_text(parts: &[Part]) -> String {
    parts
        .iter()
        .map(extract_part_text)
        .filter(|x| !x.is_empty())
        .collect::<Vec<_>>()
        .join("\n")
}

pub fn extract_task_text(task: &Task) -> String {
    let mut parts = Vec::new();

    if let Some(message) = &task.status.message {
        let text = extract_message_text(Some(message));
        if !text.is_empty() {
            parts.push(text);
        }
    }

    for artifact in &task.artifacts {
        let content = extract_parts_text(&artifact.parts);

        if !content.is_empty() {
            let header = artifact
                .name
                .clone()
                .unwrap_or_else(|| "Artifact:".to_string());

            parts.push(format!("{}\n{}", header, content));
        }
    }

    parts.join("\n\n")
}

pub fn extract_ids_from_response(
    result: &SendMessageResult,
) -> (Option<String>, Option<String>) {

    match result {

        SendMessageResult::Message(message) => {
            (
                message.context_id.clone(),
                message.task_id.clone(),
            )
        }

        SendMessageResult::Task(task) => {

            let mut task_id = Some(task.id.clone());
            let context_id = task.context_id.clone();

            let state = task.status.state.as_str();

            if state == "completed"
                || state == "failed"
                || state == "canceled"
            {
                task_id = None;
            }

            (
                context_id,
                task_id,
            )
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct A2AClient {
    pub agent_url: String,
}

impl A2AClient {

    pub fn new(agent_url: String) -> Self {
        Self {
            agent_url,
        }
    }
}

impl A2AClientManager {

    pub async fn get_client(
        &self,
        _name: &str,
    ) -> Option<A2AClient> {
        None
    }
}

impl A2AClientManager {

    pub async fn load_agent(
        &self,
        name: String,
        agent_url: String,
        agent_card: AgentCard,
    ) -> Result<AgentCard, String> {

        let mut cards = self.agent_cards.lock().await;

        if cards.contains_key(&name) {
            return Err(format!(
                "Agent with name '{}' is already loaded",
                name
            ));
        }

        cards.insert(
            name,
            AgentCard {
                url: Some(agent_url),
                ..agent_card.clone()
            },
        );

        Ok(agent_card)
    }
}

impl A2AClientManager {

    pub async fn register_client(
        &self,
        name: String,
        url: String,
    ) {

        let client = A2AClient::new(url);

        let mut cards = self.agent_cards.lock().await;

        if let Some(card) = cards.get_mut(&name) {
            card.url = Some(client.agent_url);
        }
    }

}

impl A2AClientManager {

    pub async fn send_message(
        &self,
        agent_name: &str,
        message: Message,
        blocking: bool,
    ) -> Result<SendMessageResult, String> {

        let cards = self.agent_cards.lock().await;

        let card = cards
            .get(agent_name)
            .ok_or_else(|| {
                format!("Agent '{}' not found.", agent_name)
            })?;

        if card.url.is_none() {
            return Err(
                "Agent has no endpoint configured".to_string()
            );
        }

        let _params = MessageSendParams {
            message,
            blocking,
        };

        Err(
            "A2A transport not implemented yet".to_string()
        )
    }


    pub async fn get_agent_card(
        &self,
        name: &str,
    ) -> Option<AgentCard> {

        let cards = self.agent_cards.lock().await;

        cards.get(name).cloned()
    }


    pub async fn get_client(
        &self,
        name: &str,
    ) -> Option<A2AClient> {

        let cards = self.agent_cards.lock().await;

        cards
            .get(name)
            .and_then(|card| card.url.clone())
            .map(A2AClient::new)
    }

}
