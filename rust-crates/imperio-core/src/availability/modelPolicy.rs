pub type ModelId = String;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FallbackAction {
    Silent,
    Prompt,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum FailureKind {
    Terminal,
    Transient,
    NotFound,
    Unknown,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ModelHealthStatus {
    Terminal,
    StickyRetry,
}

pub type ModelPolicyActionMap = std::collections::HashMap<FailureKind, FallbackAction>;
pub type ModelPolicyStateMap = std::collections::HashMap<FailureKind, ModelHealthStatus>;

#[derive(Debug, Clone)]
pub struct ModelPolicy {
    pub model: ModelId,
    pub actions: ModelPolicyActionMap,
    pub state_transitions: ModelPolicyStateMap,
    pub is_last_resort: Option<bool>,
}

pub type ModelPolicyChain = Vec<ModelPolicy>;

pub struct RetryAvailabilityContext {
    // Referência ou tipo correspondente ao service no Rust
    pub service_name: String,
    pub policy: ModelPolicy,
}
