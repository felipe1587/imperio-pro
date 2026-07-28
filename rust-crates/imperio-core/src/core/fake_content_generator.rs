// rust-crates/imperio-core/src/core/fake_content_generator.rs
// SPDX-License-Identifier: Apache-2.0
// Copyright 2025 Imperio

use anyhow::{anyhow, Result};
use serde::{Deserialize, Serialize};
use std::path::Path;
use tokio::fs;
use tokio_stream::{iter, Stream, StreamExt};

use crate::code_assist::types::UserTierId;
use crate::core::content_generator::ContentGenerator;
use crate::llm::types::{
    CountTokensParameters, CountTokensResponse, EmbedContentParameters, EmbedContentResponse,
    GenerateContentParameters, GenerateContentResponse,
};
use crate::utils::safe_json_stringify::safe_json_stringify;

/// Resposta fake para testes
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "method", rename_all = "camelCase")]
pub enum FakeResponse {
    GenerateContent { response: GenerateContentResponse },
    GenerateContentStream { response: Vec<GenerateContentResponse> },
    CountTokens { response: CountTokensResponse },
    EmbedContent { response: EmbedContentResponse },
}

/// ContentGenerator que responde com respostas pré-gravadas.
/// 
/// Usado para testes e para o argumento --fake-responses da CLI
pub struct FakeContentGenerator {
    responses: Vec<FakeResponse>,
    call_counter: usize,
    pub user_tier: Option<UserTierId>,
    pub user_tier_name: Option<String>,
}

impl FakeContentGenerator {
    pub fn new(responses: Vec<FakeResponse>) -> Self {
        Self {
            responses,
            call_counter: 0,
            user_tier: None,
            user_tier_name: None,
        }
    }

    pub async fn from_file<P: AsRef<Path>>(file_path: P) -> Result<Self> {
        let file_content = fs::read_to_string(file_path).await?;
        let responses: Vec<FakeResponse> = file_content
            .lines()
            .filter(|line| !line.trim().is_empty())
            .map(|line| serde_json::from_str(line))
            .collect::<Result<Vec<_>, _>>()?;
        Ok(Self::new(responses))
    }

    fn get_next_response<M>(
        &mut self,
        method: &str,
        request: &impl Serialize,
    ) -> Result<M>
    where
        M: for<'de> Deserialize<'de>,
    {
        let response = self
            .responses
            .get(self.call_counter)
            .ok_or_else(|| {
                anyhow!(
                    "No more mock responses for {}, got request:\n{}",
                    method,
                    safe_json_stringify(request)
                )
            })?;
        self.call_counter += 1;

        match (method, response) {
            ("generateContent", FakeResponse::GenerateContent { response }) => {
                Ok(response.clone())
            }
            ("generateContentStream", FakeResponse::GenerateContentStream { response }) => {
                Ok(response.clone())
            }
            ("countTokens", FakeResponse::CountTokens { response }) => {
                Ok(response.clone())
            }
            ("embedContent", FakeResponse::EmbedContent { response }) => {
                Ok(response.clone())
            }
            _ => Err(anyhow!(
                "Unexpected response type, next response was for {:?} but expected {}",
                response,
                method
            )),
        }
    }
}

impl ContentGenerator for FakeContentGenerator {
    async fn generate_content(
        &mut self,
        request: GenerateContentParameters,
        _user_prompt_id: &str,
    ) -> Result<GenerateContentResponse> {
        self.get_next_response("generateContent", &request)
    }

    async fn generate_content_stream(
        &mut self,
        request: GenerateContentParameters,
        _user_prompt_id: &str,
    ) -> Result<impl Stream<Item = Result<GenerateContentResponse>>> {
        let responses: Vec<GenerateContentResponse> =
            self.get_next_response("generateContentStream", &request)?;
        Ok(iter(responses.into_iter().map(Ok)))
    }

    async fn count_tokens(
        &mut self,
        request: CountTokensParameters,
    ) -> Result<CountTokensResponse> {
        self.get_next_response("countTokens", &request)
    }

    async fn embed_content(
        &mut self,
        request: EmbedContentParameters,
    ) -> Result<EmbedContentResponse> {
        self.get_next_response("embedContent", &request)
    }
}
