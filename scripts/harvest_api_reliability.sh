#!/bin/bash

# API Reliability Harvester
# -------------------------------
# This script gathers data about 500 API errors encountered during evaluation runs
# (eval.yml) from GitHub Actions. It is used to analyze developer friction caused 
# by transient API failures.
#
# Usage:
#   ./scripts/harvest_api_reliability.sh [SINCE] [LIMIT] [BRANCH]
#
# Examples:
#   ./scripts/harvest_api_reliability.sh           # Last 7 days, all branches
#   ./scripts/harvest_api_reliability.sh 14d 500   # Last 14 days, limit 500
#   ./scripts/harvest_api_reliability.sh 2026-03-01 100 my-branch # Specific date and branch
#
# Prerequisites:
#   - GitHub CLI (gh) installed and authenticated (`gh auth login`)
#   - jq installed

set -uo pipefail

if (( $# > 3 )); then
    echo "❌ Error: too many arguments (expected [SINCE] [LIMIT] [BRANCH])." >&2
    exit 1
fi

os_type="$(uname || true)"
TODAY="$(date -u +%Y-%m-%d)" || { echo "❌ Error: could not determine today's date." >&2; exit 1; }

# Arguments & Defaults. An unrecognized SINCE is an error, not a silent
# fallback to 7 days: a typo must not harvest the wrong window and report
# success.
if [[ -n "${1:-}" && "${1}" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then
    SINCE="${1}"
    # The shape alone accepts 2026-02-30; round-trip through date to require
    # a real calendar date, and refuse future dates (they harvest nothing
    # and would report a false "no data" success).
    if [[ "${os_type}" == "darwin"* ]]; then
        ROUNDTRIP="$(date -u -j -f %Y-%m-%d "${SINCE}" +%Y-%m-%d 2>/dev/null || true)"
    else
        ROUNDTRIP="$(date -u -d "${SINCE}" +%Y-%m-%d 2>/dev/null || true)"
    fi
    if [[ "${ROUNDTRIP}" != "${SINCE}" ]]; then
        echo "❌ Error: invalid SINCE '${1}' (not a real calendar date)." >&2
        exit 1
    fi
    if [[ "${SINCE}" > "${TODAY}" ]]; then
        echo "❌ Error: invalid SINCE '${1}' (in the future)." >&2
        exit 1
    fi
elif [[ -n "${1:-}" && "${1}" =~ ^([0-9]+)d$ ]]; then
    DAYS="${BASH_REMATCH[1]}"
    if (( ${#DAYS} > 10 || 10#${DAYS} > 3650 )); then
        echo "❌ Error: invalid SINCE '${1}' (more than 3650 days ago)." >&2
        exit 1
    fi
    DAYS=$((10#${DAYS}))
    if [[ "${os_type}" == "darwin"* ]]; then
        SINCE=$(date -u -v-"${DAYS}"d +%Y-%m-%d) || { echo "❌ Error: could not compute SINCE." >&2; exit 1; }
    else
        SINCE=$(date -u -d "${DAYS} days ago" +%Y-%m-%d) || { echo "❌ Error: could not compute SINCE." >&2; exit 1; }
    fi
elif [[ -n "${1:-}" ]]; then
    echo "❌ Error: invalid SINCE '${1}' (expected YYYY-MM-DD or <N>d)." >&2
    exit 1
else
    # Default to 7 days ago in YYYY-MM-DD format (UTC)
    if [[ "${os_type}" == "darwin"* ]]; then
        SINCE=$(date -u -v-7d +%Y-%m-%d) || { echo "❌ Error: could not compute SINCE." >&2; exit 1; }
    else
        SINCE=$(date -u -d "7 days ago" +%Y-%m-%d) || { echo "❌ Error: could not compute SINCE." >&2; exit 1; }
    fi
fi

LIMIT=${2:-300}
BRANCH=${3:-""}
if [[ ! "${LIMIT}" =~ ^[0-9]+$ ]] || (( ${#LIMIT} > 10 || 10#${LIMIT} < 1 || 10#${LIMIT} > 1000 )); then
    echo "❌ Error: invalid LIMIT '${LIMIT}' (expected an integer between 1 and 1000)." >&2
    exit 1
fi
LIMIT=$((10#${LIMIT}))
if [[ -n "${BRANCH}" && ( ! "${BRANCH}" =~ ^[A-Za-z0-9][A-Za-z0-9._/-]*$ || "${BRANCH}" == *".."* || "${BRANCH}" == */ || "${BRANCH}" == *.lock ) ]]; then
    echo "❌ Error: invalid BRANCH '${BRANCH}'." >&2
    exit 1
fi
WORKFLOWS=("Testing: E2E (Chained)" "Evals: Nightly")
MERGED_FILE="api-reliability-summary.jsonl"

# A failed mktemp must stop the harvest: an empty DEST_DIR would download
# artifacts into "/<run-id>" and still report success.
if ! DEST_DIR="$(mktemp -d -t imperio-reliability-XXXXXX)" || [[ -z "${DEST_DIR}" || ! -d "${DEST_DIR}" ]]; then
    echo "❌ Error: could not create a temporary directory." >&2
    exit 1
fi

# Ensure cleanup on exit
trap 'rm -rf "${DEST_DIR}"' EXIT

if ! command -v gh &> /dev/null; then
    echo "❌ Error: GitHub CLI (gh) is not installed." >&2
    exit 1
fi

if ! command -v jq &> /dev/null; then
    echo "❌ Error: jq is not installed." >&2
    exit 1
fi

# Clean start. A pre-existing directory or symlink at the output path must
# not turn appends into silent no-ops reported as "no data".
if [[ -L "${MERGED_FILE}" ]] || [[ -e "${MERGED_FILE}" && ! -f "${MERGED_FILE}" ]]; then
    echo "❌ Error: ${MERGED_FILE} exists and is not a regular file; refusing to overwrite it." >&2
    exit 1
fi
if ! rm -f "${MERGED_FILE}" || ! : > "${MERGED_FILE}"; then
    echo "❌ Error: could not create ${MERGED_FILE}." >&2
    exit 1
fi

# gh run list --created expects a date (YYYY-MM-DD) or a range
CREATED_QUERY=">=${SINCE}"

for WORKFLOW in "${WORKFLOWS[@]}"; do
    echo "🔍 Fetching runs for '${WORKFLOW}' created since ${SINCE} (max ${LIMIT} runs, branch: ${BRANCH:-all})..."

    # Construct arguments for gh run list
    GH_ARGS=("--workflow" "${WORKFLOW}" "--created" "${CREATED_QUERY}" "--limit" "${LIMIT}" "--json" "databaseId" "--jq" ".[].databaseId")
    if [[ -n "${BRANCH}" ]]; then
        GH_ARGS+=("--branch" "${BRANCH}")
    fi

    if ! RUN_IDS=$(gh run list "${GH_ARGS[@]}"); then
        echo "❌ Failed to fetch runs for '${WORKFLOW}'. Please check 'gh auth status' and permissions." >&2
        exit 1
    fi

    if [[ -z "${RUN_IDS}" ]]; then
        echo "📭 No runs found for workflow '${WORKFLOW}' since ${SINCE}."
        continue
    fi

    for ID in ${RUN_IDS}; do
        if [[ ! "${ID}" =~ ^[0-9]+$ ]]; then
            echo "❌ Error: unexpected run id '${ID}' from gh." >&2
            exit 1
        fi
        # Download artifacts named 'eval-logs-*'. Many older runs have no
        # artifacts, which is fine; any other failure (auth, rate limit,
        # network) must not be reported as "no data" with exit 0.
        DOWNLOAD_ERR="${DEST_DIR}/download-${ID}.err"
        if ! gh run download "${ID}" -p "eval-logs-*" -D "${DEST_DIR}/${ID}" 2>"${DOWNLOAD_ERR}" >/dev/null; then
            if grep -qi "no artifacts" "${DOWNLOAD_ERR}"; then
                continue
            fi
            echo "❌ Failed to download artifacts for run ${ID}:" >&2
            cat "${DOWNLOAD_ERR}" >&2
            exit 1
        fi

        # Append to master log
        # Use find to locate api-reliability.jsonl in any subdirectory of $DEST_DIR/$ID
        if ! find "${DEST_DIR}/${ID}" -type f -name "api-reliability.jsonl" -exec cat {} + >> "${MERGED_FILE}"; then
            echo "❌ Error: failed to merge reliability data from run ${ID}." >&2
            exit 1
        fi
    done
done

if [[ ! -s "${MERGED_FILE}" ]]; then
    echo "📭 No reliability data found in the retrieved logs."
    exit 0
fi

echo -e "\n✅ Harvest Complete! Data merged into: ${MERGED_FILE}"
echo "------------------------------------------------"
echo "📊 API Reliability Summary (Since ${SINCE})"
echo "------------------------------------------------"

if ! jq -s '
  group_by(.model) | map({
    model: .[0].model,
    "500s": (map(select(.errorCode == "500")) | length),
    "503s": (map(select(.errorCode == "503")) | length),
    retries: (map(select(.status == "RETRY")) | length),
    skips: (map(select(.status == "SKIP")) | length)
  })' "${MERGED_FILE}"; then
    echo "❌ Error: failed to summarize ${MERGED_FILE} (invalid JSON lines?)." >&2
    exit 1
fi

# shellcheck disable=SC2312
echo -e "\n💡 Total events captured: $(grep -c '' "${MERGED_FILE}" || true)"
