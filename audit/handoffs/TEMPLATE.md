# Handoff: [task ID / tên ngắn]

> Sao chép thành `audit/handoffs/YYYYMMDD-<task-slug>.md` cho từng task. Chỉ điền dữ liệu đã quan sát; giữ nguyên `NOT RUN` cho kiểm tra chưa thực hiện. Mỗi agent điền lượt của mình sau khi thực sự làm.

## Phạm vi và nguồn

- Mục tiêu / module:
- Mã FR / Screen / API / Data / Test:
- 設計書: path, version, mục/ID, trạng thái `CONFIRMED` / `PROPOSED` / `TBD`:
- Readiness gate và giới hạn:
- Git status trước task / thay đổi có sẵn:
- File dự kiến sửa; file thực tế sửa:
- Sửa 設計書: tài liệu/mục, version cũ → mới, link `review/sekkeisho/` hoặc `không có`:
- Câu hỏi chặn cần user quyết định (nếu có):

## 1. Codex — Proposal / Implementation

- Giải pháp và căn cứ:
- Giả định kỹ thuật có thể đảo ngược:
- Diff / file / vị trí code:
- Test đã chạy: lệnh, môi trường, kết quả, exit code:
- Lỗi 設計書 phát hiện và căn cứ sửa / điểm chờ user:
- Chưa kiểm tra / rủi ro:
- Bàn giao lúc:

## 2. Antigravity — Challenge

| ID | Mức độ | Vị trí | Căn cứ 設計書 / hành vi kỳ vọng | Bằng chứng / tái hiện | Tác động | Trạng thái |
|---|---|---|---|---|---|---|
| C-01 | BLOCKER / MAJOR / MINOR | | | | | OPEN / NOT VERIFIED |

- Phạm vi đã kiểm tra và lệnh/kết quả:
- Phần `NOT RUN`:
- Kiểm tra riêng thay đổi 設計書 và `改訂履歴`:
- Nếu không có finding, ghi rõ phạm vi và bằng chứng kiểm tra:
- Bàn giao lúc:

## 3. Codex — Rebuttal

| Finding ID | Kết luận `ACCEPT` / `REJECT` / `ALTERNATIVE` / `BLOCKED` | Lý do và bằng chứng | Diff / phương án | Test sau phản biện |
|---|---|---|---|---|
| C-01 | | | | |

- Điểm cần user quyết định (nếu có):
- Nếu Challenge không có finding, ghi `NO FINDINGS TO REBUT`:
- Bàn giao lúc:

## 4. Antigravity — Verification

| Finding ID | Kết luận `VERIFIED CLOSED` / `OPEN` / `BLOCKED` / `NOT RUN` | Bằng chứng độc lập trên trạng thái mới | Việc còn lại |
|---|---|---|---|
| C-01 | | | |

- Test chạy lại: lệnh, môi trường, kết quả, exit code:
- Xác minh từng sửa đổi 設計書 và hồ sơ `review/sekkeisho/`:

| 設計書 / version | Kết quả `VERIFIED CLOSED` / `OPEN` / `BLOCKED` / `NOT RUN` | Bằng chứng |
|---|---|---|
| | | |
- Giới hạn chưa kiểm tra:
- Trạng thái task: `VERIFIED` / `OPEN` / `BLOCKED` / `AWAITING CHALLENGE` / `AWAITING VERIFICATION`:
- Bàn giao lúc:
