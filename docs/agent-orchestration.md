# Điều phối Codex ↔ Antigravity cho KuraLife

Giao **một task nhỏ cho Codex**. Bộ điều phối gọi `codex exec` để đề xuất/triển khai, gọi `agy` để Challenge, gọi lại Codex để Rebuttal, rồi gọi lại Antigravity để Verification. Mỗi task dùng một worktree và một nhánh `agents/<run-id>`; hai agent chạy **tuần tự trên cùng worktree**, vì reviewer cần thấy chính code vừa sửa. Không tạo nhánh riêng cho từng agent.

## Chạy một task

Từ thư mục gốc KuraLife trên Windows PowerShell:

```powershell
python tools/agent_orchestrator.py --slug todo-crud --task "Triển khai ToDo CRUD theo 設計書 hiện hành" --allow-path "backend/app/" --allow-path "backend/tests/" --allow-path "sekkeisho/KRL-API-001-api-design.md" --check-command "php artisan test"
```

Đây là ví dụ cho lúc mã nguồn backend đã tồn tại; thay đường dẫn và lệnh test theo cấu trúc thực tế. `--allow-path` bắt buộc, dùng file chính xác hoặc tiền tố thư mục có `/` ở cuối. Không cho phép sửa file quy tắc, bộ điều phối, `_work/`, `audit/`, `review/` trong run triển khai. `--check-command` chạy bằng argv trực tiếp trong worktree, không qua shell; có thể lặp lại. Nếu không khai báo lệnh test phù hợp, run không thể `VERIFIED`.

Mặc định chỉ các dirty source path nằm trong `--allow-path` cùng các file hướng dẫn điều phối được sao chép vào worktree. Cách này tránh đưa toàn bộ dirty workspace vào context của agent. Dùng `--overlay-path <path>` để bổ sung source path cần đọc nhưng không được sửa; chỉ dùng `--overlay-all` khi task thật sự phụ thuộc toàn bộ workspace. Mỗi lượt agent có timeout mặc định 300 giây, check có timeout 600 giây và in heartbeat mỗi 15 giây. Có thể điều chỉnh bằng `--implementation-timeout`, `--challenge-timeout`, `--rebuttal-timeout`, `--verification-timeout`, `--check-timeout`, `--heartbeat`; khi quá hạn run dừng ở `TIMEOUT` và giữ live log.

Với task implementation nhỏ, có thể giảm reasoning riêng cho run mà không đổi config toàn cục:

```powershell
python tools/agent_orchestrator.py --slug profile --task "..." --allow-path "backend/src/app/" --overlay-path "backend/compose.yaml" --reasoning-effort low --implementation-timeout 300 --check-timeout 600 --check-command "..."
```

Với task dài, lưu nội dung thật vào một file UTF-8 rồi dùng `--task-file <path>`. `--slug` chỉ dùng chữ thường, số, `-`, `_`. Có thể đặt `--max-rounds 1..5` (mặc định 2). Mỗi lượt trả JSON theo schema và có log CLI riêng.

Nếu run dừng tại `NEEDS_USER`, sau khi cậu đưa ra quyết định, tiếp tục trên **cùng** worktree bằng run ID được in ra:

```powershell
python tools/agent_orchestrator.py --resume-run "RUN_ID_TỪ_OUTPUT" --decision "Quyết định của cậu cho điểm đang bị chặn"
```

Lượt tiếp tục bắt đầu một vòng bốn bước mới để hai agent kiểm tra lại toàn task với quyết định mới. Run `OPEN`, `BLOCKED` do môi trường hoặc `NOT_RUN` cũng có thể tiếp tục bằng `--resume-run "RUN_ID_TỪ_OUTPUT"` khi điều kiện kiểm tra đã sẵn sàng. Run `ERROR` cần xem xét thủ công và mở task mới; không tự resume qua lỗi guard. Bản handoff trước đó được backup trong thư mục log của run.

## Dọn worktree an toàn

Mỗi run tạo một worktree riêng. Xem trước các worktree có thể dọn bằng:

```powershell
python tools/agent_orchestrator.py --list-cleanup
```

Xóa các candidate an toàn bằng:

```powershell
python tools/agent_orchestrator.py --cleanup-safe
```

Coordinator chỉ xóa worktree đã đăng ký dưới `kuralife-agent-worktrees/`, có trạng thái `ERROR`, `TIMEOUT` hoặc run bị ngắt chưa có state, và không có thay đổi nào so với baseline của run. Handoff/review do coordinator tự sinh được loại khỏi phép so sánh. Code agent đã thay đổi, run `VERIFIED`, `OPEN`, `BLOCKED` hoặc `AWAITING...` sẽ được giữ lại. Thư mục con rỗng có hậu tố `-agent-worktrees` cũng được dọn; thư mục không rỗng không bị đụng tới. Log trong `_work/agent-runs/` không bị xóa. Có thể thêm `--cleanup-on-exit` khi chạy task để dọn candidate an toàn sau khi run kết thúc.

## Git và dữ liệu đang có

- Worktree được tạo ở thư mục anh em `kuralife-agent-worktrees/<run-id>/`, từ `HEAD` hiện tại. Các file dirty được chọn theo overlay mode được **sao chép** sang worktree trước khi agent chạy, trừ `_work/`; bản gốc không đổi. File giống `.env` hoặc credential bị từ chối. Đổi tên/xóa/merge conflict chưa được overlay tự động: bộ điều phối dừng trước khi tạo branch. `source.json` ghi cả path đã copy và path bị bỏ qua.
- Không tự commit, merge, push, deploy hoặc reset. Xóa worktree chỉ xảy ra khi cậu gọi một trong các chế độ cleanup an toàn ở trên. Sau khi xong, kiểm tra branch/worktree và chọn cách tích hợp bằng quyết định riêng. Các thay đổi có sẵn ở nguồn được ghi trong `_work/agent-runs/<run-id>/source.json` để phân biệt với phần agent tạo.
- Handoff kết quả nằm ở `audit/handoffs/<run-id>.md` **trong worktree**. Log, schema, từng JSON, baseline, phạm vi, lệnh test và trạng thái nằm ở checkout gốc: `_work/agent-runs/<run-id>/`. Coordinator ghi `checks-result.json` cùng stdout/stderr và exit code từng lệnh. Không dùng exit code CLI đơn lẻ làm bằng chứng `VERIFIED`.
- Nếu code/test cho thấy 設計書 sai và có căn cứ sửa, Codex cập nhật Markdown nguồn, tăng version và `改訂履歴`; bộ điều phối tạo [`review/sekkeisho/<run-id>.md`](../review/sekkeisho/README.md) trong worktree. Antigravity kiểm tra từng tài liệu. Mọi tài liệu sửa phải có review `VERIFIED CLOSED` trước khi task được gọi là `VERIFIED`. PDF cũ được ghi là `STALE / NOT UPDATED` cho đến khi xuất lại và render QA.

## Trạng thái và giới hạn

| Trạng thái | Ý nghĩa |
|---|---|
| `VERIFIED` | Antigravity đã chạy Verification, đóng mọi finding và sửa 設計書; coordinator chạy check đã khai báo thành công. |
| `OPEN` | Còn finding; bộ điều phối thử tối đa số vòng đã đặt rồi dừng. |
| `NEEDS_USER` | Một quyết định chặn đã được nêu trong JSON; hỏi người dùng và dùng `--resume-run` sau khi có câu trả lời. |
| `BLOCKED` / `NOT_RUN` | Agent hoặc môi trường không thể xác minh. |
| `TIMEOUT` | Một agent hoặc coordinator check vượt timeout; xem `*-live.log` và điều chỉnh task/timeout trước khi chạy lại. |
| `ERROR` | CLI, schema, Git guard hoặc kiểm tra read-only lỗi. |

Antigravity chạy ở `--mode plan` **ngoài sandbox**, với file `--settings` **chỉ cho phiên đó**: chỉ được đọc file, bị cấm tool ghi file và cấm command. Cài đặt toàn cục của Antigravity không bị sửa. Nếu test cần lệnh khác và bị từ chối ở headless mode, run dừng ở `NOT_RUN`/`ERROR` để điều chỉnh allowlist có kiểm soát; không dùng `--dangerously-skip-permissions`. Coordinator kiểm tra hash file trước/sau lượt Antigravity, khóa file quy tắc và đường dẫn ngoài phạm vi sau mỗi lượt, dừng nếu Git HEAD/branch đổi. Lệnh test được chọn vẫn phải được Antigravity đánh giá về coverage; coordinator chỉ chứng minh nó thực sự chạy và exit code. Những guard này không thay thế kiểm soát quyền đối với dịch vụ bên ngoài. Handoff `VERIFIED` chỉ nói về phạm vi task và các phép kiểm tra có bằng chứng; không biến module `CONDITIONAL` hoặc `FAIL` trong readiness plan thành release-ready.

## Kiểm tra trước khi dùng

```powershell
codex exec --help
agy --help
python -m unittest discover -s tools -p 'test_agent_orchestrator.py'
```

CLI cần đăng nhập sẵn. Một task thật sẽ dùng quota của cả hai dịch vụ; hiện tài liệu và các test cục bộ chỉ xác minh bộ điều phối, không thay cho một vòng triển khai thật.
