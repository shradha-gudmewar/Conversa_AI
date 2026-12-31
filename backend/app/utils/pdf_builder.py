from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

NAVY = colors.HexColor("#14213D")
BLUE = colors.HexColor("#2563EB")
TEAL = colors.HexColor("#16A085")
ICE = colors.HexColor("#EAF2FF")
SLATE = colors.HexColor("#475569")
AMBER = colors.HexColor("#D97706")
BORDER = colors.HexColor("#DCE6F5")


def build_session_report_pdf(report: dict) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.6 * inch,
        bottomMargin=0.6 * inch,
        title=f"Conversa AI Session Report - {report['title']}",
    )

    styles = getSampleStyleSheet()
    brand_style = ParagraphStyle(
        "Brand", parent=styles["Heading1"], fontSize=20, textColor=NAVY, spaceAfter=2
    )
    tagline_style = ParagraphStyle(
        "Tagline", parent=styles["Normal"], fontSize=9.5, textColor=BLUE, spaceAfter=12
    )
    h2_style = ParagraphStyle(
        "H2", parent=styles["Heading2"], fontSize=13, textColor=NAVY, spaceBefore=14, spaceAfter=6
    )
    body_style = ParagraphStyle(
        "Body", parent=styles["Normal"], fontSize=10, textColor=SLATE, leading=14
    )
    score_style = ParagraphStyle(
        "Score", parent=styles["Normal"], fontSize=28, textColor=TEAL, alignment=1, leading=32
    )
    tier_style = ParagraphStyle(
        "Tier", parent=styles["Normal"], fontSize=12, textColor=NAVY, alignment=1, spaceBefore=2
    )

    duration_sec = int(report.get("actual_duration_sec") or 0)
    mins, secs = divmod(duration_sec, 60)

    student_line = (
        f"Student: <b>{report.get('student_name') or 'Student'}</b>"
        + (f" ({report.get('student_email')})" if report.get("student_email") else "")
    )
    pron_display = (
        f"{report['pronunciation_score']} / 100"
        if report.get("pronunciation_available")
        else "Not measured (live audio required)"
    )

    story = [
        Paragraph("Conversa AI", brand_style),
        Paragraph("Turn Your Words Into Confidence. — Official Session Report", tagline_style),
        HRFlowable(width="100%", thickness=1.5, color=BLUE, spaceAfter=12),
        Paragraph(f"<b>{report['title']}</b>", ParagraphStyle("Title", parent=styles["Normal"], fontSize=14, textColor=NAVY)),
        Paragraph(student_line, body_style),
        Paragraph(
            f"Mode: {report['mode_name']} &nbsp;|&nbsp; Difficulty: {report['difficulty'].title()} &nbsp;|&nbsp; Completed: {str(report['completed_at'])[:10]}",
            body_style,
        ),
        Spacer(1, 14),
    ]

    # Score Summary Card
    summary_table = Table(
        [
            [
                Paragraph(f"<b>{report['overall_score']}/100</b>", score_style),
                Paragraph(f"<b>{mins:02d}:{secs:02d}</b><br/><font size=8 color='#475569'>DURATION</font>", ParagraphStyle("K", alignment=1, fontSize=14, textColor=NAVY)),
                Paragraph(f"<b>{report['wpm']} WPM</b><br/><font size=8 color='#475569'>SPEAKING PACE</font>", ParagraphStyle("K", alignment=1, fontSize=14, textColor=NAVY)),
                Paragraph(f"<b>{report['filler_word_count']}</b><br/><font size=8 color='#475569'>FILLER WORDS</font>", ParagraphStyle("K", alignment=1, fontSize=14, textColor=AMBER)),
            ],
            [Paragraph(f"<b>{report['score_tier']}</b>", tier_style), "", "", ""],
        ],
        colWidths=[2.0 * inch, 1.7 * inch, 1.7 * inch, 1.7 * inch],
    )
    summary_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), ICE),
            ("BOX", (0, 0), (-1, -1), 1, BORDER),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 10),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
            ("LINEAFTER", (0, 0), (2, 1), 0.5, BORDER),
        ])
    )
    story.append(summary_table)

    # Executive summary
    if report.get("summary_text"):
        story.append(Paragraph("Coaching Summary", h2_style))
        story.append(Paragraph(report["summary_text"], body_style))

    # Performance Breakdown Table
    story.append(Paragraph("Performance Breakdown", h2_style))
    metrics = [
        ("Fluency", f"{report['fluency_score']} / 100", "Excellent" if report["fluency_score"] >= 85 else ("Strong" if report["fluency_score"] >= 75 else "Developing")),
        ("Grammar", f"{report['grammar_score']} / 100", "Excellent" if report["grammar_score"] >= 85 else ("Strong" if report["grammar_score"] >= 75 else "Developing")),
        ("Vocabulary", f"{report['vocabulary_score']} / 100", "Excellent" if report["vocabulary_score"] >= 85 else ("Strong" if report["vocabulary_score"] >= 75 else "Developing")),
        ("Clarity", f"{report['clarity_score']} / 100", "Excellent" if report["clarity_score"] >= 85 else ("Strong" if report["clarity_score"] >= 75 else "Developing")),
        ("Pronunciation", pron_display, "Measured" if report.get("pronunciation_available") else "Unavailable"),
        ("Speaking Speed", f"{report['speaking_speed_score']} / 100", f"{report['wpm']} WPM"),
    ]
    breakdown_rows = [["Metric", "Score", "Assessment"]]
    for name, score_txt, label in metrics:
        breakdown_rows.append([name, score_txt, label])

    bd_table = Table(breakdown_rows, colWidths=[2.6 * inch, 1.8 * inch, 2.7 * inch])
    bd_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ICE]),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
            ("TOPPADDING", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ])
    )
    story.append(bd_table)

    # Strengths & Areas to Improve side by side
    strengths_html = "<br/>".join(
        f"<font color='#16A085'>&#10003;</font> <b>{i['title']}</b>" for i in report.get("strengths", [])
    ) or "Complete more turns for personalized strengths."
    improvements_html = "<br/>".join(
        f"<font color='#D97706'>&#9650;</font> <b>{i['title']}</b>" for i in report.get("improvements", [])
    ) or "Great balance — keep practicing regularly!"

    story.append(Spacer(1, 12))
    fi_table = Table(
        [
            ["Your Strengths", "Areas to Improve"],
            [Paragraph(strengths_html, body_style), Paragraph(improvements_html, body_style)],
        ],
        colWidths=[3.55 * inch, 3.55 * inch],
    )
    fi_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (0, 0), colors.HexColor("#D1FAE5")),
            ("BACKGROUND", (1, 0), (1, 0), colors.HexColor("#FFEDD5")),
            ("TEXTCOLOR", (0, 0), (-1, 0), NAVY),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ])
    )
    story.append(fi_table)

    if report.get("tips"):
        story.append(Paragraph("Personalized Improvement Plan", h2_style))
        for tip in report["tips"]:
            story.append(Paragraph(f"&bull; <b>{tip['title']}:</b> {tip['detail']}", body_style))

    if report.get("next_session_recommendation"):
        story.append(Paragraph("Recommended Next Step", h2_style))
        story.append(Paragraph(report["next_session_recommendation"], body_style))

    doc.build(story)
    return buffer.getvalue()
