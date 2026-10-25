# Imperio Pro on GitHub Actions

The `/setup-github` command adds a manual workflow and a slash command to the
current repository. The workflow calls the published Imperio Pro action and
downloads the prebuilt CLI bundle from the latest Imperio Pro GitHub release; it
does not install npm packages or build the CLI.

Before running the workflow, add a repository secret named `GEMINI_API_KEY`. The
example workflow is manually dispatched and grants read-only repository
permissions by default. Update its permissions only when the task needs to
create branches, pull requests, or change issues.

The action accepts `imperio_pro_version` to pin a release tag instead of using
the latest release. It also supports Vertex AI / Code Assist through the Google
Cloud Workload Identity inputs documented in
[`run-imperio-pro/action.yml`](../.github/actions/run-imperio-pro/action.yml).
