use crate::config::Config;

pub fn list_extensions(config: &Config) -> Vec<String> {
    config.get_extensions()
}
