use crate::agente::types::AgentInputs;


pub fn template_string(
    template: &str,
    inputs: &AgentInputs,
) -> Result<String, String> {

    let mut result = template.to_string();

    let mut missing: Vec<String> = Vec::new();


    let mut index = 0;

    while let Some(start) = result[index..].find("${") {

        let start_pos = index + start;

        if let Some(end) = result[start_pos + 2..].find('}') {

            let end_pos = start_pos + 2 + end;

            let key =
                &result[start_pos + 2..end_pos];


            if !inputs.contains_key(key) {
                missing.push(key.to_string());
            }

            index = end_pos + 1;

        } else {
            break;
        }
    }


    if !missing.is_empty() {
        return Err(format!(
            "Template validation failed: Missing required input parameters: {}",
            missing.join(", ")
        ));
    }


    for (key, value) in inputs {

        let placeholder =
            format!("${{{}}}", key);

        let replacement =
            value.to_string()
                .trim_matches('"')
                .to_string();

        result = result.replace(
            &placeholder,
            &replacement,
        );
    }


    Ok(result)
}
