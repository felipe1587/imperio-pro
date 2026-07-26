use crate::commands::types::{MessageActionReturn, CommandActionReturn};
use crate::config::Config;
use std::collections::HashMap;

pub fn show_memory(config: &Config) -> MessageActionReturn {
    let memory_content = config.get_user_memory().unwrap_or_default();
    let file_count = config.get_gemini_md_file_count().unwrap_or(0);
    
    let content = if !memory_content.is_empty() {
        format!("Current memory content from {} file(s):\n\n---\n{}\n---", file_count, memory_content)
    } else {
        "Memory is currently empty.".to_string()
    };
    
    MessageActionReturn {
        message_type: "info".to_string(),
        content,
    }
}

pub fn add_memory(args: Option<&str>) -> CommandActionReturn {
    match args {
        Some(s) if !s.trim().is_empty() => {
            let mut map = HashMap::new();
            map.insert("fact".to_string(), serde_json::Value::String(s.trim().to_string()));
            CommandActionReturn::Tool {
                tool_name: "save_memory".to_string(),
                tool_args: map,
            }
        },
        _ => CommandActionReturn::Message {
            message_type: "error".to_string(),
            content: "Usage: /memory add <text to remember>".to_string(),
        }
    }
}

pub async fn refresh_memory(_config: &mut Config) -> MessageActionReturn {
    MessageActionReturn {
        message_type: "info".to_string(),
        content: "Memory refresh not implemented yet".to_string(),
    }
}

pub fn list_memory_files(config: &Config) -> MessageActionReturn {
    let file_paths = config.get_gemini_md_file_paths().unwrap_or_default();
    let file_count = file_paths.len();
    
    let content = if file_count > 0 {
        format!("There are {} IMPERIO.md file(s) in use:\n\n{}", file_count, file_paths.join("\n"))
    } else {
        "No IMPERIO.md files in use.".to_string()
    };
    
    MessageActionReturn {
        message_type: "info".to_string(),
        content,
    }
}
