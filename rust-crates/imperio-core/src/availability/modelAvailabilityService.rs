/use std::collections::HashMap;

pub type ModelId = String;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TerminalUnavailabilityReason {
    Quota,
    Capacity,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TurnUnavailabilityReason {
    RetryOncePerTurn,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum UnavailabilityReason {
    Terminal(TerminalUnavailabilityReason),
    Turn(TurnUnavailabilityReason),
    Unknown,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ModelHealthStatus {
    Terminal,
    StickyRetry,
}

#[derive(Debug, Clone)]
enum HealthState {
    Terminal { reason: TerminalUnavailabilityReason },
    StickyRetry { reason: TurnUnavailabilityReason, consumed: bool },
}

#[derive(Debug, Clone)]
pub struct ModelAvailabilitySnapshot {
    pub available: bool,
    pub reason: Option<UnavailabilityReason>,
}

#[derive(Debug, Clone)]
pub struct SkippedModel {
    pub model: ModelId,
    pub reason: UnavailabilityReason,
}

#[derive(Debug, Clone)]
pub struct ModelSelectionResult {
    pub selected_model: Option<ModelId>,
    pub attempts: Option<u32>,
    pub skipped: Vec<SkippedModel>,
}

#[derive(Debug, Default, Clone)]
pub struct ModelAvailabilityService {
    health: HashMap<ModelId, HealthState>,
}

impl ModelAvailabilityService {
    pub fn new() -> Self {
        Self {
            health: HashMap::new(),
        }
    }

    pub fn mark_terminal(&mut self, model: &ModelId, reason: TerminalUnavailabilityReason) {
        self.set_state(model, HealthState::Terminal { reason });
    }

    pub fn mark_healthy(&mut self, model: &ModelId) {
        self.clear_state(model);
    }

    pub fn mark_retry_once_per_turn(&mut self, model: &ModelId) {
        let current_state = self.health.get(model);
        if let Some(HealthState::Terminal { .. }) = current_state {
            return;
        }

        let mut consumed = false;
        if let Some(HealthState::StickyRetry { consumed: c, .. }) = current_state {
            consumed = *c;
        }

        self.set_state(
            model,
            HealthState::StickyRetry {
                reason: TurnUnavailabilityReason::RetryOncePerTurn,
                consumed,
            },
        );
    }

    pub fn consume_sticky_attempt(&mut self, model: &ModelId) {
        if let Some(HealthState::StickyRetry { reason, .. }) = self.health.get(model) {
            let reason = *reason;
            self.set_state(
                model,
                HealthState::StickyRetry {
                    reason,
                    consumed: true,
                },
            );
        }
    }

    pub fn snapshot(&self, model: &ModelId) -> ModelAvailabilitySnapshot {
        let state = match self.health.get(model) {
            Some(s) => s,
            None => return ModelAvailabilitySnapshot { available: true, reason: None },
        };

        match state {
            HealthState::Terminal { reason } => ModelAvailabilitySnapshot {
                available: false,
                reason: Some(UnavailabilityReason::Terminal(*reason)),
            },
            HealthState::StickyRetry { reason, consumed } => {
                if *consumed {
                    ModelAvailabilitySnapshot {
                        available: false,
                        reason: Some(UnavailabilityReason::Turn(*reason)),
                    }
                } else {
                    ModelAvailabilitySnapshot { available: true, reason: None }
                }
            }
        }
    }

    pub fn select_first_available(&self, models: &[ModelId]) -> ModelSelectionResult {
        let mut skipped = Vec::new();

        for model in models {
            let snap = self.snapshot(model);
            if snap.available {
                let state = self.health.get(model);
                let attempts = match state {
                    Some(HealthState::StickyRetry { .. }) => Some(1),
                    _ => None,
                };
                return ModelSelectionResult {
                    selected_model: Some(model.clone()),
                    attempts,
                    skipped,
                };
            } else {
                let reason = snap.reason.unwrap_or(UnavailabilityReason::Unknown);
                skipped.push(SkippedModel {
                    model: model.clone(),
                    reason,
                });
            }
        }

        ModelSelectionResult {
            selected_model: None,
            attempts: None,
            skipped,
        }
    }

    pub fn reset_turn(&mut self) {
        for (model, state) in self.health.clone().iter() {
            if let HealthState::StickyRetry { reason, .. } = state {
                self.set_state(
                    model,
                    HealthState::StickyRetry {
                        reason: *reason,
                        consumed: false,
                    },
                );
            }
        }
    }

    pub fn reset(&mut self) {
        self.health.clear();
    }

    fn set_state(&mut self, model: &ModelId, next_state: HealthState) {
        self.health.insert(model.clone(), next_state);
    }

    fn clear_state(&mut self, model: &ModelId) {
        self.health.remove(model);
    }
  }
      / modelAvailabilityService module placeholder
