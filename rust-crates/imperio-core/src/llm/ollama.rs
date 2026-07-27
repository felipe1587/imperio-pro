use anyhow::Result;
use crate::llm::GenerateOptions;
pub struct OllamaClient;
impl OllamaClient { pub async fn generate(&self, model: &str, prompt: &str, _options: GenerateOptions) -> Result<String> { Ok(format!("stub: {} {}", model, prompt)) } }
