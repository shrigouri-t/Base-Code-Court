"""PDF export for completed contribution reports."""

from collections import defaultdict
from datetime import date, datetime, timedelta
from io import BytesIO
from math import ceil
from pathlib import Path
from typing import Any
from xml.sax.saxutils import escape

from reportlab.graphics.charts.barcharts import HorizontalBarChart
from reportlab.graphics.shapes import Circle, Drawing, Line, PolyLine, String
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import (
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

_SIGNAL_LABELS = {
    "work": "Work",
    "survival": "Survival",
    "ownership": "Ownership",
    "review": "Review",
    "issues": "Issues",
    "consistency": "Consistency",
}
_NAVY = colors.HexColor("#1d2c40")
_TEAL = colors.HexColor("#55b992")
_MINT = colors.HexColor("#72dfb7")
_MUTED = colors.HexColor("#8895a3")
_BORDER = colors.HexColor("#e8edf0")
_AMBER = colors.HexColor("#b27925")
_CHART_COLORS = [
    colors.HexColor("#55b992"),
    colors.HexColor("#1d2c40"),
    colors.HexColor("#32805c"),
    colors.HexColor("#ffcb85"),
    colors.HexColor("#5a7187"),
    _MINT,
]


def available_signal_names(
    report: dict[str, Any],
    ranking: list[dict[str, Any]] | None = None,
) -> list[str]:
    """Return only signals included in the repository's final score."""
    declared = report.get("available_signals")
    if declared is not None:
        return [name for name in _SIGNAL_LABELS if name in declared]

    effective_weights = report.get("effective_weights", {})
    if effective_weights:
        return [
            name for name in _SIGNAL_LABELS
            if effective_weights.get(name, 0) > 0
        ]

    authors = ranking or report.get("ranking") or report.get("authors", [])
    for author in authors:
        signals = author.get("signals", {})
        available = [
            name for name in _SIGNAL_LABELS
            if signals.get(name, {}).get("available", False)
        ]
        if available:
            return available
    return []


def _contributors(
    report: dict[str, Any],
    ranking: list[dict[str, Any]] | None,
) -> list[dict[str, Any]]:
    report_authors = report.get("authors", [])
    author_details = {
        author.get("author_key"): author
        for author in report_authors
        if author.get("author_key")
    }
    source = ranking or report.get("ranking") or report_authors
    contributors = []
    for row in source:
        details = author_details.get(row.get("author_key"), {})
        contributors.append({**details, **row})
    return sorted(
        contributors,
        key=lambda author: (
            author.get("rank", 10**9),
            author.get("display_name") or author.get("author_key") or "",
        ),
    )


def _signal_cell(author: dict[str, Any], name: str) -> str:
    signal = author.get("signals", {}).get(name)
    if not signal or not signal.get("available", True):
        return "—"
    score = float(signal.get("score", 0)) * 100
    points = signal.get("points")
    if points is None:
        return f"{score:.1f}%"
    return f"{score:.1f}%<br/><font color='#64748b' size='7'>{float(points):.2f} pts</font>"


def _score_chart(contributors: list[dict[str, Any]]) -> Drawing | None:
    chart_authors = contributors[:12]
    if not chart_authors:
        return None

    chart_height = max(115, 18 * len(chart_authors))
    drawing = Drawing(730, chart_height + 52)
    chart = HorizontalBarChart()
    chart.x = 145
    chart.y = 25
    chart.width = 535
    chart.height = chart_height
    chart.data = [[float(author.get("score", 0)) for author in chart_authors]]
    chart.categoryAxis.categoryNames = [
        str(author.get("display_name") or author.get("author_key") or "Contributor")
        for author in chart_authors
    ]
    chart.categoryAxis.labels.fontName = "Helvetica"
    chart.categoryAxis.labels.fontSize = 8
    chart.categoryAxis.labels.fillColor = _NAVY
    chart.categoryAxis.labels.dx = -5
    chart.valueAxis.valueMin = 0
    chart.valueAxis.valueMax = 100
    chart.valueAxis.valueStep = 20
    chart.valueAxis.labels.fontName = "Helvetica"
    chart.valueAxis.labels.fontSize = 8
    chart.valueAxis.labels.fillColor = _MUTED
    chart.valueAxis.strokeColor = colors.HexColor("#cbd5e1")
    chart.valueAxis.gridStrokeColor = colors.HexColor("#e2e8f0")
    chart.bars[0].fillColor = _TEAL
    chart.bars[0].strokeColor = _TEAL
    chart.barWidth = 9
    chart.barSpacing = 3
    drawing.add(chart)
    return drawing


def _weekly_contributions(
    commits: list[dict[str, Any]] | None,
    contributors: list[dict[str, Any]],
) -> tuple[list[date], list[tuple[str, list[int]]], str] | None:
    if not commits:
        return None

    names = {
        str(author.get("author_key")): str(
            author.get("display_name") or author.get("author_key") or "Contributor"
        )
        for author in contributors
        if author.get("author_key")
    }
    weekly_lines: dict[str, dict[date, int]] = defaultdict(lambda: defaultdict(int))
    weekly_commits: dict[str, dict[date, int]] = defaultdict(lambda: defaultdict(int))
    line_totals: dict[str, int] = defaultdict(int)
    commit_totals: dict[str, int] = defaultdict(int)
    weeks: set[date] = set()

    for commit in commits:
        if commit.get("is_merge", False):
            continue
        authored_at = commit.get("authored_at")
        if isinstance(authored_at, datetime):
            authored_date = authored_at.date()
        elif isinstance(authored_at, date):
            authored_date = authored_at
        elif isinstance(authored_at, str):
            authored_date = datetime.fromisoformat(
                authored_at.replace("Z", "+00:00")
            ).date()
        else:
            raise ValueError("commit timeline entries must include an authored_at date")

        week = authored_date - timedelta(days=authored_date.weekday())
        author_key = str(commit.get("author_key") or "unknown")
        meaningful_added = max(0, int(commit.get("meaningful_added") or 0))
        weeks.add(week)
        weekly_lines[author_key][week] += meaningful_added
        weekly_commits[author_key][week] += 1
        line_totals[author_key] += meaningful_added
        commit_totals[author_key] += 1

    if not weeks:
        return None

    ordered_weeks = sorted(weeks)
    use_lines = sum(line_totals.values()) > 0
    totals = line_totals if use_lines else commit_totals
    weekly_values = weekly_lines if use_lines else weekly_commits
    metric = "meaningful lines added" if use_lines else "commits"
    author_keys = sorted(
        totals,
        key=lambda key: (-totals[key], names.get(key, key).casefold()),
    )
    selected = author_keys[:5]
    series = [
        (
            names.get(key, key),
            [weekly_values[key].get(week, 0) for week in ordered_weeks],
        )
        for key in selected
    ]
    remaining = author_keys[5:]
    if remaining:
        series.append((
            "Other contributors",
            [
                sum(weekly_values[key].get(week, 0) for key in remaining)
                for week in ordered_weeks
            ],
        ))
    return ordered_weeks, series, metric


def _contribution_chart(
    weeks: list[date],
    series: list[tuple[str, list[int]]],
) -> Drawing:
    drawing = Drawing(760, 230)
    left, right = 54, 735
    bottom, top = 38, 205
    maximum = max((max(values, default=0) for _, values in series), default=0)
    maximum = max(1, maximum)
    step = max(1, ceil(maximum / 4))
    y_ticks = list(range(0, maximum + 1, step))
    if y_ticks[-1] != maximum:
        y_ticks.append(maximum)

    for value in y_ticks:
        y = bottom + (value / maximum) * (top - bottom)
        drawing.add(Line(
            left, y, right, y,
            strokeColor=colors.HexColor("#e2e8f0"),
            strokeWidth=0.5,
        ))
        drawing.add(String(
            left - 8, y - 2.5, str(value),
            fontName="Helvetica", fontSize=7,
            fillColor=_MUTED, textAnchor="end",
        ))
    drawing.add(Line(left, bottom, right, bottom, strokeColor=_MUTED, strokeWidth=0.7))

    label_count = min(6, len(weeks))
    tick_indices = sorted({
        round(index * (len(weeks) - 1) / max(1, label_count - 1))
        for index in range(label_count)
    })
    for index in tick_indices:
        x = left + index * (right - left) / max(1, len(weeks) - 1)
        drawing.add(String(
            x, bottom - 16, weeks[index].strftime("%b %d"),
            fontName="Helvetica", fontSize=7,
            fillColor=_MUTED, textAnchor="middle",
        ))

    for series_index, (_, values) in enumerate(series):
        points = []
        for index, value in enumerate(values):
            x = left + index * (right - left) / max(1, len(weeks) - 1)
            y = bottom + (value / maximum) * (top - bottom)
            points.extend((x, y))
        color = _CHART_COLORS[series_index % len(_CHART_COLORS)]
        if len(values) > 1:
            drawing.add(PolyLine(points, strokeColor=color, strokeWidth=1.8))
        for index, value in enumerate(values):
            x = left + index * (right - left) / max(1, len(weeks) - 1)
            y = bottom + (value / maximum) * (top - bottom)
            drawing.add(Circle(x, y, 2.2, fillColor=color, strokeColor=color))
    return drawing


def _summary_table(
    report: dict[str, Any],
    contributors: list[dict[str, Any]],
    usable_width: float,
    styles: Any,
) -> tuple[Table, str]:
    meta = report.get("meta", {})
    commit_count = meta.get("commits_analyzed")
    if commit_count is None:
        commit_count = sum(int(author.get("commits", 0) or 0) for author in contributors)
    credited_lines = sum(
        int(author.get("credited_lines", 0) or 0) for author in contributors
    )
    anomalies = report.get("anomalies") or []
    warning_count = sum(item.get("severity") == "warning" for item in anomalies)
    cells = [
        ("Contributors", str(len(contributors))),
        ("Commits reviewed", f"{int(commit_count):,}"),
        ("Meaningful lines credited", f"{credited_lines:,}"),
        ("Patterns flagged", f"{len(anomalies)} ({warning_count} warnings)"),
    ]
    metric_cells = [
        [
            Paragraph(label.upper(), styles["ReportMetricLabel"]),
            Paragraph(value, styles["ReportMetricValue"]),
        ]
        for label, value in cells
    ]
    summary = Table(
        [metric_cells],
        colWidths=[usable_width / len(metric_cells)] * len(metric_cells),
        hAlign="LEFT",
    )
    summary.setStyle(TableStyle([
        ("LINEBEFORE", (1, 0), (-1, -1), 0.6, _BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("LEFTPADDING", (0, 0), (0, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))

    narrative = (
        "Scores are comparative indicators for this repository and analysis window, "
        "not absolute measures of a person's ability."
    )
    return summary, narrative


def _report_styles() -> Any:
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        name="ReportEyebrow",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=10,
        textColor=_TEAL,
        spaceAfter=5,
    ))
    styles.add(ParagraphStyle(
        name="ReportBannerTitle",
        parent=styles["Title"],
        alignment=TA_LEFT,
        fontName="Times-Bold",
        fontSize=26,
        leading=29,
        textColor=_NAVY,
        spaceAfter=5,
    ))
    styles.add(ParagraphStyle(
        name="ReportBannerMeta",
        parent=styles["Normal"],
        fontSize=8,
        leading=11,
        textColor=_MUTED,
    ))
    styles.add(ParagraphStyle(
        name="ReportSection",
        parent=styles["Heading2"],
        fontName="Times-Bold",
        fontSize=15,
        leading=18,
        textColor=_NAVY,
        spaceBefore=8,
        spaceAfter=6,
    ))
    styles.add(ParagraphStyle(
        name="ReportBody",
        parent=styles["BodyText"],
        fontName="Times-Roman",
        fontSize=9.5,
        leading=13,
        textColor=_NAVY,
        spaceAfter=0,
    ))
    styles.add(ParagraphStyle(
        name="ReportSmall",
        parent=styles["BodyText"],
        fontSize=8,
        leading=10.5,
        textColor=_MUTED,
    ))
    styles.add(ParagraphStyle(
        name="ReportTableHeader",
        parent=styles["BodyText"],
        fontName="Helvetica-Bold",
        fontSize=7.5,
        leading=9,
        textColor=_NAVY,
    ))
    styles.add(ParagraphStyle(
        name="ReportMetricLabel",
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=7,
        leading=9,
        textColor=_MUTED,
    ))
    styles.add(ParagraphStyle(
        name="ReportMetricValue",
        parent=styles["BodyText"],
        fontName="Times-Bold",
        fontSize=16,
        leading=19,
        textColor=_NAVY,
    ))
    styles.add(ParagraphStyle(
        name="Insight",
        parent=styles["BodyText"],
        fontName="Times-Roman",
        fontSize=9.5,
        leading=13,
        textColor=_NAVY,
        spaceAfter=3,
    ))
    styles.add(ParagraphStyle(
        name="ReviewWarning",
        parent=styles["BodyText"],
        fontName="Helvetica-Bold",
        fontSize=7.5,
        leading=10,
        textColor=_AMBER,
    ))
    return styles


def _report_banner(
    report: dict[str, Any],
    usable_width: float,
    styles: Any,
) -> Table:
    meta = report.get("meta", {})
    repository = escape(_repository_title(meta.get("repo")))
    head = escape(str(meta.get("head_sha") or "Not available")[:12])
    generated = escape(str(meta.get("generated_at") or "Not available"))
    content = [
        Paragraph("CODECOURT  /  CONTRIBUTION REPORT", styles["ReportEyebrow"]),
        Paragraph(repository, styles["ReportBannerTitle"]),
        Paragraph(f"Generated {generated} &nbsp;&nbsp; · &nbsp;&nbsp; Revision {head}", styles["ReportBannerMeta"]),
    ]
    banner = Table([[content]], colWidths=[usable_width], hAlign="LEFT")
    banner.setStyle(TableStyle([
        ("LINEBELOW", (0, 0), (-1, -1), 1.3, _TEAL),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
    ]))
    return banner


def _repository_title(value: object) -> str:
    repository = str(value or "").replace("\\", "/").rstrip("/")
    if not repository:
        return "Repository analysis"
    return repository.rsplit("/", 1)[-1]


def _takeaway_lines(
    report: dict[str, Any],
    contributors: list[dict[str, Any]],
    signals: list[str],
) -> list[str]:
    anomalies = report.get("anomalies") or []
    warning_count = sum(item.get("severity") == "warning" for item in anomalies)
    info_count = sum(item.get("severity") == "info" for item in anomalies)
    lines: list[str] = []

    if contributors:
        leader = contributors[0]
        name = escape(str(
            leader.get("display_name") or leader.get("author_key") or "Contributor"
        ))
        score = float(leader.get("score", 0))
        if len(contributors) > 1:
            second = contributors[1]
            second_name = escape(str(
                second.get("display_name") or second.get("author_key") or "Contributor"
            ))
            second_score = float(second.get("score", 0))
            lines.append(
                f"{name} finished first at {score:.1f}, ahead of "
                f"{second_name} at {second_score:.1f}."
            )
        else:
            lines.append(f"{name} scored {score:.1f} in this analysis.")

        strongest = [
            (signal_name, signal)
            for signal_name, signal in leader.get("signals", {}).items()
            if signal_name in signals
            and isinstance(signal, dict)
            and signal.get("available", True)
        ]
        strongest.sort(
            key=lambda item: float(item[1].get("points", 0)),
            reverse=True,
        )
        if strongest:
            signal_name, signal = strongest[0]
            lines.append(
                f"For {name}, {_SIGNAL_LABELS[signal_name]} supplied the largest "
                f"weighted contribution: {float(signal.get('points', 0)):.1f} "
                f"points ({float(signal.get('score', 0)) * 100:.0f}% signal score)."
            )
    else:
        lines.append("No contributor ranking was available.")

    if signals:
        coverage = escape(", ".join(_SIGNAL_LABELS[name] for name in signals))
        lines.append(f"The score uses {coverage}.")
    else:
        lines.append("No scoring signals were available.")

    dropped = report.get("dropped_signals") or {}
    dropped_items = [
        f"{_SIGNAL_LABELS[name]} ({reason})"
        for name, reason in dropped.items()
        if name in _SIGNAL_LABELS and name not in signals
    ]
    if dropped_items:
        lines.append("Not included: " + escape("; ".join(dropped_items)) + ".")

    if anomalies:
        flag_summary = []
        if warning_count:
            flag_summary.append(
                f"{warning_count} warning{'s' if warning_count != 1 else ''}"
            )
        if info_count:
            flag_summary.append(
                f"{info_count} informational pattern{'s' if info_count != 1 else ''}"
            )
        lines.append(
            f"The analysis marked {' and '.join(flag_summary)} for review. "
            "These are automated patterns, not conclusions about intent."
        )
    else:
        lines.append(
            "No anomaly patterns were flagged; the repository was not manually audited."
        )
    return lines


def _executive_takeaways(
    report: dict[str, Any],
    contributors: list[dict[str, Any]],
    signals: list[str],
    usable_width: float,
    styles: Any,
) -> Table:
    content = [
        Paragraph(line, styles["Insight"])
        for line in _takeaway_lines(report, contributors, signals)
    ]
    panel = Table([[content]], colWidths=[usable_width], hAlign="LEFT")
    panel.setStyle(TableStyle([
        ("LINEBEFORE", (0, 0), (0, 0), 2, _TEAL),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))
    return panel


def _top_contributor_rows(
    contributors: list[dict[str, Any]],
    signals: list[str],
    usable_width: float,
    styles: Any,
) -> Table | None:
    selected = contributors[:3]
    if not selected:
        return None

    rows = []
    for index, author in enumerate(selected, start=1):
        name = escape(str(
            author.get("display_name") or author.get("author_key") or "Contributor"
        ))
        author_signals = [
            (signal_name, signal)
            for signal_name, signal in author.get("signals", {}).items()
            if signal_name in signals
            and isinstance(signal, dict)
            and signal.get("available", True)
        ]
        author_signals.sort(
            key=lambda item: float(item[1].get("points", 0)),
            reverse=True,
        )
        strongest = "; ".join(
            f"{_SIGNAL_LABELS[signal_name]} "
            f"{float(signal.get('score', 0)) * 100:.0f}% "
            f"({float(signal.get('points', 0)):.1f} pts)"
            for signal_name, signal in author_signals[:2]
        ) or "No signal breakdown available"

        impacts = author.get("feature_impacts") or []
        if isinstance(impacts, list):
            impacts = sorted(
                (item for item in impacts if isinstance(item, dict)),
                key=lambda item: abs(float(item.get("impact", 0))),
                reverse=True,
            )[:2]
        model_text = "; ".join(
            f"{escape(str(item.get('label') or item.get('feature') or 'Model input'))} "
            f"{float(item.get('impact', 0)):+.1f} pts"
            for item in impacts
        ) or "Model explanation unavailable"

        rank = int(author.get("rank") or index)
        evidence = Paragraph(
            f"<font name='Times-Bold' size='11'>{name}</font><br/>"
            f"<font color='#716d65' size='8'>Signals:</font> "
            f"<font size='8'>{escape(strongest)}</font><br/>"
            f"<font color='#716d65' size='8'>Model attribution:</font> "
            f"<font size='8'>{model_text}</font>",
            styles["ReportBody"],
        )
        score = Paragraph(
            f"<font name='Times-Bold' color='#a45138' size='16'>"
            f"{float(author.get('score', 0)):.1f}</font><br/>"
            f"<font color='#716d65' size='7'>"
            f"{float(author.get('share_of_team', 0)):.1f}% of team score</font>",
            styles["ReportSmall"],
        )
        rows.append([
            Paragraph(f"{rank:02d}", styles["ReportSmall"]),
            evidence,
            score,
        ])

    contributor_table = Table(
        rows,
        colWidths=[30, usable_width - 125, 95],
        hAlign="LEFT",
    )
    contributor_table.setStyle(TableStyle([
        ("LINEBELOW", (0, 0), (-1, -1), 0.5, _BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("LEFTPADDING", (0, 0), (0, -1), 0),
    ]))
    return contributor_table


def _review_flags(
    report: dict[str, Any],
    usable_width: float,
    styles: Any,
) -> Table | Paragraph:
    anomalies = report.get("anomalies") or []
    if not anomalies:
        return Paragraph(
            "No patterns were flagged. This was an automated analysis, not a "
            "manual review of every contribution.",
            styles["ReportBody"],
        )

    rows = [[
        Paragraph("<b>Level</b>", styles["ReportSmall"]),
        Paragraph("<b>Contributor</b>", styles["ReportSmall"]),
        Paragraph("<b>Pattern to review</b>", styles["ReportSmall"]),
    ]]
    for anomaly in anomalies:
        severity = str(anomaly.get("severity") or "info").lower()
        rows.append([
            Paragraph(
                escape(severity.upper()),
                styles["ReviewWarning"] if severity == "warning" else styles["ReportSmall"],
            ),
            Paragraph(
                escape(str(anomaly.get("display_name") or "Team")),
                styles["ReportBody"],
            ),
            Paragraph(
                escape(str(anomaly.get("message") or anomaly.get("kind") or "Review flag")),
                styles["ReportBody"],
            ),
        ])
    table = Table(
        rows,
        colWidths=[usable_width * 0.12, usable_width * 0.2, usable_width * 0.68],
        repeatRows=1,
        hAlign="LEFT",
    )
    table.setStyle(TableStyle([
        ("LINEBELOW", (0, 0), (-1, 0), 1, _TEAL),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, _BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    return table


def report_to_pdf(
    report: dict[str, Any],
    ranking: list[dict[str, Any]] | None = None,
    commits: list[dict[str, Any]] | None = None,
) -> bytes:
    """Render an executive summary, score evidence, activity, and review flags."""
    buffer = BytesIO()
    document = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        rightMargin=34,
        leftMargin=34,
        topMargin=30,
        bottomMargin=30,
        title="CodeCourt Contribution Report",
        author="CodeCourt",
    )
    styles = _report_styles()
    elements = []
    usable_width = landscape(A4)[0] - document.leftMargin - document.rightMargin

    contributors = _contributors(report, ranking)
    signals = available_signal_names(report, contributors)
    elements.extend([
        _report_banner(report, usable_width, styles),
        Spacer(1, 11),
        Paragraph("Summary", styles["ReportSection"]),
    ])
    summary, narrative = _summary_table(report, contributors, usable_width, styles)
    elements.extend([
        summary,
        Spacer(1, 6),
        Paragraph(narrative, styles["ReportSmall"]),
        Spacer(1, 10),
        Paragraph("Notes", styles["ReportSection"]),
        _executive_takeaways(report, contributors, signals, usable_width, styles),
        Spacer(1, 11),
        Paragraph("Leading contributors", styles["ReportSection"]),
    ])
    top_rows = _top_contributor_rows(contributors, signals, usable_width, styles)
    if top_rows is not None:
        elements.append(top_rows)
    else:
        elements.append(Paragraph(
            "No contributor ranking was available for this analysis.",
            styles["ReportBody"],
        ))

    weekly = _weekly_contributions(commits, contributors)
    elements.append(PageBreak())
    elements.append(Paragraph("Weekly activity", styles["ReportSection"]))
    if weekly:
        weeks, series, metric = weekly
        elements.append(Paragraph(
            f"Weekly {escape(metric)} by contributor",
            styles["ReportSmall"],
        ))
        elements.append(_contribution_chart(weeks, series))
        legend_parts = [
            f"<font color='{_CHART_COLORS[index % len(_CHART_COLORS)].hexval()}'"
            f">&#9679;</font> {escape(label)}"
            for index, (label, _) in enumerate(series)
        ]
        elements.append(Paragraph(" &nbsp;&nbsp; ".join(legend_parts), styles["ReportSmall"]))
        elements.append(Spacer(1, 8))
    else:
        elements.append(Paragraph(
            "No commit timeline data is available for this analysis.",
            styles["ReportBody"],
        ))
        elements.append(Spacer(1, 8))

    elements.append(Paragraph("Scoring detail", styles["ReportSection"]))
    elements.append(Paragraph(
        "Signal scores are normalized indicators. Weighted points show their "
        "contribution to the base score; the final score is the model output "
        "after any penalty. Model attributions on page one describe model "
        "inputs, not causes. A dash means a signal was unavailable.",
        styles["ReportSmall"],
    ))
    elements.append(Spacer(1, 6))
    if contributors:
        effective = report.get("effective_weights", {})
        headers = ["Rank", "Contributor"]
        headers.extend(
            f"{_SIGNAL_LABELS[name]}<br/>{effective.get(name, 0) * 100:.0f}% weight"
            for name in signals
        )
        header_cells = [
            Paragraph(header, styles["ReportTableHeader"])
            for header in headers
        ]
        header_cells.extend([
            Paragraph("Base<br/>score", styles["ReportTableHeader"]),
            Paragraph("Final<br/>score", styles["ReportTableHeader"]),
            Paragraph("Team<br/>share", styles["ReportTableHeader"]),
        ])
        table_data = [header_cells]
        for author in contributors:
            row = [
                str(author.get("rank", "")),
                Paragraph(
                    escape(str(author.get("display_name") or author.get("author_key") or "")),
                    styles["ReportBody"],
                ),
            ]
            row.extend(
                Paragraph(_signal_cell(author, name), styles["ReportSmall"])
                for name in signals
            )
            row.extend([
                f"{float(author.get('base_score', author.get('score', 0))):.2f}",
                f"{float(author.get('score', 0)):.2f}",
                f"{float(author.get('share_of_team', 0)):.1f}%",
            ])
            table_data.append(row)

        fixed_width = 35 + 125 + 55 + 55 + 68
        signal_width = (usable_width - fixed_width) / max(1, len(signals))
        widths = [35, 125] + [signal_width] * len(signals) + [55, 55, 68]
        table = Table(table_data, colWidths=widths, repeatRows=1, hAlign="LEFT")
        table.setStyle(TableStyle([
            ("LINEBELOW", (0, 0), (-1, 0), 1, _TEAL),
            ("LINEBELOW", (0, 1), (-1, -1), 0.35, _BORDER),
            ("ALIGN", (0, 0), (0, -1), "CENTER"),
            ("ALIGN", (2, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        elements.extend([table, Spacer(1, 12)])
    else:
        elements.append(Paragraph("No contributor rankings available.", styles["ReportBody"]))

    elements.append(PageBreak())
    chart = _score_chart(contributors)
    comparison = [
        Paragraph("Scores by contributor", styles["ReportSection"]),
    ]
    if chart is not None:
        comparison.append(chart)
    else:
        comparison.append(Paragraph(
            "No scores available to chart.",
            styles["ReportBody"],
        ))
    elements.append(KeepTogether(comparison))

    elements.append(Spacer(1, 8))
    elements.append(Paragraph("Patterns to review", styles["ReportSection"]))
    elements.append(Paragraph(
        "Flags identify patterns worth checking in context. They are not proof "
        "of misconduct and should not be used as an automatic judgment.",
        styles["ReportSmall"],
    ))
    elements.append(Spacer(1, 5))
    elements.append(_review_flags(report, usable_width, styles))

    def draw_footer(canvas: Any, doc: Any) -> None:
        canvas.saveState()
        canvas.setStrokeColor(_BORDER)
        canvas.setLineWidth(0.5)
        canvas.line(doc.leftMargin, 22, landscape(A4)[0] - doc.rightMargin, 22)
        canvas.setFont("Helvetica", 7)
        canvas.setFillColor(_MUTED)
        canvas.drawString(doc.leftMargin, 12, "CodeCourt  ·  Repository contribution analysis")
        canvas.drawRightString(
            landscape(A4)[0] - doc.rightMargin,
            12,
            f"Page {doc.page}",
        )
        canvas.restoreState()

    document.build(elements, onFirstPage=draw_footer, onLaterPages=draw_footer)
    return buffer.getvalue()


def write_report_pdf(
    report: dict[str, Any],
    path: Path,
    ranking: list[dict[str, Any]] | None = None,
    commits: list[dict[str, Any]] | None = None,
) -> None:
    """Write a PDF report to disk."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(report_to_pdf(report, ranking, commits))
