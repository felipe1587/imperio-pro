use super::modelPolicy::{FailureKind, FallbackAction, ModelPolicy, ModelPolicyChain};
use super::modelAvailabilityService::ModelSelectionResult;

pub fn resolve_policy_action(failure_kind: FailureKind, policy: &ModelPolicy) -> FallbackAction {
    policy.actions.get(&failure_kind).copied().unwrap_or(FallbackAction::Prompt)
}
