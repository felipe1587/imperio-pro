# Imperio Pro on GitHub Actions

The `/setup-github` command adds a manual workflow and a slash command to the
current repository. The workflow calls the published Imperio Pro action and
downloads the prebuilt CLI bundle from the latest Imperio Pro GitHub release; it
does not install npm packages or build the CLI.

## Authentication

The example workflow currently uses the **legacy Google provider**. Before
running it, add a repository secret named `GEMINI_API_KEY` containing a Gemini
API key. This secret is not needed by the Império local provider; a hosted
GitHub runner also cannot reach a model server running only on your personal
machine.

The example workflow is manually dispatched and grants read-only repository
permissions by default. Update its permissions only when the task needs to
create branches, pull requests, or change issues.

The action accepts `imperio_pro_version` to pin a release tag instead of using
the latest release. It also supports Vertex AI / Code Assist through the Google
Cloud Workload Identity inputs documented in
[`run-imperio-pro/action.yml`](../.github/actions/run-imperio-pro/action.yml).
Those are legacy Google compatibility integrations.
