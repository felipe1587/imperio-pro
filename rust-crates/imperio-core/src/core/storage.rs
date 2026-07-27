use std::path::PathBuf;
use anyhow::Result;
pub struct Storage { path: PathBuf }
impl Storage { 
    pub fn new(p: &str) -> Self { Self { path: PathBuf::from(p) } }
    pub async fn initialize(&self) -> Result<()> { Ok(()) }
    pub fn get_project_temp_dir(&self) -> PathBuf { self.path.clone() }
}
