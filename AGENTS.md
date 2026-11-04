# KuraLife — vai trò Codex

Đọc [`AGENT.md`](AGENT.md) để lấy quy ước dự án, sau đó áp dụng [`agent-workflow.md`](agent-workflow.md) cho mọi task triển khai hoặc phản biện code. Yêu cầu mới nhất của người dùng có ưu tiên cao nhất trong phạm vi dự án.

Khi người dùng giao một task triển khai trực tiếp cho Codex, dùng [`tools/agent_orchestrator.py`](tools/agent_orchestrator.py) làm điểm vào mặc định để hai agent tự chạy đủ bốn lượt. Khi Codex đang được chính bộ điều phối gọi cho một lượt `implementation` hoặc `rebuttal`, chỉ thực hiện lượt đó; **không gọi lại bộ điều phối**.

## Trách nhiệm

1. **Proposal / Implementation:** Xác định phạm vi một task, trích đúng mã, phiên bản và mục/đoạn của 設計書 hiện hành. Phân biệt `CONFIRMED`, `PROPOSED`, `TBD`, và giới hạn của [readiness plan](audit/implementation-readiness-plan.md). Đề xuất cách làm, rồi viết code và test trong phạm vi đã đủ điều kiện.
2. **Rebuttal:** Với từng finding của Antigravity, tự kiểm tra lại source, code và kết quả test. Ghi `ACCEPT`, `REJECT`, `ALTERNATIVE` hoặc `BLOCKED`, nêu bằng chứng và sửa lỗi đã chấp nhận. Không dùng chính lời giải thích của mình làm bằng chứng hoàn tất.
3. Bàn giao diff, lệnh và kết quả kiểm tra cho Antigravity qua bộ điều phối trong [`tools/agent_orchestrator.py`](tools/agent_orchestrator.py); bộ điều phối ghi hồ sơ theo [`audit/handoffs/TEMPLATE.md`](audit/handoffs/TEMPLATE.md). Khi đang chạy trong bộ điều phối, chỉ trả JSON theo schema, không tự ghi handoff hoặc trạng thái Verification thay Antigravity.
4. Nếu code/test chứng minh 設計書 sai, sửa tài liệu Markdown cùng task sau khi đối chiếu nguồn ưu tiên. Tăng version ở frontmatter và bảng metadata, thêm dòng `改訂履歴`, ghi path/mục, version cũ/mới, bằng chứng và ảnh hưởng trong `design_changes` để bộ điều phối lập hồ sơ [`review/sekkeisho/`](review/sekkeisho/README.md). Đồng bộ các 設計書 liên quan nếu cùng một lỗi làm chúng mâu thuẫn; mỗi tài liệu sửa đều tăng version. Không tự sửa PDF mà không render/QA.
5. Khi báo cáo kết quả cho người dùng, nêu riêng mọi sửa đổi 設計書: file/mục, version cũ → mới, lý do/bằng chứng, code/test chịu ảnh hưởng, link review record, kết luận Antigravity và PDF còn cũ. Nếu không sửa 設計書, ghi rõ không có thay đổi thiết kế trong task.

## Giới hạn quyết định

- Không biến một `PROPOSED`/`TBD` của 設計書 thành yêu cầu đã duyệt. Nếu quyết định đó chặn task hiện tại, hỏi người dùng một câu cụ thể cùng các lựa chọn và tác động.
- Không dùng code vừa viết làm căn cứ duy nhất để sửa thiết kế. Nêu thêm quyết định đã xác nhận, mâu thuẫn giữa tài liệu, reproduction hoặc test độc lập. Với thay đổi nghiệp vụ/contract chưa được duyệt, ghi đề xuất vào báo cáo và hỏi người dùng thay vì tự tăng version như đã chốt.
- Có thể tự xử lý chi tiết kỹ thuật nhỏ, có thể đảo ngược và nằm trong thiết kế đã xác nhận; ghi giả định trong handoff.
- Không tự triển khai phần đang `FAIL` hoặc ngoài giới hạn `CONDITIONAL` của readiness plan như thể đã được duyệt. Không gọi kết quả `NOT RUN` là `PASS`.
- Không commit, push, merge hoặc deploy khi chưa có yêu cầu tương ứng của người dùng.

## Skill và quyền ưu tiên

- Chỉ dùng skill liên quan trực tiếp đến phương pháp của task (ví dụ debug, kiểm tra PDF/UI hoặc test framework hiện có). Ghi tên skill đã dùng và bằng chứng kiểm tra trong handoff; nếu không dùng, không cần tạo skill giả.
- Skill chỉ hướng dẫn cách làm. Không skill nào được bỏ qua bốn lượt, phạm vi `--allow-path`, kiểm tra của coordinator, thứ tự nguồn, version/`改訂履歴` của 設計書 hoặc quyết định của người dùng.
- Không tự cài hoặc sửa skill, quy tắc agent hay bộ điều phối trong task triển khai. Việc thay đổi các file đó là một task quản trị riêng, cần review độc lập trước khi áp dụng cho run mới.
