use std::fs;
use std::path::Path;

use sha2::{Digest, Sha256};
use serde::{Deserialize, Serialize};

use crate::agente::types::{
    AgentDefinition,
    BaseAgentDefinition,
    LocalAgentDefinition,
    RemoteAgentDefinition,
    PromptConfig,
    RunConfig,
};


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentFileDefinition {

    pub name: String,

    pub description: Option<String>,

    pub kind: Option<String>,

    pub agent_card_url: Option<String>,

    pub system_prompt: Option<String>,

    pub tools: Option<Vec<String>>,
}


#[derive(Debug)]
pub struct AgentLoadError {

    pub path: String,

    pub message: String,
}


#[derive(Debug, Default)]
pub struct AgentLoadResult {

    pub agents: Vec<AgentDefinition>,

    pub errors: Vec<AgentLoadError>,
}


fn hash_content(
    content: &str,
) -> String {

    let mut hasher = Sha256::new();

    hasher.update(content.as_bytes());

    hasher
        .finalize()
        .iter()
        .map(|b| format!("{:02x}", b))
        .collect()
}


fn to_agent(
    data: AgentFileDefinition,
) -> AgentDefinition {


    let base = BaseAgentDefinition {

        name: data.name,

        display_name: None,

        description: data.description
            .unwrap_or_default(),

        experimental: false,
    };


    match data.kind
        .unwrap_or_else(|| "local".into())
        .as_str()
    {

        "remote" => {

            AgentDefinition::Remote(
                RemoteAgentDefinition {

                    base,

                    agent_card_url:
                        data.agent_card_url
                            .unwrap_or_default(),
                }
            )
        }


        _ => {

            AgentDefinition::Local(
                LocalAgentDefinition {

                    base,

                    prompt: PromptConfig {

                        system_prompt:
                            data.system_prompt,

                        query: None,
                    },


                    run: RunConfig {

                        max_turns: None,

                        max_time_minutes: None,
                    },
                }
            )
        }
    }
}


pub fn load_agent_file(
    path: &Path,
) -> Result<(AgentDefinition, String), AgentLoadError> {


    let content =
        fs::read_to_string(path)
            .map_err(|e| AgentLoadError {

                path: path.display().to_string(),

                message: e.to_string(),
            })?;


    let hash =
        hash_content(&content);


    let definition:
        AgentFileDefinition =
            serde_yaml::from_str(&content)
                .map_err(|e| AgentLoadError {

                    path: path.display().to_string(),

                    message: e.to_string(),
                })?;


    Ok((
        to_agent(definition),
        hash,
    ))
}

pub fn load_agents_from_directory(
    dir: &Path,
) -> AgentLoadResult {

    let mut result = AgentLoadResult::default();


    let entries = match fs::read_dir(dir) {

        Ok(e) => e,

        Err(_) => {
            return result;
        }
    };


    for entry in entries.flatten() {

        let path = entry.path();


        if !path.is_file() {
            continue;
        }


        if path.extension()
            .and_then(|x| x.to_str())
            != Some("md")
        {
            continue;
        }


        match load_agent_file(&path) {

            Ok((agent, _hash)) => {
                result.agents.push(agent);
            }


            Err(err) => {
                result.errors.push(err);
            }
        }
    }


    result
}
