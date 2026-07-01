use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum LogLevel {
    Error,
    Warn,
    Info,
    Debug,
}

impl LogLevel {
    fn as_str(&self) -> &'static str {
        match self {
            Self::Error => "ERROR",
            Self::Warn => "WARN",
            Self::Info => "INFO",
            Self::Debug => "DEBUG",
        }
    }

    fn priority(&self) -> u8 {
        match self {
            Self::Error => 1,
            Self::Warn => 2,
            Self::Info => 3,
            Self::Debug => 4,
        }
    }
}

pub struct Logger {
    level: LogLevel,
}

impl Logger {
    pub fn new() -> Self {
        let level = match std::env::var("IMPERIO_LOG_LEVEL")
            .unwrap_or_else(|_| "info".to_string())
            .to_lowercase()
            .as_str()
        {
            "error" => LogLevel::Error,
            "warn" => LogLevel::Warn,
            "debug" => LogLevel::Debug,
            _ => LogLevel::Info,
        };

        Self { level }
    }

    fn timestamp() -> String {
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs()
            .to_string()
    }

    pub fn log(
        &self,
        level: LogLevel,
        message: impl AsRef<str>,
        metadata: Option<&HashMap<String, String>>,
    ) {
        if level.priority() > self.level.priority() {
            return;
        }

        println!(
            "[IMPERIO] [{}] {} :: {}",
            level.as_str(),
            Self::timestamp(),
            message.as_ref()
        );

        if let Some(meta) = metadata {
            if !meta.is_empty() {
                println!("{:#?}", meta);
            }
        }
    }

    pub fn error(&self, message: impl AsRef<str>) {
        self.log(LogLevel::Error, message, None);
    }

    pub fn warn(&self, message: impl AsRef<str>) {
        self.log(LogLevel::Warn, message, None);
    }

    pub fn info(&self, message: impl AsRef<str>) {
        self.log(LogLevel::Info, message, None);
    }

    pub fn debug(&self, message: impl AsRef<str>) {
        self.log(LogLevel::Debug, message, None);
    }
}

pub fn logger() -> Logger {
    Logger::new()
}
