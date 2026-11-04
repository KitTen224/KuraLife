# Audit quy ước Codex ↔ Antigravity — 2026-11-04

## Phạm vi

Đã đối chiếu `AGENT.md`, `AGENTS.md`, `GEMINI.md`, `agent-workflow.md`, `docs/agent-orchestration.md`, `audit/handoffs/TEMPLATE.md`, `review/sekkeisho/README.md`, `review/sekkeisho/TEMPLATE.md`, `tools/agent_orchestrator.py` và test đi kèm. Không sửa nội dung 設計書 của sản phẩm trong lần audit này.

## Lỗ hổng và cách xử lý

| Mức | Vấn đề đã thấy | Xử lý |
|---|---|---|
| Cao | Agent triển khai có thể sửa file quy tắc hoặc script điều phối trong worktree trước khi agent review đọc. | Lưu hash baseline của file quy tắc/điều phối và các hướng dẫn `AGENT(S).md` lồng bên trong; kiểm tra trước/sau từng lượt và khi resume. |
| Cao | Quy tắc phạm vi chỉ nằm trong prompt; code có thể sửa file ngoài task. | Bắt buộc `--allow-path`; coordinator so baseline với file hiện tại và dừng khi có thay đổi ngoài phạm vi. File handoff/review của run được kiểm soát riêng. |
| Cao | `tests`/`evidence` là chuỗi do model tự khai; có thể ghi `passed` khi chưa chạy lệnh. | Coordinator chạy `git diff --check` và các `--check-command` sau Verification; lưu argv, stdout/stderr, exit code. Không có check phù hợp thì không `VERIFIED`. Reviewer vẫn phải đánh giá chất lượng và coverage của check. |
| Trung bình | Reviewer không thấy trước lệnh check mà coordinator sẽ chạy, nên khó đánh giá coverage. | Đưa `--allow-path` và `--check-command` vào prompt từng lượt và handoff; Challenge/Verification phải kiểm tra độ phù hợp với acceptance criteria. |
| Trung bình | Run `ERROR` có thể được resume như run chờ quyết định, vượt guard. | Từ chối resume `ERROR`; `--decision` chỉ nhận cho `NEEDS_USER`. |
| Trung bình | Quy ước nói finding mới quay về Challenge, nhưng vòng tiếp theo của script chỉ chạy Rebuttal/Verification. | Vòng tiếp theo chạy đủ bốn lượt; finding chưa đóng phải giữ ID ở Challenge tiếp theo. |
| Trung bình | Tài liệu cho phép hoãn `MINOR` nhưng script yêu cầu mọi finding đóng. | Thống nhất điều kiện `VERIFIED`: mọi finding trong run phải đóng; việc hoãn chuyển thành task riêng có phạm vi rõ. |
| Trung bình | Reviewer tuyên bố read-only dù terminal test có thể tạo file. | Bật thêm `agy --sandbox`; coordinator vẫn so file trước/sau lượt review. Tài liệu nêu rõ giới hạn của kiểm soát này. |
| Trung bình | Inventory ban đầu bỏ qua symlink và file `.git` của worktree, nên có thể không thấy thay đổi đường dẫn. | Ghi dấu symlink, từ chối symlink mới/đổi trong phạm vi task, khóa `.git` pointer và `.gitignore`; từ chối 設計書 symlink/đường dẫn thoát. |

## Kiểm tra

- `python -m py_compile tools/agent_orchestrator.py`: đạt.
- `python -m unittest discover -s tools -p test_agent_orchestrator.py`: 12 test đạt, gồm ca sửa file quy tắc, thêm hướng dẫn lồng, sửa ngoài phạm vi, `.git` pointer, lệnh check thiếu/thất bại, reviewer sửa file và vòng bốn lượt bằng CLI giả lập.
- `git diff --check`: exit code 0.
- Antigravity CLI thật: `--mode plan --sandbox --settings --json-schema` trả exit code 0, `SUCCESS`, `structured_output` đúng schema; probe chỉ đọc `AGENT.md` và `agent-workflow.md`. Log ở `_work/agent-audit-smoke/probe-stdout.json`.
- Codex CLI thật trên Windows: `codex.cmd exec --sandbox read-only --json --output-schema` trả exit code 0, tạo JSON kết quả và JSONL event (`item.started`, `item.completed`, `turn.completed`). Log ở `_work/agent-audit-smoke/codex-events.jsonl`.
- Chưa chạy một task KuraLife thật qua cả bốn lượt với mã sản phẩm. Kết quả trên xác minh logic coordinator và hợp đồng CLI riêng lẻ; hiệu quả phản biện của hai model và phạm vi test được chọn cần kiểm tra ở task thật đầu tiên.

## Skill

Đã thêm quy tắc chọn skill theo phương pháp task vào file vai trò. Không tạo skill mới cho chính quy trình điều phối: các điều kiện bắt buộc nằm ở file quy tắc và script guard, còn skill chỉ giúp thực hiện phương pháp chuyên môn và không có quyền nới gate.

## Giới hạn còn lại

Hash và phạm vi trong Git worktree phát hiện thay đổi file dự án mà coordinator theo dõi; chúng không phải ranh giới bảo mật cho hệ điều hành, dịch vụ ngoài hoặc mọi file bị `.gitignore` bỏ qua. `VERIFIED` là kết luận theo phạm vi task, bằng chứng review và check đã khai báo, không phải cam kết không còn lỗi. Trước task thật đầu tiên, người điều phối phải chọn `--allow-path` và `--check-command` từ acceptance criteria, rồi xem lại diff và log sau run.
