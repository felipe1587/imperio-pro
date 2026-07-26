#[derive(Debug, Clone)]
pub struct ExperimentRequest {
    pub experiment_id: String,
    pub variant: String,
}

#[derive(Debug, Clone)]
pub struct ExperimentResponse {
    pub success: bool,
    pub payload: String,
}
