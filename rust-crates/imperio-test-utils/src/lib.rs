// Copyright 2025 Imperio Team
// SPDX-License-Identifier: Apache-2.0

//! Test utilities for Imperio Pro
//!
//! Provides high-performance file system test helpers and test fixtures
//! as a Rust replacement for TypeScript test-utils package.

pub mod fs;
pub mod test_rig;

pub use fs::{cleanup_tmp_dir, create_tmp_dir, FileSystemItem, FileSystemStructure};
pub use test_rig::{get_default_timeout, poll, sanitize_test_name, TestRig};

#[cfg(test)]
mod tests {
  use super::*;

  #[tokio::test]
  async fn test_create_tmp_dir() {
    let structure = std::collections::BTreeMap::from([(
      "test.txt".to_string(),
      FileSystemItem::File("Hello, world!".to_string()),
    )]);

    let tmpdir = create_tmp_dir(&structure).await.expect("Failed to create tmpdir");
    assert!(tokio::fs::metadata(&tmpdir).await.is_ok());

    cleanup_tmp_dir(&tmpdir).await.expect("Failed to cleanup");
    assert!(tokio::fs::metadata(&tmpdir).await.is_err());
  }
}
