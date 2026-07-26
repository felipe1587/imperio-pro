#[derive(Debug, Clone, PartialEq, Eq)]
pub enum UserTierId {
    Free,
    Pro,
    Enterprise,
}

#[derive(Debug, Clone)]
pub struct CodeAssistRequest {
    pub prompt: String,
    pub model: Option<String>,
    pub tier: Option<UserTierId>,
}

#[derive(Debug, Clone)]
pub struct CodeAssistResponse {
    pub content: String,
    pub tokens_used: u32,
}
