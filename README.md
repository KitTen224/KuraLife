# KuraLife

Kho tài liệu và công cụ phát triển cho ứng dụng KuraLife. Tài liệu thiết kế hiện vẫn có các mục `Draft`/`TBD`; kiểm tra nguồn và [readiness gate](audit/implementation-readiness-plan.md) của module trước khi bắt đầu code.

## Bắt đầu từ đâu

| Cần làm | Mở file |
|---|---|
| Hiểu quyết định sản phẩm hiện hành | [Design baseline](2026-10-28_kuralife-design-baseline.md) và phần liên quan trong [設計書](sekkeisho/README.md) |
| Tìm đúng tài liệu thiết kế và version | [Mục lục 設計書](sekkeisho/README.md) |
| Xem module nào có thể bắt đầu code | [Implementation readiness plan](audit/implementation-readiness-plan.md) |
| Giao một task cho Codex và Antigravity | [Quy trình bốn lượt](agent-workflow.md) và [cách chạy coordinator](docs/agent-orchestration.md) |
| Xem quy ước dự án và vai trò agent | [AGENT.md](AGENT.md), [AGENTS.md](AGENTS.md), [GEMINI.md](GEMINI.md) |

Quyết định mới nhất của người dùng đứng trước baseline; thứ tự nguồn đầy đủ ở [AGENT.md §2](AGENT.md). PDF và báo cáo audit là artifact/bằng chứng, không tự thay thế Markdown 設計書 hiện hành.

## Bản đồ thư mục

| Đường dẫn | Nội dung |
|---|---|
| [`sekkeisho/`](sekkeisho/README.md) | Thiết kế Markdown hiện hành; `pdf/` chứa bản để nộp/in. |
| `drafts/`, `kikakusho/`, `school_templates/` | Bản thảo, đề xuất gốc và template tham khảo của trường. |
| `audit/` | Readiness plan, audit theo vòng và handoff của task. |
| `review/` | Hồ sơ kiểm tra, gồm các lần sửa 設計書 khi triển khai. |
| `memory/` | Checkpoint ngắn cho agent; không thay baseline. |
| `docs/` | Hướng dẫn vận hành; `.agents/skills/` chứa skill dùng chung theo task. |
| `tools/` | Script còn được duy trì, gồm coordinator và [PDF generator](tools/pdf/generate_kuralife_doc_pdf.py). |
| [`backend/`](backend/README.md) | `src/` chứa mã Laravel; `docker/`, `compose.yaml` và `.dockerignore` chứa môi trường backend cục bộ. |
| [`mobile/`](mobile/README.md) | Chỗ đặt mã React Native; ứng dụng mobile sẽ gọi API qua địa chỉ máy host. |
| [`docs/IMPLEMENTATION_ROADMAP.md`](docs/IMPLEMENTATION_ROADMAP.md) | Roadmap triển khai theo phase, readiness gate và vòng cá nhân hóa UI/UX. |
| `_work/` | Backup, staging, log và output trung gian tại máy đang làm việc; Git không theo dõi file mới ở đây. |

Worktree của mỗi task do coordinator tạo ở thư mục anh em `kuralife-agent-worktrees/`, trên nhánh `agents/<run-id>`. Việc này giữ checkout chính riêng với task đang triển khai. Xem [hướng dẫn](docs/agent-orchestration.md) trước khi chạy.

## Xuất PDF 設計書

Generator hiện hành là [`tools/pdf/generate_kuralife_doc_pdf.py`](tools/pdf/generate_kuralife_doc_pdf.py). Chạy với `--input`, `--output`, `--render-dir`; xuất vào `_work/pdf-staging/`, kiểm tra bản render trong `_work/rendered/`, rồi mới cập nhật `sekkeisho/pdf/` theo [quy ước QA](AGENT.md). Các generator cũ từng nằm trong `_work/` là bản lịch sử; chúng vẫn có trong Git history và bản sao lưu tại máy hiện tại, không dùng làm nguồn tạo PDF hiện hành.
