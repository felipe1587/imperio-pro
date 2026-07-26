use super::model_availability_service::{ModelAvailabilityService, ModelSelectionResult};

pub fn create_availability_service_mock(selection: ModelSelectionResult) -> ModelAvailabilityService {
    let mut service = ModelAvailabilityService::new();
    if let Some(model) = selection.selected_model {
        // Mock helper state if needed
    }
    service
}
