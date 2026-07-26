use super::model_policy::{
    FailureKind, FallbackAction, ModelHealthStatus, ModelPolicy, ModelPolicyChain,
    ModelPolicyActionMap, ModelPolicyStateMap, ModelId,
};
use std::collections::HashMap;

pub struct ModelPolicyOptions {
    pub preview_enabled: bool,
    pub user_tier: Option<String>,
}

fn default_actions() -> ModelPolicyActionMap {
    let mut m = HashMap::new();
    m.insert(FailureKind::Terminal, FallbackAction::Prompt);
    m.insert(FailureKind::Transient, FallbackAction::Prompt);
    m.insert(FailureKind::NotFound, FallbackAction::Prompt);
    m.insert(FailureKind::Unknown, FallbackAction::Prompt);
    m
}

fn silent_actions() -> ModelPolicyActionMap {
    let mut m = HashMap::new();
    m.insert(FailureKind::Terminal, FallbackAction::Silent);
    m.insert(FailureKind::Transient, FallbackAction::Silent);
    m.insert(FailureKind::NotFound, FallbackAction::Silent);
    m.insert(FailureKind::Unknown, FallbackAction::Silent);
    m
}

fn default_state() -> ModelPolicyStateMap {
    let mut m = HashMap::new();
    m.insert(FailureKind::Terminal, ModelHealthStatus::Terminal);
    m.insert(FailureKind::Transient, ModelHealthStatus::Terminal);
    m.insert(FailureKind::NotFound, ModelHealthStatus::Terminal);
    m.insert(FailureKind::Unknown, ModelHealthStatus::Terminal);
    m
}

pub fn get_model_policy_chain(options: ModelPolicyOptions, default_model: &str, flash_model: &str, preview_model: &str, preview_flash: &str) -> ModelPolicyChain {
    if options.preview_enabled {
        vec![
            define_policy(preview_model.to_string(), None, None, None),
            define_policy(preview_flash.to_string(), None, None, Some(true)),
        ]
    } else {
        vec![
            define_policy(default_model.to_string(), None, None, None),
            define_policy(flash_model.to_string(), None, None, Some(true)),
        ]
    }
}

pub fn create_single_model_chain(model: &str) -> ModelPolicyChain {
    vec![define_policy(model.to_string(), None, None, Some(true))]
}

pub fn get_flash_lite_policy_chain(lite_model: &str, flash_model: &str, default_model: &str) -> ModelPolicyChain {
    let sa = silent_actions();
    vec![
        define_policy(lite_model.to_string(), Some(sa.clone()), None, None),
        define_policy(flash_model.to_string(), Some(sa.clone()), None, None),
        define_policy(default_model.to_string(), Some(sa), None, Some(true)),
    ]
}

pub fn create_default_policy(model: String, is_last_resort: Option<bool>) -> ModelPolicy {
    define_policy(model, None, None, is_last_resort)
}

pub fn validate_model_policy_chain(chain: &ModelPolicyChain) -> Result<(), String> {
    if chain.is_empty() {
        return Err("Model policy chain must include at least one model.".to_string());
    }
    let last_resort_count = chain.iter().filter(|p| p.is_last_resort == Some(true)).count();
    if last_resort_count == 0 {
        return Err("Model policy chain must include an `isLastResort` model.".to_string());
    }
    if last_resort_count > 1 {
        return Err("Model policy chain must only have one `isLastResort`.".to_string());
    }
    Ok(())
}

fn define_policy(
    model: ModelId,
    actions: Option<ModelPolicyActionMap>,
    state_transitions: Option<ModelPolicyStateMap>,
    is_last_resort: Option<bool>,
) -> ModelPolicy {
    let mut act = default_actions();
    if let Some(a) = actions {
        act.extend(a);
    }

    let mut st = default_state();
    if let Some(s) = state_transitions {
        st.extend(s);
    }

    ModelPolicy {
        model,
        actions: act,
        state_transitions: st,
        is_last_resort,
    }
             }
                       
