use std::{
    fs,
    path::{Path, PathBuf},
};

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};


use crate::agente::types::{
    AgentDefinition,
    BaseAgentDefinition,
    LocalAgentDefinition,
    RemoteAgentDefinition,
    PromptConfig,
    RunConfig,
    DEFAULT_MAX_TURNS,
    DEFAULT_MAX_TIME_MINUTES,
};



#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentFileDefinition {

    pub name: String,

    pub description: Option<String>,

    pub display_name: Option<String>,

    pub kind: Option<String>,

    pub agent_card_url: Option<String>,

    pub system_prompt: Option<String>,

    pub tools: Option<Vec<String>>,

    pub model: Option<String>,

    pub temperature: Option<f64>,

    pub max_turns: Option<u32>,

    pub timeout_mins: Option<u32>,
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




fn calculate_hash(
    content: &str,
) -> String {

    let mut hasher =
        Sha256::new();


    hasher.update(
        content.as_bytes()
    );


    hasher
        .finalize()
        .iter()
        .map(|b| format!("{:02x}", b))
        .collect()
}





fn extract_frontmatter(
    content: &str,
) -> Option<String> {


    if !content.starts_with("---") {

        return None;
    }


    let parts: Vec<&str> =
        content.splitn(3, "---")
        .collect();


    if parts.len() < 3 {

        return None;
    }


    Some(
        parts[1].trim().to_string()
    )
}





fn convert_agent(
    data: AgentFileDefinition,
    body: String,
) -> AgentDefinition {


    let base =
        BaseAgentDefinition {

            name: data.name,

            display_name:
                data.display_name,

            description:
                data.description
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


                    prompt:
                        PromptConfig {

                            system_prompt:
                                Some(
                                    body.trim()
                                    .to_string()
                                ),

                            query:
                                None,
                        },


                    run:
                        RunConfig {

                            max_turns:
                                data.max_turns
                                .or(
                                    Some(
                                        DEFAULT_MAX_TURNS
                                    )
                                ),


                            max_time_minutes:
                                data.timeout_mins
                                .or(
                                    Some(
                                        DEFAULT_MAX_TIME_MINUTES
                                    )
                                ),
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
        .map_err(|e|
            AgentLoadError {

                path:
                    path.display()
                    .to_string(),

                message:
                    e.to_string(),
            }
        )?;



    let yaml =
        extract_frontmatter(&content)
        .ok_or_else(|| AgentLoadError {

            path:
                path.display()
                .to_string(),

            message:
                "Missing YAML frontmatter"
                .into(),
        })?;





    let definition:
        AgentFileDefinition =

        serde_yaml::from_str(&yaml)
        .map_err(|e|
            AgentLoadError {

                path:
                    path.display()
                    .to_string(),

                message:
                    e.to_string(),
            }
        )?;




    let body =
        content
        .splitn(3, "---")
        .nth(2)
        .unwrap_or("")
        .to_string();



    let hash =
        calculate_hash(&content);



    Ok(
        (
            convert_agent(
                definition,
                body,
            ),

            hash,
        )
    )
}







pub fn load_agents_from_directory(
    dir: &Path,
) -> AgentLoadResult {


    let mut result =
        AgentLoadResult::default();



    let entries =
        match fs::read_dir(dir) {

            Ok(entries) =>
                entries,


            Err(_) =>
                return result,
        };





    for entry in entries.flatten() {


        let path =
            entry.path();



        if !is_agent_file(&path) {

            continue;
        }




        match load_agent_file(&path) {


            Ok((agent, _hash)) => {

                result.agents.push(agent);

            }



            Err(error) => {

                result.errors.push(error);

            }
        }
    }



    result
}






fn is_agent_file(
    path: &PathBuf,
) -> bool {


    if !path.is_file() {

        return false;
    }


    if path
        .file_name()
        .and_then(|n| n.to_str())
        .map(|n| n.starts_with('_'))
        .unwrap_or(false)
    {

        return false;
    }



    path.extension()
        .and_then(|e| e.to_str())
        == Some("md")
}
