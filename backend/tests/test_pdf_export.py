import re
from datetime import datetime, timezone

from app.core.pdf_export import (
    _repository_title,
    _weekly_contributions,
    _takeaway_lines,
    available_signal_names,
    report_to_pdf,
)


def test_repository_title_uses_only_the_final_path_segment():
    assert _repository_title("shrigouri-t/Base-Code-Court") == "Base-Code-Court"
    assert _repository_title(r"C:\work\ExampleRepo") == "ExampleRepo"


def test_report_to_pdf_returns_valid_document():
    pdf = report_to_pdf(
        {
            "meta": {
                "repo": "owner/repository",
                "head_sha": "abc123",
                "generated_at": "2026-11-21T00:00:00+00:00",
            },
            "effective_weights": {"work": 0.45, "survival": 0.25},
            "available_signals": ["work", "survival"],
            "dropped_signals": {"review": "not collected"},
            "anomalies": [],
            "authors": [
                {
                    "author_key": "contributor@example.com",
                    "signals": {
                        "work": {"available": True, "score": 0.8, "points": 44.0},
                        "survival": {"available": True, "score": 0.7, "points": 34.0},
                    },
                }
            ],
        },
        [
            {
                "rank": 1,
                "display_name": "Contributor",
                "author_key": "contributor@example.com",
                "score": 95.5,
                "share_of_team": 100.0,
                "commits": 10,
                "surviving_lines": 300,
                "base_score": 95.5,
                "credited_lines": 340,
            }
        ],
        [
            {
                "author_key": "contributor@example.com",
                "authored_at": datetime(2026, 11, 16, tzinfo=timezone.utc),
                "meaningful_added": 15,
                "is_merge": False,
            },
            {
                "author_key": "contributor@example.com",
                "authored_at": datetime(2026, 11, 18, tzinfo=timezone.utc),
                "meaningful_added": 20,
                "is_merge": False,
            },
        ],
    )
    assert pdf.startswith(b"%PDF")
    assert len(pdf) > 1000
    media_box = re.search(
        rb"/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]",
        pdf,
    )
    assert media_box
    assert float(media_box.group(1)) < float(media_box.group(2))
    assert available_signal_names({
        "available_signals": ["work", "survival"],
        "dropped_signals": {"review": "not collected"},
    }) == ["work", "survival"]


def test_weekly_contributions_groups_by_week_and_omits_merges():
    weeks, series, metric = _weekly_contributions(
        [
            {
                "author_key": "alice",
                "authored_at": datetime(2026, 11, 16, tzinfo=timezone.utc),
                "meaningful_added": 12,
                "is_merge": False,
            },
            {
                "author_key": "alice",
                "authored_at": datetime(2026, 11, 19, tzinfo=timezone.utc),
                "meaningful_added": 8,
                "is_merge": False,
            },
            {
                "author_key": "bob",
                "authored_at": datetime(2026, 11, 23, tzinfo=timezone.utc),
                "meaningful_added": 7,
                "is_merge": False,
            },
            {
                "author_key": "alice",
                "authored_at": datetime(2026, 11, 24, tzinfo=timezone.utc),
                "meaningful_added": 100,
                "is_merge": True,
            },
        ],
        [
            {"author_key": "alice", "display_name": "Alice"},
            {"author_key": "bob", "display_name": "Bob"},
        ],
    )

    assert [week.isoformat() for week in weeks] == ["2026-11-16", "2026-11-23"]
    assert metric == "meaningful lines added"
    assert series == [
        ("Alice", [20, 0]),
        ("Bob", [0, 7]),
    ]


def test_executive_takeaways_explain_scores_coverage_and_review_flags():
    lines = _takeaway_lines(
        {
            "dropped_signals": {"review": "GitHub activity was unavailable"},
            "anomalies": [
                {"severity": "warning"},
                {"severity": "info"},
            ],
        },
        [
            {
                "display_name": "Alice",
                "score": 90,
                "signals": {
                    "work": {
                        "available": True,
                        "score": 0.8,
                        "points": 36,
                    }
                },
            },
            {"display_name": "Bob", "score": 75},
        ],
        ["work"],
    )

    text = " ".join(lines)
    assert "Alice finished first at 90.0, ahead of Bob at 75.0" in text
    assert (
        "For Alice, Work supplied the largest weighted contribution: "
        "36.0 points (80% signal score)."
    ) in text
    assert "The score uses Work" in text
    assert "GitHub activity was unavailable" in text
    assert "1 warning and 1 informational pattern" in text
    assert "not conclusions about intent" in text
