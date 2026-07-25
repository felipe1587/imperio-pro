use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum A2AAuthProviderType {
    GoogleCredentials,
    ApiKey,
    Http,
    OAuth2,
    OpenIdConnect,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct BaseAuthConfig {
    pub agent_card_requires_auth: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GoogleCredentialsAuthConfig {
    #[serde(flatten)]
    pub base: BaseAuthConfig,
    pub scopes: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ApiKeyAuthConfig {
    #[serde(flatten)]
    pub base: BaseAuthConfig,
    pub key: String,
    pub location: Option<String>,
    pub name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum HttpAuthConfig {
    Bearer {
        #[serde(flatten)]
        pub base: BaseAuthConfig,
        pub token: String,
    },
    Basic {
        #[serde(flatten)]
        pub base: BaseAuthConfig,
        pub username: String,
        pub password: String,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OAuth2AuthConfig {
    #[serde(flatten)]
    pub base: BaseAuthConfig,
    pub client_id: Option<String>,
    pub client_secret: Option<String>,
    pub scopes: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OpenIdConnectAuthConfig {
    #[serde(flatten)]
    pub base: BaseAuthConfig,
    pub issuer_url: String,
    pub client_id: String,
    pub client_secret: Option<String>,
    pub target_audience: Option<String>,
    pub scopes: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum A2AAuthConfig {
    GoogleCredentials(GoogleCredentialsAuthConfig),
    ApiKey(ApiKeyAuthConfig),
    Http(HttpAuthConfig),
    OAuth2(OAuth2AuthConfig),
    OpenIdConnect(OpenIdConnectAuthConfig),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuthConfigDiff {
    pub required_schemes: Vec<String>,
    pub configured_type: Option<A2AAuthProviderType>,
    pub missing_config: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuthValidationResult {
    pub valid: bool,
    pub diff: Option<AuthConfigDiff>,
}
