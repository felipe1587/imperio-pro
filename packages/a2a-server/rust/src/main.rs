use imperio_a2a_server_rust::{
    http::HttpServer,
    commands::command_registry::CommandRegistry,
};

fn main() {
    let registry = CommandRegistry::new();

    if let Some(response) = registry.execute("memory") {
        println!("Command: {}", response.name);
    }

    let server = HttpServer::new();
    server.start();
}
