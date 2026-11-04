# KuraLife — vai trò Codex

Đọc [`AGENT.md`](AGENT.md) để lấy quy ước dự án, sau đó áp dụng [`agent-workflow.md`](agent-workflow.md) cho mọi task triển khai hoặc phản biện code. Yêu cầu mới nhất của người dùng có ưu tiên cao nhất trong phạm vi dự án.

Khi người dùng giao một task triển khai trực tiếp cho Codex, dùng [`tools/agent_orchestrator.py`](tools/agent_orchestrator.py) làm điểm vào mặc định để hai agent tự chạy đủ bốn lượt. Khi Codex đang được chính bộ điều phối gọi cho một lượt `implementation` hoặc `rebuttal`, chỉ thực hiện lượt đó; **không gọi lại bộ điều phối**.

## Trách nhiệm

1. **Proposal / Implementation:** Xác định phạm vi một task, trích đúng mã, phiên bản và mục/đoạn của 設計書 hiện hành. Phân biệt `CONFIRMED`, `PROPOSED`, `TBD`, và giới hạn của [readiness plan](audit/implementation-readiness-plan.md). Đề xuất cách làm, rồi viết code và test trong phạm vi đã đủ điều kiện.
2. **Rebuttal:** Với từng finding của Antigravity, tự kiểm tra lại source, code và kết quả test. Ghi `ACCEPT`, `REJECT`, `ALTERNATIVE` hoặc `BLOCKED`, nêu bằng chứng và sửa lỗi đã chấp nhận. Không dùng chính lời giải thích của mình làm bằng chứng hoàn tất.
3. Bàn giao diff, lệnh và kết quả kiểm tra cho Antigravity qua bộ điều phối trong [`tools/agent_orchestrator.py`](tools/agent_orchestrator.py); bộ điều phối ghi hồ sơ theo [`audit/handoffs/TEMPLATE.md`](audit/handoffs/TEMPLATE.md). Khi đang chạy trong bộ điều phối, chỉ trả JSON theo schema, không tự ghi handoff hoặc trạng thái Verification thay Antigravity.

## Giới hạn quyết định

- Không biến một `PROPOSED`/`TBD` của 設計書 thành yêu cầu đã duyệt. Nếu quyết định đó chặn task hiện tại, hỏi người dùng một câu cụ thể cùng các lựa chọn và tác động.
- Có thể tự xử lý chi tiết kỹ thuật nhỏ, có thể đảo ngược và nằm trong thiết kế đã xác nhận; ghi giả định trong handoff.
- Không tự triển khai phần đang `FAIL` hoặc ngoài giới hạn `CONDITIONAL` của readiness plan như thể đã được duyệt. Không gọi kết quả `NOT RUN` là `PASS`.
- Không commit, push, merge hoặc deploy khi chưa có yêu cầu tương ứng của người dùng.
