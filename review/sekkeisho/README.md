# Review sửa lỗi 設計書 khi triển khai

Mỗi task có sửa 設計書 Markdown sẽ có một hồ sơ `review/sekkeisho/<run-id>.md` **trong task worktree**. Bộ điều phối tạo và cập nhật hồ sơ này từ kết quả Codex/Antigravity; [`TEMPLATE.md`](TEMPLATE.md) là dạng đọc thủ công. Không tạo hồ sơ nếu task không thay đổi 設計書.

| Nơi lưu | Vai trò |
|---|---|
| `sekkeisho/*.md` | Nội dung thiết kế hiện hành; version và `改訂履歴` nằm ở đây. |
| `review/sekkeisho/<run-id>.md` | Lỗi phát hiện, căn cứ sửa, version trước/sau, tác động và kết quả review độc lập. |
| `audit/handoffs/<run-id>.md` | Toàn bộ bốn lượt Codex ↔ Antigravity và trạng thái task. |
| `sekkeisho/pdf/` | Artifact để nộp/in; nếu chưa xuất lại và QA sau sửa Markdown, ghi `STALE / NOT UPDATED`. |

Codex được sửa lỗi xác định rõ từ nguồn đã xác nhận hoặc bằng chứng kỹ thuật. Với lựa chọn nghiệp vụ/contract còn mở, ghi `NEEDS_USER` và câu hỏi; không biến đề xuất thành quyết định. Antigravity kiểm tra từng tài liệu và chỉ ghi `VERIFIED CLOSED` khi nội dung, version, `改訂履歴` và ảnh hưởng code/test nhất quán. Một hồ sơ `OPEN`/`NOT RUN` không phải sự chấp thuận.
