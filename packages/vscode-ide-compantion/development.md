# Local Development ⚙️

Running the Extension

To run the extension locally for development, we recommend using the automatic watch process for continuous compilation:

Install Dependencies (from the root of the repository):

npm install

Open in VS Code: Open this directory (packages/vscode-ide-companion) in your VS Code editor.

Start Watch Mode: Run the watch script to compile the extension and monitor changes in both esbuild and TypeScript:

npm run watch

Launch Host: Press F5 (or fn+F5 on Mac) to open a new Extension Development Host window with the extension running.

Manual Build

If you only need to compile the extension once without watching for changes:

npm run build⚡ Império PRO Companion

The Império PRO Companion extension integrates directly with Império PRO CLI, providing seamless interaction between your editor and the Império PRO AI Engineering Platform.

Compatible with Visual Studio Code and VS Code-based editors.

Features

Open Editor File Context

Império PRO gains awareness of files currently open in your editor, enabling deeper understanding of project structure, architecture, and active development context.

Selection Context

Império PRO can access cursor position and selected code regions, allowing precise code generation, refactoring, analysis, and troubleshooting.

Native Diffing

Review, modify, and accept code changes proposed by Império PRO directly inside your editor using native diff workflows.

Launch Império PRO CLI

Start a new Império PRO session directly from the Command Palette:

- Windows/Linux: "Ctrl + Shift + P"
- macOS: "Cmd + Shift + P"

Run:

Império PRO: Run

Workspace Intelligence

Império PRO automatically leverages workspace context, project structure, and repository information to provide more accurate engineering assistance.

Enterprise AI Engineering Platform

Built for software engineering, architecture design, DevOps workflows, automation, code review, system analysis, and large-scale project development.

Requirements

To use this extension, you need:

- Visual Studio Code 1.99.0 or newer
- Império PRO CLI installed separately
- An active terminal session running Império PRO CLI

Configuration

Create an "IMPERIO.md" file in your workspace to define project-specific rules, coding standards, architecture guidelines, and development workflows.

License

Licensed under the Apache License 2.0.

Terms and Privacy

By installing this extension, you agree to the applicable Terms of Service and Privacy Policy governing the use of Império PRO software and services.

---

⚡ Império PRO
Enterprise AI Engineering Platform
