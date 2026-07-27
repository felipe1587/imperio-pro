use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct McpConfig {
    pub server_name: String,
    pub version: String,
    pub port: u16,
    pub host: String,
    pub max_connections: usize,
}

impl Default for McpConfig {
    fn default() -> Self {
        Self {
            server_name: "imperio-pro".to_string(),
            version: env!("CARGO_PKG_VERSION").to_string(),
            port: 3000,
            host: "127.0.0.1".to_string(),
            max_connections: 100,
        }
    }
}

impl McpConfig {
    pub fn from_env() -> Self {
        let mut config = Self::default();
        
        if let Ok(port) = std::env::var("IMPERIO_MCP_PORT") {
            config.port = port.parse().unwrap_or(3000);
        }
        if let Ok(host) = std::env::var("IMPERIO_MCP_HOST") {
            config.host = host;
        }
        
        config
    }

    pub fn address(&self) -> String {
        format!("{}:{}", self.host, self.port)
    }
  }
