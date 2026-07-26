#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FailureKind {
    Terminal,
    Transient,
    NotFound,
    Unknown,
}

// Nota: Em Rust, você pode adaptar conforme as structs de erro reais do seu core em Rust.
pub fn classify_failure_kind(error_message: &str) -> FailureKind {
    if error_message.contains("TerminalQuotaError") || error_message.contains("429_terminal") {
        FailureKind::Terminal
    } else if error_message.contains("RetryableQuotaError") || error_message.contains("429_retry") {
        FailureKind::Transient
    } else if error_message.contains("ModelNotFoundError") || error_message.contains("404") {
        FailureKind::NotFound
    } else {
        FailureKind::Unknown
    }
}
// errorClassification module plac
