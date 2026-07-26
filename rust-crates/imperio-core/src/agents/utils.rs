pub fn template_string(
  template: &str,
  _inputs: &std::collections::HashMap<String, String>,
) -> Result<String, String> {
  Ok(template.to_string())
}
