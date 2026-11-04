---
name: kuralife-sekkeisho-correction
description: Resolve a KuraLife sekkeisho defect found during implementation and review its correction. Use when code or tests expose a specific design error, omission, or blocking ambiguity.
---

# Sửa lỗi 設計書 khi triển khai

Dùng khi có bằng chứng rằng 設計書 Markdown hiện hành sai, thiếu hoặc mơ hồ đến mức ảnh hưởng code/test. Tuân theo `AGENT.md` §2 và §4.1, `agent-workflow.md` phần **Sửa 設計書**, cùng vai trò trong `AGENTS.md`/`GEMINI.md`.

## Xác minh trước khi sửa

- Ghi path, document ID, version, mục/ID, nội dung đang gây lỗi và biểu hiện trong code/test. Đối chiếu quyết định người dùng, baseline, 設計書 liên quan và bằng chứng tái hiện. Code vừa viết không tự chứng minh thiết kế phải đổi.
- Nếu cách sửa suy ra rõ từ nguồn `CONFIRMED` hoặc mâu thuẫn kỹ thuật có thể kiểm chứng, Codex sửa trong task hiện tại. Nếu có nhiều cách hợp lý hoặc tác động tới nghiệp vụ, privacy, chi phí hay contract chưa chốt, ghi `TBD` và chuyển một quyết định cụ thể cho người dùng; không tự công bố phương án là đã duyệt.

## Codex — correction

- Sửa đúng tài liệu Markdown nguồn và các 設計書 liên quan bị lệch. Với **mỗi** tài liệu sửa, tăng thành phần version cuối, khớp frontmatter với bảng `バージョン`, thêm dòng `改訂履歴` có ngày/lý do; giữ nguyên document ID và author. Không sửa PDF nguồn nộp nếu chưa xuất lại và render/QA.
- Trong JSON của lượt `implementation`/`rebuttal`, điền một `design_changes` cho từng tài liệu mới sửa: file/mục, version trước/sau, nội dung trước/sau, lý do, bằng chứng nguồn và tác động lên code/API/Data/Test. Bộ điều phối tạo `review/sekkeisho/<run-id>.md`; Codex không tự ghi hoặc tự đóng hồ sơ đó.

## Antigravity — independent review

- Ở Challenge, phản biện căn cứ sửa, nội dung mới, version/`改訂履歴`, tài liệu liên quan và ảnh hưởng code/test; tạo finding có vị trí và bằng chứng nếu còn lỗi. Ở Verification, so diff thực tế với từng `design_changes` và ghi một `design_reviews` cho mỗi tài liệu. Không sửa file trong hai lượt này.
- Chỉ ghi `verified_closed` khi nguồn, version, lịch sử sửa, code/test và hồ sơ review khớp. Ghi `open`, `blocked` hoặc `not_run` đúng điều chưa xác minh. Nếu PDF tương ứng đã có nhưng chưa xuất/QA lại sau sửa Markdown, báo `STALE / NOT UPDATED`; nếu chưa có PDF, ghi `chưa có`.

Đầu ra cho người dùng: tài liệu/mục, version cũ → mới, lỗi và căn cứ sửa, code/test bị ảnh hưởng, link hồ sơ review, kết luận Antigravity và trạng thái PDF. `VERIFIED` của task vẫn do coordinator quyết định theo `agent-workflow.md`.
