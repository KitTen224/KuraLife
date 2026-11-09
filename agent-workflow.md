# KuraLife — quy trình Codex ↔ Antigravity

Áp dụng theo **từng task nhỏ**, tuần tự trên cùng task worktree. Chạy [`tools/agent_orchestrator.py`](tools/agent_orchestrator.py) để tự gọi Codex và Antigravity theo bốn lượt; cách dùng ở [`docs/agent-orchestration.md`](docs/agent-orchestration.md). Chỉ ghi một lượt là hoàn tất khi chính agent phụ trách đã thực hiện và để lại bằng chứng. Dùng [`audit/handoffs/TEMPLATE.md`](audit/handoffs/TEMPLATE.md) cho hồ sơ của task.

## Nguồn và điều kiện bắt đầu

1. Đọc `AGENT.md`, checkpoint `memory/`, phần liên quan của baseline và 設計書 hiện hành. Quyết định mới nhất của người dùng đứng trước; thứ tự nguồn chi tiết ở `AGENT.md` §2. Bản PDF, audit và handoff là bằng chứng/tham khảo, không tự thay thế 設計書.
2. Kiểm tra Git status và [implementation readiness plan](audit/implementation-readiness-plan.md) cho module. Chỉ bắt đầu phần độc lập có gate phù hợp. Các gate của kế hoạch là khả năng **bắt đầu code**, không phải kết quả test hoặc release.
3. Khóa phạm vi: mục tiêu, mã FR/Screen/API/Data/Test, file được sửa, điều kiện nghiệm thu và `TBD` chặn task. Tránh trộn nhiều module hoặc suy diễn 90 acceptance criteria còn `PROPOSED` thành tiêu chí đã duyệt.

## Bốn lượt bắt buộc

| Lượt | Chủ trì | Đầu ra tối thiểu |
|---|---|---|
| 1. Proposal / Implementation | Codex | Căn cứ 設計書 có path + mục/ID + version; giả định; giải pháp; diff/file thay đổi; test và kết quả thực chạy; giới hạn chưa kiểm tra. |
| 2. Challenge | Antigravity | Review độc lập; mỗi finding có ID, mức độ, vị trí, bằng chứng/tái hiện, tác động, hành vi kỳ vọng từ source; hoặc ghi không có finding trong phạm vi đã kiểm tra. |
| 3. Rebuttal | Codex | Trả lời **từng ID**: `ACCEPT` (sửa và test), `REJECT` (chứng cứ bác bỏ), `ALTERNATIVE` (phương án khác và tác động), `BLOCKED` (thiếu quyết định/bằng chứng); chỉ rõ diff và test mới. |
| 4. Verification | Antigravity | Kiểm tra độc lập từng ID trên trạng thái mới; ghi `VERIFIED CLOSED`, `OPEN`, `BLOCKED` hoặc `NOT RUN` và bằng chứng. Kết luận toàn task chỉ khi các finding chặn đã đóng và các test bắt buộc đã chạy. |

Nếu Verification còn `OPEN`, quay lại lượt Rebuttal rồi Verification. Nếu phát sinh finding mới, lập ID mới và bắt đầu từ Challenge cho mục đó. Không dùng lời xác nhận của cùng một agent thay cho lượt của agent còn lại.
Nếu Challenge không có finding, Codex ghi `NO FINDINGS TO REBUT` ở lượt 3; Antigravity vẫn phải thực hiện lượt 4 để xác nhận phạm vi và các phép kiểm tra. Một `ALTERNATIVE` thay đổi nghiệp vụ hoặc contract đã duyệt cần quyết định của người dùng trước khi triển khai.

## Sửa 設計書 khi code phát hiện lỗi

1. Codex ghi rõ chỗ sai, thiếu hoặc mơ hồ ở **tài liệu Markdown hiện hành** (path, mã, version, mục/ID), biểu hiện khi triển khai/test, nguồn ưu tiên hoặc bằng chứng độc lập chứng minh vấn đề, và tác động lên code/API/Data/Test. Code mới viết một mình không phải căn cứ để đổi thiết kế.
2. Nếu cách sửa hoặc bổ sung suy ra rõ từ quyết định `CONFIRMED`, contract đã duyệt hoặc mâu thuẫn kỹ thuật có thể tái hiện, Codex sửa đúng phần đó và các tài liệu liên quan bị lệch. Mỗi tài liệu sửa tăng thành phần version cuối (`0.8 → 0.9`), đồng bộ frontmatter với bảng metadata, thêm một dòng `改訂履歴` có version/ngày/nội dung. Giữ ID và author; không âm thầm sửa phạm vi MVP.
3. Nếu có nhiều cách sửa hợp lý, ảnh hưởng nghiệp vụ/privacy/chi phí, hoặc đụng hai nguồn `CONFIRMED` mâu thuẫn, Codex ghi `TBD`/đề xuất trong báo cáo và hỏi cậu trước khi chốt. Không sửa 設計書 như quyết định chính thức khi chưa có câu trả lời.
4. Bộ điều phối tạo `review/sekkeisho/<run-id>.md` từ bằng chứng Codex và bản diff/version thực tế. Antigravity kiểm tra sửa đổi trong Challenge và xác nhận **từng tài liệu** ở Verification. Hồ sơ ghi `OPEN` cho đến khi có bằng chứng đóng; nếu không có sửa đổi 設計書, không tạo review record giả.
5. Khi báo cáo cậu, liệt kê tài liệu/mục, version cũ → mới, lỗi và căn cứ sửa, phần code/test bị ảnh hưởng, trạng thái review và PDF nào còn cần xuất/QA. `review/` là lịch sử kiểm tra; 設計書 Markdown vẫn là nguồn chính. Không coi PDF cũ là đã cập nhật.

## Bằng chứng và kết luận

- Viện dẫn path + mục/ID của 設計書 và vị trí code; nêu lệnh test, môi trường, exit code/kết quả. Ghi `NOT RUN` khi không chạy được. Không gắn `PASS` cho dự đoán, mock, kiểm tra tĩnh hoặc báo cáo cũ như thể đã kiểm tra runtime hiện tại.
- Mức độ finding: `BLOCKER` (sai quyết định/thiết kế hoặc lỗi an toàn ngăn bước hiện tại), `MAJOR` (sai chức năng/contract), `MINOR` (lỗi giới hạn, không chặn bước hiện tại). Mức độ phải gắn với tác động cụ thể.
- Task chỉ là `VERIFIED` khi Antigravity đã thực hiện lượt 4, **mọi finding** trong lượt đó đã đóng, mọi sửa đổi 設計書 đã được xác minh và các lệnh kiểm tra bắt buộc do coordinator chạy có exit code 0. Antigravity còn phải xem xét độ phù hợp của các lệnh test với acceptance criteria; exit code 0 của lệnh không đủ chứng minh coverage. Nếu chưa gọi được agent kia, ghi `AWAITING CHALLENGE` hoặc `AWAITING VERIFICATION`. Nếu cần quyết định của user hoặc môi trường kiểm tra chưa có, ghi `BLOCKED`/`NOT RUN`; không dùng `VERIFIED`.
- Báo cáo review nêu rủi ro còn lại. Muốn hoãn `MINOR` thì mở một task riêng có quyết định/phạm vi rõ; run hiện tại không tự bỏ finding đó.

## Khi nào hỏi người dùng

Hai agent tự giải quyết bất đồng kỹ thuật bằng kiểm tra source, reproduction, diff và test. Hỏi người dùng **khi task hiện tại thật sự phụ thuộc** vào lựa chọn chưa xác nhận về nghiệp vụ, phạm vi, privacy, chi phí, công nghệ/hạ tầng; hai nguồn `CONFIRMED` mâu thuẫn mà không có quyết định mới hơn; hoặc hai agent còn bất đồng sau khi đã trao đổi bằng chứng mà không thể kiểm chứng thêm. Nêu đúng một quyết định cần chốt, các lựa chọn khả thi, tác động, nguồn liên quan và phần việc đang bị chặn. Bộ điều phối dừng ở `NEEDS_USER` và giữ worktree/nhánh để tiếp tục sau quyết định; phần độc lập có thể thành task khác.

## An toàn workspace

Giữ nguyên thay đổi có sẵn; backup trước chỉnh sửa rộng/config; không xóa hoặc reset để làm sạch diff. Chỉ dùng chế độ cleanup an toàn của coordinator để xóa worktree không có thay đổi agent và vẫn giữ log. Mỗi task dùng **một worktree, một nhánh**; Codex và Antigravity dùng chung worktree theo thứ tự, không chạy song song. Chỉ Codex sửa code trong chu trình này. Không commit, push, merge hoặc deploy tự động. Ghi rõ nếu bước kiểm tra phụ thuộc thiết bị, Supabase, AI provider hoặc AWS chưa chạy.

Trước run, khai báo `--allow-path` cho file/thư mục được phép sửa và `--check-command` cho phép kiểm tra đúng acceptance criteria. Coordinator lưu baseline, chặn sửa file quy tắc/điều phối và đường dẫn ngoài phạm vi, chạy lại check độc lập trước `VERIFIED`. Các file handoff/review do coordinator quản lý. Run `ERROR` chỉ được kiểm tra thủ công rồi mở task mới; không dùng `--resume-run` để vượt lỗi guard. Skill là công cụ làm việc theo từng task, không phải nguồn quyền hay ngoại lệ cho các chốt này.
