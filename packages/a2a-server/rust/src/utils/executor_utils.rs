use crate::types::{
    ImperioAgentEvent,
    TaskState,
};

#[derive(Debug, Clone)]
pub struct ExecutionEvent {
    pub kind: String,
    pub task_id: String,
    pub context_id: String,
    pub state: TaskState,
    pub message: String,
    pub agent_event: ImperioAgentEvent,
}

#[derive(Debug, Clone, Default)]
pub struct ExecutionEventBus {
    pub events: Vec<ExecutionEvent>,
}

impl ExecutionEventBus {
    pub fn publish(&mut self, event: ExecutionEvent) {
        self.events.push(event);
    }
}

pub fn push_task_state_failed(
    error: impl ToString,
    event_bus: &mut ExecutionEventBus,
    task_id: String,
    context_id: String,
) {
    let error_message = error.to_string();

    let event = ExecutionEvent {
        kind: "status-update".into(),
        task_id,
        context_id,
        state: TaskState::Failed,
        message: error_message,
        agent_event: ImperioAgentEvent::StateChangeEvent,
    };

    event_bus.publish(event);
}
