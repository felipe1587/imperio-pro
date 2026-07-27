use crate::config::models::Model;

pub fn get_fallback_model(primary_alias: &str) -> Option<Model> {
    match primary_alias {
        "império-pro" => Model::from_alias("império"),
        "império" => Model::from_alias("império"),
        _ => Model::from_alias("império"),
    }
}
