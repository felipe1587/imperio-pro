use crate::config::Config;
use std::fs;

pub fn show_memory(config: &Config) -> String {
    let memory_path = config.get_user_memory();
    let file_count = config.get_imperio_md_file_count();
    // let imperio_md_paths = config.get_imperio_md_file_paths();
    
    let memory_content = fs::read_to_string(&memory_path).unwrap_or_default();
    
    if memory_content.as_str().is_empty() {
        format!("No user memory found at {:?}", memory_path)
    } else {
        format!("User memory ({} files):\n---\n{:?}\n---", file_count, memory_content)
    }
}

pub fn list_imperio_md_files(config: &Config) -> String {
    let paths = config.get_imperio_md_file_paths();
    if paths.is_empty() {
        "No .gemini.md files found".to_string()
    } else {
        paths.iter().map(|p| p.display().to_string()).collect::<Vec<_>>().join("\n")
    }
}
