use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::env;

use crate::config::Config;
use crate::core::apiKeyCredentialStorage::load_api_key;
use crate::core::loggingContentGenerator::LoggingContentGenerator;
use crate::utils::customHeaderUtils::parse_custom_headers;
use crate::utils::installationManager::InstallationManager;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GenerateContentParameters {
    pub contents: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GenerateContentResponse {
    pub text: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CountTokensParameters {
    pub contents: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CountTokensResponse {
    pub total_tokens: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EmbedContentParameters {
    pub content: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EmbedContentResponse {
    pub embedding: Vec<f32>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum AuthType {
    #[serde(rename = "oauth-personal")]
    LoginWithGoogle,
    #[serde(rename = "imperio-api-key")]
    UseGemini,
    #[serde(rename = "vertex-ai")]
    VertexAi,
    #[serde(rename = "cloud-shell")]
    LegacyCloudShell,
    #[serde(rename = "compute-default-credentials")]
    ComputeAdc,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContentGeneratorConfig {
    pub api_key: Option<String>,
    pub vertexai: Option<bool>,
    pub auth_type: Option<AuthType>,
    pub proxy: Option<String>,
}

#[async_trait]
pub trait ContentGenerator: Send + Sync {
    async fn generate_content(
        &self,
        request: GenerateContentParameters,
        user_prompt_id: &str,
    ) -> Result<GenerateContentResponse, String>;

    async fn generate_content_stream(
        &self,
        request: GenerateContentParameters,
        user_prompt_id: &str,
    ) -> Result<Vec<GenerateContentResponse>, String>;

    async fn count_tokens(
        &self,
        request: CountTokensParameters,
    ) -> Result<CountTokensResponse, String>;

    async fn embed_content(
        &self,
        request: EmbedContentParameters,
    ) -> Result<EmbedContentResponse, String>;

    fn user_tier(&self) -> Option<String> {
        None
    }
    fn user_tier_name(&self) -> Option<String> {
        None
    }
}

pub async fn create_content_generator_config(
    config: &Config,
    auth_type: Option<AuthType>,
) -> Result<ContentGeneratorConfig, String> {
    let gemini_api_key = match env::var("GEMINI_API_KEY") {
        Ok(val) => Some(val),
        Err(_) => load_api_key().await,
    };

    let google_api_key = env::var("GOOGLE_API_KEY").ok();
    let google_cloud_project = env::var("GOOGLE_CLOUD_PROJECT")
        .or_else(|_| env::var("GOOGLE_CLOUD_PROJECT_ID"))
        .ok();
    let google_cloud_location = env::var("GOOGLE_CLOUD_LOCATION").ok();

    let mut content_generator_config = ContentGeneratorConfig {
        api_key: None,
        vertexai: None,
        auth_type,
        proxy: config.get_proxy(),
    };

    if matches!(
        auth_type,
        Some(AuthType::LoginWithGoogle) | Some(AuthType::ComputeAdc)
    ) {
        return Ok(content_generator_config);
    }

    if auth_type == Some(AuthType::UseGemini) {
        if let Some(key) = gemini_api_key {
            content_generator_config.api_key = Some(key);
            content_generator_config.vertexai = Some(false);
            return Ok(content_generator_config);
        }
    }

    if auth_type == Some(AuthType::VertexAi)
        && (google_api_key.is_some()
            || (google_cloud_project.is_some() && google_cloud_location.is_some()))
    {
        content_generator_config.api_key = google_api_key;
        content_generator_config.vertexai = Some(true);
        return Ok(content_generator_config);
    }

    Ok(content_generator_config)
}
