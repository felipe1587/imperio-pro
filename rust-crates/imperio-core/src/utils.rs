// Copyright 2025 Imperio Team
// SPDX-License-Identifier: Apache-2.0

//! Utility functions for core functionality

pub mod debug_logger {
    use tracing::debug;

    /// Log de debug simples. Só printa se RUST_LOG=debug
    pub fn debug(msg: &str) {
        debug!("{}", msg);
    }
}
