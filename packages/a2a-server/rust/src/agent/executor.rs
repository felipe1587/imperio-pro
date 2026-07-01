use crate::types::ImperioAgentEvent;

#[derive(Debug, Clone)]
pub struct Executor {
    pub running: bool,
}

impl Executor {
    pub fn new() -> Self {
        Self {
            running: false,
        }
    }

    pub fn run(&mut self, event: ImperioAgentEvent) {
        self.running = true;

        match event {
            ImperioAgentEvent::ToolCallConfirmationEvent => {
                println!("[Imperio] tool call confirmation");
            }

            ImperioAgentEvent::ToolCallUpdateEvent => {
                println!("[Imperio] tool call update");
            }

            ImperioAgentEvent::TextContentEvent => {
                println!("[Imperio] text content");
            }

            ImperioAgentEvent::StateChangeEvent => {
                println!("[Imperio] state change");
            }

            ImperioAgentEvent::StateAgentSettingsEvent => {
                println!("[Imperio] agent settings");
            }

            ImperioAgentEvent::ThoughtEvent => {
                println!("[Imperio] thought");
            }

            ImperioAgentEvent::CitationEvent => {
                println!("[Imperio] citation");
            }
        }
    }
}
