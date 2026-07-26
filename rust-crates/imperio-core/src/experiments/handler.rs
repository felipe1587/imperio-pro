use super::types::{ExperimentRequest, ExperimentResponse};

pub fn process_experiment(req: ExperimentRequest) -> ExperimentResponse {
    ExperimentResponse {
        success: true,
        payload: format!("Processed experiment: {} with variant {}", req.experiment_id, req.variant),
    }
}
