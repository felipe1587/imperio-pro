use super::types::AdminConfig;

pub struct AdminManager {
    config: AdminConfig,
}

impl AdminManager {
    pub fn new(config: AdminConfig) -> Self {
        Self { config }
    }

    pub fn is_active(&self) -> bool {
        self.config.enabled
    }

    pub fn get_max_sessions(&self) -> u32 {
        self.config.max_sessions
    }
}
