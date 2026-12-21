"""Tests for canonical imperio_cli_* issue files with legacy dual-read."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from evals.triage.helpers.issue_files import (  # noqa: E402
    find_issue_files,
    issue_filename,
    legacy_issue_filename,
    migrate_legacy_issue_files,
    parse_issue_filename,
)
from evals.triage.helpers import summary as summary_module  # noqa: E402
from evals.triage.helpers.summary import calc_summary, save_issue_result  # noqa: E402


def _write(path: Path, payload) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload), encoding="utf-8")
    return path


def test_canonical_and_legacy_names():
    assert issue_filename(7) == "imperio_cli_7.json"
    assert issue_filename(7, "_debug") == "imperio_cli_7_debug.json"
    assert legacy_issue_filename(7) == "gemini_cli_7.json"
    assert parse_issue_filename("imperio_cli_7.json") == (7, "")
    assert parse_issue_filename("gemini_cli_7_debug.json") == (7, "_debug")
    assert parse_issue_filename("summary.json") is None
    assert parse_issue_filename("imperio_cli_x.json") is None
    assert parse_issue_filename(".imperio_cli_7.json") is None


def test_dual_read_accepts_persisted_legacy_and_canonical(tmp_path):
    _write(tmp_path / "gemini_cli_1.json", {"issue_number": 1})
    _write(tmp_path / "imperio_cli_2.json", {"issue_number": 2})
    _write(tmp_path / "imperio_cli_2_debug.json", [])
    _write(tmp_path / "gemini_cli_3_debug.json", [])
    _write(tmp_path / "summary.json", {})
    _write(tmp_path / ".gemini_cli_4.json", {"issue_number": 4})

    found = [p.name for p in find_issue_files(tmp_path)]
    assert found == ["gemini_cli_1.json", "imperio_cli_2.json"]

    with_debug = [p.name for p in find_issue_files(tmp_path, include_debug=True)]
    assert with_debug == [
        "gemini_cli_1.json",
        "imperio_cli_2.json",
        "imperio_cli_2_debug.json",
        "gemini_cli_3_debug.json",
    ]


def test_canonical_wins_duplicate_without_deleting_legacy(tmp_path):
    legacy = _write(tmp_path / "gemini_cli_5.json", {"issue_number": 5, "v": "old"})
    canonical = _write(
        tmp_path / "imperio_cli_5.json", {"issue_number": 5, "v": "new"}
    )

    assert find_issue_files(tmp_path) == [canonical]
    # No data loss: the legacy file is left untouched on disk.
    assert json.loads(legacy.read_text(encoding="utf-8"))["v"] == "old"


def test_recursive_dual_read_keeps_subdirectories_separate(tmp_path):
    _write(tmp_path / "a" / "gemini_cli_1.json", {"issue_number": 1})
    _write(tmp_path / "b" / "imperio_cli_1.json", {"issue_number": 1})
    found = find_issue_files(tmp_path, recursive=True)
    assert [p.parent.name for p in found] == ["a", "b"]
    assert find_issue_files(tmp_path) == []


def test_migration_renames_legacy_only_when_canonical_absent(tmp_path):
    _write(tmp_path / "gemini_cli_1.json", {"issue_number": 1})
    _write(tmp_path / "gemini_cli_2.json", {"issue_number": 2, "v": "old"})
    _write(tmp_path / "imperio_cli_2.json", {"issue_number": 2, "v": "new"})
    _write(tmp_path / "sub" / "gemini_cli_3_debug.json", [])

    migrated = migrate_legacy_issue_files(tmp_path, recursive=True)

    assert sorted(p.name for p in migrated) == [
        "imperio_cli_1.json",
        "imperio_cli_3_debug.json",
    ]
    assert json.loads(
        (tmp_path / "imperio_cli_1.json").read_text(encoding="utf-8")
    ) == {"issue_number": 1}
    assert not (tmp_path / "gemini_cli_1.json").exists()
    # Both existed for issue 2: nothing overwritten or deleted.
    assert json.loads(
        (tmp_path / "gemini_cli_2.json").read_text(encoding="utf-8")
    )["v"] == "old"
    assert json.loads(
        (tmp_path / "imperio_cli_2.json").read_text(encoding="utf-8")
    )["v"] == "new"
    # Idempotent.
    assert migrate_legacy_issue_files(tmp_path, recursive=True) == []


def test_summary_writes_canonical_and_reads_both_names(tmp_path, monkeypatch):
    # Keep latest_summary.md inside the fixture instead of the repo tree.
    monkeypatch.setattr(summary_module, "PROJECT_ROOT", tmp_path)
    issues = tmp_path / "issues"
    issues.mkdir()
    # Persisted by an older run under the legacy name.
    _write(issues / "gemini_cli_1.json", {"issue_number": 1})
    # Stale legacy duplicate must not shadow the canonical result.
    _write(issues / "gemini_cli_2.json", {"issue_number": 2, "error": "stale"})
    _write(issues / "imperio_cli_2.json", {"issue_number": 2})
    _write(issues / "imperio_cli_2_debug.json", [])

    save_issue_result(issues, 3, {"issue_number": 3})
    assert (issues / "imperio_cli_3.json").exists()
    assert not (issues / "gemini_cli_3.json").exists()

    summary = calc_summary(str(tmp_path), None, "t0", "t1")
    assert summary["total_tested"] == 3
    assert summary["total_attempted"] == 3
    assert summary["failures"] == []
