# Imperio Pro

[![Imperio Pro CI](https://github.com/imperio-pro/imperio-pro/actions/workflows/ci.yml/badge.svg)](https://github.com/imperio-pro/imperio-pro/actions/workflows/ci.yml)
[![Imperio Pro E2E (Chained)](https://github.com/imperio-pro/imperio-pro/actions/workflows/chained_e2e.yml/badge.svg)](https://github.com/imperio-pro/imperio-pro/actions/workflows/chained_e2e.yml)
[![Version](https://img.shields.io/npm/v/@imperio-pro/imperio-pro)](https://www.npmjs.com/package/@imperio-pro/imperio-pro)
[![License](https://img.shields.io/github/license/imperio-pro/imperio-pro)](https://github.com/imperio-pro/imperio-pro/blob/main/LICENSE)
[![View Code Wiki](https://assets.codewiki.google/readme-badge/static.svg)](https://codewiki.google/github.com/imperio-pro/imperio-pro?utm_source=badge&utm_medium=github&utm_campaign=github.com/imperio-pro/imperio-pro)

<p align="center">
  <img src="docs/assets/imperio-pro-logo.svg" alt="Imperio Pro — AI Coding Agent" width="100%" />
</p>

Imperio Pro is an open-source AI coding agent that runs from your terminal. Its
new local provider connects to an Ollama-compatible model server on your machine,
without requiring a cloud API key. Google/Gemini authentication remains available
only as a compatibility path while the provider migration is completed.

Learn all about Imperio Pro in our [documentation](docs/index.md).

## 📦 Installation

See
[Imperio Pro installation, execution, and releases](docs/get-started/installation.mdx)
for recommended system specifications and a detailed installation guide.

> **Publication status:** `@imperio-pro/imperio-pro` is not available from the
> public npm registry yet. The npm and `npx` commands below are the intended
> official install commands and will work after the first package release.

### Quick Install

#### Run instantly with npx

```bash
# Using npx (no installation required)
npx @imperio-pro/imperio-pro
```

#### Install globally with npm

```bash
npm install -g @imperio-pro/imperio-pro
```

#### Install with Anaconda (for restricted environments)

```bash
# Create and activate a new environment
conda create -y -n imperio_env -c conda-forge nodejs
conda activate imperio_env

# Install Imperio Pro globally via npm (inside the environment)
npm install -g @imperio-pro/imperio-pro
```

## Release Channels

See [Releases](docs/changelogs/index.md) for more details.

### Preview

New preview releases will be published each week at UTC 23:59 on Tuesdays. These
releases will not have been fully vetted and may contain regressions or other
outstanding issues. Please help us test and install with `preview` tag.

```bash
npm install -g @imperio-pro/imperio-pro@preview
```

### Stable

- New stable releases will be published each week at UTC 20:00 on Tuesdays, this
  will be the full promotion of last week's `preview` release + any bug fixes
  and validations. Use `latest` tag.

```bash
npm install -g @imperio-pro/imperio-pro@latest
```

### Nightly

- New releases will be published each day at UTC 00:00. This will be all changes
  from the main branch as represented at time of release. It should be assumed
  there are pending validations and issues. Use `nightly` tag.

```bash
npm install -g @imperio-pro/imperio-pro@nightly
```

## 📋 Key Features

### Code Understanding & Generation

- Query and edit large codebases
- Generate new apps from PDFs, images, or sketches using multimodal capabilities
- Debug issues and troubleshoot with natural language

### Automation & Integration

- Automate operational tasks like querying pull requests or handling complex
  rebases
- Use MCP servers to connect new capabilities, including
  [media generation with Imagen, Veo or Lyria](https://github.com/GoogleCloudPlatform/vertex-ai-creative-studio/tree/main/experiments/mcp-genmedia)
- Run non-interactively in scripts for workflow automation

## 🔐 Provider and authentication

### Local provider (recommended)

The Império provider connects to an Ollama-compatible local model server. It
does not read Google/Gemini credentials and does not silently fall back to a
cloud provider if the local server is unavailable.

Start your local model server, then select the provider explicitly:

```bash
export IMPERIO_PROVIDER="imperio-local"
export IMPERIO_LOCAL_BASE_URL="http://127.0.0.1:11434"
export IMPERIO_LOCAL_MODEL="YOUR_LOCAL_MODEL"
imperio
```

The default local endpoint is `http://127.0.0.1:11434`. The model name must
match a model available on your local server. Remote endpoints are rejected
unless explicitly enabled with `IMPERIO_LOCAL_ALLOW_REMOTE=true`.

### Legacy Google compatibility

Google OAuth, Gemini API key, and Vertex AI remain in the isolated legacy
adapter for existing users during the migration. They are not the Império local
provider. To explicitly select the compatibility adapter, set
`IMPERIO_PROVIDER="legacy-google"` and configure the corresponding legacy
credentials. See the
[authentication guide](docs/get-started/authentication.mdx) for details.

## 🚀 Getting Started

### Basic Usage

#### Start in current directory

```bash
imperio
```

#### Include multiple directories

```bash
imperio --include-directories ../lib,../docs
```

#### Use specific model

```bash
imperio -m YOUR_LOCAL_MODEL
```

#### Non-interactive mode for scripts

Get a simple text response:

```bash
imperio -p "Explain the architecture of this codebase"
```

For more advanced scripting, including how to parse JSON and handle errors, use
the `--output-format json` flag to get structured output:

```bash
imperio -p "Explain the architecture of this codebase" --output-format json
```

For real-time event streaming (useful for monitoring long-running operations),
use `--output-format stream-json` to get newline-delimited JSON events:

```bash
imperio -p "Run tests and deploy" --output-format stream-json
```

### Quick Examples

#### Start a new project

```bash
cd new-project/
imperio
> Write me a Discord bot that answers questions using a FAQ.md file I will provide
```

#### Analyze existing code

```bash
git clone https://github.com/imperio-pro/imperio-pro
cd imperio-pro
imperio
> Give me a summary of all of the changes that went in yesterday
```

## 📚 Documentation

### Getting Started

- [**Quickstart Guide**](docs/get-started/index.md) - Get up and running
  quickly.
- [**Authentication Setup**](docs/get-started/authentication.mdx) - Detailed
  auth configuration.
- [**Configuration Guide**](docs/reference/configuration.md) - Settings and
  customization.
- [**Keyboard Shortcuts**](docs/reference/keyboard-shortcuts.md) - Productivity
  tips.

### Core Features

- [**Commands Reference**](docs/reference/commands.md) - All slash commands
  (`/help`, `/chat`, etc).
- [**Custom Commands**](docs/cli/custom-commands.md) - Create your own reusable
  commands.
- [**Context Files (GEMINI.md)**](docs/cli/imperio-context.md) - Provide
  persistent context to Imperio Pro.
- [**Checkpointing**](docs/cli/checkpointing.md) - Save and resume
  conversations.
- [**Token Caching**](docs/cli/token-caching.md) - Optimize token usage.

### Tools & Extensions

- [**Built-in Tools Overview**](docs/reference/tools.md)
  - [File System Operations](docs/tools/file-system.md)
  - [Shell Commands](docs/tools/shell.md)
  - [Web Fetch & Search](docs/tools/web-fetch.md)
- [**MCP Server Integration**](docs/tools/mcp-server.md) - Extend with custom
  tools.
- [**Custom Extensions**](docs/extensions/writing-extensions.md) - Build and
  share your own commands.

### Advanced Topics

- [**Headless Mode (Scripting)**](docs/cli/headless.md) - Use Imperio Pro in
  automated workflows.
- [**IDE Integration**](docs/ide-integration/index.md) - VS Code companion.
- [**Sandboxing & Security**](docs/cli/sandbox.md) - Safe execution
  environments.
- [**Trusted Folders**](docs/cli/trusted-folders.md) - Control execution
  policies by folder.
- [**Enterprise Guide**](docs/cli/enterprise.md) - Deploy and manage in a
  corporate environment.
- [**Telemetry & Monitoring**](docs/cli/telemetry.md) - Usage tracking.
- [**Tools reference**](docs/reference/tools.md) - Built-in tools overview.
- [**Local development**](docs/local-development.md) - Local development
  tooling.

### Troubleshooting & Support

- [**Troubleshooting Guide**](docs/resources/troubleshooting.md) - Common issues
  and solutions.
- [**FAQ**](docs/resources/faq.md) - Frequently asked questions.
- Use `/bug` command to report issues directly from the CLI.

### Using MCP Servers

Configure MCP servers in `~/.gemini/settings.json` to extend Imperio Pro with
custom tools. This path is retained for compatibility with existing installations;
workspace-level MCP settings can be stored in `.gemini/settings.json`:

```text
> @github List my open pull requests
> @slack Send a summary of today's commits to #dev channel
> @database Run a query to find inactive users
```

See the [MCP Server Integration guide](docs/tools/mcp-server.md) for setup
instructions.

## 🤝 Contributing

We welcome contributions! Imperio Pro is fully open source (Apache 2.0), and we
encourage the community to:

- Report bugs and suggest features.
- Improve documentation.
- Submit code improvements.
- Share your MCP servers and extensions.

See our [Contributing Guide](./CONTRIBUTING.md) for development setup, coding
standards, and how to submit pull requests.

Check our [Official Roadmap](https://github.com/orgs/imperio-pro/projects/11)
for planned features and priorities.

## 📖 Resources

Learn the basics.

- **[Official Roadmap](./ROADMAP.md)** - See what's coming next.
- **[Changelog](docs/changelogs/index.md)** - See recent notable updates.
- **[NPM Package](https://www.npmjs.com/package/@imperio-pro/imperio-pro)** -
  Package registry.
- **[GitHub Issues](https://github.com/imperio-pro/imperio-pro/issues)** -
  Report bugs or request features.
- **[Security Advisories](https://github.com/imperio-pro/imperio-pro/security/advisories)** -
  Security updates.

### Uninstall

See the [Uninstall Guide](docs/resources/uninstall.md) for removal instructions.

## 📄 Legal

- **License**: [Apache License 2.0](LICENSE)
- **Terms of Service**: [Terms & Privacy](docs/resources/tos-privacy.md)
- **Security**: [Security Policy](SECURITY.md)

<p align="left">
 <a href="https://www.star-history.com/imperio-pro/imperio-pro">
  <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/badge?repo=imperio-pro/imperio-pro&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/badge?repo=imperio-pro/imperio-pro" />
   <img alt="Star History Rank" src="https://api.star-history.com/badge?repo=imperio-pro/imperio-pro" />
  </picture>
 </a>
</p>

---

<p align="center">
  Built by the Imperio Pro community
</p>

## 🎬 Vídeo de apresentação

Assista ao vídeo de apresentação do Imperio Pro:

<video controls width="100%" src="./imperio-reference%281%29-2.mp4">
  Seu navegador não oferece suporte à reprodução de vídeo. [Abra o vídeo](./imperio-reference%281%29-2.mp4).
</video>

[📽️ Abrir vídeo MP4](./imperio-reference%281%29-2.mp4)
