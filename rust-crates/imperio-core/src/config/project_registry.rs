use std::path::PathBuf;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    pub name: String,
    pub path: PathBuf,
}

pub struct ProjectRegistry;

impl ProjectRegistry {
    pub fn new() -> Self { Self }
    
    pub fn get_current_project(&self) -> Option<Project> {
        std::env::current_dir().ok().map(|path| {
            let name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
            Project { name, path }
        })
    }
}
