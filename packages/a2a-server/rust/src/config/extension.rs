use std::{
    fs,
    path::{Path, PathBuf},
};

#[derive(Debug, Clone, Default)]
pub struct ExtensionConfig {
    pub name: String,
    pub version: String,
    pub mcp_servers: Vec<String>,
    pub context_files: Vec<String>,
    pub exclude_tools: Vec<String>,
}

#[derive(Debug, Clone, Default)]
pub struct ExtensionInstallMetadata {
    pub installed_at: Option<String>,
    pub source: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub struct ImperioExtension {
    pub name: String,
    pub version: String,
    pub path: PathBuf,
    pub context_files: Vec<PathBuf>,
    pub install_metadata: Option<ExtensionInstallMetadata>,
    pub is_active: bool,
}

pub fn load_extensions(workspace_dir: &str) -> Vec<ImperioExtension> {
    let mut extensions = Vec::new();

    let dirs = [
        PathBuf::from(workspace_dir),
        std::env::var("HOME").map(PathBuf::from).unwrap_or_else(|_| PathBuf::from(".")),
    ];

    for dir in dirs {
        let ext_dir = dir.join(".imperio").join("extensions");

        if !ext_dir.exists() {
            continue;
        }

        if let Ok(entries) = fs::read_dir(ext_dir) {
            for entry in entries.flatten() {
                let path = entry.path();

                if path.is_dir() {
                    if let Some(ext) = load_extension(&path) {
                        extensions.push(ext);
                    }
                }
            }
        }
    }

    extensions
}

fn load_extension(path: &Path) -> Option<ImperioExtension> {
    Some(ImperioExtension {
        name: path.file_name()?.to_string_lossy().into(),
        version: "0.1.0".into(),
        path: path.to_path_buf(),
        context_files: vec![],
        install_metadata: None,
        is_active: true,
    })
}
