# Mục lục 設計書 KuraLife

Đây là chỉ mục để tìm **Markdown thiết kế đang được dùng làm tham chiếu**. Version/status dưới đây được đồng bộ từ frontmatter ngày 2026-11-06; khi có thay đổi, frontmatter của từng tài liệu và quyết định mới nhất của người dùng là nguồn cần kiểm tra lại. Tất cả tài liệu trong bảng hiện mang trạng thái `Draft` hoặc `Draft - ...`; [readiness plan](../audit/implementation-readiness-plan.md) quyết định phần nào có thể bắt đầu code.

| Nhóm | Tài liệu hiện hành | Version |
|---|---|---:|
| Chức năng | [KRL-FL-001 — 機能一覧](KRL-FL-001-function-list.md) | 0.5 |
| Màn hình | [KRL-SF-001 — 画面一覧](KRL-SF-001-screen-list-v0.2.md) | 0.6 |
| Màn hình | [KRL-SF-002 — 画面フロー](KRL-SF-002-screen-flow.md) | 0.9 |
| Màn hình | [KRL-UL-001 — 基本設計書（画面）](KRL-UL-001-screen-layout.md) | 0.8 |
| API và AI | [KRL-API-001 — API設計書](KRL-API-001-api-design.md) | 0.9 |
| API và AI | [KRL-AI-001 — AI連携設計書](KRL-AI-001-ai-contract.md) | 0.7 |
| API và AI | [KRL-ADR-001 — Gemini API利用・開発方針](KRL-ADR-001-gemini-development-policy.md) | 0.3 |
| Security và privacy | [KRL-SEC-001 — セキュリティ・個人情報保護設計書](KRL-SEC-001-privacy-security-design.md) | 0.1 |
| Dữ liệu | [KRL-DATA-001 — データ設計書](KRL-DATA-001-data-design.md) | 0.8 |
| Dữ liệu | [KRL-TD-001 — テーブル定義書](KRL-TD-001-table-definition.md) | 0.8 |
| Kiểm thử | [KRL-TS-001 — テスト仕様書](KRL-TS-001-test-specification.md) | 0.9 |
| Hạ tầng | [KRL-INF-001 — インフラ設計書](KRL-INF-001-infrastructure-design.md) | 0.1, partial |
| Luồng kỹ thuật | [KRL-SQ-001 — シーケンス図](KRL-SQ-001-sequence-diagram.md) | 0.1 |

## Screen List cùng mã KRL-SF-001

- **Bản tham chiếu hiện hành:** [`KRL-SF-001-screen-list-v0.2.md`](KRL-SF-001-screen-list-v0.2.md), frontmatter v0.6. Hậu tố `v0.2` là tên file lịch sử, không phải version hiện hành.
- **Bản cũ để đối chiếu:** [`KRL-SF-001-screen-list.md`](KRL-SF-001-screen-list.md), frontmatter v0.1. Không dùng bản này làm nguồn triển khai. [Audit Round 2](../audit/round-02/CODEX_VERIFICATION.md) đã ghi rủi ro nhầm file và các liên kết phụ thuộc tên hiện tại.

PDF trong [`pdf/`](pdf/) là artifact để nộp/in. Khi sửa Markdown, PDF liên quan có thể cũ cho tới khi được xuất lại và render/QA; không dùng PDF để xác định version hoặc trạng thái mới nhất. Khi có căn cứ sửa 設計書, cập nhật Markdown nguồn, version và lịch sử sửa đổi; lưu bằng chứng tại [`review/sekkeisho/`](../review/sekkeisho/README.md).
