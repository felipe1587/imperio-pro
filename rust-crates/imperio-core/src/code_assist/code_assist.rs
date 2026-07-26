use super::types::{CodeAssistRequest, CodeAssistResponse, UserTierId};

pub struct CodeAssistService {
    default_model: String,
}

impl CodeAssistService {
    pub fn new(default_model: impl Into<String>) -> Self {
        Self {
            default_model: default_model.into(),
        }
    }

    pub async fn generate_content(&self, req: CodeAssistRequest) -> Result<CodeAssistResponse, String> {
        let model = req.model.unwrap_or_else(|| self.default_model.clone());
        if req.prompt.is_empty() {
            return Err("Prompt cannot be empty".to_string());
        }

        // Simulação de geração integrada com o core em Rust
        Ok(CodeAssistResponse {
            content: format!("Generated response using model {} for prompt: {}", model, req.prompt),
            tokens_used: req.prompt.len() as u32,
        })
    }
}
