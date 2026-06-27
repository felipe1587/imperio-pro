Gemini CLI configuration
Note on deprecated configuration format

This document describes the legacy v1 format for the settings.json file. This format is now deprecated.

The new format will be supported in the stable release starting [09/10/25].
Automatic migration from the old format to the new format will begin on [09/17/25].
For details on the new, recommended format, please see the current Configuration documentation.

Gemini CLI offers several ways to configure its behavior, including environment variables, command-line arguments, and settings files. This document outlines the different configuration methods and available settings.

Configuration layers
Configuration is applied in the following order of precedence (lower numbers are overridden by higher numbers):

Default values: Hardcoded defaults within the application.
System defaults file: System-wide default settings that can be overridden by other settings files.
User settings file: Global settings for the current user.
Project settings file: Project-specific settings.
System settings file: System-wide settings that override all other settings files.
Environment variables: System-wide or session-specific variables, potentially loaded from .env files.
Command-line arguments: Values passed when launching the CLI.
Settings files
Gemini CLI uses JSON settings files for persistent configuration. There are four locations for these files:

System defaults file:
Location: /etc/gemini-cli/system-defaults.json (Linux), C:\ProgramData\gemini-cli\system-defaults.json (Windows) or /Library/Application Support/GeminiCli/system-defaults.json (macOS). The path can be overridden using the GEMINI_CLI_SYSTEM_DEFAULTS_PATH environment variable.
Scope: Provides a base layer of system-wide default settings. These settings have the lowest precedence and are intended to be overridden by user, project, or system override settings.
User settings file:
Location: ~/.gemini/settings.json (where ~ is your home directory).
Scope: Applies to all Gemini CLI sessions for the current user. User settings override system defaults.
Project settings file:
Location: .gemini/settings.json within your project's root directory.
Scope: Applies only when running Gemini CLI from that specific project. Project settings override user settings and system defaults.
System settings file:
Location: /etc/gemini-cli/settings.json (Linux), C:\ProgramData\gemini-cli\settings.json (Windows) or /Library/Application Support/GeminiCli/settings.json (macOS). The path can be overridden using the GEMINI_CLI_SYSTEM_SETTINGS_PATH environment variable.
Scope: Applies to all Gemini CLI sessions on the system, for all users. System settings act as overrides, taking precedence over all other settings files. May be useful for system administrators at enterprises to have controls over users' Gemini CLI setups.
Note on environment variables in settings: String values within your settings.json files can reference environment variables using either $VAR_NAME or ${VAR_NAME} syntax. These variables will be automatically resolved when the settings are loaded. For example, if you have an environment variable MY_API_TOKEN, you could use it in settings.json like this: "apiKey": "$MY_API_TOKEN".

Note for Enterprise Users: For guidance on deploying and managing Gemini CLI in a corporate environment, please see the Enterprise Configuration documentation.

The .gemini directory in your project
In addition to a project settings file, a project's .gemini directory can contain other project-specific files related to Gemini CLI's operation, such as:

Custom sandbox profiles (e.g., .gemini/sandbox-macos-custom.sb, .gemini/sandbox.Dockerfile).
Available settings in settings.json:
contextFileName (string or array of strings):

Description: Specifies the filename for context files (e.g., GEMINI.md, AGENTS.md). Can be a single filename or a list of accepted filenames.
Default: GEMINI.md
Example: "contextFileName": "AGENTS.md"
bugCommand (object):

Description: Overrides the default URL for the /bug command.
Default: "urlTemplate": "https://github.com/google-gemini/gemini-cli/issues/new?template=bug_report.yml&title={title}&info={info}"
Properties:
urlTemplate (string): A URL that can contain {title} and {info} placeholders.
Example:
"bugCommand": {
  "urlTemplate": "https://bug.example.com/new?title={title}&info={info}"
}
fileFiltering (object):

Description: Controls git-aware file filtering behavior for @ commands and file discovery tools.
Default: "respectGitIgnore": true, "enableRecursiveFileSearch": true
Properties:
respectGitIgnore (boolean): Whether to respect .gitignore patterns when discovering files. When set to true, git-ignored files (like node_modules/, dist/, .env) are automatically excluded from @ commands and file listing operations.
enableRecursiveFileSearch (boolean): Whether to enable searching recursively for filenames under the current tree when completing @ prefixes in the prompt.
disableFuzzySearch (boolean): When true, disables the fuzzy search capabilities when searching for files, which can improve performance on projects with a large number of files.
Example:
"fileFiltering": {
  "respectGitIgnore": true,
  "enableRecursiveFileSearch": false,
  "disableFuzzySearch": true
}
Troubleshooting file search performance
If you are experiencing performance issues with file searching (e.g., with @ completions), especially in projects with a very large number of files, here are a few things you can try in order of recommendation:

Use .geminiignore: Create a .geminiignore file in your project root to exclude directories that contain a large number of files that you don't need to reference (e.g., build artifacts, logs, node_modules). Reducing the total number of files crawled is the most effective way to improve performance.

Disable fuzzy search: If ignoring files is not enough, you can disable fuzzy search by setting disableFuzzySearch to true in your settings.json file. This will use a simpler, non-fuzzy matching algorithm, which can be faster.

Disable recursive file search: As a last resort, you can disable recursive file search entirely by setting enableRecursiveFileSearch to false. This will be the fastest option as it avoids a recursive crawl of your project. However, it means you will need to type the full path to files when using @ completions.

coreTools (array of strings):

Description: Allows you to specify a list of core tool names that should be made available to the model. This can be used to restrict the set of built-in tools. See Built-in Tools for a list of core tools. You can also specify command-specific restrictions for tools that support it, like the ShellTool. For example, "coreTools": ["ShellTool(ls -l)"] will only allow the ls -l command to be executed.
Default: All tools available for use by the Gemini model.
Example: "coreTools": ["ReadFileTool", "GlobTool", "ShellTool(ls)"].
allowedTools (array of strings):

Default: undefined
Description: A list of tool names that will bypass the confirmation dialog. This is useful for tools that you trust and use frequently. The match semantics are the same as coreTools.
Example: "allowedTools": ["ShellTool(git status)"].
excludeTools (array of strings):

Description: Allows you to specify a list of core tool names that should be excluded from the model. A tool listed in both excludeTools and coreTools is excluded. You can also specify command-specific restrictions for tools that support it, like the ShellTool. For example, "excludeTools": ["ShellTool(rm -rf)"] will block the rm -rf command.
Default: No tools excluded.
Example: "excludeTools": ["run_shell_command", "findFiles"].
Security Note: Command-specific restrictions in excludeTools for run_shell_command are based on simple string matching and can be easily bypassed. This feature is not a security mechanism and should not be relied upon to safely execute untrusted code. It is recommended to use coreTools to explicitly select commands that can be executed.
allowMCPServers (array of strings):

Description: Allows you to specify a list of MCP server names that should be made available to the model. This can be used to restrict the set of MCP servers to connect to. Note that this will be ignored if --allowed-mcp-server-names is set.
Default: All MCP servers are available for use by the Gemini model.
Example: "allowMCPServers": ["myPythonServer"].
Security note: This uses simple string matching on MCP server names, which can be modified. If you're a system administrator looking to prevent users from bypassing this, consider configuring the mcpServers at the system settings level such that the user will not be able to configure any MCP servers of their own. This should not be used as an airtight security mechanism.
excludeMCPServers (array of strings):

Description: Allows you to specify a list of MCP server names that should be excluded from the model. A server listed in both excludeMCPServers and allowMCPServers is excluded. Note that this will be ignored if --allowed-mcp-server-names is set.
Default: No MCP servers excluded.
Example: "excludeMCPServers": ["myNodeServer"].
Security note: This uses simple string matching on MCP server names, which can be modified. If you're a system administrator looking to prevent users from bypassing this, consider configuring the mcpServers at the system settings level such that the user will not be able to configure any MCP servers of their own. This should not be used as an airtight security mechanism.
theme (string):

Description: Sets the visual theme for Gemini CLI.
Default: "Default"
Example: "theme": "GitHub"
vimMode (boolean):

Description: Enables or disables vim mode for input editing. When enabled, the input area supports vim-style navigation and editing commands with NORMAL and INSERT modes. The vim mode status is displayed in the footer and persists between sessions.
Default: false
Example: "vimMode": true
sandbox (boolean or string):

Description: Controls whether and how to use sandboxing for tool execution. If set to true, Gemini CLI uses a pre-built gemini-cli-sandbox Docker image. For more information, see Sandboxing.
Default: false
Example: "sandbox": "docker"
toolDiscoveryCommand (string):

Description: Defines a custom shell command for discovering tools from your project. The shell command must return on stdout a JSON array of function declarations. Tool wrappers are optional.
Default: Empty
Example: "toolDiscoveryCommand": "bin/get_tools"
toolCallCommand (string):

Description: Defines a custom shell command for calling a specific tool that was discovered using toolDiscoveryCommand. The shell command must meet the following criteria:
It must take function name (exactly as in function declaration) as first command line argument.
It must read function arguments as JSON on stdin, analogous to functionCall.args.
It must return function output as JSON on stdout, analogous to functionResponse.response.content.
Default: Empty
Example: "toolCallCommand": "bin/call_tool"
mcpServers (object):

Description: Configures connections to one or more Model-Context Protocol (MCP) servers for discovering and using custom tools. Gemini CLI attempts to connect to each configured MCP server to discover available tools. If multiple MCP servers expose a tool with the same name, the tool names will be prefixed with the server alias you defined in the configuration (e.g., serverAlias__actualToolName) to avoid conflicts. Note that the system might strip certain schema properties from MCP tool definitions for compatibility. At least one of command, url, or httpUrl must be provided. If multiple are specified, the order of precedence is httpUrl, then url, then command.
Default: Empty
Properties:
<SERVER_NAME> (object): The server parameters for the named server.
command (string, optional): The command to execute to start the MCP server via standard I/O.
args (array of strings, optional): Arguments to pass to the command.
env (object, optional): Environment variables to set for the server process.
cwd (string, optional): The working directory in which to start the server.
url (string, optional): The URL of an MCP server that uses Server-Sent Events (SSE) for communication.
httpUrl (string, optional): The URL of an MCP server that uses streamable HTTP for communication.
headers (object, optional): A map of HTTP headers to send with requests to url or httpUrl.
timeout (number, optional): Timeout in milliseconds for requests to this MCP server.
trust (boolean, optional): Trust this server and bypass all tool call confirmations.
description (string, optional): A brief description of the server, which may be used for display purposes.
includeTools (array of strings, optional): List of tool names to include from this MCP server. When specified, only the tools listed here will be available from this server (allowlist behavior). If not specified, all tools from the server are enabled by default.
excludeTools (array of strings, optional): List of tool names to exclude from this MCP server. Tools listed here will not be available to the model, even if they are exposed by the server. Note: excludeTools takes precedence over includeTools - if a tool is in both lists, it will be excluded.
Example:
"mcpServers": {
  "myPythonServer": {
    "command": "python",
    "args": ["mcp_server.py", "--port", "8080"],
    "cwd": "./mcp_tools/python",
    "timeout": 5000,
    "includeTools": ["safe_tool", "file_reader"],
  },
  "myNodeServer": {
    "command": "node",
    "args": ["mcp_server.js"],
    "cwd": "./mcp_tools/node",
    "excludeTools": ["dangerous_tool", "file_deleter"]
  },
  "myDockerServer": {
    "command": "docker",
    "args": ["run", "-i", "--rm", "-e", "API_KEY", "ghcr.io/foo/bar"],
    "env": {
      "API_KEY": "$MY_API_TOKEN"
    }
  },
  "mySseServer": {
    "url": "http://localhost:8081/events",
    "headers": {
      "Authorization": "Bearer $MY_SSE_TOKEN"
    },
    "description": "An example SSE-based MCP server."
  },
  "myStreamableHttpServer": {
    "httpUrl": "http://localhost:8082/stream",
    "headers": {
      "X-API-Key": "$MY_HTTP_API_KEY"
    },
    "description": "An example Streamable HTTP-based MCP server."
  }
}
checkpointing (object):

Description: Configures the checkpointing feature, which allows you to save and restore conversation and file states. See the Checkpointing documentation for more details.
Default: {"enabled": false}
Properties:
enabled (boolean): When true, the /restore command is available.
preferredEditor (string):

Description: Specifies the preferred editor to use for viewing diffs.
Default: vscode
Example: "preferredEditor": "vscode"
telemetry (object)

Description: Configures logging and metrics collection for Gemini CLI. For more information, see Telemetry.
Default: {"enabled": false, "target": "local", "otlpEndpoint": "http://localhost:4317", "logPrompts": true}
Properties:
enabled (boolean): Whether or not telemetry is enabled.
target (string): The destination for collected telemetry. Supported values are local and gcp.
otlpEndpoint (string): The endpoint for the OTLP Exporter.
logPrompts (boolean): Whether or not to include the content of user prompts in the logs.
Example:
"telemetry": {
  "enabled": true,
  "target": "local",
  "otlpEndpoint": "http://localhost:16686",
  "logPrompts": false
}
usageStatisticsEnabled (boolean):

Description: Enables or disables the collection of usage statistics. See Usage Statistics for more information.
Default: true
Example:
"usageStatisticsEnabled": false
hideTips (boolean):

Description: Enables or disables helpful tips in the CLI interface.

Default: false

Example:

"hideTips": true
hideBanner (boolean):

Description: Enables or disables the startup banner (ASCII art logo) in the CLI interface.

Default: false

Example:

"hideBanner": true
maxSessionTurns (number):

Description: Sets the maximum number of turns for a session. If the session exceeds this limit, the CLI will stop processing and start a new chat.
Default: -1 (unlimited)
Example:
"maxSessionTurns": 10
summarizeToolOutput (object):

Description: Enables or disables the summarization of tool output. You can specify the token budget for the summarization using the tokenBudget setting.
Note: Currently only the run_shell_command tool is supported.
Default: {} (Disabled by default)
Example:
"summarizeToolOutput": {
  "run_shell_command": {
    "tokenBudget": 2000
  }
}
excludedProjectEnvVars (array of strings):

Description: Specifies environment variables that should be excluded from being loaded from project .env files. This prevents project-specific environment variables (like DEBUG=true) from interfering with gemini-cli behavior. Variables from .gemini/.env files are never excluded.
Default: ["DEBUG", "DEBUG_MODE"]
Example:
"excludedProjectEnvVars": ["DEBUG", "DEBUG_MODE", "NODE_ENV"]
includeDirectories (array of strings):

Description: Specifies an array of additional absolute or relative paths to include in the workspace context. Missing directories will be skipped with a warning by default. Paths can use ~ to refer to the user's home directory. This setting can be combined with the --include-directories command-line flag.
Default: []
Example:
"includeDirectories": [
  "/path/to/another/project",
  "../shared-library",
  "~/common-utils"
]
loadMemoryFromIncludeDirectories (boolean):

Description: Controls the behavior of the /memory refresh command. If set to true, GEMINI.md files should be loaded from all directories that are added. If set to false, GEMINI.md should only be loaded from the current directory.
Default: false
Example:
"loadMemoryFromIncludeDirectories": true
showLineNumbers (boolean):

Description: Controls whether line numbers are displayed in code blocks in the CLI output.
Default: true
Example:
"showLineNumbers": false
accessibility (object):

Description: Configures accessibility features for the CLI.
Properties:
screenReader (boolean): Enables screen reader mode, which adjusts the TUI for better compatibility with screen readers. This can also be enabled with the --screen-reader command-line flag, which will take precedence over the setting.
disableLoadingPhrases (boolean): Disables the display of loading phrases during operations.
Default: {"screenReader": false, "disableLoadingPhrases": false}
Example:
"accessibility": {
  "screenReader": true,
  "disableLoadingPhrases": true
}
Example settings.json:
{
  "theme": "GitHub",
  "sandbox": "docker",
  "toolDiscoveryCommand": "bin/get_tools",
  "toolCallCommand": "bin/call_tool",
  "mcpServers": {
    "mainServer": {
      "command": "bin/mcp_server.py"
    },
    "anotherServer": {
      "command": "node",
      "args": ["mcp_server.js", "--verbose"]
    }
  },
  "telemetry": {
    "enabled": true,
    "target": "local",
    "otlpEndpoint": "http://localhost:4317",
    "logPrompts": true
  },
  "usageStatisticsEnabled": true,
  "hideTips": false,
  "hideBanner": false,
  "maxSessionTurns": 10,
  "summarizeToolOutput": {
    "run_shell_command": {
      "tokenBudget": 100
    }
  },
  "excludedProjectEnvVars": ["DEBUG", "DEBUG_MODE", "NODE_ENV"],
  "includeDirectories": ["path/to/dir1", "~/path/to/dir2", "../path/to/dir3"],
  "loadMemoryFromIncludeDirectories": true
}
Shell history
The CLI keeps a history of shell commands you run. To avoid conflicts between different projects, this history is stored in a project-specific directory within your user's home folder.

Location: ~/.gemini/tmp/<project_hash>/shell_history
<project_hash> is a unique identifier generated from your project's root path.
The history is stored in a file named shell_history.
Environment variables and .env files
Environment variables are a common way to configure applications, especially for sensitive information like API keys or for settings that might change between environments. For authentication setup, see the Authentication documentation which covers all available authentication methods.

The CLI
