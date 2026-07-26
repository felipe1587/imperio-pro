// Copyright 2025 Imperio Team
// SPDX-License-Identifier: Apache-2.0

//! File system test utilities
//!
//! Provides high-performance file system operations for testing,
//! replacing the TypeScript file-system-test-helpers.ts module.

use std::collections::BTreeMap;
use std::path::Path;
use thiserror::Error;
use tokio::fs;
use futures::future::BoxFuture;

/// Error type for file system operations
#[derive(Error, Debug)]
pub enum FsError {
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
    #[error("Invalid path: {0}")]
    InvalidPath(String),
}

/// Represents an item in the file system structure
#[derive(Debug, Clone)]
pub enum FileSystemItem {
    /// A file with content
    File(String),
    /// A directory containing nested items
    Directory(FileSystemStructure),
    /// An empty file (represented as empty string in TypeScript)
    EmptyFile,
}

/// Defines the structure of a virtual file system for testing.
/// This is the Rust equivalent of TypeScript's `FileSystemStructure`.
///
/// # Example
/// ```
/// use std::collections::BTreeMap;
/// use imperio_test_utils::{FileSystemStructure, FileSystemItem};
///
/// let structure: FileSystemStructure = BTreeMap::from([
///     ("file1.txt".to_string(), FileSystemItem::File("Hello, world!".to_string())),
///     ("empty-dir".to_string(), FileSystemItem::Directory(BTreeMap::new())),
/// ]);
/// ```
pub type FileSystemStructure = BTreeMap<String, FileSystemItem>;

/// Creates the file system structure recursively
fn create_recursive<'a>(base_path: &'a Path, structure: &'a FileSystemStructure) -> BoxFuture<'a, Result<(), FsError>> {
    Box::pin(async move {
        for (name, item) in structure {
            let path = base_path.join(name);
            
            match item {
                FileSystemItem::File(content) => {
                    fs::write(&path, content).await?;
                }
                FileSystemItem::EmptyFile => {
                    fs::write(&path, "").await?;
                }
                FileSystemItem::Directory(nested) => {
                    fs::create_dir_all(&path).await?;
                    create_recursive(&path, nested).await?;
                }
            }
        }
        Ok(())
    })
}

/// Creates a temporary directory and populates it with a given file system structure.
/// This is a high-performance async replacement for TypeScript's `createTmpDir()`.
///
/// # Arguments
/// * `structure` - The FileSystemStructure to create within the temporary directory
///
/// # Returns
/// The absolute path of the created temporary directory
///
/// # Example
/// ```
/// use std::collections::BTreeMap;
/// use imperio_test_utils::{create_tmp_dir, FileSystemItem};
///
/// # async fn example() -> Result<(), Box<dyn std::error::Error>> {
/// let structure = BTreeMap::from([
///     ("config.json".to_string(), FileSystemItem::File(r#"{"port": 3000}"#.to_string())),
/// ]);
///
/// let tmpdir = create_tmp_dir(&structure).await?;
/// println!("Created tmpdir: {}", tmpdir);
/// # Ok(())
/// # }
/// ```
pub async fn create_tmp_dir(structure: &FileSystemStructure) -> Result<String, FsError> {
    let tmpdir = tempfile::tempdir()?;
    let tmpdir_path = tmpdir.path();
    
    create_recursive(tmpdir_path, structure).await?;
    
    // Leak the tempdir to keep it around; it will be cleaned up by cleanup_tmp_dir
    let path_string = tmpdir_path.to_string_lossy().to_string();
    std::mem::forget(tmpdir);
    
    Ok(path_string)
}

/// Cleans up (deletes) a temporary directory and its contents.
/// This is the high-performance async replacement for TypeScript's `cleanupTmpDir()`.
///
/// # Arguments
/// * `dir` - The absolute path to the temporary directory to clean up
///
/// # Example
/// ```
/// use std::collections::BTreeMap;
/// use imperio_test_utils::{create_tmp_dir, cleanup_tmp_dir, FileSystemItem};
///
/// # async fn example() -> Result<(), Box<dyn std::error::Error>> {
/// let structure = BTreeMap::new();
/// let tmpdir = create_tmp_dir(&structure).await?;
/// cleanup_tmp_dir(&tmpdir).await?;
/// # Ok(())
/// # }
/// ```
pub async fn cleanup_tmp_dir(dir: &str) -> Result<(), FsError> {
    fs::remove_dir_all(dir).await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[tokio::test]
    async fn test_create_tmp_dir_with_files() {
        let mut structure = FileSystemStructure::new();
        structure.insert("file1.txt".to_string(), FileSystemItem::File("Hello".to_string()));
        structure.insert("file2.txt".to_string(), FileSystemItem::EmptyFile);
        
        let tmpdir = create_tmp_dir(&structure).await.expect("Failed to create tmpdir");
        
        // Verify files exist
        let file1_path = PathBuf::from(&tmpdir).join("file1.txt");
        let content = fs::read_to_string(&file1_path).await.expect("Failed to read file");
        assert_eq!(content, "Hello");
        
        // Cleanup
        cleanup_tmp_dir(&tmpdir).await.expect("Failed to cleanup");
    }

    #[tokio::test]
    async fn test_create_tmp_dir_with_nested_structure() {
        let mut nested = FileSystemStructure::new();
        nested.insert("config.json".to_string(), FileSystemItem::File("{}".to_string()));
        
        let mut structure = FileSystemStructure::new();
        structure.insert("src".to_string(), FileSystemItem::Directory(nested));
        
        let tmpdir = create_tmp_dir(&structure).await.expect("Failed to create tmpdir");
        
        // Verify nested file exists
        let config_path = PathBuf::from(&tmpdir).join("src/config.json");
        assert!(fs::metadata(&config_path).await.is_ok());
        
        cleanup_tmp_dir(&tmpdir).await.expect("Failed to cleanup");
    }

    #[tokio::test]
    async fn test_cleanup_removes_directory() {
        let structure = FileSystemStructure::new();
        let tmpdir = create_tmp_dir(&structure).await.expect("Failed to create tmpdir");
        
        // Verify it exists
        assert!(fs::metadata(&tmpdir).await.is_ok());
        
        // Clean up
        cleanup_tmp_dir(&tmpdir).await.expect("Failed to cleanup");
        
        // Verify it's gone
        assert!(fs::metadata(&tmpdir).await.is_err());
    }
}
