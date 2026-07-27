pub mod ollama;
use anyhow::Result;
use serde::{Deserialize, Serialize};
use crate::llm::ollama::OllamaClient;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GenerateOptions {
    pub temperature: Option<f32>,
    pub top_p: Option<f32>,
    pub top_k: Option<i32>,
    pub max_output_tokens: Option<i32>,
}

pub struct LlmClient {
    pub client: OllamaClient,
}

impl LlmClient {
    fn resolve_model(&self, alias: &str) -> String {
        match alias {
            "império" | "chat-base" => "llama3.1:8b".to_string(),
            "império-pro" | "classifier" => "qwen2.5:7b".to_string(),
            "web-search" => "llama3.1:8b".to_string(),
            _ => "llama3.1:8b".to_string(),
        }
    }

    pub async fn generate(&self, alias: &str, prompt: &str, options: GenerateOptions) -> Result<String> {
        let model_name = self.resolve_model(alias);
        self.client.generate(&model_name, prompt, options).await
    }
}
