use crate::types::ImperioAgentEvent;

#[derive(Debug, Clone)]
pub struct AgentTask {
    pub state: Option<ImperioAgentEvent>,
    pub active: bool,
}

impl AgentTask {
    pub fn new() -> Self {
        Self {
            state: None,
            active: false,
        }
    }

    pub fn accept_agent_message(
        &mut self,
        event: ImperioAgentEvent,
    ) {
        match &event {
            ImperioAgentEvent::TextContentEvent => {
                println!("[Imperio] content event");
            }

            ImperioAgentEvent::ToolCallConfirmationEvent => {
                println!("[Imperio] tool confirmation");
            }

            ImperioAgentEvent::ToolCallUpdateEvent => {
                println!("[Imperio] tool response");
            }

            ImperioAgentEvent::StateChangeEvent => {
                println!("[Imperio] state change");
            }

            ImperioAgentEvent::StateAgentSettingsEvent => {
                println!("[Imperio] settings");
            }

            ImperioAgentEvent::ThoughtEvent => {
                println!("[Imperio] thought");
            }

            ImperioAgentEvent::CitationEvent => {
                println!("[Imperio] citation");
            }
        }

        self.state = Some(event);
        self.active = true;
    }
}
