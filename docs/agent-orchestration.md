# Điều phối Codex ↔ Antigravity cho KuraLife

Giao **một task nhỏ cho Codex**. Bộ điều phối gọi `codex exec` để đề xuất/triển khai, gọi `agy` để Challenge, gọi lại Codex để Rebuttal, rồi gọi lại Antigravity để Verification. Mỗi task dùng một worktree và một nhánh `agents/<run-id>`; hai agent chạy **tuần tự trên cùng worktree**, vì reviewer cần thấy chính code vừa sửa. Không tạo nhánh riêng cho từng agent.

## Chạy một task

Từ thư mục gốc KuraLife trên Windows PowerShell:

```powershell
python tools/agent_orchestrator.py --slug todo-crud --task "Triển khai ToDo CRUD theo 設計書 hiện hành, viết test phù hợp; không làm phần Candidate tích hợp còn TBD"
```

Với task dài, lưu nội dung thật vào một file UTF-8 rồi dùng `--task-file <path>`. `--slug` chỉ dùng chữ thường, số, `-`, `_`. Có thể đặt `--max-rounds 1..5` (mặc định 2). Mỗi lượt trả JSON theo schema và có log CLI riêng.

Nếu run dừng tại `NEEDS_USER`, sau khi cậu đưa ra quyết định, tiếp tục trên **cùng** worktree bằng run ID được in ra:

```powershell
python tools/agent_orchestrator.py --resume-run "RUN_ID_TỪ_OUTPUT" --decision "Quyết định của cậu cho điểm đang bị chặn"
```

Lượt tiếp tục bắt đầu một vòng bốn bước mới để hai agent kiểm tra lại toàn task với quyết định mới. Run `OPEN` hoặc `NOT_RUN` cũng có thể tiếp tục bằng `--resume-run "RUN_ID_TỪ_OUTPUT"` khi đã bổ sung điều kiện kiểm tra. Bản handoff trước đó được backup trong thư mục log của run.

## Git và dữ liệu đang có

- Worktree được tạo ở thư mục anh em `kuralife-agent-worktrees/<run-id>/`, từ `HEAD` hiện tại. Các file đã sửa/chưa theo dõi trong checkout gốc được **sao chép** sang worktree trước khi agent chạy, trừ `_work/`; bản gốc không đổi. File giống `.env` hoặc credential bị từ chối. Đổi tên/xóa/merge conflict chưa được overlay tự động: bộ điều phối dừng trước khi tạo branch.
- Không tự commit, merge, push, deploy, reset hay xóa worktree. Sau khi xong, kiểm tra branch/worktree và chọn cách tích hợp bằng quyết định riêng. Các thay đổi có sẵn ở nguồn được ghi trong `_work/agent-runs/<run-id>/source.json` để phân biệt với phần agent tạo.
- Handoff kết quả nằm ở `audit/handoffs/<run-id>.md` **trong worktree**. Log, schema, từng JSON và trạng thái nằm ở checkout gốc: `_work/agent-runs/<run-id>/`. Không dùng exit code CLI đơn lẻ làm bằng chứng `VERIFIED`.

## Trạng thái và giới hạn

| Trạng thái | Ý nghĩa |
|---|---|
| `VERIFIED` | Antigravity đã chạy Verification, đóng mọi finding trong lượt đó và xác nhận kiểm tra cần thiết. |
| `OPEN` | Còn finding; bộ điều phối thử tối đa số vòng đã đặt rồi dừng. |
| `NEEDS_USER` | Một quyết định chặn đã được nêu trong JSON; hỏi người dùng và dùng `--resume-run` sau khi có câu trả lời. |
| `BLOCKED` / `NOT_RUN` | Agent hoặc môi trường không thể xác minh. |
| `ERROR` | CLI, schema, Git guard hoặc kiểm tra read-only lỗi. |

Antigravity chạy ở `--mode plan` với file `--settings` **chỉ cho phiên đó**: cho phép một danh sách lệnh Git đọc, liệt kê file và test/lint **khớp nguyên dòng**, đồng thời cấm ghi file và các lệnh Git thay đổi lịch sử. Cài đặt toàn cục của Antigravity không bị sửa. Nếu test cần lệnh khác và bị từ chối ở headless mode, run phải dừng ở `NOT_RUN`/`ERROR` để mở rộng allowlist có kiểm soát; không dùng `--dangerously-skip-permissions`. Bộ điều phối còn kiểm tra hash file trước/sau mỗi lượt Antigravity và dừng nếu có thay đổi. Nó cũng dừng nếu một agent đổi Git HEAD/branch. Handoff `VERIFIED` chỉ nói về phạm vi task và các phép kiểm tra có bằng chứng; không biến module `CONDITIONAL` hoặc `FAIL` trong readiness plan thành release-ready.

## Kiểm tra trước khi dùng

```powershell
codex exec --help
agy --help
python -m unittest discover -s tools -p 'test_agent_orchestrator.py'
```

CLI cần đăng nhập sẵn. Một task thật sẽ dùng quota của cả hai dịch vụ; hiện tài liệu và các test cục bộ chỉ xác minh bộ điều phối, không thay cho một vòng triển khai thật.
