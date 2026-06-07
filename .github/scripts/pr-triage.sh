#!/usr/bin/env bash

# SPDX-License-Identifier: Apache-2.0
# Imperio Pro
# Advanced Pull Request Triage Engine

set -Eeuo pipefail

########################################
# Configuration
########################################

readonly REQUIRED_TOOLS=("gh" "jq")

PRS_NEEDING_COMMENT=""
ISSUE_LABELS_CACHE="|"

TOTAL_PRS=0
PROCESSED_PRS=0
SYNCED_PRS=0
FAILED_PRS=0

########################################
# Logging
########################################

log_info() {
  echo "ℹ️  $*"
}

log_success() {
  echo "✅ $*"
}

log_warn() {
  echo "⚠️  $*" >&2
}

log_error() {
  echo "❌ $*" >&2
}

########################################
# Error Handler
########################################

handle_error() {
  local exit_code=$?
  local line_no=$1

  log_error "Failure at line ${line_no}"
  log_error "Exit code: ${exit_code}"

  exit "${exit_code}"
}

trap 'handle_error ${LINENO}' ERR

########################################
# Validation
########################################

validate_environment() {

  [[ -n "${GITHUB_REPOSITORY:-}" ]] || {
    log_error "GITHUB_REPOSITORY not defined"
    exit 1
  }

  [[ -n "${GITHUB_OUTPUT:-}" ]] || {
    log_error "GITHUB_OUTPUT not defined"
    exit 1
  }

  for tool in "${REQUIRED_TOOLS[@]}"; do
    command -v "${tool}" >/dev/null 2>&1 || {
      log_error "Required tool missing: ${tool}"
      exit 1
    }
  done
}

########################################
# Cache Layer
########################################

get_issue_labels() {

  local issue_num="${1}"

  [[ -n "${issue_num}" ]] || return
  [[ "${issue_num}" != "null" ]] || return

  case "${ISSUE_LABELS_CACHE}" in
    *"|${issue_num}:"*)
      local suffix="${ISSUE_LABELS_CACHE#*|${issue_num}:}"
      echo "${suffix%%|*}"
      return
      ;;
  esac

  log_info "Fetching labels from issue #${issue_num}"

  local output

  if ! output=$(
    gh issue view \
      "${issue_num}" \
      --repo "${GITHUB_REPOSITORY}" \
      --json labels \
      -q '.labels[].name' 2>/dev/null
  ); then

    log_warn "Unable to fetch issue #${issue_num}"

    ISSUE_LABELS_CACHE="${ISSUE_LABELS_CACHE}${issue_num}:|"
    return
  fi

  local labels

  labels=$(
    echo "${output}" |
      grep -x -E '(area|priority)/.*|help wanted|🔒 maintainer only' |
      tr '\n' ',' |
      sed 's/,$//' || true
  )

  ISSUE_LABELS_CACHE="${ISSUE_LABELS_CACHE}${issue_num}:${labels}|"

  echo "${labels}"
}

########################################
# Label Sync
########################################

sync_pr_labels() {

  local pr_number="${1}"
  local current_labels="${2}"
  local issue_labels="${3}"

  local labels_to_add=""
  local labels_to_remove=""

  if [[ ",${current_labels}," == *",status/need-issue,"* ]]; then
    labels_to_remove="status/need-issue"
  fi

  if [[ -n "${issue_labels}" ]]; then

    local OLD_IFS="${IFS}"
    IFS=','

    for label in ${issue_labels}; do

      [[ -z "${label}" ]] && continue

      if [[ ",${current_labels}," != *",${label},"* ]]; then

        if [[ -z "${labels_to_add}" ]]; then
          labels_to_add="${label}"
        else
          labels_to_add="${labels_to_add},${label}"
        fi

      fi
    done

    IFS="${OLD_IFS}"
  fi

  if [[ -z "${labels_to_add}" && -z "${labels_to_remove}" ]]; then
    return
  fi

  local cmd=(
    gh
    pr
    edit
    "${pr_number}"
    --repo
    "${GITHUB_REPOSITORY}"
  )

  [[ -n "${labels_to_add}" ]] &&
    cmd+=(--add-label "${labels_to_add}")

  [[ -n "${labels_to_remove}" ]] &&
    cmd+=(--remove-label "${labels_to_remove}")

  "${cmd[@]}" >/dev/null

  SYNCED_PRS=$((SYNCED_PRS + 1))
}

########################################
# PR Processing
########################################

process_pr() {

  local pr_number="${1}"
  local is_draft="${2}"
  local issue_number="${3}"
  local current_labels="${4}"

  PROCESSED_PRS=$((PROCESSED_PRS + 1))

  log_info "Processing PR #${pr_number}"

  if [[ -z "${issue_number}" ||
        "${issue_number}" == "null" ]]; then

    if [[ "${is_draft}" == "false" ]]; then

      if [[ ",${current_labels}," != *",status/need-issue,"* ]]; then

        gh pr edit \
          "${pr_number}" \
          --repo "${GITHUB_REPOSITORY}" \
          --add-label "status/need-issue" \
          >/dev/null || true

      fi

      if [[ -z "${PRS_NEEDING_COMMENT}" ]]; then
        PRS_NEEDING_COMMENT="${pr_number}"
      else
        PRS_NEEDING_COMMENT="${PRS_NEEDING_COMMENT},${pr_number}"
      fi
    fi

    return
  fi

  local issue_labels
  issue_labels="$(get_issue_labels "${issue_number}")"

  sync_pr_labels \
    "${pr_number}" \
    "${current_labels}" \
    "${issue_labels}"
}

########################################
# Main
########################################

main() {

  validate_environment

  log_info "Starting Imperio Pro PR Triage Engine"

  local jq_extract='{
      number: .number,
      isDraft: .isDraft,
      issue: (
        .closingIssuesReferences[0].number //
        (
          (.body // "")
          | capture("(^|[^a-zA-Z0-9])#(?<num>[0-9]+)([^a-zA-Z0-9]|$)")?
          | .num
        ) //
        "null"
      ),
      labels: [.labels[].name] | join(",")
  }'

  local jq_tsv='"\(.number)\t\(.isDraft)\t\(.issue)\t\(.labels)"'

  local prs_json

  prs_json=$(
    gh pr list \
      --repo "${GITHUB_REPOSITORY}" \
      --state open \
      --limit 1000 \
      --json number,isDraft,closingIssuesReferences,body,labels
  )

  TOTAL_PRS=$(echo "${prs_json}" | jq length)

  log_info "Found ${TOTAL_PRS} open PRs"

  while IFS=$'\t' read -r pr draft issue labels; do

    [[ -z "${pr}" ]] && continue

    if process_pr \
      "${pr}" \
      "${draft}" \
      "${issue}" \
      "${labels}"
    then
      :
    else
      FAILED_PRS=$((FAILED_PRS + 1))
    fi

  done < <(
    echo "${prs_json}" |
      jq -r ".[] | ${jq_extract} | ${jq_tsv}"
  )

  if [[ -z "${PRS_NEEDING_COMMENT}" ]]; then
    echo "prs_needing_comment=[]" >> "${GITHUB_OUTPUT}"
  else
    echo "prs_needing_comment=[${PRS_NEEDING_COMMENT}]" >> "${GITHUB_OUTPUT}"
  fi

  echo
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "📊 TRIAGE SUMMARY"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "Total PRs       : ${TOTAL_PRS}"
  echo "Processed       : ${PROCESSED_PRS}"
  echo "Labels Synced   : ${SYNCED_PRS}"
  echo "Failures        : ${FAILED_PRS}"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  log_success "PR triage completed"
}

main "$@"
