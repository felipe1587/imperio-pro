use crate::config::storage;
use serde_json::Value;

pub struct StorageMigration;

impl StorageMigration {
    pub fn run() {
        // Tenta carregar como Value genérico só pra ver se existe config
        let _old: Option<Value> = storage::load_config();
    }
}
