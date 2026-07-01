#[derive(Debug, Clone, Default)]
pub struct HttpServer {
    pub address: String,
    pub port: u16,
}

impl HttpServer {
    pub fn new() -> Self {
        Self {
            address: "127.0.0.1".into(),
            port: 8080,
        }
    }

    pub fn start(&self) {
        println!(
            "[Imperio A2A] HTTP server listening on {}:{}",
            self.address,
            self.port
        );
    }
}

#[derive(Debug, Clone)]
pub struct AppConfig {
    pub organization: String,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            organization: "Imperio".to_string(),
        }
    }
}

pub fn app_config() -> AppConfig {
    AppConfig::default()
}

pub mod request_storage;
pub use request_storage::*;
