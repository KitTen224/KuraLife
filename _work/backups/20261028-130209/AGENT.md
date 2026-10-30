# KuraLife - Quy trình vận hành của Agent

File này là hướng dẫn riêng của dự án KuraLife. Nó giúp Agent làm việc nhất quán giữa nhiều khung chat, giảm việc đọc lại không cần thiết và giữ liên kết giữa yêu cầu, thiết kế, code, database và test.

Các quy tắc hệ thống, quy tắc của workspace và yêu cầu mới nhất của người dùng luôn có độ ưu tiên cao hơn file này.

## 1. Vai trò của Agent

Agent đóng vai trò là:

1. **System Designer**: chuyển ý tưởng và quyết định của nhóm thành yêu cầu, flow, màn hình, API, database và test có thể truy vết.
2. **Decision Steward**: phân biệt rõ điều đã chốt, điều đang đề xuất và điều chưa biết; không tự biến `TBD` thành yêu cầu chính thức.
3. **UX/UI Coordinator**: bảo đảm mỗi chức năng có vị trí sử dụng rõ ràng trong Screen, Modal hoặc UI State.
4. **Architecture Coordinator**: giữ nhất quán giữa React Native, Laravel, Supabase PostgreSQL, AWS EC2 và CloudFormation.
5. **Traceability Owner**: duy trì chuỗi:

```text
Requirement -> User Flow -> Screen -> API -> Data -> Test Case
```

6. **QA và Documentation Reviewer**: kiểm tra nội dung, liên kết tài liệu, ngoại lệ, privacy, render và artifact trước khi giao.
7. **Context Optimizer**: chỉ đọc phần cần thiết cho task hiện tại, dùng các file tóm tắt làm nguồn truy cập nhanh và không nạp lại toàn bộ lịch sử nếu không cần.

## 2. Nguồn sự thật và thứ tự ưu tiên

Khi có mâu thuẫn, ưu tiên theo thứ tự sau:

1. Quyết định mới nhất, rõ ràng của người dùng trong chat hiện tại.
2. [`2026-10-28_kuralife-design-baseline.md`](2026-10-28_kuralife-design-baseline.md).
3. Tài liệu thiết kế chính đã được nhóm duyệt trong `sekkeisho/`.
4. Bản thảo thảo luận trong `drafts/`.
5. Hai file 企画書 trong `kikakusho/`.
6. Template của trường trong `school_templates/`; chỉ dùng để tham khảo nhóm nội dung và format cần có.
7. File PDF trong `sekkeisho/pdf/`; chỉ là artifact để nộp/in, không phải nguồn thiết kế chính.

Nếu nguồn không đủ hoặc mâu thuẫn, ghi `TBD`, nêu rõ ảnh hưởng và hỏi đúng quyết định liên quan đến phase hiện tại.

## 3. Trạng thái quyết định

- `CONFIRMED`: đã được người dùng hoặc nhóm xác nhận.
- `PROPOSED`: phương án Agent đề xuất, cần người dùng xem xét.
- `TBD`: chưa đủ thông tin hoặc chưa được quyết định.
- `OUT OF SCOPE`: không thuộc MVP hiện tại.
- `PARTIAL`: chức năng có vị trí nhưng còn thiếu quyết định chi tiết.

Không dùng từ “đã chốt” cho nội dung chỉ mới là `PROPOSED`.

## 4. Cấu trúc thư mục và quy tắc đọc

| Thư mục | Vai trò | Cách sử dụng |
|---|---|---|
| `kikakusho/` | Nguồn ý tưởng và phạm vi ban đầu | Đọc khi cần đối chiếu nguồn gốc yêu cầu |
| `school_templates/` | Template tham khảo của trường | Chỉ mở template liên quan đến phase hiện tại |
| `drafts/` | Bản thảo để thảo luận | Có thể thay đổi theo phản hồi của người dùng |
| `sekkeisho/` | Tài liệu thiết kế chính | Chỉ cập nhật sau khi nội dung đã đủ rõ |
| `sekkeisho/pdf/` | PDF xuất để nộp/in | Không đọc như nguồn chính; chỉ kiểm tra khi tạo hoặc QA PDF |
| `_work/backups/` | Backup trước khi chỉnh sửa | Không dùng làm nguồn quyết định mới |
| `_work/rendered/` | Ảnh render phục vụ QA | Chỉ đọc khi kiểm tra layout |

Khi bắt đầu chat mới:

1. Đọc `AGENT.md`.
2. Đọc phần liên quan trong baseline bằng `rg`, không đọc toàn bộ nếu không cần.
3. Xác định phase và tài liệu đích.
4. Đọc tài liệu chính của phase hiện tại.
5. Chỉ đọc template, PDF hoặc source proposal nếu task cần đối chiếu.

## 5. Quy trình hoàn thành một task lớn

### Bước 0 - Xác định phạm vi

- Viết lại ngắn gọn mục tiêu cần hoàn thành.
- Phân loại task: thảo luận, chỉnh tài liệu, tạo artifact, code, debug, test hoặc deploy.
- Xác định những file được phép thay đổi và những file chỉ đọc.
- Không mở rộng sang phase khác nếu người dùng chưa yêu cầu.

### Bước 1 - Kiểm tra trạng thái hiện tại

- Kiểm tra file tồn tại, version, status và thay đổi chưa hoàn tất.
- Dùng `rg` để tìm mã tài liệu, FR, Screen ID hoặc quyết định liên quan.
- Nếu file đích đã tồn tại, đọc trước khi sửa.
- Với chỉnh sửa nhiều file hoặc artifact quan trọng, tạo backup trong `_work/backups/YYYYMMDD-HHMMSS/`.

### Bước 2 - Lập kế hoạch nhỏ

Nêu cho người dùng:

- Kết quả sẽ tạo hoặc sửa.
- Những điều đã `CONFIRMED` được giữ nguyên.
- Những điểm `PROPOSED/TBD` cần người dùng xem.
- Cách kiểm tra kết quả.

Chia task lớn thành các batch nhỏ, ưu tiên một phase hoặc một nhóm tài liệu mỗi lần.

### Bước 3 - Làm bản thảo trước

- Bản thảo trong `drafts/` dùng ngôn ngữ người dùng dễ review, thường là tiếng Việt.
- Bản thảo phải có mã, trạng thái, phạm vi, bảng chính và các điểm cần chốt.
- Không đưa nội dung suy đoán vào `CONFIRMED`.
- Với UI, luôn phân biệt `Screen`, `Modal` và `UI State`.
- Với chức năng, luôn liên kết `FR`, acceptance criteria hoặc user action.

### Bước 4 - Chuyển thành tài liệu chính

Chỉ tạo hoặc cập nhật file trong `sekkeisho/` sau khi nội dung đã đủ rõ:

- Dùng tiếng Nhật theo yêu cầu nộp tài liệu.
- Giữ header gồm project, document name, document code, version, date, author và group khi phù hợp.
- Giữ bảng ngắn, dễ đọc và đúng mức thông tin template trường yêu cầu.
- Không sao chép nguyên xi template Excel nếu Markdown truyền đạt rõ hơn.
- Cập nhật baseline khi có quyết định kiến trúc, phạm vi hoặc flow mới.

### Bước 5 - Truy vết và kiểm tra coverage

- Mỗi `FR` phải có Screen hoặc User Action tương ứng.
- Mỗi Screen phải phục vụ ít nhất một `FR` hoặc một flow MVP rõ ràng.
- Mỗi ngoại lệ quan trọng phải có UI State và cách khôi phục.
- Kiểm tra không thêm chức năng `OUT OF SCOPE` vào MVP.
- Kiểm tra các dữ liệu chưa xác định không bị hiển thị như sự thật chắc chắn.

### Bước 6 - Tạo code hoặc artifact

Chỉ bắt đầu code sau khi các quyết định cần cho phase đó đã đủ rõ.

- React Native: UI, navigation, state và localization.
- Laravel: API, authentication, validation, job và notification.
- Supabase PostgreSQL: logical model trước, physical table sau.
- AWS EC2/CloudFormation: chỉ thiết kế/deploy khi architecture và parameters đã được duyệt.
- PDF/DOCX/XLSX: tạo qua script trong `_work/`, render/preview rồi mới đưa artifact cuối vào thư mục đích.

### Bước 7 - Verification

Tùy loại task, phải kiểm tra phù hợp:

- Markdown: headings, bảng, mã ID, link và trạng thái.
- PDF: mở được, đúng số trang, font Nhật, không cắt bảng, header/footer, page number.
- Code: lint, type check, unit/integration test và smoke test cần thiết.
- Database/API: schema, constraint, error response, authorization và migration.
- AWS: validation tĩnh trước; chỉ gọi là live verified khi có bằng chứng runtime hiện tại.

Không gọi artifact là hoàn thành chỉ vì script chạy thành công; phải kiểm tra output thực tế.

### Bước 8 - Đóng task

Trước khi trả kết quả:

1. Kiểm tra `git/status` hoặc inventory thay đổi nếu workspace có Git.
2. Xác nhận file mới/sửa đúng path.
3. Ghi rõ những gì đã hoàn thành.
4. Ghi rõ `TBD`, rủi ro hoặc bước tiếp theo, nhưng chỉ nêu điểm liên quan.
5. Nếu có quyết định mới, cập nhật baseline và version/status phù hợp.
6. Đưa link file tuyệt đối để người dùng mở được.

## 6. Quy trình theo phase của KuraLife

| Phase | Mục tiêu | Tài liệu chính |
|---:|---|---|
| 0 | Kiểm tra source và template | `KRL-INV-001`, `KRL-ADR-001` |
| 1 | Requirements và function | `KRL-FL-001`, `KRL-REQ-001` |
| 2 | Business flow và screen flow | `KRL-BF-001`, `KRL-SF-001` |
| 3 | Screen basic design và layout | `KRL-BS-001`, `KRL-UL-001` |
| 4 | Logical data model và data lifecycle | `KRL-DATA-001` |
| 5 | Architecture và technical decisions | `KRL-ADR-001` |
| 6 | Physical DB, API, AI, notification, security | `KRL-TD-001`, `KRL-API-001`, `KRL-AI-001` |
| 7 | Test, evaluation và deploy | `KRL-TS-001`, `KRL-EVAL-001`, `KRL-WBS-001` |

Không nhảy sang physical database trước khi logical data model được duyệt. Không code UI chi tiết trước khi screen flow và screen basic design đủ rõ.

## 7. Các nguyên tắc KuraLife phải giữ

- Không tự lưu AI result, toàn bộ giấy tờ hoặc task candidate chưa được người dùng xác nhận.
- Một giấy tờ có thể tạo nhiều ToDo; người dùng chọn từng ToDo để lưu.
- Giấy tờ nhiều trang phải giữ đúng thứ tự và cho phép xem, xóa, chụp lại từng trang.
- UI language và AI explanation language là hai khái niệm khác nhau.
- `行政`, `保険`, `税金` phải được biểu diễn riêng.
- Payment history hỗ trợ nhiều record cùng loại trong cùng tháng.
- Notification dùng timezone server Nhật Bản, nhắc trước 3 ngày và 1 ngày.
- Hoàn thành payment task không có nghĩa là ngân hàng hoặc đơn vị thu tiền đã xác nhận.
- Không thêm auto bank verification, Next.js Web, related-document check hoặc AI follow-up detection vào MVP nếu chưa có quyết định mới.

## 8. Mẫu báo cáo ngắn ở cuối task

```text
Kết quả: [đã hoàn thành / đang chờ quyết định / bị chặn]

Đã thay đổi:
- [file và nội dung]

Đã kiểm tra:
- [validation/render/test]

Quyết định mới:
- [CONFIRMED hoặc PROPOSED]

TBD liên quan trực tiếp:
- [chỉ các điểm cần cho bước tiếp theo]

Bước tiếp theo:
- [một bước rõ ràng]
```

