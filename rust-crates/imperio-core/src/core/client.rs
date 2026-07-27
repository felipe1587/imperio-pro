pub struct ImperioClientConfig {
    pub endpoint: String,
    pub api_key: Option<String>,
}

pub struct ImperioClient {
    pub config: ImperioClientConfig,
}

impl ImperioClient {
    pub fn new(config: ImperioClientConfig) -> Self {
        Self { config }
    }

    pub async fn send_request(&self, payload: &str) -> Result<String, Box<dyn std::error::Error + Send + Sync>> {
        Ok(format!("Response for: {}", payload))
    }
}
