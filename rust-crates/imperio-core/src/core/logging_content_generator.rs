use crate::core::content_generator::ContentGenerator;
use crate::config::Config;
use anyhow::Result;

pub struct LoggingContentGenerator {
    wrapped: Box<dyn ContentGenerator + Send + Sync>,
    config: Config,
}

impl LoggingContentGenerator {
    pub fn new(wrapped: Box<dyn ContentGenerator + Send + Sync>, config: Config) -> Self {
        Self { wrapped, config }
    }

    pub fn get_wrapped(&self) -> &dyn ContentGenerator { self.wrapped.as_ref() }
    pub fn user_tier(&self) -> Option<String> { self.wrapped.user_tier() }
}
