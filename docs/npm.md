# Package and installation guide

## Install the CLI

The official Imperio Pro command is published as `@imperio-pro/imperio-pro`. It
exposes the `imperio` executable. Use the same package for one-off or global
installation:

```sh
npx @imperio-pro/imperio-pro --help
npm install --global @imperio-pro/imperio-pro
```

The release registry is selected by the repository's release workflow settings.
Release workflows default to `https://registry.npmjs.org/`; setting
`NPM_REGISTRY_URL` or `NPM_REGISTRY_PUBLISH_URL` can override that destination.
The `dev` release path uses GitHub Packages. Public npm publishing uses the
GitHub Actions secrets `NPM_TOKEN_CORE`, `NPM_TOKEN_CLI`, and
`NPM_TOKEN_A2A_SERVER`; GitHub Packages uses `GITHUB_TOKEN`. For local
installation, npm must be able to read the configured registry for the
`@imperio-pro` scope. The former Google CLI package is a separate product and
does not install Imperio Pro.

## Workspace packages

The monorepo has seven workspaces. Release automation publishes the CLI, core,
and A2A server packages. The SDK and devtools are workspace packages used by the
repository; test utilities are private; the VS Code companion is distributed
through its extension marketplace.

| Package                               | Purpose                                      | Distribution           |
| ------------------------------------- | -------------------------------------------- | ---------------------- |
| `@imperio-pro/imperio-pro`            | User-facing CLI and `imperio` command        | Bundled npm release    |
| `@imperio-pro/imperio-pro-core`       | CLI runtime, providers, tools, configuration | npm release dependency |
| `@imperio-pro/imperio-pro-a2a-server` | A2A server executable                        | npm release            |
| `@imperio-pro/imperio-pro-sdk`        | SDK interfaces backed by core                | Workspace package      |
| `@imperio-pro/imperio-pro-devtools`   | Development tooling                          | Workspace package      |
| `@imperio-pro/imperio-pro-test-utils` | Shared test helpers                          | Private workspace only |
| `imperio-pro-vscode-ide-companion`    | VS Code companion extension                  | VS Code Marketplace    |

The CLI bundle contains its runtime dependencies. The core package keeps its
runtime dependency declarations for the A2A server and other consumers. Its
Google libraries are optional legacy-provider integrations, not core runtime
dependencies: `@google/genai`, `google-auth-library`, and `@google-cloud/*`
are declared as optional dependencies and are loaded only by the legacy
Google adapter (fail-closed when absent) for Gemini/Google Cloud auth,
logging, tracing, and storage. The Império provider itself needs none of
them. These dependencies are provider and cloud integrations, not a
dependency on the retired upstream CLI package.

## `@imperio-pro/imperio-pro`

This is the main package for Imperio Pro. It is responsible for the user
interface, command parsing, and all other user-facing functionality.

When this package is published, it is bundled into a single executable file.
This bundle includes all of the package's dependencies, including
`@imperio-pro/imperio-pro-core`. This means that whether a user installs the
package with `npm install -g @imperio-pro/imperio-pro` or runs it directly with
`npx @imperio-pro/imperio-pro`, they are using this single, self-contained
executable.

## `@imperio-pro/imperio-pro-core`

This package contains the core logic for interacting with the Imperio
provider layer. It is responsible for making API requests, handling
authentication, and managing the local cache.

This package is not bundled. When it is published, it is published as a standard
Node.js package with its own dependencies. This allows it to be used as a
standalone package in other projects, if needed. All transpiled js code in the
`dist` folder is included in the package.

## NPM workspaces

This project uses
[NPM Workspaces](https://docs.npmjs.com/cli/v10/using-npm/workspaces) to manage
the packages within this monorepo. This simplifies development by allowing us to
manage dependencies and run scripts across multiple packages from the root of
the project.

### How it works

The root `package.json` file defines the workspaces for this project:

```json
{
  "workspaces": ["packages/*"]
}
```

This tells NPM that any folder inside the `packages` directory is a separate
package that should be managed as part of the workspace.

### Benefits of workspaces

- **Simplified dependency management**: Running `npm install` from the root of
  the project will install all dependencies for all packages in the workspace
  and link them together. This means you don't need to run `npm install` in each
  package's directory.
- **Automatic linking**: Packages within the workspace can depend on each other.
  When you run `npm install`, NPM will automatically create symlinks between the
  packages. This means that when you make changes to one package, the changes
  are immediately available to other packages that depend on it.
- **Simplified script execution**: You can run scripts in any package from the
  root of the project using the `--workspace` flag. For example, to run the
  `build` script in the `cli` package, you can run
  `npm run build --workspace @imperio-pro/imperio-pro`.
