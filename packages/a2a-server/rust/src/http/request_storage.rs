use std::sync::{Arc, Mutex};

#[derive(Debug, Clone)]
pub struct RequestContext {
    pub request_id: String,
}

#[derive(Debug, Clone, Default)]
pub struct RequestStorage {
    inner: Arc<Mutex<Option<RequestContext>>>,
}

impl RequestStorage {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn set(&self, context: RequestContext) {
        let mut storage = self.inner.lock().unwrap();
        *storage = Some(context);
    }

    pub fn get(&self) -> Option<RequestContext> {
        let storage = self.inner.lock().unwrap();
        storage.clone()
    }

    pub fn clear(&self) {
        let mut storage = self.inner.lock().unwrap();
        *storage = None;
    }
}
