---
name: kuralife-task-from-sekkeisho
description: Prepare a source-traced KuraLife implementation task from the current sekkeisho. Use when starting code for a specific feature or module.
---

# Task triển khai từ 設計書

Tạo một task đủ hẹp để Codex triển khai và Antigravity kiểm tra trên cùng worktree. Dùng quy tắc nguồn ở `AGENT.md` §2 và gate trong `audit/implementation-readiness-plan.md`; skill này không thay thế `AGENTS.md`, `GEMINI.md` hoặc `agent-workflow.md`.

1. Xác định quyết định mới nhất của người dùng, module và phần 設計書 Markdown hiện hành liên quan. Ghi **path, document ID, version, mục/ID**. Đọc đúng phần cần cho task; đối chiếu baseline và checkpoint khi có mâu thuẫn. Không lấy PDF, audit hoặc code hiện có làm nguồn thiết kế cao hơn 設計書.
2. Lập chuỗi truy vết cho hành vi được yêu cầu: `Requirement → User Flow → Screen → API → Data → Test Case`. Ghi rõ mắt xích nào có nguồn xác nhận, mắt xích nào còn `PROPOSED`/`TBD`, và điều gì thực sự chặn task. Gate `PASS` chỉ cho phép bắt đầu code; `CONDITIONAL` chỉ cho phần được phép trong readiness plan; `FAIL` không được nâng thành đã sẵn sàng.
3. Chuẩn bị task brief gồm: mục tiêu và điều kiện nghiệm thu có nguồn; phạm vi trong/ngoài task; file hoặc tiền tố thư mục thực tế được phép sửa; lệnh kiểm tra thực chạy được trong worktree cùng kết quả kỳ vọng; giả định kỹ thuật có thể đảo ngược; điểm chưa kiểm tra. Kiểm tra Git và cấu trúc repo trước khi chọn `--allow-path`/`--check-command`; không đoán đường dẫn hoặc dùng một lệnh test không bao phủ hành vi cần nghiệm thu.
4. Nếu người dùng đã giao triển khai, chuyển brief vào `tools/agent_orchestrator.py` theo `docs/agent-orchestration.md` và tiếp tục đủ bốn lượt. Nếu đang ở một lượt do coordinator gọi, chỉ thực hiện lượt đó. Khi thiếu quyết định nghiệp vụ/contract chặn task, nêu đúng câu hỏi và tác động theo `agent-workflow.md`; phần độc lập vẫn có thể được tách thành task khác.

Đầu ra có thể kiểm tra: task brief nêu được nguồn/trace/gate/scope/check, rồi handoff của coordinator có diff, log và kết luận thật. Không gọi `VERIFIED` chỉ từ brief, test dự kiến hoặc trạng thái readiness.
