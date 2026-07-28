use std::path::{PathBuf};
use std::sync::Arc;
use tokio::fs;
use serde::{Serialize, Deserialize};
use anyhow::{Result, Context};
use chrono::Utc;
use crate::core::{storage::Storage, debug_logger};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogEntry {
    pub session_id: String,
    pub message_id: i64,
    pub r#type: MessageSenderType,
    pub message: String,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum MessageSenderType { User, Assistant, System }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Checkpoint { pub history: Vec<serde_json::Value> }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Content {}

const LOG_FILE_NAME: &str = "imperio-log.json";

pub struct Logger {
    initialized: bool,
    gemini_dir: Option<PathBuf>,
    log_file_path: Option<PathBuf>,
    logs: Vec<LogEntry>,
    session_id: Option<String>,
    message_id: i64,
    storage: Arc<Storage>,
}

impl Logger {
    pub fn new(storage: Arc<Storage>) -> Self {
        Self { initialized: false, gemini_dir: None, log_file_path: None, logs: vec![], session_id: Some("test-session".to_string()), message_id: 0, storage, }
    }
    async fn _backup_corrupted_log_file(&self, reason: &str) -> Result<()> {
        if let Some(log_path) = &self.log_file_path {
            let backup_path = format!("{}.{}.bak", log_path.display(), reason, Utc::now().timestamp_millis());
            let _ = fs::rename(log_path, &backup_path).await;
            debug_logger::debug(&format!("Backed up corrupted log file to {}", backup_path));
        }
        Ok(())
    }
    pub async fn initialize(&mut self) -> Result<()> {
        if self.initialized { return Ok(()); }
        self.storage.initialize().await?;
        self.imperio_dir = Some(self.storage.get_project_temp_dir());
        self.log_file_path = Some(self.imperio_dir.as_ref().unwrap().join(LOG_FILE_NAME));
        fs::create_dir_all(self.imperio_dir.as_ref().unwrap()).await?;
        let file_existed = fs::try_exists(self.log_file_path.as_ref().unwrap()).await.unwrap_or(false);
        self.logs = self._read_log_file().await.unwrap_or_default();
        if !file_existed && self.logs.is_empty() { fs::write(self.log_file_path.as_ref().unwrap(), "[]").await?; }
        let session_logs: Vec<_> = self.logs.iter().filter(|e| Some(&e.session_id) == self.session_id.as_ref()).collect();
        self.message_id = session_logs.iter().map(|e| e.message_id).max().unwrap_or(-1) + 1;
        self.initialized = true; Ok(())
    }
    async fn _read_log_file(&self) -> Result<Vec<LogEntry>> {
        let path = self.log_file_path.as_ref().context("log path not set")?;
        if !fs::try_exists(path).await.unwrap_or(false) { return Ok(vec![]); }
        let content = fs::read_to_string(path).await?;
        Ok(serde_json::from_str(&content)?)
    }
    async fn _update_log_file(&mut self, mut entry: LogEntry) -> Result<Option<LogEntry>> {
        let path = self.log_file_path.as_ref().context("log path not set")?;
        let mut current_logs = self._read_log_file().await?;
        let session_logs: Vec<_> = current_logs.iter().filter(|e| e.session_id == entry.session_id).collect();
        let next_id = session_logs.iter().map(|e| e.message_id).max().unwrap_or(-1) + 1;
        entry.message_id = next_id;
        if current_logs.iter().any(|e| e.session_id == entry.session_id && e.message_id == entry.message_id && e.timestamp == entry.timestamp && e.message == entry.message) {
            self.logs = current_logs; return Ok(None);
        }
        current_logs.push(entry.clone());
        fs::write(path, serde_json::to_string_pretty(&current_logs)?).await?;
        self.logs = current_logs; Ok(Some(entry))
    }
    pub async fn log_message(&mut self, r#type: MessageSenderType, message: String) -> Result<()> {
        if !self.initialized { return Ok(()); }
        let new_entry = LogEntry { session_id: self.session_id.clone().unwrap(), message_id: self.message_id, r#type, message, timestamp: Utc::now().to_rfc3339(), };
        if let Some(written) = self._update_log_file(new_entry).await? { self.message_id = written.message_id + 1; }
        Ok(())
    }
    pub async fn save_checkpoint(&self, checkpoint: Checkpoint, tag: &str) -> Result<()> {
        let path = self._checkpoint_path(tag)?;
        fs::write(path, serde_json::to_string_pretty(&checkpoint)?).await?; Ok(())
    }
    pub async fn load_checkpoint(&self, tag: &str) -> Result<Checkpoint> {
        let path = self._checkpoint_path(tag)?;
        if !fs::try_exists(&path).await.unwrap_or(false) { return Ok(Checkpoint { history: vec![] }); }
        let content = fs::read_to_string(path).await?;
        Ok(serde_json::from_str(&content).unwrap_or(Checkpoint { history: vec![] }))
    }
    fn _checkpoint_path(&self, tag: &str) -> Result<PathBuf> {
        let dir = self.imperio_dir.as_ref().context("imperio dir not set")?;
        Ok(dir.join(format!("checkpoint-{}.json", urlencoding::encode(tag))))
    }
    pub fn close(&mut self) { self.initialized = false; self.log_file_path = None; self.logs.clear(); self.session_id = None; self.message_id = 0; }
}
