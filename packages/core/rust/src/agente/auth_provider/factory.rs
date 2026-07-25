use anyhow::{bail, Result};

use super::provider::A2AAuthProvider;
use super::types::A2AAuthConfig;

#[derive(Debug, Clone, Default)]
pub struct CreateAuthProviderOptions {
    pub agent_name: Option<String>,
    pub auth_config: Option<A2AAuthConfig>,
}

pub struct A2AAuthProviderFactory;

impl A2AAuthProviderFactory {
    pub async fn create(
        options: CreateAuthProviderOptions,
    ) -> Result<Option<Box<dyn A2AAuthProvider>>> {
        let Some(auth_config) = options.auth_config else {
            return Ok(None);
        };

        match auth_config {
            A2AAuthConfig::GoogleCredentials(_) => {
                bail!("google-credentials auth provider not yet implemented")
            }
            A2AAuthConfig::ApiKey(_) => {
                bail!("apiKey auth provider not yet implemented")
            }
            A2AAuthConfig::Http(_) => {
                bail!("http auth provider not yet implemented")
            }
            A2AAuthConfig::OAuth2(_) => {
                bail!("oauth2 auth provider not yet implemented")
            }
            A2AAuthConfig::OpenIdConnect(_) => {
                bail!("openIdConnect auth provider not yet implemented")
            }
        }
    }

    pub async fn create_from_config(
        auth_config: A2AAuthConfig,
    ) -> Result<Box<dyn A2AAuthProvider>> {
        match Self::create(CreateAuthProviderOptions {
            agent_name: None,
            auth_config: Some(auth_config),
        })
        .await?
        {
            Some(provider) => Ok(provider),
            None => bail!("auth provider configuration missing"),
        }
    }
}
