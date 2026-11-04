# Sắp xếp kho KuraLife — 2026-11-04

## Thay đổi

- `README.md` được đổi từ UTF-16LE sang UTF-8 và bổ sung bản đồ nguồn, quy trình agent, thư mục và PDF generator.
- `sekkeisho/README.md` liệt kê tài liệu Markdown hiện hành theo frontmatter; chỉ rõ `KRL-SF-001-screen-list-v0.2.md` v0.5 là bản tham chiếu, còn `KRL-SF-001-screen-list.md` v0.1 là bản cũ.
- Generator hiện hành chuyển từ `_work/generate_kuralife_doc_pdf.py` sang `tools/pdf/generate_kuralife_doc_pdf.py`; `AGENT.md` và README dùng đường dẫn mới. Ba generator cũ vẫn ở `_work/` trên máy hiện tại và trong Git history.
- `.gitignore` bỏ qua toàn bộ `_work/`. `git rm --cached -r -- _work` đã bỏ 497 file trung gian khỏi chỉ mục Git mà không xóa file trên máy. `tools/agent_orchestrator.py` bỏ qua trạng thái Git của `_work/` trước khi kiểm tra các thay đổi source, nên run mới không bị các mục xóa này chặn.

## Phục hồi và kiểm tra

- Trước khi đổi, lưu 500 file (497 file Git đang theo dõi trong `_work/` và 3 file gốc) vào `_work/backups/20261104-113119-repo-layout/before-layout.zip`. `manifest.json` ghi SHA-256 của archive; `zipfile.testzip()` và danh sách entry đều đạt.
- Sau khi bỏ theo dõi, cả 497 file cũ vẫn tồn tại và khớp hash trong archive; generator ở vị trí mới khớp hash bản cũ.
- Link Markdown mới: 16 link trong README gốc và 19 link trong chỉ mục 設計書 đều trỏ tới file/thư mục có thật.
- `python -m unittest discover -s tools -p test_agent_orchestrator.py`: 13 test đạt, gồm trường hợp staged removal của `_work/`.
- Generator ở vị trí mới tạo `_work/pdf-staging/layout-smoke.pdf`; `pypdf` đọc được 6 trang, title `KuraLife KRL-FL-001 機能一覧`.
- `git diff --check` và `git diff --cached --check`: exit code 0.

## Giới hạn cần biết

- 497 mục bỏ theo dõi đang được **stage** để lần tích hợp Git kế tiếp ghi nhận. Chưa commit/push; checkout hiện tại giữ nguyên file vật lý. Git history cũ vẫn chứa chúng. Worktree mới tạo từ `HEAD` hiện tại cũng sẽ còn các file cũ cho đến khi thay đổi này được commit.
- `origin/main` hiện có entry `_work/edge-profile/Default/Login Data` (51.200 byte). Đây là file browser profile có thể chứa dữ liệu nhạy cảm. Việc bỏ theo dõi ở phiên bản mới không xóa entry khỏi lịch sử remote; cần đánh giá quyền truy cập và phương án xử lý lịch sử/tài khoản trong một task bảo mật riêng trước khi xem rủi ro đã đóng.
