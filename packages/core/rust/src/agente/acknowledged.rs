use std::{
    collections::HashMap,
    path::PathBuf,
};

use anyhow::Result;
use tokio::fs;


pub type AcknowledgedAgentsMap =
    HashMap<String, HashMap<String, String>>;


#[derive(Debug)]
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
                    serde_json::from_str(&content)
                    .unwrap_or_default();

            }



            Err(error) => {


                if error.kind()
                    != std::io::ErrorKind::NotFound
                {

                    return Err(error.into());

                }


                self.agents =
                    HashMap::new();
            }
        }



        self.loaded = true;


        Ok(())
    }




    async fn save(&self) -> Result<()> {


        if let Some(parent) =
            self.path.parent()
        {

            fs::create_dir_all(parent)
                .await?;
        }



        let content =
            serde_json::to_string_pretty(
                &self.agents
            )?;



        fs::write(
            &self.path,
            content,
        )
        .await?;



        Ok(())
    }





    pub async fn is_acknowledged(
        &mut self,
        project: &str,
        agent: &str,
        hash: &str,
    ) -> Result<bool> {


        self.load()
            .await?;



        Ok(
            self.agents
                .get(project)
                .and_then(|agents| {
                    agents.get(agent)
                })
                .map(|stored| stored == hash)
                .unwrap_or(false)
        )
    }






    pub async fn acknowledge(
        &mut self,
        project: &str,
        agent: &str,
        hash: &str,
    ) -> Result<()> {


        self.load()
            .await?;



        self.agents
            .entry(project.to_string())
            .or_default()
            .insert(
                agent.to_string(),
                hash.to_string(),
            );



        self.save()
            .await?;



        Ok(())
    }



    pub fn clear_cache(&mut self) {

        self.loaded = false;

    }
}
