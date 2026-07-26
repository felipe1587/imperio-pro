pub fn templateString(
  template: &str,
  _inputs: &std::collections::HashMap<String, String>,
) -> Result<String, String> {
  Ok(template.to_string())
}
