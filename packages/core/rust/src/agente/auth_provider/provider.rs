use async_trait::async_trait;

use super::types::A2AAuthProviderType;

#[async_trait]
pub trait A2AAuthProvider: Send + Sync {
    fn provider_type(&self) -> A2AAuthProviderType;

    async fn initialize(&mut self) -> anyhow::Result<()> {
        Ok(())
    }
}
