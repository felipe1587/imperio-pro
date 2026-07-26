// Copyright 2025 Imperio Team
// SPDX-License-Identifier: Apache-2.0

//! Node.js FFI bindings for Imperio Pro
//!
//! Exposes Rust functionality to Node.js via napi-rs

use napi::{
    bindgen_prelude::*,
    JsObject, JsString, 
};
use napi_derive::napi;
use std::collections::BTreeMap;
use imperio_test_utils::{
    FileSystemItem, FileSystemStructure, 
    create_tmp_dir, cleanup_tmp_dir,
};

/// Create a temporary directory with the specified file structure
#[napi]
pub async fn create_tmp_dir_js(structure: JsObject) -> napi::Result<String> {
    let env = napi::Env::current();
    
    // Convert JavaScript object to Rust FileSystemStructure
    let rust_structure = js_object_to_fs_structure(&env, &structure)?;
    
    // Call the async Rust function
    create_tmp_dir(&rust_structure)
        .await
        .map_err(|e| napi::Error::new(
            napi::Status::InvalidArg,
            format!("Failed to create tmpdir: {}", e)
        ))
}

/// Clean up a temporary directory
#[napi]
pub async fn cleanup_tmp_dir_js(dir: String) -> napi::Result<()> {
    cleanup_tmp_dir(&dir)
        .await
        .map_err(|e| napi::Error::new(
            napi::Status::InvalidArg,
            format!("Failed to cleanup tmpdir: {}", e)
        ))
}

/// Convert JavaScript object to Rust FileSystemStructure
fn js_object_to_fs_structure(env: &napi::Env, obj: &JsObject) -> napi::Result<FileSystemStructure> {
    let mut structure = BTreeMap::new();
    
    let keys: Vec<String> = env.get_property_names(obj)?;
    
    for key in keys {
        let value = obj.get_named_property::<JsObject>(&key)?;
        
        // Check if it's a file (string) or directory (object)
        // This is a simplified version; you'd want to enhance this for the full TypeScript API
        
        if let Ok(file_content) = value.coerce_to_string() {
            let content = file_content.into_utf8()?.into_owned()?;
            structure.insert(key, FileSystemItem::File(content));
        } else if value.is_object() {
            // Recursively handle nested objects
            let nested = js_object_to_fs_structure(env, &value)?;
            structure.insert(key, FileSystemItem::Directory(nested));
        }
    }
    
    Ok(structure)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_bindings_load() {
        // Basic test to ensure the module loads
        assert!(true);
    }
}

