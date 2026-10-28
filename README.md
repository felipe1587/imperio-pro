# Imperio Pro

[![Imperio Pro CI](https://github.com/imperio-pro/imperio-pro/actions/workflows/ci.yml/badge.svg)](https://github.com/imperio-pro/imperio-pro/actions/workflows/ci.yml)
[![Imperio Pro E2E (Chained)](https://github.com/imperio-pro/imperio-pro/actions/workflows/chained_e2e.yml/badge.svg)](https://github.com/imperio-pro/imperio-pro/actions/workflows/chained_e2e.yml)
[![Version](https://img.shields.io/npm/v/@imperio-pro/imperio-pro)](https://www.npmjs.com/package/@imperio-pro/imperio-pro)
[![License](https://img.shields.io/github/license/imperio-pro/imperio-pro)](https://github.com/imperio-pro/imperio-pro/blob/main/LICENSE)
[![View Code Wiki](https://assets.codewiki.google/readme-badge/static.svg)](https://codewiki.google/github.com/imperio-pro/imperio-pro?utm_source=badge&utm_medium=github&utm_campaign=github.com/imperio-pro/imperio-pro)

![Logo original Imperio Pro — Felipe1587](docs/assets/imperio-pro-logo.svg)

Imperio Pro is an independent, open-source AI agent for software development.
It helps you understand and modify codebases, generate and review code, automate
engineering workflows, and connect capabilities through configurable model and
tool integrations. Imperio Pro is the product identity; external providers are
integrations, not separate editions of the project.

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

## 🔐 Authentication Options

Choose the authentication method that best fits your needs.

> [!IMPORTANT]
> Google announced that, starting June 18, 2026, Gemini CLI and Gemini Code
> Assist IDE extensions stopped serving requests for consumer accounts,
> including individual, Google AI Pro, and Google AI Ultra tiers. For individual
> use, prefer a Gemini API key or Vertex AI. Google sign-in should be used
> only if Google has explicitly authorized this application's OAuth integration
> and the account is eligible; a Standard/Enterprise license alone does not
> establish that authorization. See the [official consumer deprecation notice](https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals).

### Option 1: Sign in with Google (eligible Code Assist organization accounts)

#### When using an eligible paid Code Assist license from your organization, remember to set the Google Cloud Project

```bash
# Set your Google Cloud Project
export GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"
imperio
```

### Option 2: Gemini API Key

**✨ Best for:** Developers who need specific model control or paid tier access

**Benefits:**

- **Model selection**: Choose specific Gemini models
- **Usage-based billing**: Upgrade for higher limits when needed

```bash
# Get your key from https://aistudio.google.com/apikey
export GEMINI_API_KEY="YOUR_API_KEY"
imperio
```

### Option 3: Vertex AI

**✨ Best for:** Enterprise teams and production workloads

**Benefits:**

- **Enterprise features**: Advanced security and compliance
- **Scalable**: Higher rate limits with billing account
- **Integration**: Works with existing Google Cloud infrastructure

```bash
# Get your key from Google Cloud Console
export GOOGLE_API_KEY="YOUR_API_KEY"
export GOOGLE_GENAI_USE_VERTEXAI=true
imperio
```

For Google Workspace accounts and other authentication methods, see the
[authentication guide](docs/get-started/authentication.mdx).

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
imperio -m gemini-2.5-flash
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
- [**Context Files (IMPERIO.md)**](docs/cli/imperio-context.md) - Provide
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

Configure MCP servers in `~/.imperio-pro/settings.json` to extend Imperio Pro with
custom tools. This path is retained for compatibility with existing installations;
workspace-level MCP settings can be stored in `.imperio-pro/settings.json`:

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
