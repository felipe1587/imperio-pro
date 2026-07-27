use std::fs;
use std::path::PathBuf;
use serde::{de::DeserializeOwned, Serialize};
use crate::config::constants::{CONFIG_DIR, CONFIG_FILE};

pub fn get_config_path() -> PathBuf {
    let home = std::env::var("HOME").unwrap_or_else(|_| ".".to_string());
    PathBuf::from(home).join(CONFIG_DIR).join(CONFIG_FILE)
}

pub fn load_config<T: DeserializeOwned>() -> Option<T> {
    let path = get_config_path();
    fs::read_to_string(&path).ok()
        .and_then(|data| serde_json::from_str(&data).ok())
}

pub fn save_config<T: Serialize>(data: &T) -> std::io::Result<()> {
    let path = get_config_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let content = serde_json::to_string_pretty(data).unwrap();
    fs::write(path, content)
}
