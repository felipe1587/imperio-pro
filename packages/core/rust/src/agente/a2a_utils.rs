<<<<<<< HEAD
//! A2A Utility Functions
//!
//! Funções auxiliares para extração de texto e identificação
//! de contexto em mensagens e tarefas A2A.

use std::fmt::Write;

use crate::agente::types::{
    DataPart,
    FilePart,
    Message,
    Part,
    Task,
    TextPart,
};

/// Extrai uma representação textual de uma mensagem.
pub fn extract_message_text(message: Option<&Message>) -> String {
    match message {
        Some(message) => extract_parts_text(Some(&message.parts)),
        None => String::new(),
    }
}

/// Extrai texto de uma única parte.
pub fn extract_part_text(part: &Part) -> String {
    match part {
        Part::Text(TextPart { text }) => text.clone(),

        Part::Data(DataPart { data }) => {
            format!("Data: {}", data)
        }

        Part::File(FilePart { file }) => {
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

/// Extrai um resumo textual de uma tarefa.
pub fn extract_task_text(task: &Task) -> String {
    let mut output = String::new();

    if let Some(status) = &task.status {
        let text = extract_message_text(status.message.as_ref());

        if !text.is_empty() {
            output.push_str(&text);
        }
    }

    if let Some(artifacts) = &task.artifacts {
        for artifact in artifacts {

            let content = extract_parts_text(Some(&artifact.parts));

            if content.is_empty() {
                continue;
            }

            if !output.is_empty() {
                output.push_str("\n\n");
            }

            if let Some(name) = &artifact.name {
                let _ = writeln!(output, "Artifact ({}):", name);
            } else {
                let _ = writeln!(output, "Artifact:");
            }

            output.push_str(&content);
        }
    }

    output
}

/// Extrai texto de uma coleção de partes.
pub fn extract_parts_text(parts: Option<&Vec<Part>>) -> String {
    match parts {
        Some(parts) => parts
            .iter()
            .map(extract_part_text)
            .filter(|s| !s.is_empty())
            .collect::<Vec<_>>()
            .join("\n"),

        None => String::new(),
    }
}

/// Resultado da extração de IDs.
#[derive(Debug, Clone, Default)]
pub struct ResponseIds {
    pub context_id: Option<String>,
    pub task_id: Option<String>,
}

/// Extrai context_id e task_id de uma resposta.
pub fn extract_ids_from_response(response: &A2AResponse) -> ResponseIds {
    match response {
        A2AResponse::Message(message) => ResponseIds {
            context_id: message.context_id.clone(),
            task_id: message.task_id.clone(),
        },

        A2AResponse::Task(task) => {

            let mut task_id = Some(task.id.clone());

            if let Some(status) = &task.status {
                match status.state.as_str() {

                    "completed"
                    | "failed"
                    | "canceled"
                        if status.state != "input-required" =>
                    {
                        task_id = None;
                    }

                    _ => {}
                }
            }

            ResponseIds {
                context_id: task.context_id.clone(),
                task_id,
            }
        }
    }
}

/// Resposta A2A.
#[derive(Debug, Clone)]
pub enum A2AResponse {
    Message(Message),
    Task(Task),
              }
