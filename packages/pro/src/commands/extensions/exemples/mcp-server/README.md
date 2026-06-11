# MCP Server Example
This is a basic example of an MCP (Model Context Protocol) server used as a Imperio PRO extension. It demonstrates how to expose tools and prompts to the Imperio PRO.

Description
The contents of this directory are a valid MCP server implementation using the @modelcontextprotocol/sdk. It exposes:

A tool fetch_posts that mock-fetches posts.
A prompt poem-writer.
Structure
example.js: The main server entry point.
imperio-extension.json: The configuration file that tells Imperio PRO how to use this extension.
package.json: Helper for dependencies.
How to Use
Navigate to this directory:

cd packages/pro/src/commands/extensions/examples/mcp-server
Install dependencies:

npm install
This example is typically used by gemini extensions new.
