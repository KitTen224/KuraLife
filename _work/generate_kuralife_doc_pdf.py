from __future__ import annotations

import argparse
import html
import re
import shutil
import subprocess
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    Image,
    KeepTogether,
    ListFlowable,
    ListItem,
    Paragraph,
    Preformatted,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas as pdf_canvas


PAGE_W, PAGE_H = A4
MARGIN = 20 * mm
NAVY = colors.HexColor("#1A3557")
BLUE = colors.HexColor("#2E86AB")
TEAL = colors.HexColor("#2F9C95")
INK = colors.HexColor("#1C1C1E")
MUTED = colors.HexColor("#6B7280")
SURFACE = colors.HexColor("#F4F7FA")
SURFACE_ALT = colors.HexColor("#FAFCFE")
RULE = colors.HexColor("#C9D7E3")
WHITE = colors.white


def register_fonts() -> tuple[str, str, str, str]:
    jp_path = Path(r"C:\Windows\Fonts\YuGothR.ttc")
    jp_medium_path = Path(r"C:\Windows\Fonts\YuGothM.ttc")
    jp_bold_path = Path(r"C:\Windows\Fonts\YuGothB.ttc")
    mono_path = Path(r"C:\Windows\Fonts\consola.ttf")
    pdfmetrics.registerFont(TTFont("KuraJP", str(jp_path), subfontIndex=0))
    pdfmetrics.registerFont(TTFont("KuraJP-M", str(jp_medium_path), subfontIndex=0))
    pdfmetrics.registerFont(TTFont("KuraJP-B", str(jp_bold_path), subfontIndex=0))
    pdfmetrics.registerFontFamily("KuraJP", normal="KuraJP", bold="KuraJP-B")
    if mono_path.exists():
        pdfmetrics.registerFont(TTFont("KuraMono", str(mono_path)))
        return "KuraJP", "KuraJP-M", "KuraJP-B", "KuraMono"
    return "KuraJP", "KuraJP-M", "KuraJP-B", "Courier"


def parse_frontmatter(raw: str) -> dict[str, str]:
    values: dict[str, str] = {}
    if not raw.startswith("---"):
        return values
    parts = raw.split("---", 2)
    if len(parts) < 3:
        return values
    for line in parts[1].splitlines():
        match = re.match(r"^([^:]+):\s*(.*)$", line)
        if match:
            values[match.group(1).strip()] = match.group(2).strip()
    return values


def strip_frontmatter(raw: str) -> str:
    if raw.startswith("---"):
        parts = raw.split("---", 2)
        if len(parts) == 3:
            return parts[2]
    return raw


def inline_markup(value: str) -> str:
    safe = html.escape(value, quote=False)
    safe = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r"\1", safe)
    safe = re.sub(r"`([^`]+)`", r'<font color="#1A3557">\1</font>', safe)
    safe = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", safe)
    return safe


def table_rows(lines: list[str]) -> list[list[str]]:
    rows: list[list[str]] = []
    for line in lines:
        raw = line.strip()
        if not (raw.startswith("|") and raw.endswith("|")):
            continue
        cells = [cell.strip() for cell in raw[1:-1].split("|")]
        if cells and all(re.fullmatch(r":?-{2,}:?", cell) for cell in cells):
            continue
        rows.append(cells)
    return rows


def make_table(rows: list[list[str]], styles: dict[str, ParagraphStyle]) -> Table:
    columns = max(len(row) for row in rows)
    normalized = [row + [""] * (columns - len(row)) for row in rows]
    longest = [0] * columns
    for row in normalized:
        for index, cell in enumerate(row):
            longest[index] = max(longest[index], min(len(cell), 34))

    available = PAGE_W - 2 * MARGIN
    weights = [max(1, value) for value in longest]
    widths = [available * weight / (sum(weights) or columns) for weight in weights]
    minimum = 34 if columns >= 6 else 42
    widths = [max(minimum, width) for width in widths]
    scale = available / sum(widths)
    widths = [width * scale for width in widths]

    flow_rows = []
    for row_index, row in enumerate(normalized):
        flow_rows.append([
            Paragraph(
                inline_markup(cell),
                styles["table_head"] if row_index == 0 else styles["table_cell"],
            )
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


def metadata_grid(meta: dict[str, str], styles: dict[str, ParagraphStyle]) -> Table:
    pairs = [
        [("プロジェクト名", meta.get("project_name", "")), ("文書名", meta.get("document_name", "")), ("文書コード", meta.get("document_id", ""))],
        [("バージョン", meta.get("version", "")), ("作成日", meta.get("date", "")), ("ステータス", meta.get("status", ""))],
        [("作成者", meta.get("author", "")), ("グループ名", meta.get("group", "")), ("", "")],
    ]
    cells = []
    for row in pairs:
        cells.append([
            Paragraph(
                f"<b>{inline_markup(label)}</b><br/>{inline_markup(value)}" if label else "",
                styles["metadata"],
            )
            for label, value in row
        ])
    table = Table(cells, colWidths=[(PAGE_W - 2 * MARGIN) / 3] * 3, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), SURFACE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.35, RULE),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return table


def render_mermaid(code: str, output_dir: Path, index: int) -> Path | None:
    mmdc = shutil.which("mmdc.cmd") or shutil.which("mmdc")
    if not mmdc:
        return None
    output_dir.mkdir(parents=True, exist_ok=True)
    source = output_dir / f"diagram-{index:02d}.mmd"
    image = output_dir / f"diagram-{index:02d}.png"
    source.write_text(code.strip() + "\n", encoding="utf-8")
    command = [mmdc, "-i", str(source), "-o", str(image), "-b", "white", "-s", "2"]
    result = subprocess.run(
        command,
        capture_output=True,
        text=True,
        timeout=90,
    )
    if result.returncode == 0 and image.exists():
        return image
    return None


def code_block(code_lines: list[str], styles: dict[str, ParagraphStyle], mono_name: str) -> Table:
    rows = [[Paragraph(inline_markup(line).replace("  ", "&nbsp;&nbsp;"), styles["code"])] for line in code_lines]
    table = Table(rows, colWidths=[PAGE_W - 2 * MARGIN - 14], hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), SURFACE),
        ("BOX", (0, 0), (-1, -1), 0.5, RULE),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 1),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
    ]))
    return table


def build_story(markdown_path: Path, styles: dict[str, ParagraphStyle], mono_name: str, render_dir: Path):
    raw = markdown_path.read_text(encoding="utf-8")
    lines = [line.rstrip() for line in strip_frontmatter(raw).splitlines()]
    story = []
    index = 0
    source_heading_seen = False
    metadata_table_skipped = False
    diagram_index = 0
    section_buffer = None

    def flush_section():
        nonlocal section_buffer
        if section_buffer:
            story.append(KeepTogether(section_buffer))
            section_buffer = None

    def add_flowable(flowable):
        if section_buffer is not None:
            section_buffer.append(flowable)
        else:
            story.append(flowable)

    while index < len(lines):
        line = lines[index]
        if not line.strip():
            index += 1
            continue

        heading = re.match(r"^(#{1,4})\s+(.+)$", line)
        if heading:
            level = len(heading.group(1))
            text = heading.group(2)
            if level == 1 and not source_heading_seen:
                source_heading_seen = True
                index += 1
                continue
            style_name = {1: "title", 2: "h2", 3: "h3", 4: "h4"}[level]
            if level == 3 and "画面レイアウト" in text:
                flush_section()
                section_buffer = [Paragraph(inline_markup(text), styles[style_name])]
            elif level == 4 and section_buffer is not None:
                # Keep the first subheading (normally "項目説明") with the
                # screen heading and its table.  Flushing here used to leave
                # the screen title at the bottom of one page and the table on
                # the next page.
                section_buffer.append(Paragraph(inline_markup(text), styles[style_name]))
            else:
                flush_section()
                story.append(Paragraph(inline_markup(text), styles[style_name]))
            index += 1
            continue

        if line.startswith("```"):
            language = line[3:].strip().lower()
            code_lines: list[str] = []
            index += 1
            while index < len(lines) and not lines[index].startswith("```"):
                code_lines.append(lines[index])
                index += 1
            if index < len(lines):
                index += 1
            if language == "mermaid":
                diagram_index += 1
                rendered = render_mermaid("\n".join(code_lines), render_dir, diagram_index)
                if rendered:
                    from PIL import Image as PILImage
                    with PILImage.open(rendered) as image:
                        width, height = image.size
                    max_width = PAGE_W - 2 * MARGIN
                    max_height = 130 * mm
                    scale = min(max_width / width, max_height / height, 1)
                    add_flowable(Image(str(rendered), width=width * scale, height=height * scale, hAlign="LEFT"))
                else:
                    add_flowable(code_block(code_lines, styles, mono_name))
            else:
                add_flowable(code_block(code_lines, styles, mono_name))
            add_flowable(Spacer(1, 8))
            continue

        if line.startswith("|"):
            block = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                block.append(lines[index])
                index += 1
            rows = table_rows(block)
            if rows:
                if not metadata_table_skipped and len(rows) >= 2 and rows[0][:2] == ["項目", "内容"]:
                    metadata_table_skipped = True
                    continue
                add_flowable(make_table(rows, styles))
                add_flowable(Spacer(1, 9))
            continue

        if line.startswith("- "):
            items = []
            while index < len(lines) and lines[index].startswith("- "):
                item = lines[index][2:]
                if item.startswith("[ ] "):
                    item = "□ " + item[4:]
                elif item.startswith(("[x] ", "[X] ")):
                    item = "■ " + item[4:]
                items.append(ListItem(Paragraph(inline_markup(item), styles["body"]), leftIndent=8))
                index += 1
            add_flowable(ListFlowable(items, bulletType="bullet", leftIndent=16, bulletFontName=styles["body"].fontName, bulletFontSize=6))
            add_flowable(Spacer(1, 5))
            continue

        paragraph_lines = [line]
        index += 1
        while index < len(lines):
            next_line = lines[index]
            if not next_line.strip() or next_line.startswith(("#", "- ", "|", "```")):
                break
            paragraph_lines.append(next_line)
            index += 1
        add_flowable(Paragraph(inline_markup(" ".join(paragraph_lines)), styles["body"]))
        add_flowable(Spacer(1, 5))

    flush_section()
    # Do not let the final table's trailing spacer create an otherwise blank
    # page when the last table already reaches the bottom of the page.
    while story and isinstance(story[-1], Spacer):
        story.pop()
    return story


class NumberedCanvas(pdf_canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        page_count = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self._draw_total_page_number(page_count)
            super().showPage()
        super().save()

    def _draw_total_page_number(self, page_count: int):
        self.saveState()
        self.setFont("KuraJP", 8)
        self.setFillColor(MUTED)
        self.drawRightString(PAGE_W - MARGIN, 10 * mm, f"Page {self._pageNumber} / {page_count}")
        self.restoreState()


def header_footer(meta: dict[str, str]):
    def draw(canvas, document):
        canvas.saveState()
        canvas.setStrokeColor(RULE)
        canvas.setLineWidth(0.5)
        canvas.line(MARGIN, PAGE_H - 13 * mm, PAGE_W - MARGIN, PAGE_H - 13 * mm)
        canvas.setFont("KuraJP-B", 8)
        canvas.setFillColor(NAVY)
        canvas.drawString(MARGIN, PAGE_H - 10 * mm, meta.get("document_id", ""))
        canvas.setFillColor(MUTED)
        canvas.drawString(MARGIN, 10 * mm, meta.get("group", ""))
        canvas.setStrokeColor(RULE)
        canvas.line(MARGIN, 13 * mm, PAGE_W - MARGIN, 13 * mm)
        canvas.restoreState()
    return draw


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--render-dir", required=True)
    args = parser.parse_args()

    input_path = Path(args.input)
    output_path = Path(args.output)
    raw = input_path.read_text(encoding="utf-8")
    meta = parse_frontmatter(raw)
    jp_name, medium_name, bold_name, mono_name = register_fonts()
    styles = {
        "body": ParagraphStyle("body", fontName=jp_name, fontSize=8.9, leading=13.4, textColor=INK, alignment=TA_LEFT),
        "title": ParagraphStyle("title", fontName=bold_name, fontSize=28, leading=34, textColor=NAVY, spaceBefore=4, spaceAfter=6),
        "h2": ParagraphStyle("h2", fontName=bold_name, fontSize=15.5, leading=22, textColor=NAVY, spaceBefore=13, spaceAfter=6, keepWithNext=1),
        "h3": ParagraphStyle("h3", fontName=medium_name, fontSize=11.2, leading=16, textColor=BLUE, spaceBefore=9, spaceAfter=4, keepWithNext=1),
        "h4": ParagraphStyle("h4", fontName=medium_name, fontSize=10, leading=14, textColor=TEAL, spaceBefore=7, spaceAfter=3, keepWithNext=1),
        "metadata": ParagraphStyle("metadata", fontName=jp_name, fontSize=8.8, leading=12, textColor=INK, wordWrap="CJK"),
        "table_cell": ParagraphStyle("table_cell", fontName=jp_name, fontSize=6.8, leading=9.4, textColor=INK, wordWrap="CJK"),
        "table_head": ParagraphStyle("table_head", fontName=medium_name, fontSize=6.8, leading=9.4, textColor=WHITE, wordWrap="CJK"),
        # Mermaid source contains Japanese node labels; use the JP font so labels
        # do not disappear when diagram rendering is unavailable.
        "code": ParagraphStyle("code", fontName=jp_name, fontSize=5.8, leading=7.2, textColor=INK, wordWrap="CJK"),
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    render_dir = Path(args.render_dir)
    render_dir.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        rightMargin=MARGIN,
        leftMargin=MARGIN,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=f"KuraLife {meta.get('document_id', '')} {meta.get('document_name', '')}",
        author=meta.get("author", ""),
        subject=meta.get("document_name", ""),
    )
    story = [Paragraph(inline_markup(meta.get("document_name", "")), styles["title"]), metadata_grid(meta, styles), Spacer(1, 14)]
    story.extend(build_story(input_path, styles, mono_name, render_dir))
    doc.build(
        story,
        onFirstPage=header_footer(meta),
        onLaterPages=header_footer(meta),
        canvasmaker=NumberedCanvas,
    )
    print(output_path)


if __name__ == "__main__":
    main()
