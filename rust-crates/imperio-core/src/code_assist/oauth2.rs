#[derive(Debug, Clone)]
pub struct OAuth2Client {
    client_id: String,
    client_secret: String,
}

impl OAuth2Client {
    pub fn new(client_id: impl Into<String>, client_secret: impl Into<String>) -> Self {
        Self {
            client_id: client_id.into(),
            client_secret: client_secret.into(),
        }
    }

    pub fn get_authorization_url(&self) -> String {
        format!("https://accounts.imperio.com/o/oauth2/v2/auth?client_id={}", self.client_id)
    }
}
