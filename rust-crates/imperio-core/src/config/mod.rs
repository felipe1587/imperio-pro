pub mod constants;
pub mod default_model_configs;
pub mod flash_fallback;
pub mod models;
pub mod project_registry;
pub mod storage;
pub mod storage_migration;

use serde::{Deserialize, Serialize};
use std::env;
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Config {
    pub api_key: Option<String>,
    pub model: String,
    pub base_url: Option<String>,
    pub verbose: bool,
    pub theme: String,
}

impl Default for Config {
    fn default() -> Self {
        let api_key = env::var("GEMINI_API_KEY").ok().or_else(|| env::var("IMPERIO_API_KEY").ok());
        let base_url = env::var("OLLAMA_HOST").ok().or(Some("http://localhost:11434".to_string()));
        
        Self {
            api_key,
            model: "imperio-1.0".to_string(),
            base_url,
            verbose: env::var("VERBOSE").is_ok(),
            theme: "dark".to_string(),
        }
    }
}

impl Config {
    pub fn load() -> Self {
        let mut config = Self::default();
        
        // Lê .imperiorc ou .imperio/config.json se existir
        if let Ok(home) = env::var("HOME") {
            let path = PathBuf::from(home).join(".imperio").join("config.json");
            if let Ok(data) = fs::read_to_string(&path) {
                if let Ok(file_config) = serde_json::from_str::<Config>(&data) {
                    config = file_config;
                }
            }
        }
        config
    }

    pub fn get_extensions(&self) -> Vec<String> { 
        vec!["imperio-core".to_string()] 
    }
    pub fn get_user_memory(&self) -> String { 
        "Memoria do Imperio carregada".to_string() 
    }
    pub fn get_imperio_md_file_count(&self) -> usize { 1 }
    pub fn get_imperio_md_file_paths(&self) -> Vec<PathBuf> { 
        vec![PathBuf::from(".imperio/IMPERIO.md")] 
    }
}
