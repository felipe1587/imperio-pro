use std::fs;
use std::path::PathBuf;
use std::io;

pub struct ApiKeyCredentialStorage {
    storage_path: PathBuf,
}

impl ApiKeyCredentialStorage {
    pub fn new(storage_path: PathBuf) -> Self {
        Self { storage_path }
    }

    pub fn save_key(&self, key: &str) -> io::Result<()> {
        if let Some(parent) = self.storage_path.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::write(&self.storage_path, key)
    }

    pub fn load_key(&self) -> io::Result<Option<String>> {
        if self.storage_path.exists() {
            let content = fs::read_to_string(&self.storage_path)?;
            Ok(Some(content.trim().to_string()))
        } else {
            Ok(None)
        }
    }
}
