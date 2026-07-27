use crate::config::default_model_configs::ModelConfig;

#[derive(Debug, Clone)]
pub struct Model {
    pub alias: String,
    pub config: ModelConfig,
}

impl Model {
    pub fn from_alias(alias: &str) -> Option<Self> {
        crate::config::default_model_configs::DEFAULT_MODEL_CONFIGS.aliases
            .get(alias)
            .map(|a| Self { alias: alias.to_string(), config: a.model_config.clone() })
    }
}
