use super::code_assist::CodeAssistService;
use super::types::CodeAssistRequest;

pub struct CodeAssistServer {
    service: CodeAssistService,
}

impl CodeAssistServer {
    pub fn new(service: CodeAssistService) -> Self {
        Self { service }
    }

    pub async fn handle_request(&self, req: CodeAssistRequest) -> Result<String, String> {
        let res = self.service.generate_content(req).await?;
        Ok(res.content)
    }
}
