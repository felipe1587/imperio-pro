# Frequently asked questions (FAQ)

This page provides answers to common questions and solutions to frequent
problems encountered while using Imperio Pro.

## General issues

This section addresses common questions about Imperio Pro usage, security, and
troubleshooting general errors.

### Why can't I use third-party software like Claude Code, OpenClaw, or OpenCode with Imperio Pro?

Using third-party software, tools, or services to harvest or piggyback on Gemini
CLI's OAuth authentication to access our backend services is a direct violation
of our [applicable terms and policies](tos-privacy.md). Doing so bypasses our
intended authentication and security structures, and such actions may be grounds
for immediate suspension or termination of your account. Do not assume that
a Google account or Code Assist license authorizes this application's OAuth
integration. If you would like to use a third-party coding agent with Gemini,
the supported and secure method is to use a Vertex AI or Google AI Studio API
key unless Google has explicitly authorized the OAuth integration for that
application.

### Why am I getting an `API error: 429 - Resource exhausted`?

This error indicates that you have exceeded your API request limit. The Gemini
API has rate limits to prevent abuse and ensure fair usage.

To resolve this, you can:

- **Check your usage:** Review your API usage in the Google AI Studio or your
  Google Cloud project dashboard.
- **Optimize your prompts:** If you are making many requests in a short period,
  try to batch your prompts or introduce delays between requests.
- **Request a quota increase:** If you consistently need a higher limit, you can
  request a quota increase from Google.

### Why am I getting an `ERR_REQUIRE_ESM` error when running `npm run start`?

This error typically occurs in Node.js projects when there is a mismatch between
CommonJS and ES Modules.

This is often due to a misconfiguration in your `package.json` or
`tsconfig.json`. Ensure that:

1.  Your `package.json` has `"type": "module"`.
2.  Your `tsconfig.json` has `"module": "NodeNext"` or a compatible setting in
    the `compilerOptions`.

If the problem persists, try deleting your `node_modules` directory and
`package-lock.json` file, and then run `npm install` again.

### Why don't I see cached token counts in my stats output?

Cached token information is only displayed when cached tokens are being used.
This feature is available for API key users (Gemini API key or Google Cloud
Vertex AI) but not for OAuth users (such as Google Personal/Enterprise accounts
like Google Gmail or Google Workspace, respectively). This is because the Gemini
Code Assist API does not support cached content creation. You can still view
your total token usage using the `/stats` command in Imperio Pro.

## Installation and updates

### How do I check which version of Imperio Pro I'm currently running?

You can check your current Imperio Pro version using one of these methods:

- Run `imperio --version` or `imperio -v` from your terminal
- Check the globally installed version using your package manager:
  - npm: `npm list -g @imperio-pro/imperio-pro`
  - pnpm: `pnpm list -g @imperio-pro/imperio-pro`
  - yarn: `yarn global list @imperio-pro/imperio-pro`
  - bun: `bun pm ls -g @imperio-pro/imperio-pro`
  - homebrew: `brew list --versions imperio-pro`
- Inside an active Imperio Pro session, use the `/about` command

### How do I update Imperio Pro to the latest version?

If you installed it globally via `npm`, update it using the command
`npm install -g @imperio-pro/imperio-pro@latest`. If you compiled it from
source, pull the latest changes from the repository, and then rebuild using the
command `npm run build`.

## Platform-specific issues

### Why does the CLI crash on Windows when I run a command like `chmod +x`?

Commands like `chmod` are specific to Unix-like operating systems (Linux,
macOS). They are not available on Windows by default.

To resolve this, you can:

- **Use Windows-equivalent commands:** Instead of `chmod`, you can use `icacls`
  to modify file permissions on Windows.
- **Use a compatibility layer:** Tools like Git Bash or Windows Subsystem for
  Linux (WSL) provide a Unix-like environment on Windows where these commands
  will work.

## Configuration

### How do I configure my `GOOGLE_CLOUD_PROJECT`?

You can configure your Google Cloud Project ID using an environment variable.

Set the `GOOGLE_CLOUD_PROJECT` environment variable in your shell:

**macOS/Linux**

```bash
export GOOGLE_CLOUD_PROJECT="your-project-id"
```

**Windows (PowerShell)**

```powershell
$env:GOOGLE_CLOUD_PROJECT="your-project-id"
```

To make this setting permanent, add this line to your shell's startup file (for
example, `~/.bashrc`, `~/.zshrc`).

### What is the best way to store my API keys securely?

Exposing API keys in scripts or checking them into source control is a security
risk.

To store your API keys securely, you can:

- **Use a `.env` file:** Create a `.env` file in your project's `.imperio-pro`
  directory (`.imperio-pro/.env`) and store your keys there. Imperio Pro will
  automatically load these variables.
- **Use your system's keyring:** For the most secure storage, use your operating
  system's secret management tool (like macOS Keychain, Windows Credential
  Manager, or a secret manager on Linux). You can then have your scripts or
  environment load the key from the secure storage at runtime.

### Where are Imperio Pro configuration and settings files stored?

Imperio Pro configuration is stored in two `settings.json` files:

1.  In your home directory: `~/.imperio-pro/settings.json`.
2.  In your project's root directory: `./.imperio-pro/settings.json`.

Refer to [Imperio Pro Configuration](../reference/configuration.md) for more
details.

## Google subscriptions and Code Assist availability

### Can I rely on Google AI Pro/Ultra or Gemini Code Assist for individuals for Imperio Pro requests?

Do not rely on consumer Google sign-in quotas as an available Imperio Pro route
without current provider confirmation. Google announced that, starting June 18,
2026, Gemini CLI and Gemini Code Assist IDE extensions stopped serving requests
for individual consumer accounts, including Google AI Pro and Google AI Ultra.
Imperio Pro's Code Assist integration uses Google's Code Assist service, so the
historic consumer quota claims below have been removed pending confirmation of
current eligibility.

For individual use, prefer a Gemini API key or Vertex AI authentication. Gemini
Code Assist Standard and Enterprise have a separate deprecation schedule; check
the official [consumer-account deprecation notice](https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals)
before assuming an account or license is supported.

### Where can I manage my Google AI Pro or Google AI Ultra subscription?

Manage the subscription in your [Google subscription settings](https://one.google.com).
Having an active subscription does not by itself confirm that it is eligible for
the Imperio Pro Code Assist authentication path.

### Where can I find the applicable privacy terms?

For Code Assist usage, consult Google's
[Gemini Code Assist terms and privacy notices](https://developers.google.com/gemini-code-assist/resources/privacy-notices).
These terms do not establish that a consumer subscription remains eligible for
Imperio Pro requests; confirm the supported authentication path separately.

### What if my account is Gemini Code Assist Standard or Enterprise?

Standard and Enterprise use a separate schedule from consumer accounts. Confirm
current license eligibility and applicable quotas in Google's
[Code Assist quotas and limits](https://developers.google.com/gemini-code-assist/resources/quotas)
documentation before relying on a specific request limit.

## Not seeing your question?

Search the
[Imperio Pro Q&A discussions on GitHub](https://github.com/imperio-pro/imperio-pro/discussions/categories/q-a)
or
[start a new discussion on GitHub](https://github.com/imperio-pro/imperio-pro/discussions/new?category=q-a)
