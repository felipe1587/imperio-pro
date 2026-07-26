use super::types::{CodeAssistRequest, CodeAssistResponse};

pub fn convert_request_to_payload(req: &CodeAssistRequest) -> String {
    format!("{{\"prompt\": \"{}\", \"model\": \"{:?}\"}}", req.prompt, req.model)
}

pub fn parse_response_payload(raw: &str) -> Result<CodeAssistResponse, String> {
    if raw.is_empty() {
        return Err("Empty response payload".to_string());
    }
    Ok(CodeAssistResponse {
        content: raw.to_string(),
        tokens_used: raw.len() as u32,
    })
}
