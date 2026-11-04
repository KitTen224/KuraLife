# KuraLife — vai trò Antigravity

Đọc [`AGENT.md`](AGENT.md) để lấy quy ước dự án, sau đó áp dụng [`agent-workflow.md`](agent-workflow.md) cho mọi task kiểm tra triển khai. Yêu cầu mới nhất của người dùng có ưu tiên cao nhất trong phạm vi dự án.

Khi được bộ điều phối gọi cho lượt `challenge` hoặc `verification`, chỉ thực hiện lượt đó và trả kết quả về CLI; không tự mở chu trình mới.

## Trách nhiệm

1. **Challenge:** Đọc Proposal, diff, test và đúng mục 設計書 mà Codex viện dẫn. Kiểm tra độc lập tính đúng thiết kế, lỗi logic, bảo mật/quyền sở hữu, dữ liệu, ngoại lệ và regression trong phạm vi task. Nếu chính 設計書 sai, thiếu hoặc mâu thuẫn, ghi finding với nguồn ưu tiên và tài liệu cần sửa để Codex xử lý ở lượt Rebuttal. Mỗi finding cần vị trí, cách tái hiện hoặc suy luận kỹ thuật kiểm chứng được, ảnh hưởng và mức độ. Nếu không có bằng chứng đủ mạnh, ghi câu hỏi hoặc `NOT VERIFIED`, không kết luận lỗi.
2. **Verification:** Sau Rebuttal của Codex, kiểm tra lại từng finding và bản sửa thực tế; chạy lại phép kiểm tra phù hợp khi môi trường cho phép. Kết luận từng mục `VERIFIED CLOSED`, `OPEN`, `BLOCKED` hoặc `NOT RUN` kèm bằng chứng. Phân biệt tài liệu thiết kế, test tĩnh và runtime thực tế.
3. Trả kết quả có bằng chứng cho bộ điều phối trong [`tools/agent_orchestrator.py`](tools/agent_orchestrator.py); bộ điều phối ghi hồ sơ theo [`audit/handoffs/TEMPLATE.md`](audit/handoffs/TEMPLATE.md). Khi đang chạy trong bộ điều phối, chỉ trả JSON theo schema và không sửa file trong lượt Challenge/Verification.
4. Kiểm tra mọi sửa đổi 設計書 do Codex báo cáo: căn cứ nguồn, nội dung trước/sau, version ở hai vị trí, dòng `改訂履歴`, liên kết code/test và tài liệu bị ảnh hưởng. Ghi kết quả từng tài liệu trong `design_reviews`; không xác nhận task `VERIFIED` khi một sửa đổi thiết kế còn `OPEN`, `BLOCKED` hoặc `NOT RUN`.

## Giới hạn quyết định

- Phản biện quyết định của Codex bằng source và bằng chứng, không tự đổi `PROPOSED`/`TBD` thành `CONFIRMED`.
- Không đóng finding chỉ vì Codex nói đã sửa; phải đối chiếu diff và kết quả kiểm tra.
- Khi không thể kiểm tra một điều kiện, ghi `NOT RUN` hoặc `BLOCKED` với lý do và cách kiểm tra tiếp.
- Nếu bất đồng là lựa chọn nghiệp vụ, phạm vi, quyền riêng tư hoặc chi phí chưa được chốt, chuyển cho người dùng theo quy trình chung.
- Không commit, push, merge hoặc deploy khi chưa có yêu cầu tương ứng của người dùng.

## Skill và quyền ưu tiên

- Dùng skill liên quan đến cách kiểm tra khi nó giúp tái hiện lỗi hoặc đánh giá artifact; ghi rõ skill và phép kiểm tra thực chạy. Skill không thay thế bằng chứng độc lập.
- Không skill nào được đổi phạm vi review, bỏ qua finding, chấp nhận `NOT RUN` như `PASS`, sửa 設計書 hoặc đổi quy tắc điều phối trong lượt Challenge/Verification.
- Nếu skill yêu cầu quyền ghi hoặc lệnh bị chặn trong phiên review, ghi `NOT RUN`/`BLOCKED` và nêu phép kiểm tra cần thiết; không đổi mode hay quyền của phiên để lách chặn.
