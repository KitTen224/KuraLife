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
from reportlab.platypus import BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table, TableStyle


ROOT = Path.cwd()
DEFAULT_OUTPUT = ROOT / "sekkeisho" / "pdf" / "KRL-SF-001-screen-list.pdf"
OUTPUT_PDF = Path(os.environ.get("KRL_PDF_OUTPUT", str(DEFAULT_OUTPUT)))
OUTPUT_DIR = OUTPUT_PDF.parent

FONT = Path(r"C:\Windows\Fonts\meiryo.ttc")
FONT_BOLD = Path(r"C:\Windows\Fonts\meiryob.ttc")
if not FONT.exists() or not FONT_BOLD.exists():
    raise FileNotFoundError("Meiryo font files were not found.")
pdfmetrics.registerFont(TTFont("Meiryo", str(FONT), subfontIndex=0))
pdfmetrics.registerFont(TTFont("Meiryo-Bold", str(FONT_BOLD), subfontIndex=0))

PAGE_WIDTH, PAGE_HEIGHT = A4
MARGIN_X = 20 * mm
TOP_MARGIN = 23 * mm
BOTTOM_MARGIN = 20 * mm

NAVY = colors.HexColor("#1A3557")
SURFACE = colors.HexColor("#F4F7FA")
TEXT = colors.HexColor("#1C1C1E")
MUTED = colors.HexColor("#6B7280")
GRID = colors.HexColor("#CBD5E1")


class NumberedCanvas:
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
            self._draw_header_footer(total)
            self._canvas.showPage()
        self._canvas.save()

    def _draw_header_footer(self, total):
        canvas = self._canvas
        canvas.saveState()
        canvas.setFont("Meiryo-Bold", 8)
        canvas.setFillColor(NAVY)
        canvas.drawString(MARGIN_X, PAGE_HEIGHT - 13 * mm, "KRL-SF-001")
        canvas.setStrokeColor(GRID)
        canvas.setLineWidth(0.5)
        canvas.line(MARGIN_X, PAGE_HEIGHT - 16 * mm, PAGE_WIDTH - MARGIN_X, PAGE_HEIGHT - 16 * mm)
        canvas.setFont("Meiryo", 8)
        canvas.setFillColor(MUTED)
        canvas.drawString(MARGIN_X, 12 * mm, "ASIA UNITY")
        canvas.drawRightString(PAGE_WIDTH - MARGIN_X, 12 * mm, f"Page {self._canvas.getPageNumber()} / {total}")
        canvas.restoreState()


def p(text, style):
    return Paragraph(str(text), style)


def styles():
    base = getSampleStyleSheet()
    base.add(ParagraphStyle("TitleJP", parent=base["Title"], fontName="Meiryo-Bold", fontSize=24, leading=30, textColor=NAVY, alignment=TA_LEFT, spaceAfter=7 * mm))
    base.add(ParagraphStyle("SectionJP", parent=base["Heading2"], fontName="Meiryo-Bold", fontSize=14, leading=19, textColor=NAVY, spaceBefore=5 * mm, spaceAfter=3 * mm))
    base.add(ParagraphStyle("BodyJP", parent=base["BodyText"], fontName="Meiryo", fontSize=9, leading=13, textColor=TEXT, spaceAfter=2 * mm, wordWrap="CJK"))
    base.add(ParagraphStyle("SmallJP", parent=base["BodyText"], fontName="Meiryo", fontSize=7.8, leading=10, textColor=TEXT, wordWrap="CJK"))
    base.add(ParagraphStyle("MetaJP", parent=base["BodyText"], fontName="Meiryo", fontSize=8, leading=10, textColor=TEXT, wordWrap="CJK"))
    base.add(ParagraphStyle("MetaLabelJP", parent=base["BodyText"], fontName="Meiryo-Bold", fontSize=8, leading=10, textColor=NAVY, wordWrap="CJK"))
    base.add(ParagraphStyle("HeaderJP", parent=base["BodyText"], fontName="Meiryo-Bold", fontSize=6.8, leading=8.5, textColor=colors.white, alignment=TA_CENTER, wordWrap="CJK"))
    base.add(ParagraphStyle("CellJP", parent=base["BodyText"], fontName="Meiryo", fontSize=6.7, leading=8.4, textColor=TEXT, wordWrap="CJK"))
    base.add(ParagraphStyle("CellCenterJP", parent=base["CellJP"], alignment=TA_CENTER))
    return base


def compact_metadata(s):
    def cell(label, value):
        return p(f'<font name="Meiryo-Bold" color="#1A3557">{label}</font><br/>{value}', s["MetaJP"])

    rows = [
        [cell("プロジェクト名", "KuraLife"), cell("文書名", "画面一覧"), cell("文書コード", "KRL-SF-001")],
        [cell("バージョン", "0.1"), cell("作成日", "2026/10/28"), cell("ステータス", "Draft（初版案）")],
        [cell("作成者", "TRUONG THI KIM THUONG"), cell("グループ名", "ASIA UNITY"), cell("", "")],
    ]
    table = Table(rows, colWidths=[56.7 * mm, 56.7 * mm, 56.6 * mm], hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), SURFACE),
        ("BOX", (0, 0), (-1, -1), 0.6, GRID),
        ("INNERGRID", (0, 0), (-1, -1), 0.35, GRID),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    return table


def styled_table(rows, widths, s, header=True, font_size=None):
    formatted = []
    for index, row in enumerate(rows):
        style = s["HeaderJP"] if index == 0 and header else s["CellJP"]
        formatted.append([p(value, style) for value in row])
    table = Table(formatted, colWidths=widths, repeatRows=1 if header else 0, hAlign="LEFT")
    commands = [
        ("BACKGROUND", (0, 0), (-1, 0), NAVY) if header else ("BACKGROUND", (0, 0), (-1, -1), SURFACE),
        ("BOX", (0, 0), (-1, -1), 0.6, GRID),
        ("INNERGRID", (0, 0), (-1, -1), 0.3, GRID),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 3),
        ("RIGHTPADDING", (0, 0), (-1, -1), 3),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]
    start = 1 if header else 0
    for row_index in range(start, len(rows)):
        if (row_index - start) % 2 == 0:
            commands.append(("BACKGROUND", (0, row_index), (-1, row_index), SURFACE))
    table.setStyle(TableStyle(commands))
    return table


def build():
    if OUTPUT_PDF.exists():
        raise FileExistsError(f"Refusing to overwrite existing final PDF: {OUTPUT_PDF}")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    s = styles()
    doc = BaseDocTemplate(
        str(OUTPUT_PDF), pagesize=A4, leftMargin=MARGIN_X, rightMargin=MARGIN_X,
        topMargin=TOP_MARGIN, bottomMargin=BOTTOM_MARGIN,
        title="KuraLife - 画面一覧", author="TRUONG THI KIM THUONG / ASIA UNITY",
    )
    frame = Frame(MARGIN_X, BOTTOM_MARGIN, PAGE_WIDTH - 2 * MARGIN_X, PAGE_HEIGHT - TOP_MARGIN - BOTTOM_MARGIN, id="main")
    doc.addPageTemplates([PageTemplate(id="main", frames=[frame])])

    story = [
        p("画面一覧", s["TitleJP"]),
        compact_metadata(s),
        p("1. 文書概要", s["SectionJP"]),
        p("本書は、KuraLifeにおける画面、ModalおよびUI Stateの構成を整理するための設計資料である。各画面の目的、関連する機能要件、主な画面遷移および必要な状態を定義し、後続の画面フロー設計、画面基本設計、画面レイアウト設計の基礎とする。", s["BodyJP"]),
        styled_table([
            ["項目", "内容"],
            ["対象アプリ", "日本在住の外国人向けスマートフォンアプリ"],
            ["主な対象書類", "市区町村が発行する国民健康保険に関する納付書類"],
            ["本書の範囲", "画面一覧、Modal一覧、UI State一覧、機能要件との対応"],
            ["参照文書", "KRL-FL-001 機能一覧"],
        ], [36 * mm, 134 * mm], s),
        p("2. 本書の記載内容", s["SectionJP"]),
        styled_table([
            ["項目", "説明"],
            ["画面・Modal一覧", "独立画面、同一フロー内の拡張ページ、Modalの目的と遷移を示す"],
            ["UI State一覧", "Loading、Empty、Error、Retry、Permissionなど、画面内で必要な状態を示す"],
            ["FRカバレッジ", "各機能要件がどの画面・Modal・User Actionで利用されるかを示す"],
            ["未決定事項", "次の設計工程で確認が必要な項目を示す"],
        ], [36 * mm, 134 * mm], s),
        p("3. UI種別", s["SectionJP"]),
        styled_table([
            ["UI種別", "定義"],
            ["Screen", "独立した画面遷移を持つ画面"],
            ["Screen（同一フロー内の拡張ページ）", "直前の画面から続くページ。独立した入口は持たない"],
            ["Modal", "現在の画面の上に表示し、閉じると元の画面へ戻るUI"],
            ["UI State", "Loading、Empty、Error、Retry、Success、Permissionなどの状態"],
        ], [58 * mm, 112 * mm], s),
        p("4. 画面・Modal一覧", s["SectionJP"]),
        styled_table([
            ["ID", "画面名", "UI種別", "目的", "関連FR", "決定状態"],
            ["SCR-AUTH-001", "ユーザー登録", "Screen", "ユーザーを新規登録する", "FR-AUTH-001", "CONFIRMED"],
            ["SCR-AUTH-002", "ログイン", "Screen", "登録済みユーザーがログインする", "FR-AUTH-002", "CONFIRMED"],
            ["SCR-HOME-001", "ダッシュボード", "Screen", "ToDo、期限、通知、月別支払履歴を表示する", "FR-DASH-001、FR-TODO-002、FR-NOT-001、FR-PAY-002", "CONFIRMED"],
            ["SCR-DOC-001", "書類撮影", "Screen", "カメラで1ページ以上の書類を撮影する", "FR-DOC-001", "CONFIRMED"],
            ["SCR-DOC-002", "撮影画像確認", "Screen", "ページ順、削除、再撮影、画質を確認し、送信前にAI説明言語を選択する", "FR-DOC-001、FR-DOC-002、FR-AI-004", "CONFIRMED"],
            ["SCR-AI-001", "AI解析結果", "Screen（同一フロー内の拡張ページ）", "書類分類、重要度、説明、翻訳入口、ToDo候補を表示する", "FR-AI-001〜FR-AI-005、FR-TODO-001", "CONFIRMED"],
            ["SCR-TODO-001", "ToDo一覧", "Screen", "未完了、近日期限、期限超過、完了済みのToDoを表示する", "FR-TODO-002", "PROPOSED"],
            ["SCR-PROFILE-001", "プロフィール", "Screen", "アカウント、通知設定、ユーザー設定を管理する", "FR-AUTH-003、FR-NOT-001", "CONFIRMED（通知設定）"],
            ["MOD-AI-001", "全文翻訳", "Modal", "AI解析後の全文翻訳を表示する", "FR-AI-004", "PROPOSED"],
            ["MOD-TODO-001", "ToDo詳細", "Modal", "ToDo候補の確認、編集、保存、完了、履歴確認を行う", "FR-TODO-001、FR-TODO-002、FR-AI-003、FR-AI-005", "CONFIRMED"],
            ["MOD-AUTH-001", "アカウント削除確認", "Modal", "アカウント削除を最終確認する", "FR-AUTH-003", "PROPOSED"],
        ], [24 * mm, 27 * mm, 31 * mm, 46 * mm, 30 * mm, 12 * mm], s),
        p("5. 画面遷移・UI State", s["SectionJP"]),
        styled_table([
            ["ID", "主な遷移", "主なUI State"],
            ["SCR-AUTH-001", "認証入口 -> SCR-AUTH-001 -> SCR-AUTH-002 または SCR-HOME-001", "入力エラー、重複、Loading、Error、Success"],
            ["SCR-AUTH-002", "SCR-AUTH-001 または認証入口 -> SCR-AUTH-002 -> SCR-HOME-001", "認証エラー、Loading、Error、Session expired"],
            ["SCR-HOME-001", "ログイン後。書類撮影、ToDo、Profileへ遷移。支払履歴と保存画像はInline表示", "ToDo Empty、支払履歴 Empty、Overdue、Completed、Error"],
            ["SCR-DOC-001", "SCR-HOME-001 -> SCR-DOC-001 -> SCR-DOC-002", "Camera permission、Permission denied、Camera error、撮影中"],
            ["SCR-DOC-002", "SCR-DOC-001 -> SCR-DOC-002 -> 言語選択Inline -> SCR-AI-001", "Empty、ページ編集、画質警告、Retry、言語未選択"],
            ["SCR-AI-001", "SCR-DOC-002 -> SCR-AI-001。独立したNavigation入口は持たない", "Analyzing、Partial、分類不明、未確認、Provider error、Retry"],
            ["SCR-TODO-001", "SCR-HOME-001 -> SCR-TODO-001 -> MOD-TODO-001", "Loading、Empty、Overdue、Completed、Filter result"],
            ["SCR-PROFILE-001", "SCR-HOME-001 -> SCR-PROFILE-001 -> MOD-AUTH-001", "Loading、保存成功、保存エラー、削除エラー"],
            ["MOD-AI-001", "SCR-AI-001 -> MOD-AI-001 -> SCR-AI-001", "Loading、長文Scroll、Translation error、Retry"],
            ["MOD-TODO-001", "SCR-HOME-001、SCR-TODO-001、SCR-AI-001から表示", "入力エラー、保存成功、保存エラー、Completed、Overdue"],
            ["MOD-AUTH-001", "SCR-PROFILE-001 -> MOD-AUTH-001", "Confirm、Cancel、Error、Success、Session invalidated"],
        ], [24 * mm, 76 * mm, 70 * mm], s),
        p("6. UI State一覧", s["SectionJP"]),
        styled_table([
            ["State ID", "State名", "適用対象", "必要な動作"],
            ["STATE-GLOBAL-001", "Loading", "API、AI、一覧、保存", "処理中を表示し、二重送信を防止する"],
            ["STATE-GLOBAL-002", "Empty", "Dashboard、ToDo、支払履歴", "未登録であることと次の操作を表示する"],
            ["STATE-GLOBAL-003", "Error", "API、AI、保存", "エラー内容を表示し、保存済みと誤認させない"],
            ["STATE-GLOBAL-004", "Retry", "AI、API、画像保存", "安全な再試行を提供する。回数と一時データ保持はTBD"],
            ["STATE-GLOBAL-005", "Success", "登録、ToDo保存、画像保存、削除", "成功を表示し、次の画面または状態へ遷移する"],
            ["STATE-DOC-001", "Camera permission", "SCR-DOC-001", "権限要求、拒否時の再試行または設定案内を表示する"],
            ["STATE-DOC-002", "Image quality warning", "SCR-DOC-002", "ぼけ、暗さ、傾き、反射、欠落を警告し再撮影を促す"],
            ["STATE-DOC-003", "Multi-page editing", "SCR-DOC-002", "ページ順、削除、再撮影、追加を操作できる"],
            ["STATE-AI-001", "AI analyzing", "SCR-AI-001", "解析中を表示し、未確認の結果をToDoとして保存しない"],
            ["STATE-AI-002", "Partial / unknown result", "SCR-AI-001、MOD-AI-001", "未確認、分類不明などを明示し、ユーザー確認を求める"],
            ["STATE-AI-003", "AI timeout / Provider error", "SCR-AI-001", "エラーと再試行を表示し、自動保存しない"],
            ["STATE-TODO-001", "Candidate selection", "SCR-AI-001、MOD-TODO-001", "ToDo候補を個別に選択し、選択したものだけ保存する"],
            ["STATE-TODO-002", "Completed / Overdue", "Dashboard、SCR-TODO-001、MOD-TODO-001", "未完了、完了、近日期限、期限超過を区別する"],
            ["STATE-PAY-001", "Payment empty / multiple records", "SCR-HOME-001の支払欄", "同月・同種類の複数recordを統合せず表示する"],
            ["STATE-ACCOUNT-001", "Account deletion result", "SCR-PROFILE-001、MOD-AUTH-001", "確認、成功、失敗、Session無効化を表示する"],
        ], [28 * mm, 35 * mm, 48 * mm, 59 * mm], s),
        p("7. FRカバレッジ", s["SectionJP"]),
        styled_table([
            ["FR ID", "対応UI", "User Action / State", "Coverage", "備考"],
            ["FR-AUTH-001", "SCR-AUTH-001", "入力、Validation、登録成功", "Covered", "登録項目はTBD"],
            ["FR-AUTH-002", "SCR-AUTH-002", "入力、認証成功/失敗", "Covered", "Session/TokenはAPI設計"],
            ["FR-AUTH-003", "SCR-PROFILE-001、MOD-AUTH-001", "削除確認、成功、失敗", "Partial", "データ削除LifecycleはTBD"],
            ["FR-DOC-001", "SCR-DOC-001、SCR-DOC-002", "複数ページ、順序、削除、再撮影", "Covered", "最大ページ数はTBD"],
            ["FR-DOC-002", "SCR-DOC-002", "画質警告、再撮影、Retry", "Covered", "技術閾値はTBD"],
            ["FR-AI-001", "SCR-AI-001", "解析中、結果、Partial、Error", "Covered", "Provider/RetryはTBD"],
            ["FR-AI-002", "SCR-AI-001", "行政、保険、税金、分類不明", "Covered", "-"],
            ["FR-AI-003", "SCR-AI-001、MOD-TODO-001", "重要度表示、理由、修正", "Covered", "詳細ルールはTBD"],
            ["FR-AI-004", "SCR-DOC-002、SCR-AI-001、MOD-AI-001", "送信前の言語選択、説明、全文翻訳", "Covered", "UI言語とは別設定"],
            ["FR-AI-005", "SCR-AI-001、MOD-TODO-001", "ToDo、期限、金額、未確認値", "Covered", "-"],
            ["FR-TODO-001", "SCR-AI-001、MOD-TODO-001", "候補選択、編集、確認、保存", "Covered", "-"],
            ["FR-TODO-002", "SCR-HOME-001、SCR-TODO-001、MOD-TODO-001", "一覧、詳細、完了、履歴", "Covered", "Filter/GroupingはTBD"],
            ["FR-NOT-001", "SCR-HOME-001、SCR-PROFILE-001", "通知表示、Profile内設定", "Partial", "Channel/OverdueはTBD"],
            ["FR-DASH-001", "SCR-HOME-001", "ToDo状態と支払欄の表示", "Covered", "-"],
            ["FR-PAY-001", "SCR-HOME-001の支払欄", "保存選択、保存画像のInline表示", "Partial", "保存ボタン位置はTBD"],
            ["FR-PAY-002", "SCR-HOME-001の支払欄", "月別、複数record、支払状態", "Covered", "表示GroupingはTBD"],
        ], [22 * mm, 40 * mm, 50 * mm, 20 * mm, 38 * mm], s),
        p("8. 未決定事項", s["SectionJP"]),
        styled_table([
            ["No.", "項目", "状態"],
            ["1", "UI表示言語の対応言語と変更場所", "TBD"],
            ["2", "認証入口と未ログイン時の初期画面", "TBD"],
            ["3", "カメラ/通知Permission拒否時の詳細動作", "TBD"],
            ["4", "画像品質の技術閾値、最大ページ数、AI Retry", "TBD"],
            ["5", "AI解析中断時の一時データ保持と破棄", "TBD"],
            ["6", "同月・同種類PaymentのDashboard内Grouping", "TBD"],
            ["7", "請求書画像の保存ボタン位置と保存失敗時の表示", "TBD"],
            ["8", "Notification Channel、Overdue時の扱い、Accessibility", "TBD"],
        ], [14 * mm, 126 * mm, 30 * mm], s),
    ]
    doc.build(story, canvasmaker=NumberedCanvas)
    print(OUTPUT_PDF)


if __name__ == "__main__":
    build()
