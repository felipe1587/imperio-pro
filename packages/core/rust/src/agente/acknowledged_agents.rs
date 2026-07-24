//! Imperio PRO
//!
//! Acknowledged Agents Service
//!
//! Responsável por persistir quais agentes já foram
//! reconhecidos pelo usuário em cada workspace.

use std::{
    collections::HashMap,
    path::{Path, PathBuf},
};

use serde::{Deserialize, Serialize};
use tokio::fs;
use tokio::sync::RwLock;

use crate::{
    config::storage::Storage,
    utils::logger,
};

/// Project Path -> Agent Name -> Agent Hash
pub type AcknowledgedAgentsMap =
    HashMap<String, HashMap<String, String>>;

#[derive(Debug, Default)]
pub struct AcknowledgedAgentsService {
    acknowledged_agents: RwLock<AcknowledgedAgentsMap>,
    loaded: RwLock<bool>,
}

impl AcknowledgedAgentsService {
    pub fn new() -> Self {
        Self {
            acknowledged_agents: RwLock::new(HashMap::new()),
            loaded: RwLock::new(false),
        }
    }

    async fn file_path() -> PathBuf {
        Storage::acknowledged_agents_path()
    }

    /// Carrega o arquivo JSON apenas uma vez.
    pub async fn load(&self) -> anyhow::Result<()> {
        {
            let loaded = self.loaded.read().await;
            if *loaded {
                return Ok(());
            }
        }

        let path = Self::file_path().await;

        match fs::read_to_string(&path).await {

            Ok(content) => {

                match serde_json::from_str::<AcknowledgedAgentsMap>(&content) {

                    Ok(data) => {
                        let mut agents =
                            self.acknowledged_agents.write().await;

                        *agents = data;
                    }

                    Err(err) => {
                        logger::warn!(
                            "Failed to parse acknowledged agents: {}",
                            err
                        );
                    }
                }
            }

            Err(err) => {

                if err.kind() != std::io::ErrorKind::NotFound {

                    logger::warn!(
                        "Failed to load acknowledged agents: {}",
                        err
                    );
                }
            }
        }

        let mut loaded = self.loaded.write().await;
        *loaded = true;

        Ok(())
    }

    /// Salva o mapa no disco.
    pub async fn save(&self) -> anyhow::Result<()> {

        let path = Self::file_path().await;

        if let Some(parent) = Path::new(&path).parent() {
            fs::create_dir_all(parent).await?;
        }

        let agents = self.acknowledged_agents.read().await;

        let json = serde_json::to_string_pretty(&*agents)?;

        fs::write(path, json).await?;

        Ok(())
    }

    /// Verifica se um agente já foi reconhecido.
    pub async fn is_acknowledged(
        &self,
        project_path: &str,
        agent_name: &str,
        hash: &str,
    ) -> anyhow::Result<bool> {

        self.load().await?;

        let agents = self.acknowledged_agents.read().await;

        Ok(
            agents
                .get(project_path)
                .and_then(|project| project.get(agent_name))
                .map(|stored| stored == hash)
                .unwrap_or(false),
        )
    }

    /// Marca um agente como reconhecido.
    pub async fn acknowledge(
        &self,
        project_path: impl Into<String>,
        agent_name: impl Into<String>,
        hash: impl Into<String>,
    ) -> anyhow::Result<()> {

        self.load().await?;

        let mut agents = self.acknowledged_agents.write().await;

        agents
            .entry(project_path.into())
            .or_default()
            .insert(agent_name.into(), hash.into());

        drop(agents);

        self.save().await
    }

    /// Remove um agente reconhecido.
    pub async fn remove_agent(
        &self,
        project_path: &str,
        agent_name: &str,
    ) -> anyhow::Result<bool> {

        self.load().await?;

        let mut agents = self.acknowledged_agents.write().await;

        let removed = agents
            .get_mut(project_path)
            .and_then(|map| map.remove(agent_name))
            .is_some();

        drop(agents);

        if removed {
            self.save().await?;
        }

        Ok(removed)
    }

    /// Limpa todos os agentes de um projeto.
    pub async fn clear_project(
        &self,
        project_path: &str,
    ) -> anyhow::Result<()> {

        self.load().await?;

        let mut agents = self.acknowledged_agents.write().await;

        agents.remove(project_path);

        drop(agents);

        self.save().await
    }
          }
