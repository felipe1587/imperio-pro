#!/usr/bin/env bash
set -euo pipefail

export IMPERIO_PRO_TRUST_WORKSPACE="${IMPERIO_PRO_TRUST_WORKSPACE:-true}"
export SURFACE='GitHub'

RUNNER_TEMP="${RUNNER_TEMP:-${TMPDIR:-/tmp}}"
IMPERIO_PROMPT="${IMPERIO_PROMPT:-}"
bundle_dir="${RUNNER_TEMP}/imperio-pro-cli"
artifact_dir="${RUNNER_TEMP}/imperio-pro-artifacts"
stdout_file="${RUNNER_TEMP}/imperio-pro-stdout.json"
stderr_file="${RUNNER_TEMP}/imperio-pro-stderr.log"
archive="${RUNNER_TEMP}/imperio-pro-bundle.zip"

mkdir -p "${bundle_dir}" "${artifact_dir}" .imperio

if [[ -n "${IMPERIO_SETTINGS:-}" ]]; then
  # shellcheck disable=SC2016 # JS template literal, not shell expansion
  node --input-type=module -e '
    import fs from "node:fs";
    const settings = JSON.parse(process.env.IMPERIO_SETTINGS);
    if (!settings || Array.isArray(settings) || typeof settings !== "object") {
      throw new Error("settings input must be a JSON object");
    }
    fs.writeFileSync(".imperio/settings.json", `${JSON.stringify(settings, null, 2)}\n`);
  '
fi

if [[ "${IMPERIO_VERSION:-latest}" == "latest" ]]; then
  release_url="https://github.com/imperio-pro/imperio-pro/releases/latest/download/imperio-pro-bundle.zip"
else
  release_tag="${IMPERIO_VERSION}"
  [[ "${release_tag}" == v* ]] || release_tag="v${release_tag}"
  release_url="https://github.com/imperio-pro/imperio-pro/releases/download/${release_tag}/imperio-pro-bundle.zip"
fi

echo "Downloading Imperio Pro release bundle: ${release_url}"
curl --fail --location --retry 3 --silent --show-error "${release_url}" --output "${archive}"
unzip -q -o "${archive}" -d "${bundle_dir}"
cli="${bundle_dir}/imperio.js"
if [[ ! -f "${cli}" ]]; then
  echo "Imperio Pro release bundle does not contain imperio.js" >&2
  exit 1
fi

set +e
node "${cli}" --yolo --prompt "${IMPERIO_PROMPT}" --output-format json >"${stdout_file}" 2>"${stderr_file}"
cli_status=$?
set -e

cp "${stdout_file}" "${artifact_dir}/stdout.json"
cp "${stderr_file}" "${artifact_dir}/stderr.log"
if [[ -f .imperio/telemetry.log ]]; then
  cp .imperio/telemetry.log "${artifact_dir}/telemetry.log"
fi

IMPERIO_STDOUT_FILE="${stdout_file}" IMPERIO_STDERR_FILE="${stderr_file}" node <<'NODE'
const fs = require('node:fs');
const crypto = require('node:crypto');
let stdout = fs.readFileSync(process.env.IMPERIO_STDOUT_FILE, 'utf8');
let stderr = fs.readFileSync(process.env.IMPERIO_STDERR_FILE, 'utf8');
try {
  const parsed = JSON.parse(stdout);
  stdout = typeof parsed.response === 'string' ? parsed.response : '';
  if (parsed.error) stderr = JSON.stringify(parsed.error);
} catch {}
const marker = `IMPERIO_${crypto.randomUUID()}`;
fs.appendFileSync(process.env.GITHUB_OUTPUT, `summary<<${marker}\n${stdout}\n${marker}\nerror<<${marker}\n${stderr}\n${marker}\n`);
if (process.env.GITHUB_STEP_SUMMARY && stdout) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Imperio Pro response\n\n${stdout}\n`);
}
NODE

if [[ "${cli_status}" -ne 0 ]]; then
  echo "Imperio Pro exited with status ${cli_status}." >&2
  cat "${stderr_file}" >&2
  exit "${cli_status}"
fi
