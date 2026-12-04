"""Report Generation Service (PDF via ReportLab, CSV, GeoJSON)."""

from __future__ import annotations

import csv
import io
import json
from datetime import datetime, timezone
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def generate_csv_report(spaces: list[dict[str, Any]]) -> bytes:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "space_code",
            "name",
            "neighborhood",
            "space_type",
            "verification_status",
            "area_sqm",
            "fspi_score",
            "priority_class",
            "recommended_use",
            "nearest_park_m",
            "nearest_road_m",
            "nearest_school_m",
            "pop_density_sqkm",
            "estimated_pop_served",
        ]
    )
    for s in spaces:
        fspi = s.get("fspi") or {}
        writer.writerow(
            [
                s.get("space_code"),
                s.get("name"),
                s.get("neighborhood"),
                s.get("space_type"),
                s.get("verification_status"),
                s.get("area_sqm"),
                fspi.get("total_score"),
                fspi.get("priority_class"),
                s.get("recommended_use"),
                s.get("nearest_park_m"),
                s.get("nearest_road_m"),
                s.get("nearest_school_m"),
                s.get("pop_density_sqkm"),
                s.get("estimated_pop_served"),
            ]
        )
    return buf.getvalue().encode("utf-8-sig")


def generate_pdf_report(
    title: str,
    spaces: list[dict[str, Any]],
    data_sources: list[dict[str, Any]],
) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    story = []

    story.append(Paragraph("FORGOTTEN SPACES — Urban GIS Intelligence Report", styles["Title"]))
    story.append(Paragraph(title, styles["Heading2"]))
    story.append(
        Paragraph(
            f"Study Area: New Damietta City, Egypt | Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
            styles["Normal"],
        )
    )
    story.append(Spacer(1, 14))

    total_area = sum(float(s.get("area_sqm") or 0) for s in spaces)
    high_cnt = sum(1 for s in spaces if (s.get("fspi") or {}).get("priority_class") == "High")
    pop_served = sum(int(s.get("estimated_pop_served") or 0) for s in spaces)

    story.append(Paragraph("1. Executive Summary", styles["Heading3"]))
    story.append(
        Paragraph(
            f"Total Identified Candidate Spaces: {len(spaces)} | Total Area: {total_area:,.1f} m² | "
            f"High Priority Spaces: {high_cnt} | Potential Population Served: {pop_served:,}",
            styles["Normal"],
        )
    )
    story.append(Spacer(1, 10))

    story.append(Paragraph("2. Priority Ranking (FSPI & Recommended Reuse)", styles["Heading3"]))
    table_data = [["Code", "Name", "Area (m²)", "FSPI", "Priority", "Recommended Use", "Status"]]
    sorted_spaces = sorted(spaces, key=lambda s: (s.get("fspi") or {}).get("total_score", 0), reverse=True)
    for s in sorted_spaces[:20]:
        fspi = s.get("fspi") or {}
        table_data.append(
            [
                str(s.get("space_code", "")),
                str(s.get("name", ""))[:26],
                f"{float(s.get('area_sqm') or 0):,.0f}",
                str(fspi.get("total_score", "-")),
                str(fspi.get("priority_class", "-")),
                str(s.get("recommended_use", "-")),
                str(s.get("verification_status", "-")),
            ]
        )

    t = Table(table_data, repeatRows=1)
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ]
        )
    )
    story.append(t)
    story.append(Spacer(1, 14))

    story.append(Paragraph("3. Data Sources & Methodology Limitations", styles["Heading3"]))
    for ds in data_sources:
        story.append(
            Paragraph(
                f"• {ds.get('name')} ({ds.get('provider')}, {ds.get('crs')}): {ds.get('limitations')}",
                styles["Normal"],
            )
        )
    story.append(Spacer(1, 8))
    story.append(
        Paragraph(
            "Disclaimer: Remote sensing and OpenStreetMap spatial-gap analysis cannot confirm legal ownership, "
            "parcel tenure, or municipal availability. Field verification is mandatory prior to intervention.",
            styles["Italic"],
        )
    )

    doc.build(story)
    return buf.getvalue()
