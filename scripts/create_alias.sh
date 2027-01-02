#!/usr/bin/env bash
set -euo pipefail

# This script creates an alias for the Imperio Pro

# Determine the project directory
PROJECT_DIR=$(cd "$(dirname "$0")/.." && pwd)
START_SCRIPT="${PROJECT_DIR}/scripts/start.js"

if [[ ! -f "${START_SCRIPT}" ]]; then
    echo "Error: ${START_SCRIPT} not found; refusing to alias a missing entry point." >&2
    exit 1
fi
# A quote or newline in the path cannot be represented safely in the alias
# line; fail instead of writing a broken (or injectable) rc entry.
case "${PROJECT_DIR}" in
    *"'"*|*$'\n'*)
        echo "Error: project path contains a quote or newline and cannot be aliased safely: ${PROJECT_DIR}" >&2
        exit 1
        ;;
    *)
        ;;
esac
ALIAS_COMMAND="alias imperio='node $(printf '%q' "${START_SCRIPT}")'"

# Detect shell and set config file path
SHELL_NAME=$(basename "${SHELL:-}")
if [[ -z "${HOME:-}" ]]; then
    echo "Error: HOME is not set." >&2
    exit 1
fi
if [[ "${SHELL_NAME}" == "bash" ]]; then
    CONFIG_FILE="${HOME}/.bashrc"
elif [[ "${SHELL_NAME}" == "zsh" ]]; then
    CONFIG_FILE="${HOME}/.zshrc"
else
    echo "Unsupported shell '${SHELL:-}'. Only bash and zsh are supported." >&2
    exit 1
fi

if [[ -e "${CONFIG_FILE}" && ! -f "${CONFIG_FILE}" ]]; then
    echo "Error: ${CONFIG_FILE} exists and is not a regular file." >&2
    exit 1
fi

echo "This script will add the following alias to your shell configuration file (${CONFIG_FILE}):"
echo "  ${ALIAS_COMMAND}"
echo ""

# Check for an active (uncommented) imperio alias. A commented-out or stale
# alias must not be reported as "already exists" while pointing elsewhere.
if [[ -f "${CONFIG_FILE}" ]]; then
    EXISTING_ALIAS=$(grep -E '^[[:space:]]*alias[[:space:]]+imperio=' "${CONFIG_FILE}" || true)
    if [[ -n "${EXISTING_ALIAS}" ]]; then
        if [[ "${EXISTING_ALIAS}" == "${ALIAS_COMMAND}" ]]; then
            echo "The 'imperio' alias already points to this project in ${CONFIG_FILE}. No changes were made."
            exit 0
        fi
        echo "An 'imperio' alias already exists in ${CONFIG_FILE} but points elsewhere:" >&2
        echo "  ${EXISTING_ALIAS}" >&2
        echo "Remove or update it manually, then run this script again. No changes were made." >&2
        exit 1
    fi
fi

if ! read -p "Do you want to proceed? (y/n) " -n 1 -r; then
    echo ""
    echo "Aborted (no input). No changes were made." >&2
    exit 1
fi
echo ""
if [[ "${REPLY}" =~ ^[Yy]$ ]]; then
    printf '%s\n' "${ALIAS_COMMAND}" >> "${CONFIG_FILE}"
    if ! grep -Fxq "${ALIAS_COMMAND}" "${CONFIG_FILE}"; then
        echo "Error: alias was not written to ${CONFIG_FILE}." >&2
        exit 1
    fi
    echo ""
    echo "Alias added to ${CONFIG_FILE}."
    echo "Please run 'source ${CONFIG_FILE}' or open a new terminal to use the 'imperio' command."
else
    echo "Aborted. No changes were made."
fi
