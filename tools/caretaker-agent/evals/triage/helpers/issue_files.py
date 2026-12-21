"""Canonical persisted issue-file naming with legacy dual-read.

New files are written as ``imperio_cli_<issue>.json`` (debug logs:
``imperio_cli_<issue>_debug.json``). Files persisted under the legacy
``gemini_cli_<issue>*.json`` name remain readable (declared legacy
dual-read): readers accept both names, and when both exist for the same
issue the canonical file wins so an issue is never counted or uploaded
twice and a stale legacy copy never shadows the current one. Legacy
files are never deleted by readers or writers; ``migrate_legacy_issue_files``
renames a legacy file to the canonical name only when no canonical file
exists yet, so migration cannot lose data. Removing the legacy name is a
product decision (it breaks persisted datasets), not done here.
"""

import re
from pathlib import Path
from typing import List, Optional, Tuple, Union

CANONICAL_PREFIX = "imperio_cli_"
# Declared legacy prefix: read/migrate only, never written for new files.
LEGACY_PREFIX = "gemini_cli_"

_ISSUE_FILE_RE = re.compile(
    r"^(?:imperio_cli|gemini_cli)_(\d+)(_debug)?\.json$"
)


def issue_filename(issue_num: Union[int, str], suffix: str = "") -> str:
    """Canonical persisted filename for an issue (suffix e.g. ``_debug``)."""
    return f"{CANONICAL_PREFIX}{int(issue_num)}{suffix}.json"


def legacy_issue_filename(issue_num: Union[int, str], suffix: str = "") -> str:
    """Legacy persisted filename; for dual-read/migration checks only."""
    return f"{LEGACY_PREFIX}{int(issue_num)}{suffix}.json"


def parse_issue_filename(name: str) -> Optional[Tuple[int, str]]:
    """Return ``(issue_number, suffix)`` for canonical or legacy names."""
    match = _ISSUE_FILE_RE.match(name)
    if not match:
        return None
    return int(match.group(1)), match.group(2) or ""


def is_canonical_issue_filename(name: str) -> bool:
    return name.startswith(CANONICAL_PREFIX) and parse_issue_filename(name) is not None


def find_issue_files(
    directory: Union[str, Path],
    recursive: bool = False,
    include_debug: bool = False,
) -> List[Path]:
    """Dual-read issue files in ``directory``, canonical winning duplicates.

    Both canonical and legacy names are accepted. If the same
    ``(parent, issue, suffix)`` exists under both names only the canonical
    file is returned (the legacy file is left untouched on disk). Hidden
    files and, unless ``include_debug``, ``_debug`` logs are excluded.
    Results are sorted by parent, issue number, then suffix.
    """
    base = Path(directory)
    if not base.is_dir():
        return []
    candidates = base.rglob("*.json") if recursive else base.glob("*.json")
    chosen = {}
    for path in candidates:
        if path.name.startswith("."):
            continue
        parsed = parse_issue_filename(path.name)
        if parsed is None:
            continue
        issue_num, suffix = parsed
        if suffix == "_debug" and not include_debug:
            continue
        key = (path.parent, issue_num, suffix)
        existing = chosen.get(key)
        if existing is None or (
            is_canonical_issue_filename(path.name)
            and not is_canonical_issue_filename(existing.name)
        ):
            chosen[key] = path
    return sorted(
        chosen.values(),
        key=lambda p: (str(p.parent), parse_issue_filename(p.name)[0], parse_issue_filename(p.name)[1]),
    )


def migrate_legacy_issue_files(
    directory: Union[str, Path], recursive: bool = False
) -> List[Path]:
    """Rename legacy issue files to the canonical name, without data loss.

    A legacy file is renamed only when the canonical target does not
    exist; if both exist both are kept (readers prefer the canonical
    one). Returns the canonical paths created by renaming.
    """
    base = Path(directory)
    if not base.is_dir():
        return []
    candidates = base.rglob("*.json") if recursive else base.glob("*.json")
    migrated: List[Path] = []
    for path in sorted(candidates):
        if path.name.startswith(".") or not path.name.startswith(LEGACY_PREFIX):
            continue
        parsed = parse_issue_filename(path.name)
        if parsed is None:
            continue
        issue_num, suffix = parsed
        target = path.parent / issue_filename(issue_num, suffix)
        if target.exists():
            continue
        path.rename(target)
        migrated.append(target)
    return migrated
