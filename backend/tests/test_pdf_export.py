import re
from datetime import datetime, timezone

from app.core.pdf_export import (
    _report_styles,
    _repository_title,
    _score_chart,
    _scorecard_table,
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


def test_large_scoreboards_use_additional_portrait_pages():
    weights = {
        "work": 0.45,
        "survival": 0.25,
        "ownership": 0.05,
        "review": 0.12,
        "issues": 0.06,
        "consistency": 0.07,
    }
    signals = list(weights)
    contributors = []
    authors = []
    commits = []
    for index in range(14):
        author_key = f"contributor-{index}@example.com"
        score = 90 - index
        contributor_signals = {
            name: {
                "available": True,
                "score": max(0.1, 0.9 - index * 0.03),
                "effective_weight": weights[name],
                "points": weights[name] * max(0.1, 0.9 - index * 0.03) * 100,
            }
            for name in signals
        }
        authors.append({
            "author_key": author_key,
            "signals": contributor_signals,
            "feature_impacts": [],
        })
        contributors.append({
            "rank": index + 1,
            "display_name": f"Contributor {index + 1}",
            "author_key": author_key,
            "score": score,
            "base_score": score - 2,
            "share_of_team": 100 / 14,
            "commits": 2,
            "credited_lines": 40,
            "surviving_lines": 25,
            "signals": contributor_signals,
            "feature_impacts": [],
        })
        for day in (16, 23):
            commits.append({
                "author_key": author_key,
                "authored_at": datetime(2026, 11, day, tzinfo=timezone.utc),
                "meaningful_added": 20,
                "is_merge": False,
            })

    pdf = report_to_pdf(
        {
            "meta": {
                "repo": "owner/repository",
                "head_sha": "abc123",
                "generated_at": "2026-11-24T00:00:00+00:00",
                "commits_analyzed": len(commits),
            },
            "effective_weights": weights,
            "available_signals": signals,
            "dropped_signals": {},
            "anomalies": [],
            "authors": authors,
        },
        contributors,
        commits,
    )

    page_count = len(re.findall(rb"/Type\s*/Page\b", pdf))
    assert page_count >= 3


def test_score_chart_displays_highest_rank_first():
    chart = _score_chart(
        [
            {"display_name": "First", "score": 90},
            {"display_name": "Second", "score": 80},
        ],
        500,
    )

    assert chart is not None
    assert chart.contents[0].categoryAxis.categoryNames == ["Second", "First"]


def test_contributor_scorecards_use_full_width_readable_rows():
    contributors = [
        {
            "rank": index,
            "display_name": f"Contributor {index}",
            "score": 90 - index,
            "signals": {"work": {"available": True, "score": 0.8, "points": 80}},
        }
        for index in range(1, 4)
    ]
    styles = _report_styles()
    scorecards = _scorecard_table(
        contributors,
        ["work"],
        {"work": 1.0},
        500,
        styles,
    )

    assert scorecards is not None
    assert scorecards._colWidths == [500]
    assert len(scorecards._cellvalues) == 3
    assert styles["ReportCardBody"].fontSize >= 10
    assert styles["ReportCardHeader"].fontSize >= 9


def test_review_flags_share_the_scoreboard_page_when_space_allows():
    weights = {
        "work": 0.45,
        "survival": 0.25,
        "ownership": 0.05,
        "review": 0.12,
        "issues": 0.06,
        "consistency": 0.07,
    }
    signals = list(weights)
    contributors = []
    authors = []
    anomalies = []
    for index in range(2):
        author_key = f"contributor-{index}@example.com"
        signal_data = {
            name: {
                "available": True,
                "score": 0.8 - index * 0.05,
                "effective_weight": weight,
                "points": weight * (0.8 - index * 0.05) * 100,
            }
            for name, weight in weights.items()
        }
        authors.append({"author_key": author_key, "signals": signal_data})
        contributors.append({
            "rank": index + 1,
            "display_name": f"Contributor {index + 1}",
            "author_key": author_key,
            "score": 80 - index * 5,
            "base_score": 78 - index * 5,
            "share_of_team": 50,
            "signals": signal_data,
        })
        anomalies.append({
            "severity": "warning",
            "display_name": f"Contributor {index + 1}",
            "message": f"Review pattern {index + 1}.",
        })

    pdf = report_to_pdf(
        {
            "meta": {"repo": "owner/repository"},
            "effective_weights": weights,
            "available_signals": signals,
            "dropped_signals": {},
            "anomalies": anomalies,
            "authors": authors,
        },
        contributors,
        [],
    )

    assert len(re.findall(rb"/Type\s*/Page\b", pdf)) == 2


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
