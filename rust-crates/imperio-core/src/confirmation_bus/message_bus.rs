use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use crate::confirmation_bus::types::ConfirmationMessage;

type Handler = Box<dyn Fn(ConfirmationMessage) + Send + Sync>;

#[derive(Clone)]
pub struct MessageBus {
    handlers: Arc<Mutex<HashMap<String, Vec<Handler>>>>,
}

impl MessageBus {
    pub fn new() -> Self {
        Self { handlers: Arc::new(Mutex::new(HashMap::new())) }
    }
    pub fn subscribe<F>(&self, event: String, handler: F) where F: Fn(ConfirmationMessage) + Send + Sync + 'static {
        let mut handlers = self.handlers.lock().unwrap();
        handlers.entry(event).or_default().push(Box::new(handler));
    }
    pub fn publish(&self, event: String, message: ConfirmationMessage) {
        let handlers = self.handlers.lock().unwrap();
        if let Some(handlers) = handlers.get(&event) { for handler in handlers { handler(message.clone()); } }
    }
}
