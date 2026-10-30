from __future__ import annotations

import argparse
import re
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    KeepTogether,
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    Preformatted,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont


PAGE_W, PAGE_H = A4
MARGIN = 20 * mm
NAVY = colors.HexColor("#1A3557")
BLUE = colors.HexColor("#2E86AB")
TEAL = colors.HexColor("#2F9C95")
INK = colors.HexColor("#1C1C1E")
MUTED = colors.HexColor("#5F6B76")
SURFACE = colors.HexColor("#F4F7FA")
SURFACE_ALT = colors.HexColor("#FAFCFE")
RULE = colors.HexColor("#D9E2EA")
WHITE = colors.white


def register_fonts() -> tuple[str, str]:
    japanese = r"C:\Windows\Fonts\NotoSansJP-VF.ttf"
    mono = r"C:\Windows\Fonts\consola.ttf"
    pdfmetrics.registerFont(TTFont("KuraJP", japanese))
    if Path(mono).exists():
        pdfmetrics.registerFont(TTFont("KuraMono", mono))
        return "KuraJP", "KuraMono"
    return "KuraJP", "Courier"


def inline_markup(value: str) -> str:
    value = value.replace("<", "&lt;").replace(">", "&gt;").replace("&", "&amp;")
    # The replacement above intentionally escapes ampersands first in the final pass below.
    value = value.replace("&amp;lt;", "&lt;").replace("&amp;gt;", "&gt;")
    value = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r"\1 (\2)", value)
    value = re.sub(r"`([^`]+)`", r'<font color="#1A3557">\1</font>', value)
    value = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", value)
    return value


def table_rows(lines: list[str]) -> list[list[str]]:
    parsed: list[list[str]] = []
    for line in lines:
        raw = line.strip()
        if not (raw.startswith("|") and raw.endswith("|")):
            continue
        cells = [cell.strip() for cell in raw[1:-1].split("|")]
        if cells and all(re.fullmatch(r":?-{2,}:?", cell) for cell in cells):
            continue
        parsed.append(cells)
    return parsed


def make_table(rows: list[list[str]], styles: dict[str, ParagraphStyle]) -> Table:
    columns = max(len(row) for row in rows)
    normalized = [row + [""] * (columns - len(row)) for row in rows]
    longest = [0] * columns
    for row in normalized:
        for index, cell in enumerate(row):
            longest[index] = max(longest[index], min(len(cell), 32))

    available = PAGE_W - 2 * MARGIN
    # Give descriptive columns a little more room, while keeping wide tables printable.
    weights = [max(1, value) for value in longest]
    if columns >= 7:
        weights = [max(5, value) for value in weights]
    total = sum(weights) or columns
    widths = [available * weight / total for weight in weights]
    if columns >= 7:
        # Keep IDs and short labels readable in wide design-spec tables.
        wide_minimums = [46, 46, 42, 48, 58, 48, 56, 64, 50]
        if len(wide_minimums) < columns:
            wide_minimums.extend([42] * (columns - len(wide_minimums)))
        widths = [max(wide_minimums[i], width) for i, width in enumerate(widths)]
    else:
        widths = [max(44, width) for width in widths]
    scale = available / sum(widths)
    widths = [width * scale for width in widths]

    cell_style = styles["table_cell"]
    head_style = styles["table_head"]
    flow_rows = []
    for row_index, row in enumerate(normalized):
        flow_rows.append([
            Paragraph(inline_markup(cell), head_style if row_index == 0 else cell_style)
            for cell in row
        ])

    table = Table(flow_rows, colWidths=widths, repeatRows=1, hAlign="LEFT", splitByRow=1)
    commands = [
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("GRID", (0, 0), (-1, -1), 0.35, RULE),
    ]
    for row_index in range(1, len(flow_rows)):
        if row_index % 2 == 0:
            commands.append(("BACKGROUND", (0, row_index), (-1, row_index), SURFACE_ALT))
    table.setStyle(TableStyle(commands))
    return table


def metadata_table(styles: dict[str, ParagraphStyle]) -> Table:
    rows = [
        ["項目", "内容"],
        ["プロジェクト名", "KuraLife"],
        ["文書名", "画面一覧"],
        ["文書コード", "KRL-SF-001"],
        ["バージョン", "0.2"],
        ["作成日", "2026/10/30"],
        ["グループ名", "ASIA UNITY"],
        ["ステータス", "Draft - v0.2 design baseline"],
    ]
    flow_rows = [
        [Paragraph(inline_markup(cell), styles["table_head"] if i == 0 else styles["table_cell"]) for cell in row]
        for i, row in enumerate(rows)
    ]
    table = Table(flow_rows, colWidths=[42 * mm, 118 * mm], repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("BACKGROUND", (0, 1), (0, -1), SURFACE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.35, RULE),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return table


def build_story(markdown_path: Path, styles: dict[str, ParagraphStyle], mono_name: str):
    raw_lines = markdown_path.read_text(encoding="utf-8").splitlines()
    lines: list[str] = []
    in_frontmatter = False
    frontmatter_seen = False
    for line in raw_lines:
        if line.strip() == "---" and not frontmatter_seen:
            in_frontmatter = True
            frontmatter_seen = True
            continue
        if in_frontmatter and line.strip() == "---":
            in_frontmatter = False
            continue
        if not in_frontmatter:
            lines.append(line.rstrip())

    story = []
    index = 0
    first_heading_done = False
    while index < len(lines):
        line = lines[index]
        if not line.strip():
            index += 1
            continue
        if line.strip() == "---":
            index += 1
            continue

        heading = re.match(r"^(#{1,4})\s+(.+)$", line)
        if heading:
            level = len(heading.group(1))
            text = heading.group(2)
            style = styles[{1: "title", 2: "h2", 3: "h3", 4: "h4"}[level]]
            story.append(Paragraph(inline_markup(text), style))
            if level == 1 and not first_heading_done:
                # The source Markdown already contains the metadata table directly
                # after the title; do not inject a second copy here.
                story.append(Spacer(1, 8))
                first_heading_done = True
            index += 1
            continue

        if line.startswith("```"):
            code_lines = []
            index += 1
            while index < len(lines) and not lines[index].startswith("```"):
                code_lines.append(lines[index])
                index += 1
            if index < len(lines):
                index += 1
            code_style = ParagraphStyle(
                "code_line", parent=styles["body"], fontName="KuraJP",
                fontSize=7.5, leading=10.5, textColor=INK,
            )
            code_rows = []
            for code_line in code_lines:
                safe_line = inline_markup(code_line).replace("  ", "&nbsp;&nbsp;")
                code_rows.append([Paragraph(safe_line, code_style)])
            code_table = Table(code_rows, colWidths=[PAGE_W - 2 * MARGIN - 14], hAlign="LEFT")
            code_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), SURFACE),
                ("BOX", (0, 0), (-1, -1), 0.5, RULE),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("TOPPADDING", (0, 0), (-1, -1), 1),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
            ]))
            story.append(code_table)
            story.append(Spacer(1, 8))
            continue

        if line.startswith("|"):
            block = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                block.append(lines[index])
                index += 1
            rows = table_rows(block)
            if rows:
                story.append(make_table(rows, styles))
                story.append(Spacer(1, 9))
            continue

        if line.startswith("- "):
            items = []
            while index < len(lines) and lines[index].startswith("- "):
                item_text = lines[index][2:]
                if item_text.startswith("[ ] "):
                    item_text = "□ " + item_text[4:]
                elif item_text.startswith("[x] ") or item_text.startswith("[X] "):
                    item_text = "■ " + item_text[4:]
                items.append(ListItem(Paragraph(inline_markup(item_text), styles["body"]), leftIndent=8))
                index += 1
            story.append(ListFlowable(items, bulletType="bullet", start="circle", leftIndent=16, bulletFontName=styles["body"].fontName, bulletFontSize=6))
            story.append(Spacer(1, 5))
            continue

        paragraph_lines = [line]
        index += 1
        while index < len(lines):
            next_line = lines[index]
            if (not next_line.strip() or next_line.startswith(("#", "- ", "|", "```")) or next_line.strip() == "---"):
                break
            paragraph_lines.append(next_line)
            index += 1
        story.append(Paragraph(inline_markup(" ".join(paragraph_lines)), styles["body"]))
        story.append(Spacer(1, 5))

    return story


def header_footer(canvas, document):
    canvas.saveState()
    canvas.setStrokeColor(RULE)
    canvas.setLineWidth(0.5)
    canvas.line(MARGIN, PAGE_H - 13 * mm, PAGE_W - MARGIN, PAGE_H - 13 * mm)
    canvas.setFont("KuraJP", 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(MARGIN, PAGE_H - 10 * mm, "KuraLife  |  KRL-SF-001  画面一覧 v0.2")
    canvas.drawRightString(PAGE_W - MARGIN, 10 * mm, f"ASIA UNITY  |  {canvas.getPageNumber()}")
    canvas.setStrokeColor(RULE)
    canvas.line(MARGIN, 13 * mm, PAGE_W - MARGIN, 13 * mm)
    canvas.restoreState()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    jp_name, mono_name = register_fonts()
    styles = {
        "body": ParagraphStyle(
            "body", fontName=jp_name, fontSize=8.5, leading=13,
            textColor=INK, alignment=TA_LEFT, spaceAfter=0,
        ),
        "title": ParagraphStyle(
            "title", fontName=jp_name, fontSize=22, leading=28,
            textColor=NAVY, spaceBefore=4, spaceAfter=6,
        ),
        "h2": ParagraphStyle(
            "h2", fontName=jp_name, fontSize=14, leading=20,
            textColor=NAVY, spaceBefore=13, spaceAfter=6,
            keepWithNext=1,
        ),
        "h3": ParagraphStyle(
            "h3", fontName=jp_name, fontSize=10.5, leading=15,
            textColor=BLUE, spaceBefore=9, spaceAfter=4,
            keepWithNext=1,
        ),
        "h4": ParagraphStyle(
            "h4", fontName=jp_name, fontSize=9.5, leading=13,
            textColor=TEAL, spaceBefore=7, spaceAfter=3,
            keepWithNext=1,
        ),
        "table_cell": ParagraphStyle(
            "table_cell", fontName=jp_name, fontSize=6.5, leading=9,
            textColor=INK, wordWrap="CJK",
        ),
        "table_head": ParagraphStyle(
            "table_head", fontName=jp_name, fontSize=6.5, leading=9,
            textColor=WHITE, wordWrap="CJK",
        ),
    }

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(output), pagesize=A4,
        rightMargin=MARGIN, leftMargin=MARGIN,
        topMargin=18 * mm, bottomMargin=18 * mm,
        title="KuraLife KRL-SF-001 画面一覧 v0.2",
        author="ASIA UNITY",
        subject="KuraLife Screen List v0.2",
    )
    story = build_story(Path(args.input), styles, mono_name)
    doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)
    print(output)


if __name__ == "__main__":
    main()
