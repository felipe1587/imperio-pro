use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Config { pub model: String }

impl Config {
    pub fn get_extensions(&self) -> Vec<String> { vec![] }
    pub fn get_user_memory(&self) -> String { String::new() }
    pub fn get_imperio_md_file_count(&self) -> usize { 0 }
    pub fn get_imperio_md_file_paths(&self) -> Vec<PathBuf> { vec![] }
}
