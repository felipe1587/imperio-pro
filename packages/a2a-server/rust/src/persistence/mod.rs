use crate::types::TaskState;
use crate::utils::logger::{logger, Logger};

use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone)]
pub struct PersistedTask {
    pub id: String,
    pub context_id: String,
    pub state: TaskState,
    pub metadata: String,
}

pub struct TaskStore {
    root: PathBuf,
    log: Logger,
}

impl TaskStore {
    pub fn new(root: impl Into<PathBuf>) -> Self {
        Self {
            root: root.into(),
            log: logger(),
        }
    }

    fn validate_task_id(task_id: &str) -> bool {
        !task_id.is_empty()
            && task_id
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
    }

    fn task_path(&self, task_id: &str) -> PathBuf {
        self.root.join(format!("{}.task", task_id))
    }

    pub fn save(&self, task: &PersistedTask) -> Result<(), String> {
        if !Self::validate_task_id(&task.id) {
            return Err(format!("Invalid task id: {}", task.id));
        }

        fs::create_dir_all(&self.root)
            .map_err(|e| e.to_string())?;

        let data = format!(
            "{}\n{}\n{}\n{}",
            task.id,
            task.context_id,
            task.metadata,
            format!("{:?}", task.state)
        );

        fs::write(self.task_path(&task.id), data)
            .map_err(|e| e.to_string())?;

        self.log.info(format!(
            "[TaskStore] saved task {}",
            task.id
        ));

        Ok(())
    }

    pub fn load(
        &self,
        task_id: &str,
    ) -> Result<Option<PersistedTask>, String> {

        if !Self::validate_task_id(task_id) {
            return Err(format!("Invalid task id: {}", task_id));
        }

        let path = self.task_path(task_id);

        if !path.exists() {
            return Ok(None);
        }

        let content =
            fs::read_to_string(path)
                .map_err(|e| e.to_string())?;

        let mut lines = content.lines();

        Ok(Some(PersistedTask {
            id: lines.next().unwrap_or_default().into(),
            context_id: lines.next().unwrap_or_default().into(),
            metadata: lines.next().unwrap_or_default().into(),
            state: TaskState::Submitted,
        }))
    }
}

pub struct NoOpTaskStore {
    real_store: TaskStore,
}

impl NoOpTaskStore {
    pub fn new(real_store: TaskStore) -> Self {
        Self { real_store }
    }

    pub fn save(&self, _task: &PersistedTask) {
        self.real_store
            .log
            .info("[NoOpTaskStore] save ignored");
    }

    pub fn load(
        &self,
        task_id: &str,
    ) -> Result<Option<PersistedTask>, String> {
        self.real_store.load(task_id)
    }
}
