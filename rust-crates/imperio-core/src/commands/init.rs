use crate::commands::types::CommandActionReturn;

pub fn perform_init(does_imperio_md_exist: bool) -> CommandActionReturn {
    if does_imperio_md_exist {
        CommandActionReturn::Message {
            message_type: "info".to_string(),
            content: "A IMPERIO.md file already exists in this directory. No changes were made.".to_string(),
        }
    } else {
        CommandActionReturn::SubmitPrompt {
            content: r#"
You are IMPERIO, an AI agent that runs directly in the terminal and orchestrates your project context. Your task is to analyze the current directory and generate a comprehensive IMPERIO.md file to be used as instructional context for future interactions.

**Analysis Process:**
1.  **Initial Exploration:** 
    *   Start by listing the files and directories to get a high-level overview of the structure.
    *   Read the README file (e.g., `README.md`, `README.txt`) if it exists.
2.  **Iterative Deep Dive (up to 10 files):**
    *   Based on your initial findings, select a few files that seem most important.
3.  **Identify Project Type:**
    *   **Code Project:** Look for clues like `package.json`, `Cargo.toml`, etc.
    *   **Non-Code Project:** If you don't find code-related files.

**IMPERIO.md Content Generation:**
Write the complete content to the `IMPERIO.md` file. The output must be well-formatted Markdown.
"#.to_string(),
        }
    }
}
