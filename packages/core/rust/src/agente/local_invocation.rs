use anyhow::Result;
use crate::agente::local_executor::LocalAgentExecutor;

use crate::agente::types::{
    AgentInputs,
    LocalAgentDefinition,
    OutputObject,
    SubagentActivityEvent,
};

pub struct LocalSubagentInvocation {
    definition: LocalAgentDefinition,
    params: AgentInputs,
}

impl LocalSubagentInvocation {
    pub fn new(
        definition: LocalAgentDefinition,
        params: AgentInputs,
    ) -> Self {
        Self {
            definition,
            params,
        }
    }

    pub fn description(&self) -> String {
        format!(
            "Running subagent '{}' with {} input(s)",
            self.definition.base.name,
            self.params.len()
        )
    }

    pub async fn execute<F>(
        &self,
        _activity: Option<F>,
    ) -> Result<OutputObject>
    where
        F: Fn(SubagentActivityEvent) + Send + Sync + 'static,
    {
        // Equivalente ao LocalAgentExecutor.create(...).run(...)
        // Será implementado quando o executor for migrado.
        let executor = LocalAgentExecutor::new(self.definition.clone());

        let output = executor.run(self.params.clone()).await?;

        Ok(output)
    }
}
