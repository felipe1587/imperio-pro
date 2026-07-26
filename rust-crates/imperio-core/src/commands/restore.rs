use crate::commands::types::CommandActionReturn;
use crate::services::GitService;

pub async fn perform_restore(
    commit_hash: Option<String>,
    git_service: Option<&GitService>,
) -> Vec<CommandActionReturn> {
    let mut results = Vec::new();
    
    if let Some(hash) = commit_hash {
        if let Some(git) = git_service {
            match git.restore_project_from_snapshot(&hash).await {
                Ok(_) => results.push(CommandActionReturn::Message {
                    message_type: "info".to_string(),
                    content: "Restored project to the state before the tool call.".to_string(),
                }),
                Err(_) => results.push(CommandActionReturn::Message {
                    message_type: "error".to_string(),
                    content: format!("The commit hash '{}' could not be found", hash),
                }),
            }
        } else {
            results.push(CommandActionReturn::Message {
                message_type: "error".to_string(),
                content: "Git service is not available".to_string(),
            });
        }
    }
    results
}
