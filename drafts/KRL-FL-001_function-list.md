---
document_id: KRL-FL-001
title: KuraLife - Danh sách chức năng và yêu cầu chức năng
status: DRAFT
version: 0.2
date: 2026-10-28
source: KuraLife 企画書 và quyết định của nhóm
---

# KRL-FL-001 - Danh sách chức năng KuraLife

## 1. Mục đích tài liệu

Tài liệu này trả lời câu hỏi: **KuraLife phải làm được những gì?**

`機能一覧` không mô tả chi tiết bố cục màn hình và không quyết định database vật lý. Nó xác định phạm vi chức năng, hành vi mong đợi, ngoại lệ và điều kiện để kiểm tra chức năng đã hoàn thành.

## 2. Trạng thái sử dụng trong tài liệu

- `CONFIRMED`: đã được 企画書 hoặc nhóm xác nhận.
- `PROPOSED`: đề xuất để nhóm xem xét; chưa phải quyết định cuối cùng.
- `TBD`: cần thêm thông tin hoặc quyết định.
- `OUT OF SCOPE`: không thuộc MVP hiện tại.

## 3. Phạm vi sản phẩm đã xác nhận

- Ứng dụng smartphone cho người nước ngoài sống tại Nhật Bản.
- Frontend chính: React Native.
- Backend: Laravel.
- Database: PostgreSQL do Supabase cung cấp.
- Deploy backend: AWS EC2 bằng CloudFormation.
- Giấy tờ chính để thiết kế và kiểm thử: giấy báo/giấy thông báo đóng bảo hiểm y tế quốc dân do shiyakusho phát hành.
- Đầu vào là giấy tờ tiếng Nhật.
- Ngôn ngữ giải thích/dịch: tiếng Việt, Myanmar, Nepal, Indonesia và Campuchia.
- Có đăng ký, đăng nhập và thao tác xóa tài khoản.
- Next.js Web là phần mở rộng, không thuộc MVP bắt buộc.

Tên chính xác của mẫu giấy bảo hiểm và việc giao diện toàn bộ ứng dụng có được dịch hay chỉ phần giải thích AI vẫn là `TBD`.

## 4. Danh sách chức năng tổng quan

| Mã | Nhóm | Tên chức năng | Trạng thái | Ghi chú |
|---|---|---|---|---|
| `FR-AUTH-001` | Authentication | Đăng ký người dùng | `CONFIRMED` | Tạo tài khoản mới |
| `FR-AUTH-002` | Authentication | Đăng nhập người dùng | `CONFIRMED` | Truy cập dữ liệu của chính người dùng |
| `FR-AUTH-003` | Authentication | Xóa tài khoản | `CONFIRMED` | Chi tiết dữ liệu bị xóa cần chốt ở Data Design |
| `FR-DOC-001` | Document | Chụp giấy tờ | `CONFIRMED` | Dùng camera smartphone, hỗ trợ giấy tờ nhiều trang |
| `FR-DOC-002` | Document | Kiểm tra chất lượng ảnh | `CONFIRMED` | Kiểm tra trước khi gửi AI |
| `FR-SEC-001` | Security / Privacy | Rà soát thông tin cá nhân trước khi gửi AI | `PROPOSED` | Xác nhận trước khi gửi; detector, masking và phạm vi block là `TBD` |
| `FR-AI-001` | AI | Phân tích nội dung giấy tờ | `CONFIRMED` | Không được tự suy đoán dữ liệu thiếu |
| `FR-AI-002` | AI | Phân loại giấy tờ | `CONFIRMED` | Tách riêng `行政`, `保険`, `税金` |
| `FR-AI-003` | AI | Đánh giá mức độ quan trọng | `CONFIRMED` | AI đề xuất, người dùng có thể sửa; sắp hạn là trước 3 ngày |
| `FR-AI-004` | AI | Giải thích và dịch nội dung | `CONFIRMED` | Chọn ngôn ngữ trước khi gửi AI; có popup bản dịch hoàn chỉnh |
| `FR-AI-005` | AI | Trích xuất thông tin cần xử lý | `CONFIRMED` | Task, hạn, số tiền và thông tin liên quan |
| `FR-TODO-001` | ToDo | Kiểm tra, sửa và chọn ToDo | `CONFIRMED` | Một giấy tờ có thể tạo nhiều ToDo |
| `FR-TODO-002` | ToDo | Quản lý tiến trình ToDo | `CONFIRMED` | Chưa hoàn thành, hoàn thành và lịch sử |
| `FR-NOT-001` | Notification | Thông báo deadline | `CONFIRMED` | Server Nhật; nhắc trước 3 ngày và 1 ngày |
| `FR-DASH-001` | Dashboard | Xem tổng quan công việc | `CONFIRMED` | Việc cần làm, sắp hạn, quá hạn, hoàn thành |
| `FR-PAY-001` | Payment | Lưu ảnh hóa đơn | `CONFIRMED` | Chỉ lưu khi người dùng chủ động chọn |
| `FR-PAY-002` | Payment | Quản lý lịch sử thanh toán theo tháng | `CONFIRMED` | Không liên kết ngân hàng tự động; một tháng có thể có nhiều payment |

Các hướng `対応漏れチェック`, `関連書類チェック`, `Procedure Flow`, `AI Follow-up Detection` và Next.js Web được đánh dấu `OUT OF SCOPE` cho MVP.

## 5. Đặc tả chức năng

### FR-AUTH-001 - Đăng ký người dùng

**Trạng thái:** `CONFIRMED`

Người dùng có thể tạo tài khoản để dữ liệu ToDo, lịch sử hoàn thành và lịch sử thanh toán được phân biệt theo người dùng.

**Acceptance criteria đề xuất:**

- `AC-AUTH-001-01`: Người dùng nhập đủ các trường bắt buộc thì có thể gửi yêu cầu đăng ký.
- `AC-AUTH-001-02`: Dữ liệu đăng ký không hợp lệ phải hiển thị lỗi dễ hiểu.
- `AC-AUTH-001-03`: Không tạo tài khoản trùng với định danh đã tồn tại.
- `AC-AUTH-001-04`: Mật khẩu không được lưu dạng plain text.

**Cần chốt sau:** trường đăng ký, cách xác minh email, quy tắc mật khẩu và package authentication Laravel.

### FR-AUTH-002 - Đăng nhập người dùng

**Trạng thái:** `CONFIRMED`

Người dùng đã đăng ký có thể đăng nhập và chỉ truy cập dữ liệu của tài khoản đó.

**Acceptance criteria đề xuất:**

- `AC-AUTH-002-01`: Thông tin đúng tạo phiên/token hợp lệ.
- `AC-AUTH-002-02`: Thông tin sai không được tạo phiên/token.
- `AC-AUTH-002-03`: API từ chối request không có authentication hợp lệ.
- `AC-AUTH-002-04`: Lỗi đăng nhập không làm lộ thông tin nhạy cảm.

**TBD:** token hay session, thời gian sống, refresh và logout.

### FR-AUTH-003 - Xóa tài khoản

**Trạng thái:** `CONFIRMED` về việc có chức năng; hành vi xóa chi tiết là `PROPOSED`.

Người dùng có thể yêu cầu xóa tài khoản. Hệ thống phải yêu cầu xác nhận rõ ràng trước khi thực hiện thao tác khó khôi phục.

**Acceptance criteria đề xuất:**

- `AC-AUTH-003-01`: Người dùng phải xác nhận lần cuối trước khi xóa.
- `AC-AUTH-003-02`: Sau khi xóa, người dùng không thể đăng nhập bằng tài khoản đó.
- `AC-AUTH-003-03`: ToDo, task history, payment history và ảnh hóa đơn thuộc tài khoản được xử lý theo data lifecycle đã duyệt.
- `AC-AUTH-003-04`: Token/session đang hoạt động bị vô hiệu hóa.
- `AC-AUTH-003-05`: Dữ liệu tạm, cache và log liên quan được xử lý theo chính sách lưu/xóa đã duyệt.

**Cần chốt ở `KRL-DATA-001`:** xóa ngay hay đánh dấu chờ xóa, backup giữ bao lâu, và dữ liệu nào bắt buộc phải giữ vì lý do vận hành hoặc pháp lý.

### FR-DOC-001 - Chụp giấy tờ

**Trạng thái:** `CONFIRMED`

Người dùng dùng camera để chụp giấy báo đóng bảo hiểm y tế quốc dân hoặc giấy tờ sinh hoạt tương tự.

**Acceptance criteria đề xuất:**

- `AC-DOC-001-01`: Ứng dụng yêu cầu quyền camera trước khi chụp.
- `AC-DOC-001-02`: Ảnh chụp được hiển thị để người dùng kiểm tra.
- `AC-DOC-001-03`: Người dùng có thể chụp lại trước khi gửi AI.
- `AC-DOC-001-04`: Người dùng có thể chụp nhiều trang cho cùng một giấy tờ.
- `AC-DOC-001-05`: Ứng dụng giữ đúng thứ tự các trang trước khi gửi AI.
- `AC-DOC-001-06`: Người dùng có thể xem lại, xóa hoặc chụp lại từng trang trước khi gửi.
- `AC-DOC-001-07`: Ảnh chưa được người dùng xác nhận không trở thành dữ liệu lưu lâu dài.

### FR-DOC-002 - Kiểm tra chất lượng ảnh

**Trạng thái:** `CONFIRMED`

Ứng dụng kiểm tra ảnh trước khi gửi đến AI để giảm lỗi đọc.

**Các vấn đề cần kiểm tra:**

- Ảnh bị mờ.
- Ảnh quá tối.
- Giấy tờ bị nghiêng.
- Có phản sáng che mất chữ.
- Giấy tờ bị thiếu một phần.

**Acceptance criteria đề xuất:**

- `AC-DOC-002-01`: Ảnh đạt điều kiện tối thiểu thì có thể chuyển sang AI.
- `AC-DOC-002-02`: Ảnh không đạt phải nêu lý do và yêu cầu chụp lại.
- `AC-DOC-002-03`: Ứng dụng không gửi ảnh bị lỗi rõ ràng đến AI một cách tự động.
- `AC-DOC-002-04`: Việc kiểm tra không được khẳng định rằng AI chắc chắn đọc đúng.

**TBD:** ngưỡng kỹ thuật chính xác của từng loại lỗi ảnh.

### FR-SEC-001 - Rà soát thông tin cá nhân trước khi gửi AI

**Trạng thái:** `PROPOSED` — yêu cầu xuyên suốt được đề xuất từ `KRL-SEC-001`, chưa phải cam kết pháp lý hoặc compliance.

Người dùng phải có một bước Privacy Review trong `SCR-DOC-002` trước `API-DOC-001`. Review chỉ là lớp kiểm soát giao diện; Backend owner check, private storage và purge vẫn là ranh giới bảo mật bắt buộc.

**Acceptance criteria đề xuất:**

- `AC-SEC-001-01`: Không cho gửi AI khi Privacy Review chưa ở trạng thái `confirmed`.
- `AC-SEC-001-02`: Nếu phát hiện candidate nhạy cảm, hiển thị lý do, preview che thông tin nếu có và lựa chọn hủy trước khi gửi.
- `AC-SEC-001-03`: Chỉ gửi batch mà người dùng đã xác nhận; không tự động gửi hoặc tự động lưu bản che/masking.
- `AC-SEC-001-04`: Preview và metadata phát hiện chỉ là transient, không được đưa vào log hoặc lưu dài hạn nếu chưa có quyết định riêng.
- `AC-SEC-001-05`: Notification không chứa nguyên văn giấy tờ, ảnh, số định danh hoặc số tiền nhạy cảm.
- `AC-SEC-001-06`: Xóa tài khoản không được hiển thị thành công trước khi xử lý dữ liệu theo lifecycle đã duyệt.

**TBD:** detector chạy trên thiết bị hay Backend, My Number/định danh nhạy cảm sẽ block hoàn toàn hay chỉ cảnh báo, nội dung consent, quyền truy cập raw document của admin và retention của audit metadata.

### FR-AI-001 - Phân tích nội dung giấy tờ

**Trạng thái:** `CONFIRMED`

AI phân tích giấy tờ tiếng Nhật và tạo kết quả có cấu trúc để người dùng kiểm tra.

**Acceptance criteria đề xuất:**

- `AC-AI-001-01`: Kết quả có cấu trúc gồm loại giấy tờ, tóm tắt, mức độ quan trọng và thông tin cần xử lý.
- `AC-AI-001-02`: AI không tự tạo ngày, số tiền hoặc hành động khi giấy tờ không cung cấp đủ căn cứ.
- `AC-AI-001-03`: Giá trị không xác định được hiển thị là `未確認`, `unknown` hoặc trạng thái tương đương đã thống nhất.
- `AC-AI-001-04`: JSON sai cấu trúc, timeout hoặc lỗi provider không được chuyển thành ToDo đã lưu.
- `AC-AI-001-05`: Người dùng nhìn thấy kết quả và có cơ hội kiểm tra trước khi lưu.

Chi tiết JSON schema, provenance, confidence và lỗi thuộc `KRL-AI-001`.

### FR-AI-002 - Phân loại giấy tờ

**Trạng thái:** `CONFIRMED`

AI đề xuất loại giấy tờ. Trường hợp chính của MVP là giấy báo đóng bảo hiểm y tế quốc dân của shiyakusho.

**Acceptance criteria đề xuất:**

- `AC-AI-002-01`: Kết quả có tên loại giấy tờ và mã phân loại.
- `AC-AI-002-02`: Không nhận diện được thì hiển thị `分類不明` hoặc trạng thái tương đương.
- `AC-AI-002-03`: Các nhóm `行政`, `保険`, `税金` được biểu diễn riêng, không gộp thành một nhóm chung.
- `AC-AI-002-04`: Người dùng có thể tiếp tục kiểm tra kết quả ngay cả khi phân loại không chắc chắn.
- `AC-AI-002-05`: Nếu không xác định được nhóm, hệ thống hiển thị `分類不明`.

### FR-AI-003 - Đánh giá mức độ quan trọng

**Trạng thái:** `CONFIRMED` về chức năng; quy tắc chi tiết dưới đây là `PROPOSED`.

AI chỉ đưa ra đề xuất. Người dùng có quyền sửa trước khi lưu ToDo.

#### Quy tắc đề xuất

| Mức độ | Ý nghĩa | Ví dụ với giấy báo bảo hiểm |
|---|---|---|
| `高` | Có hành động hoặc thanh toán cần xử lý, đặc biệt khi có hạn rõ ràng và nguy cơ quên cao | Có số tiền phải đóng và hạn thanh toán |
| `中` | Cần đọc hoặc xác nhận nhưng chưa có dấu hiệu cần xử lý ngay | Thông báo thay đổi mức phí hoặc hướng dẫn kiểm tra |
| `低` | Chủ yếu là thông tin, chưa có hành động trực tiếp | Nội dung tham khảo không yêu cầu nộp hoặc thanh toán |
| `未判定` | Không đủ căn cứ để AI chọn mức độ | Ảnh mờ hoặc nội dung không rõ |

`未判定` không phải mức ưu tiên thứ tư. Đây là trạng thái an toàn khi AI thiếu căn cứ.

**Acceptance criteria đề xuất:**

- `AC-AI-003-01`: AI trả về mức độ và lý do ngắn gọn.
- `AC-AI-003-02`: AI không được dùng mức độ để thay thế việc người dùng xác nhận.
- `AC-AI-003-03`: Người dùng có thể sửa mức độ trước khi lưu ToDo.
- `AC-AI-003-04`: Không đủ dữ liệu thì dùng `未判定`, không tự nâng lên `高`.
- `AC-AI-003-05`: Mức `高` phải dựa trên thông tin có trong giấy tờ, không chỉ dựa trên suy đoán.
- `AC-AI-003-06`: Khi còn 3 ngày hoặc ít hơn trước `due_at`, task được xem là `sắp đến hạn`.

### FR-AI-004 - Giải thích và dịch nội dung

**Trạng thái:** `CONFIRMED`

Ứng dụng giải thích giấy tờ gốc tiếng Nhật bằng tiếng Nhật đơn giản hoặc một trong năm ngôn ngữ đã xác nhận:

- Tiếng Việt.
- Tiếng Myanmar.
- Tiếng Nepal.
- Tiếng Indonesia.
- Tiếng Campuchia.

**Acceptance criteria đề xuất:**

- `AC-AI-004-01`: Người dùng chọn ngôn ngữ giải thích trước khi ảnh được gửi đến AI.
- `AC-AI-004-02`: Sau khi AI phân tích xong, phần giải thích được hiển thị bằng ngôn ngữ đã chọn.
- `AC-AI-004-03`: Bên dưới hoặc cạnh phần giải thích có control để mở popup xem bản dịch hoàn chỉnh.
- `AC-AI-004-04`: Bản dịch hoàn chỉnh không làm mất phần giải thích ngắn gọn và các thông tin quan trọng như hạn, số tiền, việc cần làm.
- `AC-AI-004-05`: Thuật ngữ hoặc số liệu không chắc chắn phải được đánh dấu, không dịch thành một giá trị chắc chắn giả.
- `AC-AI-004-06`: Lỗi dịch không làm mất dữ liệu trích xuất gốc.

**TBD:** giao diện ứng dụng có được dịch toàn bộ hay chỉ phần giải thích AI được dịch.

### FR-AI-005 - Trích xuất thông tin cần xử lý

**Trạng thái:** `CONFIRMED`

AI trích xuất các thông tin có thể trở thành ToDo:

- Tên task.
- Nội dung cần thực hiện.
- Hạn nộp hoặc hạn thanh toán.
- Số tiền.
- Loại giấy tờ.
- Mức độ quan trọng.

**Acceptance criteria đề xuất:**

- `AC-AI-005-01`: Một giấy tờ có thể trả về không, một hoặc nhiều task candidate.
- `AC-AI-005-02`: Mỗi task candidate có thể được người dùng chọn riêng.
- `AC-AI-005-03`: Hạn hoặc số tiền không đọc được phải giữ ở trạng thái chưa xác định.
- `AC-AI-005-04`: Không lưu candidate chỉ vì AI đã trả về nó.

### FR-TODO-001 - Kiểm tra, sửa và chọn ToDo

**Trạng thái:** `CONFIRMED`

Người dùng xem kết quả AI, sửa thông tin và chọn từng ToDo muốn lưu.

**Acceptance criteria đề xuất:**

- `AC-TODO-001-01`: Người dùng nhìn thấy từng candidate riêng biệt.
- `AC-TODO-001-02`: Người dùng có thể sửa tên, nội dung, hạn, số tiền và mức độ nếu các trường đó tồn tại.
- `AC-TODO-001-03`: Chỉ candidate đã chọn và xác nhận mới được lưu.
- `AC-TODO-001-04`: Candidate bị bỏ chọn không xuất hiện như ToDo đã lưu.
- `AC-TODO-001-05`: Hệ thống không bắt người dùng điền giá trị mà AI không tìm thấy nếu nghiệp vụ không yêu cầu.

### FR-TODO-002 - Quản lý tiến trình ToDo

**Trạng thái:** `CONFIRMED`

Người dùng xem, sửa, hoàn thành và kiểm tra lịch sử ToDo đã lưu.

**Acceptance criteria đề xuất:**

- `AC-TODO-002-01`: Danh sách phân biệt task chưa hoàn thành và đã hoàn thành.
- `AC-TODO-002-02`: Người dùng có thể đánh dấu task hoàn thành.
- `AC-TODO-002-03`: Hệ thống lưu thời điểm hoàn thành theo data design.
- `AC-TODO-002-04`: Task có thể được sắp xếp theo deadline hoặc mức độ quan trọng.
- `AC-TODO-002-05`: Task thanh toán hoàn thành chỉ thể hiện xác nhận của người dùng.

### FR-NOT-001 - Thông báo deadline

**Trạng thái:** `CONFIRMED` về nhu cầu và lịch server; kênh truyền notification cụ thể vẫn là `TBD` nếu nhóm cần phân biệt push provider.

Hệ thống nhắc người dùng về task sắp đến hạn hoặc đã quá hạn.

**Acceptance criteria đề xuất:**

- `AC-NOT-001-01`: Task không có deadline thì không tạo reminder deadline.
- `AC-NOT-001-02`: Lịch nhắc được tính theo timezone của server Nhật Bản.
- `AC-NOT-001-03`: Hệ thống gửi notification trước hạn 3 ngày và trước hạn 1 ngày.
- `AC-NOT-001-04`: Nội dung notification theo dạng: `Bạn có hạn <title của ToDo> vào <hạn chót>.`
- `AC-NOT-001-05`: Task đã hoàn thành không tiếp tục nhận reminder chưa đến thời điểm gửi.
- `AC-NOT-001-06`: Task không có deadline thì không tạo reminder deadline.
- `AC-NOT-001-07`: Notification không hiển thị quá nhiều thông tin cá nhân trên lock screen.

**TBD:** kênh truyền notification cụ thể và hành vi sau khi task đã quá hạn.

### FR-DASH-001 - Dashboard

**Trạng thái:** `CONFIRMED`

Dashboard giúp người dùng nhìn nhanh tình trạng xử lý hiện tại.

**Acceptance criteria đề xuất:**

- `AC-DASH-001-01`: Hiển thị task cần xử lý.
- `AC-DASH-001-02`: Hiển thị task sắp đến hạn.
- `AC-DASH-001-03`: Hiển thị task đã quá hạn.
- `AC-DASH-001-04`: Hiển thị task đã hoàn thành.
- `AC-DASH-001-05`: Có thể phân biệt theo mức độ quan trọng.

### FR-PAY-001 - Lưu ảnh hóa đơn

**Trạng thái:** `CONFIRMED`

Người dùng có thể chủ động chọn lưu ảnh hóa đơn để tham khảo khi thanh toán.

**Acceptance criteria đề xuất:**

- `AC-PAY-001-01`: Ảnh không được lưu nếu người dùng không chọn lưu.
- `AC-PAY-001-02`: Ảnh đã lưu liên kết được với payment record hoặc ToDo theo thiết kế dữ liệu.
- `AC-PAY-001-03`: Lỗi lưu ảnh phải hiển thị rõ và không làm mất ToDo đã xác nhận.
- `AC-PAY-001-04`: Ứng dụng không tuyên bố rằng ảnh barcode chắc chắn dùng được để thanh toán.

**TBD:** object storage, dung lượng tối đa, thời gian giữ ảnh và signed URL.

### FR-PAY-002 - Lịch sử thanh toán theo tháng

**Trạng thái:** `CONFIRMED`

Người dùng xem tình trạng các khoản phí theo tháng, gồm khoản phí bảo hiểm và các khoản sinh hoạt khác nếu được hỗ trợ.

**Thông tin phải phân biệt:**

- `billing_month`: tháng mà khoản phí áp dụng.
- `issued_at`: ngày phát hành giấy báo/hóa đơn.
- `due_at`: hạn thanh toán.
- `paid_at`: ngày người dùng đánh dấu đã thanh toán.
- Payment state: `unpaid`, `paid_by_user`, `unconfirmed`.

**Acceptance criteria đề xuất:**

- `AC-PAY-002-01`: Có thể xem lịch sử theo tháng và theo loại khoản phí.
- `AC-PAY-002-02`: Hiển thị riêng tháng phát sinh, ngày phát hành, hạn thanh toán và ngày người dùng đánh dấu đã trả.
- `AC-PAY-002-03`: Người dùng có thể cập nhật trạng thái thanh toán.
- `AC-PAY-002-04`: Trạng thái gồm tối thiểu chưa thanh toán, đã đánh dấu thanh toán và chưa xác nhận.
- `AC-PAY-002-05`: Hệ thống không tự kết luận rằng ngân hàng hoặc đơn vị thu tiền đã xác nhận.
- `AC-PAY-002-06`: ToDo thanh toán có thể liên kết với lịch sử thanh toán mà không làm mất task history.
- `AC-PAY-002-07`: Một tháng có thể có nhiều payment record cùng một loại khoản phí.

**TBD:** cách xử lý điều chỉnh tiền, cách nhận diện khoản phí lặp lại và quy tắc hiển thị khi có nhiều record cùng loại.

## 6. Acceptance criteria chung cho MVP

- Mỗi `FR-xxx` có ít nhất một acceptance criterion.
- Không có giá trị ngày hoặc số tiền nào được tự tạo khi nguồn không đủ rõ.
- Không có ToDo nào được lưu chỉ vì AI đã đề xuất.
- Người dùng luôn có bước kiểm tra và xác nhận trước khi lưu ToDo.
- Dữ liệu của người dùng này không được truy cập bởi người dùng khác.
- Lỗi camera, ảnh, mạng, AI và lưu ảnh phải có hành vi hiển thị rõ ràng.
- Có thể truy vết mỗi chức năng theo hướng:

```text
FR-xxx -> Screen -> API -> Data -> TC-xxx
```

## 7. Các điểm cần cậu xem và phản biện

Đây là các nội dung mình cố tình để `PROPOSED` hoặc `TBD`:

1. `未判定` có được dùng như trạng thái an toàn khi AI không đủ căn cứ hay không.
2. Mức `高` có cần bắt buộc phải có deadline hoặc số tiền rõ ràng hay không.
3. Chỉ dịch phần giải thích AI hay dịch cả giao diện ứng dụng.
4. Khi xóa tài khoản, có xóa ngay task history và payment history hay giữ trong backup một thời gian.
5. Kênh truyền notification cụ thể là gì.
6. Cách hiển thị nhiều payment record cùng loại trong cùng một tháng.

## 8. Trạng thái tài liệu

`DRAFT - cần nhóm xem xét trước khi chuyển sang CONFIRMED`.
