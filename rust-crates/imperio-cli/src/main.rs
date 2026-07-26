use imperio_core::commands;
use imperio_core::config::Config;

#[tokio::main]
async fn main() {
 let args: Vec<String> = std::env::args().collect();
 let config = Config {};
 if args.len() < 2 { println!("Imperio CLI v0.29.0"); return; }
 match args[1].as_str() {
 "/extensions" => { let r = commands::extensions::list_extensions(&config); println!("{:?}", r); }
 "/init" => { let r = commands::init::perform_init(false); println!("{:?}", r); }
 "/memory" => { let r = commands::memory::show_memory(&config); println!("{:?}", r); }
 _ => println!("Comando nao encontrado")
 }
}
