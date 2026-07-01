use std::{
    collections::HashMap,
    path::PathBuf,
};
use tokio::fs;
use anyhow::Result;


pub type AcknowledgedAgentsMap =
    HashMap<String, HashMap<String, String>>;


#[derive(Clone)]
pub struct AcknowledgedAgentsService {
    path: PathBuf,
    agents: AcknowledgedAgentsMap,
    loaded: bool,
}


impl AcknowledgedAgentsService {

    pub fn new(path: PathBuf) -> Self {
        Self {
            path,
            agents: HashMap::new(),
            loaded: false,
        }
    }


    async fn load(&mut self) -> Result<()> {

        if self.loaded {
            return Ok(());
        }

        match fs::read_to_string(&self.path).await {

            Ok(content) => {
                self.agents =
                    serde_json::from_str(&content)?;
            }

            Err(_) => {
                self.agents = HashMap::new();
            }
        }

        self.loaded = true;

        Ok(())
    }



    async fn save(&self) -> Result<()> {

        if let Some(parent) = self.path.parent() {
            fs::create_dir_all(parent).await?;
        }

        let data =
            serde_json::to_string_pretty(&self.agents)?;

        fs::write(
            &self.path,
            data
        ).await?;

        Ok(())
    }



    pub async fn is_acknowledged(
        &mut self,
        project: &str,
        agent: &str,
        hash: &str,
    ) -> Result<bool> {

        self.load().await?;

        Ok(
            self.agents
                .get(project)
                .and_then(|p| p.get(agent))
                .map(|h| h == hash)
                .unwrap_or(false)
        )
    }



    pub async fn acknowledge(
        &mut self,
        project: &str,
        agent: &str,
        hash: &str,
    ) -> Result<()> {

        self.load().await?;

        self.agents
            .entry(project.to_string())
            .or_default()
            .insert(
                agent.to_string(),
                hash.to_string()
            );


        self.save().await?;

        Ok(())
    }
}
