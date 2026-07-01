use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::Mutex;

use crate::agente::acknowledged::AcknowledgedAgentsService;

use crate::agente::types::{
    AgentDefinition,
    DiscoveredAgent,
    AgentKind,
};


#[derive(Default)]
pub struct AgentRegistry {

    agents: HashMap<String, AgentDefinition>,

    all_definitions: HashMap<String, AgentDefinition>,

    discovered: HashMap<String, DiscoveredAgent>,

    acknowledged: Option<Arc<Mutex<AcknowledgedAgentsService>>>,
}


impl AgentRegistry {

    pub fn new() -> Self {

        Self {
            agents: HashMap::new(),
            all_definitions: HashMap::new(),
            discovered: HashMap::new(),

            acknowledged: None,
        }
    }



    pub fn set_acknowledged_service(
        &mut self,
        service: AcknowledgedAgentsService,
    ) {
        self.acknowledged = Some(
            Arc::new(Mutex::new(service))
        );
    }

    fn agent_name(
        agent: &AgentDefinition
    ) -> String {

        match agent {

            AgentDefinition::Local(local) =>
                local.base.name.clone(),

            AgentDefinition::Remote(remote) =>
                remote.base.name.clone(),
        }
    }


    fn agent_kind(
        agent: &AgentDefinition
    ) -> AgentKind {

        match agent {

            AgentDefinition::Local(_) =>
                AgentKind::Local,

            AgentDefinition::Remote(_) =>
                AgentKind::Remote,
        }
    }


    pub fn register(
        &mut self,
        agent: AgentDefinition,
    ) {
        self.register_with_hash(agent, None);
    }

    pub async fn register_with_hash_async(
        &mut self,
        agent: AgentDefinition,
        hash: Option<String>,

        project: &str,
    ) {
        let name = Self::agent_name(&agent);

        if let (Some(service), Some(hash)) =
            (&self.acknowledged, &hash)
        {
            if service
                .lock()
                .await
                .is_acknowledged(project, &name, hash)
                .await
                .unwrap_or(false)
            {
                return;
            }
        }

        self.register_with_hash(agent, hash);
    }

    pub fn register_with_hash(
        &mut self,
        agent: AgentDefinition,
        hash: Option<String>,

    ) {

        let name = Self::agent_name(&agent);

        self.all_definitions
            .insert(name.clone(), agent.clone());


        self.discovered.insert(
            name.clone(),
            DiscoveredAgent {

                name: name.clone(),

                kind: Self::agent_kind(&agent),

                endpoint: match &agent {
                    AgentDefinition::Remote(remote) =>
                        Some(remote.agent_card_url.clone()),

                    _ => None,
                },

                skills: vec![],

                discovered_at:
                    chrono::Utc::now().timestamp(),
            },
        );


        self.agents
            .insert(name, agent);

        if let (Some(service), Some(hash)) =
            (&self.acknowledged, hash)
        {
            let service = service.clone();

            let Some(agent) = self.agents.values().last() else {
                return;
            };

            let name = Self::agent_name(agent);

            tokio::spawn(async move {
                let _ = service
                    .lock()
                    .await
                    .acknowledge(
                        "default",
                        &name,
                        &hash,
                    )
                    .await;
            });
        }
    }


    pub fn get(
        &self,
        name: &str,
    ) -> Option<&AgentDefinition> {

        self.agents.get(name)
    }


    pub fn get_all_names(
        &self,
    ) -> Vec<String> {

        self.agents
            .keys()
            .cloned()
            .collect()
    }
}
