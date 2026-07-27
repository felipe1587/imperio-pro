use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Config {
    pub port: u16,
    pub host: String,
    pub api_key: String,
    pub database_url: String,
    pub env: String,
    #[serde(default)]
    pub extensions: Vec<String>,
    #[serde(default)]
    pub user_memory: String,
    #[serde(default)]
    pub imperio_md_file_count: usize,
    #[serde(default)]
    pub imperio_md_file_paths: Vec<String>,
}

impl Config {
    pub fn from_file<P: AsRef<Path>>(path: P) -> Result<Self, Box<dyn std::error::Error>> {
        let contents = fs::read_to_string(path)?;
        let config: Config = serde_json::from_str(&contents)?;
        Ok(config)
    }
    pub fn get_extensions(&self) -> Vec<String> { self.extensions.clone() }
    pub fn get_user_memory(&self) -> String { self.user_memory.clone() }
    pub fn get_imperio_md_file_count(&self) -> usize { self.imperio_md_file_count }
    pub fn get_imperio_md_file_paths(&self) -> Vec<String> { self.imperio_md_file_paths.clone() }
}
