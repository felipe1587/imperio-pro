pub struct GitService;

impl GitService {
    pub async fn restore_project_from_snapshot(&self, _hash: &str) -> Result<(), String> {
        Ok(())
    }
}
