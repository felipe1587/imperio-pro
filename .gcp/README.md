# Imperio Pro Cloud Build images

The development and release build configurations use the project-local image
`us-west1-docker.pkg.dev/$PROJECT_ID/imperio-pro/imperio-pro-code-builder:node20-docker26.1.3`.
This keeps their builder image in the Artifact Registry project that runs the
Cloud Build job instead of depending on the Gemini CLI project's private image.

## First-time setup

Create the `imperio-pro` Docker repository in Artifact Registry in `us-west1`
for the Google Cloud project that owns these builds. Ensure the Cloud Build
service account can read and write that repository. Then, from the repository
root, submit `.gcp/bootstrap-builder.yml` once to build and publish the
project-local builder image. After bootstrap succeeds, the regular development
and release Cloud Build configurations can use it.

The bootstrap uses Google's public Cloud Build Docker builder and builds the
custom image from `.gcp/Dockerfile.imperio-pro-code-builder`.
