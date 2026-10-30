import os
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas as pdfcanvas
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    KeepTogether,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


ROOT = Path.cwd()
DEFAULT_OUTPUT_PDF = ROOT / "sekkeisho" / "pdf" / "KRL-FL-001-function-list.pdf"
OUTPUT_PDF = Path(os.environ.get("KRL_PDF_OUTPUT", str(DEFAULT_OUTPUT_PDF)))
OUTPUT_DIR = OUTPUT_PDF.parent

FONT_PATH = Path(r"C:\Windows\Fonts\meiryo.ttc")
FONT_BOLD_PATH = Path(r"C:\Windows\Fonts\meiryob.ttc")
if not FONT_PATH.exists() or not FONT_BOLD_PATH.exists():
    raise FileNotFoundError("Meiryo font files were not found.")

pdfmetrics.registerFont(TTFont("Meiryo", str(FONT_PATH), subfontIndex=0))
pdfmetrics.registerFont(TTFont("Meiryo-Bold", str(FONT_BOLD_PATH), subfontIndex=0))

PAGE_WIDTH, PAGE_HEIGHT = A4
MARGIN_X = 20 * mm
TOP_MARGIN = 23 * mm
BOTTOM_MARGIN = 20 * mm

NAVY = colors.HexColor("#1A3557")
BLUE = colors.HexColor("#2E86AB")
GOLD = colors.HexColor("#F0A500")
SURFACE = colors.HexColor("#F4F7FA")
TEXT = colors.HexColor("#1C1C1E")
MUTED = colors.HexColor("#6B7280")
GRID = colors.HexColor("#CBD5E1")


def p(text, style):
    return Paragraph(text, style)


class NumberedCanvas:
    """Two-pass canvas so footer page numbers can show the total page count."""

    def __init__(self, *args, **kwargs):
        self._canvas = pdfcanvas.Canvas(*args, **kwargs)
        self._doc = self._canvas._doc
        self._saved_page_states = []

    def __getattr__(self, name):
        return getattr(self._canvas, name)

    def showPage(self):
        self._saved_page_states.append(dict(self._canvas.__dict__))
        self._canvas._startPage()

    def save(self):
        total = len(self._saved_page_states)
        for state in self._saved_page_states:
            self._canvas.__dict__.update(state)
            self.draw_header_footer(total)
            self._canvas.showPage()
        self._canvas.save()

    def draw_header_footer(self, total):
        canvas = self._canvas
        canvas.saveState()

        canvas.setFont("Meiryo-Bold", 8)
        canvas.setFillColor(NAVY)
        canvas.drawString(MARGIN_X, PAGE_HEIGHT - 13 * mm, "KRL-FL-001")
        canvas.setStrokeColor(GRID)
        canvas.setLineWidth(0.5)
        canvas.line(MARGIN_X, PAGE_HEIGHT - 16 * mm, PAGE_WIDTH - MARGIN_X, PAGE_HEIGHT - 16 * mm)

        canvas.setFont("Meiryo", 8)
        canvas.setFillColor(MUTED)
        canvas.drawString(MARGIN_X, 12 * mm, "ASIA UNITY")
        canvas.drawRightString(PAGE_WIDTH - MARGIN_X, 12 * mm, f"Page {self._canvas.getPageNumber()} / {total}")
        canvas.restoreState()


def on_page(canvas, doc):
    # The actual header/footer is drawn by NumberedCanvas after all pages are built.
    return None


def build_styles():
    styles = getSampleStyleSheet()
    styles.add(
        ParagraphStyle(
            name="DocTitle",
            parent=styles["Title"],
            fontName="Meiryo-Bold",
            fontSize=24,
            leading=30,
            textColor=NAVY,
            alignment=TA_LEFT,
            spaceAfter=8 * mm,
        )
    )
    styles.add(
        ParagraphStyle(
            name="Section",
            parent=styles["Heading2"],
            fontName="Meiryo-Bold",
            fontSize=14,
            leading=19,
            textColor=NAVY,
            spaceBefore=5 * mm,
            spaceAfter=3 * mm,
        )
    )
    styles.add(
        ParagraphStyle(
            name="BodyJP",
            parent=styles["BodyText"],
            fontName="Meiryo",
            fontSize=9.5,
            leading=14,
            textColor=TEXT,
            spaceAfter=2 * mm,
        )
    )
    styles.add(
        ParagraphStyle(
            name="SmallJP",
            parent=styles["BodyText"],
            fontName="Meiryo",
            fontSize=8,
            leading=11,
            textColor=TEXT,
        )
    )
    styles.add(
        ParagraphStyle(
            name="MetaLabel",
            parent=styles["BodyText"],
            fontName="Meiryo-Bold",
            fontSize=8.5,
            leading=11,
            textColor=NAVY,
        )
    )
    styles.add(
        ParagraphStyle(
            name="TableHeader",
            parent=styles["BodyText"],
            fontName="Meiryo-Bold",
            fontSize=7.8,
            leading=10,
            textColor=colors.white,
            alignment=TA_CENTER,
        )
    )
    styles.add(
        ParagraphStyle(
            name="TableCell",
            parent=styles["BodyText"],
            fontName="Meiryo",
            fontSize=7.4,
            leading=9.5,
            textColor=TEXT,
            wordWrap="CJK",
        )
    )
    styles.add(
        ParagraphStyle(
            name="TableCellCenter",
            parent=styles["TableCell"],
            alignment=TA_CENTER,
        )
    )
    styles.add(
        ParagraphStyle(
            name="BulletJP",
            parent=styles["BodyText"],
            fontName="Meiryo",
            fontSize=9.5,
            leading=14,
            leftIndent=12,
            firstLineIndent=-8,
            textColor=TEXT,
            spaceAfter=1.5 * mm,
        )
    )
    return styles


def make_metadata(styles):
    cell_style = ParagraphStyle(
        "MetaCompact",
        parent=styles["SmallJP"],
        fontName="Meiryo",
        fontSize=8,
        leading=10,
        textColor=TEXT,
        wordWrap="CJK",
    )

    def cell(label, value):
        return p(
            f'<font name="Meiryo-Bold" color="#1A3557">{label}</font><br/>{value}',
            cell_style,
        )

    rows = [
        [cell("プロジェクト名", "KuraLife"), cell("文書名", "機能一覧"), cell("文書コード", "KRL-FL-001")],
        [cell("バージョン", "0.1"), cell("作成日", "2026/10/28"), cell("ステータス", "Draft（初版案）")],
        [cell("作成者", "TRUONG THI KIM THUONG"), cell("グループ名", "ASIA UNITY"), cell("", "")],
    ]
    table = Table(rows, colWidths=[56.7 * mm, 56.7 * mm, 56.6 * mm], hAlign="LEFT")
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), SURFACE),
                ("BOX", (0, 0), (-1, -1), 0.6, GRID),
                ("INNERGRID", (0, 0), (-1, -1), 0.35, GRID),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]
        )
    )
    return table


def make_function_table(styles):
    rows = [
        ["No.", "機能ID", "大分類", "機能名", "機能概要", "備考"],
        ["1", "FR-AUTH-001", "認証", "ユーザー登録", "ユーザーがアカウントを新規登録する。", "必須機能"],
        ["2", "FR-AUTH-002", "認証", "ログイン", "登録済みユーザーがログインする。", "ユーザーごとにデータを分離"],
        ["3", "FR-AUTH-003", "認証", "アカウント削除", "ユーザーが自分のアカウント削除を申請・実行する。", "削除対象の詳細はデータ設計で定義"],
        ["4", "FR-DOC-001", "書類", "書類撮影", "スマートフォンのカメラで書類を撮影する。", "複数ページ対応"],
        ["5", "FR-DOC-002", "書類", "画像品質チェック", "AI送信前に、ぼけ、暗さ、傾き、反射、欠落などを確認する。", "不良時は再撮影を促す"],
        ["6", "FR-AI-001", "AI", "書類内容解析", "日本語の書類画像から内容を解析し、確認用の結果を作成する。", "不明な情報を推測しない"],
        ["7", "FR-AI-002", "AI", "書類分類", "書類を「行政」「保険」「税金」などに分類する。", "判定できない場合は「分類不明」"],
        ["8", "FR-AI-003", "AI", "重要度判定", "書類の重要度をAIが提案する。", "ユーザーが修正可能。期限3日前以内は「近日期限」"],
        ["9", "FR-AI-004", "AI", "説明・翻訳", "選択言語でAIの説明を表示し、全文翻訳をポップアップ表示する。", "AI送信前に言語を選択"],
        ["10", "FR-AI-005", "AI", "対応情報抽出", "書類からToDo、期限、金額などの対応情報を抽出する。", "保存前にユーザーが確認"],
        ["11", "FR-TODO-001", "ToDo", "ToDo確認・編集・登録", "AIが抽出したToDoを確認・編集し、必要なものだけ登録する。", "1書類から複数登録可能"],
        ["12", "FR-TODO-002", "ToDo", "ToDo進捗管理", "ToDoの未完了・完了状態と完了履歴を管理する。", "完了後は期限通知を停止"],
        ["13", "FR-NOT-001", "通知", "期限通知", "サーバーの日本時間を基準に、期限の3日前と1日前に通知する。", "通知文例：ToDo「&lt;title&gt;」の期限は&lt;due_date&gt;です。"],
        ["14", "FR-DASH-001", "ダッシュボード", "状況一覧表示", "未完了、近日期限、期限超過、完了済みのToDoを一覧表示する。", "-"],
        ["15", "FR-PAY-001", "支払", "請求書画像保存", "ユーザーが選択した場合に限り、請求書画像を保存する。", "自動保存しない"],
        ["16", "FR-PAY-002", "支払", "月別支払履歴", "支払年月、発行日、期限、支払日、支払状態などを管理する。", "同じ月・同じ種類の複数記録を登録可能"],
    ]
    formatted = []
    for row_index, row in enumerate(rows):
        if row_index == 0:
            formatted.append([p(value, styles["TableHeader"]) for value in row])
        else:
            formatted.append(
                [
                    p(row[0], styles["TableCellCenter"]),
                    p(row[1], styles["TableCell"]),
                    p(row[2], styles["TableCellCenter"]),
                    p(row[3], styles["TableCell"]),
                    p(row[4], styles["TableCell"]),
                    p(row[5], styles["TableCell"]),
                ]
            )
    table = Table(
        formatted,
        colWidths=[9 * mm, 27 * mm, 18 * mm, 25 * mm, 66 * mm, 25 * mm],
        repeatRows=1,
        hAlign="LEFT",
    )
    commands = [
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("BOX", (0, 0), (-1, -1), 0.6, GRID),
        ("INNERGRID", (0, 0), (-1, -1), 0.3, GRID),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 3),
        ("RIGHTPADDING", (0, 0), (-1, -1), 3),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]
    for row_index in range(1, len(rows)):
        if row_index % 2 == 1:
            commands.append(("BACKGROUND", (0, row_index), (-1, row_index), SURFACE))
    table.setStyle(TableStyle(commands))
    return table


def bullet(text, styles):
    return p(f"・{text}", styles["BulletJP"])


def build_pdf():
    if OUTPUT_PDF.exists():
        raise FileExistsError(f"Refusing to overwrite existing final PDF: {OUTPUT_PDF}")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    doc = BaseDocTemplate(
        str(OUTPUT_PDF),
        pagesize=A4,
        leftMargin=MARGIN_X,
        rightMargin=MARGIN_X,
        topMargin=TOP_MARGIN,
        bottomMargin=BOTTOM_MARGIN,
        title="KuraLife - 機能一覧",
        author="TRUONG THI KIM THUONG / ASIA UNITY",
    )
    frame = Frame(
        MARGIN_X,
        BOTTOM_MARGIN,
        PAGE_WIDTH - 2 * MARGIN_X,
        PAGE_HEIGHT - TOP_MARGIN - BOTTOM_MARGIN,
        id="normal",
    )
    doc.addPageTemplates([PageTemplate(id="main", frames=[frame], onPage=on_page)])

    styles = build_styles()
    story = [
        p("機能一覧", styles["DocTitle"]),
        make_metadata(styles),
        Spacer(1, 5 * mm),
        p("1. 対象・前提", styles["Section"]),
        bullet("日本在住の外国人を対象としたスマートフォンアプリである。", styles),
        bullet("主なテスト対象は、市区町村が発行する国民健康保険に関する納付書類とする。", styles),
        bullet("入力書類の原文は日本語とし、AIによる説明・翻訳はベトナム語、ミャンマー語、ネパール語、インドネシア語、カンボジア語に対応する。", styles),
        bullet("AIへ送信する前にユーザーが言語を選択し、解析後に選択言語の説明と全文翻訳ポップアップを表示する。", styles),
        p("2. 機能一覧", styles["Section"]),
        make_function_table(styles),
        Spacer(1, 3 * mm),
        p("3. 共通ルール・対象外", styles["Section"]),
        bullet("AIの解析結果は、ユーザーが確認・編集した後にToDoとして保存する。", styles),
        bullet("請求書画像はユーザーが保存を選択した場合のみ保存し、AIの元解析結果や全文書画像は原則として自動保存しない。", styles),
        bullet("銀行口座や決済サービスとの自動照合、対応漏れチェック、関連書類チェック、AIフォローアップ検出は現行版では対象外とする。", styles),
        bullet("Next.jsによるWeb版は現行版では対象外とする。", styles),
        p("4. 詳細設計で定義する事項", styles["Section"]),
        bullet("アカウント削除時のデータ削除・保持ルール。", styles),
        bullet("AIサービス、JSON形式、信頼度およびエラー処理。", styles),
        bullet("通知の送信チャネル、通知設定、期限超過後の扱い、画面遷移、API、データベースの詳細。", styles),
    ]
    doc.build(story, canvasmaker=NumberedCanvas)
    print(OUTPUT_PDF)


if __name__ == "__main__":
    build_pdf()
