pub struct Config;

impl Config {
    pub fn get_extensions(&self) -> Vec<String> { vec![] }
    pub fn get_user_memory(&self) -> Option<String> { None }
    pub fn get_gemini_md_file_count(&self) -> Option<usize> { None }
    pub fn get_gemini_md_file_paths(&self) -> Option<Vec<String>> { None }
    pub fn is_jit_context_enabled(&self) -> bool { false }
    pub fn get_context_manager(&self) -> Option<&()> { None }
    pub fn update_system_instruction_if_initialized(&mut self) {}
}
