# Imperio Pro cheatsheet

This page provides a reference for commonly used Imperio Pro commands, options,
and parameters.

## CLI commands

| Command                             | Description                        | Example                                                        |
| ----------------------------------- | ---------------------------------- | -------------------------------------------------------------- |
| `imperio`                           | Start interactive REPL             | `imperio`                                                      |
| `imperio -p "query"`                | Query non-interactively            | `imperio -p "summarize README.md"`                             |
| `imperio "query"`                   | Query and continue interactively   | `imperio "explain this project"`                               |
| `cat file \| imperio`               | Process piped content              | `cat logs.txt \| imperio`<br>`Get-Content logs.txt \| imperio` |
| `imperio -i "query"`                | Execute and continue interactively | `imperio -i "What is the purpose of this project?"`            |
| `imperio -r "latest"`               | Continue most recent session       | `imperio -r "latest"`                                          |
| `imperio -r "latest" "query"`       | Continue session with a new prompt | `imperio -r "latest" "Check for type errors"`                  |
| `imperio -r "<session-id>" "query"` | Resume session by ID               | `imperio -r "abc123" "Finish this PR"`                         |
| `imperio update`                    | Update to latest version           | `imperio update`                                               |
| `imperio extensions`                | Manage extensions                  | See [Extensions Management](#extensions-management)            |
| `imperio mcp`                       | Configure MCP servers              | See [MCP Server Management](#mcp-server-management)            |

### Positional arguments

| Argument | Type              | Description                                                                                                |
| -------- | ----------------- | ---------------------------------------------------------------------------------------------------------- |
| `query`  | string (variadic) | Positional prompt. Defaults to interactive mode in a TTY. Use `-p/--prompt` for non-interactive execution. |

## Interactive commands

These commands are available within the interactive REPL.

| Command              | Description                                     |
| -------------------- | ----------------------------------------------- |
| `/skills reload`     | Reload discovered skills from disk              |
| `/agents reload`     | Reload the agent registry                       |
| `/commands list`     | List available custom slash commands            |
| `/commands reload`   | Reload custom slash commands                    |
| `/memory reload`     | Reload context files, including `IMPERIO.md` and legacy `GEMINI.md` |
| `/mcp reload`        | Restart and reload MCP servers                  |
| `/extensions reload` | Reload all active extensions                    |
| `/help`              | Show help for all commands                      |
| `/quit`              | Exit the interactive session                    |

## CLI Options

| Option                           | Alias | Type    | Default   | Description                                                                                                                                                            |
| -------------------------------- | ----- | ------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--debug`                        | `-d`  | boolean | `false`   | Run in debug mode with verbose logging                                                                                                                                 |
| `--version`                      | `-v`  | -       | -         | Show CLI version number and exit                                                                                                                                       |
| `--help`                         | `-h`  | -       | -         | Show help information                                                                                                                                                  |
| `--model`                        | `-m`  | string  | `auto`    | Model to use. See [Model Selection](#model-selection) for available values.                                                                                            |
| `--prompt`                       | `-p`  | string  | -         | Prompt text. Appended to stdin input if provided. Forces non-interactive mode.                                                                                         |
| `--prompt-interactive`           | `-i`  | string  | -         | Execute prompt and continue in interactive mode                                                                                                                        |
| `--worktree`                     | `-w`  | string  | -         | Start Imperio Pro in a new git worktree. If no name is provided, one is generated automatically. Requires `experimental.worktrees: true` in settings.                       |
| `--sandbox`                      | `-s`  | boolean | `false`   | Run in a sandboxed environment for safer execution                                                                                                                     |
| `--skip-trust`                   | -     | boolean | `false`   | Trust the current workspace for this session, skipping the folder trust check.                                                                                         |
| `--approval-mode`                | -     | string  | `default` | Approval mode for tool execution. Choices: `default`, `auto_edit`, `yolo`, `plan`                                                                                      |
| `--yolo`                         | `-y`  | boolean | `false`   | **Deprecated.** Auto-approve all actions. Use `--approval-mode=yolo` instead.                                                                                          |
| `--experimental-acp`             | -     | boolean | -         | Start in ACP (Agent Code Pilot) mode. **Experimental feature.**                                                                                                        |
| `--experimental-zed-integration` | -     | boolean | -         | Run in Zed editor integration mode. **Experimental feature.**                                                                                                          |
| `--allowed-mcp-server-names`     | -     | array   | -         | Allowed MCP server names (comma-separated or multiple flags)                                                                                                           |
| `--allowed-tools`                | -     | array   | -         | **Deprecated.** Use the [Policy Engine](../reference/policy-engine.md) instead. Tools that are allowed to run without confirmation (comma-separated or multiple flags) |
| `--extensions`                   | `-e`  | array   | -         | List of extensions to use. If not provided, all extensions are enabled (comma-separated or multiple flags)                                                             |
| `--list-extensions`              | `-l`  | boolean | -         | List all available extensions and exit                                                                                                                                 |
| `--resume`                       | `-r`  | string  | -         | Resume a previous session. Use `"latest"` for most recent or index number (for example `--resume 5`)                                                                   |
| `--list-sessions`                | -     | boolean | -         | List available sessions for the current project and exit                                                                                                               |
| `--delete-session`               | -     | string  | -         | Delete a session by index number (use `--list-sessions` to see available sessions)                                                                                     |
| `--include-directories`          | -     | array   | -         | Additional directories to include in the workspace (comma-separated or multiple flags)                                                                                 |
| `--screen-reader`                | -     | boolean | -         | Enable screen reader mode for accessibility                                                                                                                            |
| `--output-format`                | `-o`  | string  | `text`    | The format of the CLI output. Choices: `text`, `json`, `stream-json`                                                                                                   |

## Model selection

The `--model` (or `-m`) flag lets you specify which model to use. You can
use either model aliases (user-friendly names) or concrete model names.

### Model aliases

These are convenient shortcuts that map to specific models:

| Alias        | Resolves To                                | Description                                                                                                               |
| ------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `auto`       | `gemini-2.5-pro` or `gemini-3-pro-preview` | **Default.** Resolves to the preview model if preview features are enabled, otherwise resolves to the standard pro model. |
| `pro`        | `gemini-2.5-pro` or `gemini-3-pro-preview` | For complex reasoning tasks. Uses preview model if enabled.                                                               |
| `flash`      | `gemini-2.5-flash`                         | Fast, balanced model for most tasks.                                                                                      |
| `flash-lite` | `gemini-2.5-flash-lite`                    | Fastest model for simple tasks.                                                                                           |

## Extensions management

| Command                                             | Description                                  | Example                                                                         |
| --------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------- |
| `imperio extensions install <source>`               | Install extension from Git URL or local path | `imperio extensions install https://github.com/user/my-extension`               |
| `imperio extensions install <source> --ref <ref>`   | Install from specific branch/tag/commit      | `imperio extensions install https://github.com/user/my-extension --ref develop` |
| `imperio extensions install <source> --auto-update` | Install with auto-update enabled             | `imperio extensions install https://github.com/user/my-extension --auto-update` |
| `imperio extensions uninstall <name>`               | Uninstall one or more extensions             | `imperio extensions uninstall my-extension`                                     |
| `imperio extensions list`                           | List all installed extensions                | `imperio extensions list`                                                       |
| `imperio extensions update <name>`                  | Update a specific extension                  | `imperio extensions update my-extension`                                        |
| `imperio extensions update --all`                   | Update all extensions                        | `imperio extensions update --all`                                               |
| `imperio extensions enable <name>`                  | Enable an extension                          | `imperio extensions enable my-extension`                                        |
| `imperio extensions disable <name>`                 | Disable an extension                         | `imperio extensions disable my-extension`                                       |
| `imperio extensions link <path>`                    | Link local extension for development         | `imperio extensions link /path/to/extension`                                    |
| `imperio extensions new <path>`                     | Create new extension from template           | `imperio extensions new ./my-extension`                                         |
| `imperio extensions validate <path>`                | Validate extension structure                 | `imperio extensions validate ./my-extension`                                    |

See [Extensions Documentation](../extensions/index.md) for more details.

## MCP server management

| Command                                                        | Description                     | Example                                                                                               |
| -------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `imperio mcp add <name> <command>`                             | Add stdio-based MCP server      | `imperio mcp add github npx -y @modelcontextprotocol/server-github`                                   |
| `imperio mcp add <name> <url> --transport http`                | Add HTTP-based MCP server       | `imperio mcp add api-server http://localhost:3000 --transport http`                                   |
| `imperio mcp add <name> <command> --env KEY=value`             | Add with environment variables  | `imperio mcp add slack node server.js --env SLACK_TOKEN=xoxb-xxx`                                     |
| `imperio mcp add <name> <command> --scope user`                | Add with user scope             | `imperio mcp add db node db-server.js --scope user`                                                   |
| `imperio mcp add <name> <command> --include-tools tool1,tool2` | Add with specific tools         | `imperio mcp add github npx -y @modelcontextprotocol/server-github --include-tools list_repos,get_pr` |
| `imperio mcp remove <name>`                                    | Remove an MCP server            | `imperio mcp remove github`                                                                           |
| `imperio mcp list`                                             | List all configured MCP servers | `imperio mcp list`                                                                                    |

See [MCP Server Integration](../tools/mcp-server.md) for more details.

## Skills management

| Command                           | Description                           | Example                                            |
| --------------------------------- | ------------------------------------- | -------------------------------------------------- |
| `imperio skills list`             | List all discovered agent skills      | `imperio skills list`                              |
| `imperio skills install <source>` | Install skill from Git, path, or file | `imperio skills install https://github.com/u/repo` |
| `imperio skills link <path>`      | Link local agent skills via symlink   | `imperio skills link /path/to/my-skills`           |
| `imperio skills uninstall <name>` | Uninstall an agent skill              | `imperio skills uninstall my-skill`                |
| `imperio skills enable <name>`    | Enable an agent skill                 | `imperio skills enable my-skill`                   |
| `imperio skills disable <name>`   | Disable an agent skill                | `imperio skills disable my-skill`                  |
| `imperio skills enable --all`     | Enable all skills                     | `imperio skills enable --all`                      |
| `imperio skills disable --all`    | Disable all skills                    | `imperio skills disable --all`                     |

See [Agent Skills Documentation](./skills.md) for more details.
