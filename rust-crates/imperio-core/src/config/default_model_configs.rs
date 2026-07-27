use std::collections::HashMap;
use once_cell::sync::Lazy;

#[derive(Debug, Clone)]
pub struct ModelConfig {
    pub model_name: String,
    pub generate_content_config: Option<GenerateContentConfig>,
}

#[derive(Debug, Clone)]
pub struct GenerateContentConfig {
    pub temperature: Option<f32>,
    pub top_p: Option<f32>,
    pub top_k: Option<i32>,
    pub max_output_tokens: Option<i32>,
}

#[derive(Debug, Clone)]
pub struct AliasConfig {
    pub model_config: ModelConfig,
}

#[derive(Debug)]
pub struct DefaultModelConfigs {
    pub aliases: HashMap<String, AliasConfig>,
}

pub static DEFAULT_MODEL_CONFIGS: Lazy<DefaultModelConfigs> = Lazy::new(|| {
    let mut aliases = HashMap::new();
    aliases.insert("império".to_string(), AliasConfig { model_config: ModelConfig { model_name: "llama3.1:8b".to_string(), generate_content_config: Some(GenerateContentConfig { temperature: Some(0.7), top_p: Some(0.95), top_k: Some(40), max_output_tokens: Some(2048), }), }, });
    aliases.insert("império-pro".to_string(), AliasConfig { model_config: ModelConfig { model_name: "qwen2.5:7b".to_string(), generate_content_config: Some(GenerateContentConfig { temperature: Some(0.1), top_p: Some(0.9), top_k: Some(10), max_output_tokens: Some(512), }), }, });
    DefaultModelConfigs { aliases }
});
