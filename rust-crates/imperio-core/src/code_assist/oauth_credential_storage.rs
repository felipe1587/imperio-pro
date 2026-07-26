use std::collections::HashMap;

#[derive(Debug, Default, Clone)]
pub struct OauthCredentialStorage {
    credentials: HashMap<String, String>,
}

impl OauthCredentialStorage {
    pub fn new() -> Self {
        Self {
            credentials: HashMap::new(),
        }
    }

    pub fn store(&mut self, key: impl Into<String>, token: impl Into<String>) {
        self.credentials.insert(key.into(), token.into());
    }

    pub fn retrieve(&self, key: &str) -> Option<&String> {
        self.credentials.get(key)
    }

    pub fn clear(&mut self) {
        self.credentials.clear();
    }
}
