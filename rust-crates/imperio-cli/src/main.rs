use imperio_core::config::Config;

fn main() {
    let config = Config::load(); // AGORA LÊ ENV + ARQUIVO

    println!("Imperio CLI rodando!");
    println!("Model: {}", config.model);
    println!("Base URL: {:?}", config.base_url);
    println!("Verbose: {}", config.verbose);
    println!("Extensions: {:?}", config.get_extensions());
}
