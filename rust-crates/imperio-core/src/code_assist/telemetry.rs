#[derive(Debug, Default, Clone)]
pub struct TelemetryTracker {
    event_count: u64,
}

impl TelemetryTracker {
    pub fn new() -> Self {
        Self { event_count: 0 }
    }

    pub fn track_event(&mut self, _event_name: &str) {
        self.event_count += 1;
    }

    pub fn get_count(&self) -> u64 {
        self.event_count
    }
}
