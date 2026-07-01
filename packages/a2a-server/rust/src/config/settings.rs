use std::{
    collections::HashMap,
    fs,
    path::PathBuf,
};

#[derive(Debug, Clone, Default)]
pub struct Settings {
    pub mcp_servers: Option<HashMap<String, String>>,
    pub core_tools: Option<Vec<String>>,
    pub exclude_tools: Option<Vec<String>>,
    pub show_memory_usage: Option<bool>,
    pub checkpointing: Option<CheckpointingSettings>,
    pub folder_trust: Option<bool>,
}

#[derive(Debug, Clone, Default)]
pub struct CheckpointingSettings {
    pub enabled: Option<bool>,
}

#[derive(Debug, Clone)]
pub struct SettingsError {
    pub message: String,
    pub path: String,
}

pub fn load_settings(
    workspace_dir: &str,
) -> Result<Settings, Vec<SettingsError>> {

    let mut errors = Vec::new();

    let home = std::env::var("HOME")
        .unwrap_or_else(|_| ".".into());

    let user_path = PathBuf::from(home)
        .join(".imperio")
        .join("settings.json");

    let workspace_path = PathBuf::from(workspace_dir)
        .join(".imperio")
        .join("settings.json");

    let settings = Settings::default();

    for path in [user_path, workspace_path] {
        if path.exists() {
            if let Err(err) = fs::read_to_string(&path) {
                errors.push(SettingsError {
                    message: err.to_string(),
                    path: path.to_string_lossy().into(),
                });
            }
        }
    }

    if errors.is_empty() {
        Ok(settings)
    } else {
        Err(errors)
    }
}
