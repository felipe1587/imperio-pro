// Copyright 2025 Imperio Team
// SPDX-License-Identifier: Apache-2.0

//! Test rig utilities for integration testing
//!
//! Provides testing infrastructure as a high-performance Rust replacement
//! for the TypeScript test-rig.ts module. 

use std::env;
use std::time::{Duration, Instant};
use tokio::time::sleep;

/// Get default timeout based on environment
pub fn get_default_timeout() -> Duration {
    match env::var("CI").as_deref() {
        Ok("true") => Duration::from_secs(60), // 1 minute in CI
        _ => match env::var("GEMINI_SANDBOX").as_deref() {
            Ok("docker") | Ok("podman") => Duration::from_secs(30), // 30s in containers
            _ => Duration::from_secs(15), // 15s locally
        },
    }
}

/// Poll a predicate function until it returns true or timeout is reached
pub async fn poll<F>(mut predicate: F, timeout: Duration, interval: Duration) -> bool
where
    F: FnMut() -> bool,
{
    let start = Instant::now();
    let mut attempts = 0;
    
    while start.elapsed() < timeout {
        attempts += 1;
        let result = predicate();
        
        if env::var("VERBOSE").as_deref() == Ok("true") && attempts % 5 == 0 {
            eprintln!("Poll attempt {}: {}", attempts, if result { "success" } else { "waiting..." });
        }
        
        if result {
            return true;
        }
        
        sleep(interval).await;
    }
    
    if env::var("VERBOSE").as_deref() == Ok("true") {
        eprintln!("Poll timed out after {} attempts", attempts);
    }
    
    false
}

/// Sanitize test name for use as filename or identifier
pub fn sanitize_test_name(name: &str) -> String {
    name.to_lowercase()
        .chars()
        .map(|c| if c.is_alphanumeric() { c } else { '-' })
        .collect::<String>()
        .split('-')
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join("-")
}

/// Test rig for integration testing
#[derive(Debug)]
pub struct TestRig {
    test_name: String,
    verbose: bool,
}

impl TestRig {
    /// Create a new test rig with the given test name
    pub fn new(test_name: impl Into<String>) -> Self {
        let test_name = test_name.into();
        let verbose = env::var("VERBOSE").as_deref() == Ok("true");
        
        TestRig {
            test_name,
            verbose,
        }
    }

    /// Get the test name
    pub fn test_name(&self) -> &str {
        &self.test_name
    }

    /// Log a message if verbose mode is enabled
    pub fn log(&self, msg: impl AsRef<str>) {
        if self.verbose {
            println!("[{}] {}", self.test_name, msg.as_ref());
        }
    }

    /// Log an error message
    pub fn error(&self, msg: impl AsRef<str>) {
        eprintln!("[{}] ERROR: {}", self.test_name, msg.as_ref());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sanitize_test_name() {
        assert_eq!(sanitize_test_name("Test Name 123"), "test-name-123");
        assert_eq!(sanitize_test_name("test---multiple"), "test-multiple");
        assert_eq!(sanitize_test_name("MixedCase"), "mixedcase");
    }

    #[tokio::test]
    async fn test_poll_success() {
        let mut counter = 0;
        let result = poll(
            || {
                counter += 1;
                counter >= 3
            },
            Duration::from_secs(10),
            Duration::from_millis(10),
        ).await;
        assert!(result);
        assert_eq!(counter, 3);
    }

    #[tokio::test]
    async fn test_poll_timeout() {
        let result = poll(
            || false,
            Duration::from_millis(50),
            Duration::from_millis(20),
        ).await;
        assert!(!result);
    }

    #[test]
    fn test_get_default_timeout() {
        let timeout = get_default_timeout();
        assert!(timeout.as_secs() > 0);
    }

    #[test]
    fn test_test_rig_creation() {
        let rig = TestRig::new("test_case");
        assert_eq!(rig.test_name(), "test_case");
    }
}
