# KuraLife — Batch B2 / E1: protocol kiểm chứng chất lượng ảnh

- **Ngày khởi động:** 2026-10-30
- **Finding:** F04 / FX-04, ưu tiên P0 riêng `FR-DOC-002`.
- **Trạng thái:** `NEEDS_EXPERIMENT` — chuẩn bị phép đo; chưa sửa 設計書 và chưa xác nhận thuật toán, thư viện hay ngưỡng.
- **Nguồn:** [FINDINGS.md](FINDINGS.md), [kế hoạch batch](REMEDIATION_BATCH_PLAN.md), [企画書](../../kikakusho/KuraLife.docx) §6.1, [KRL-FL-001](../../sekkeisho/KRL-FL-001-function-list.md) `FR-DOC-002`.

## 1. Đối chiếu yêu cầu và khoảng trống

企画書 §6.1 yêu cầu ứng dụng kiểm tra trước khi gửi AI: giấy nằm trong khung, nghiêng, chữ mờ, thiếu sáng, phản chiếu mạnh; nếu phát hiện vấn đề thì hướng dẫn chụp lại. Câu `※ 実際に検出できる項目と精度は、技術検証を行って決定します。` giữ khả năng phát hiện và độ chính xác ở trạng thái cần kiểm chứng. Vì vậy giá trị Laplacian `<100` và luminance `<40`/`>220` trong audit là giả thuyết, chưa phải yêu cầu đã duyệt.

Thiết kế hiện tại quy định `OK/注意/NG` và hành vi gửi tại [KRL-SF-001 v0.2](../../sekkeisho/KRL-SF-001-screen-list-v0.2.md) §5.3, [KRL-SF-002](../../sekkeisho/KRL-SF-002-screen-flow.md) và [KRL-UL-001](../../sekkeisho/KRL-UL-001-screen-layout.md) §4.5. [KRL-API-001](../../sekkeisho/KRL-API-001-api-design.md) `API-DOC-001` chỉ nêu `quality_warning_acknowledged`; [KRL-DATA-001](../../sekkeisho/KRL-DATA-001-data-design.md) và [KRL-TD-001](../../sekkeisho/KRL-TD-001-table-definition.md) có `analysis_pages.quality_status`; [KRL-TS-001](../../sekkeisho/KRL-TS-001-test-specification.md) mô tả D03 và `TC-DOC-004/005/006`. Chưa có quy tắc đo nào đủ để gán trạng thái lặp lại được hoặc xác định nguồn tin cậy cho `quality_status` ở API/DB.

## 2. Kiểm kê đầu vào tại thời điểm khởi động

| Đầu vào E1 | Đã tìm thấy | Hệ quả |
|---|---|---|
| Ảnh giấy tờ chụp thật, đã ẩn dữ liệu cá nhân, có nhãn | Chưa thấy trong repo. `D03` chỉ là mô tả test data trong `KRL-TS-001`, không phải file ảnh. | Chưa đo được độ chính xác, false positive/negative hoặc đặt ngưỡng. |
| Thiết bị iOS/Android mục tiêu hoặc thông số hiệu năng | Chưa được cung cấp trong repo; không thấy `adb` trong PATH của môi trường hiện tại. | Chưa đo latency, RAM và hành vi Camera trên thiết bị. |
| App scaffold / runtime xử lý ảnh | Chưa thấy `package.json`, `Podfile`, `build.gradle` hoặc module xử lý ảnh trong repo. | Chưa thể so sánh thư viện trong đúng React Native runtime. |
| Tài liệu chính thức và hành vi UI/API/Test | Có. | Có thể chuẩn bị protocol và trace trước phép đo. |

Ảnh trong `_work/rendered/` là bản render tài liệu, không phải ảnh Camera có nhãn. Chúng không được dùng để tuyên bố thuật toán nhận diện đạt yêu cầu.

## 3. Dữ liệu cần thu thập và gán nhãn

1. Dùng giấy tờ mẫu hoặc ảnh đã khử PII. Giữ bản gốc và các lần chụp lại theo từng thiết bị; không đưa giấy tờ cá nhân chưa được phép vào repo hay dịch vụ AI.
2. Với mỗi ảnh/trang, ghi thiết bị, OS, kích thước, hướng ảnh, điều kiện ánh sáng và loại lỗi. Nhãn độc lập cho `cropped/missing edge`, `skew`, `blur`, `underexposure`, `glare`, cùng mức `đọc được / cần kiểm tra / không đọc được`. Trường hợp không chắc chắn được đánh dấu riêng, không ép thành `NG`.
3. Có ảnh đạt và ảnh lỗi cho từng loại, nhiều mức độ và nhiều cách bố trí chữ; tránh chỉ lấy ảnh nhân tạo từ một mẫu. Ghi nhãn bởi ít nhất hai người; bất đồng được giải quyết trước khi tính kết quả. Số lượng tối thiểu và tỉ lệ từng lớp phải được nhóm chốt theo nguồn ảnh có thể thu thập, không giả định trong tài liệu này.
4. Tách ảnh để chọn ngưỡng và ảnh để đánh giá cuối cùng theo tài liệu/thiết bị, tránh ảnh chụp gần giống nhau rơi vào cả hai tập. Giữ manifest có mã ảnh và nhãn, không chứa nội dung nhạy cảm.

## 4. Phép thử E1

| Bước | Cách đo | Bằng chứng cần lưu |
|---|---|---|
| Tính khả thi | Thử các cách xử lý tương thích với React Native trên thiết bị mục tiêu. Xác định mục nào đo được ổn định từ ảnh đầu vào và chi phí chuyển đổi ảnh. | Runtime, phiên bản thư viện, quyền truy cập camera/file, lỗi build và kết quả lặp lại. |
| Phân loại từng lỗi | Chạy ảnh đã gán nhãn qua từng detector ứng viên, ghi score thô và dự đoán `OK/注意/NG` theo từng trang. Audit đề xuất Laplacian/luminance chỉ là ứng viên cần thử. | CSV/manifest có mã ảnh, nhãn, score, trạng thái, cấu hình, phiên bản detector. |
| Sai số | Lập confusion matrix cho `NG` so với nhãn không đọc được và `OK` so với nhãn đọc được; báo false block và false pass theo loại lỗi, thiết bị, điều kiện. | Số lượng mẫu, tỉ lệ và khoảng bất định; ví dụ lỗi đã khử PII để review. |
| Hiệu năng | Đo thời gian p50/p95 và đỉnh RAM cho 1 trang, 3 trang, 10 trang trên thiết bị mục tiêu; quan sát treo UI, crash, xoay ảnh và chụp lại. | Log có thiết bị/OS, kích thước ảnh, số lần chạy và cấu hình. |
| Luồng người dùng | Thử `OK` gửi trực tiếp, `注意` chỉ gửi sau xác nhận, `NG` không gửi cho đến khi chụp lại; thêm/xóa/đổi thứ tự trang không giữ nhầm trạng thái cũ. | Kết quả theo `TC-DOC-004/005/006`, bằng chứng màn hình và request. |
| Biên API | Kiểm tra trạng thái chất lượng có cần gửi và lưu theo từng trang hay chỉ dùng ở client; thử request sửa tay và ảnh thay đổi sau kiểm tra. | Quyết định nguồn tin cậy `quality_status`, validation backend và privacy. |

**Chỉ số cần báo cáo:** số mẫu theo lớp/thiết bị, false block, false pass, precision/recall của `NG` nếu đủ mẫu, độ trễ p50/p95, RAM đỉnh, crash và trường hợp không xác định được. Chưa đặt mức chấp nhận số học vì chưa có bộ ảnh, thiết bị và mức rủi ro được nhóm duyệt. Không được gọi kết quả `PASS` chỉ nhờ vài ảnh mẫu hoặc ảnh sinh tổng hợp.

## 5. Quyết định sau phép thử và thứ tự sửa

1. Nhóm xem bảng đo E1 rồi xác nhận: mục nào tự phát hiện được, thuật toán/thư viện/phiên bản, ngưỡng theo điều kiện thiết bị/ảnh, trường hợp `注意`/`NG`, và chính sách khi không xác định được. Nếu một mục không đo đáng tin cậy, sửa yêu cầu/UX theo quyết định nhóm; không âm thầm loại bỏ mục đó.
2. Cập nhật nguồn `FR-DOC-002` hoặc quyết định baseline nếu kết quả E1 làm thay đổi phạm vi kiểm tra. Sau đó đồng bộ `KRL-SF-001-screen-list-v0.2` → `KRL-SF-002` → `KRL-UL-001` → `KRL-API-001` → `KRL-DATA-001`/`KRL-TD-001` nếu contract lưu trạng thái thay đổi → `KRL-TS-001`. Chỉ sửa file thực sự bị ảnh hưởng.
3. Giữ trace `FR-DOC-002 → SCR-DOC-002 → API-DOC-001 → analysis_pages.quality_status → TC-DOC-004/005/006`; ghi rõ `D03` trỏ tới manifest ảnh có nhãn, không chỉ tên chung.
4. Regression cần kiểm: ảnh tốt không bị chặn quá mức, ảnh không đọc được không bị gửi như `OK`, `注意` cần xác nhận rõ ràng, `NG` chụp lại được, trang sửa/đổi thứ tự không dùng kết quả cũ, backend vẫn kiểm MIME/dung lượng/số trang độc lập.

**Gate hiện tại:** E1 `NOT_RUN`; F04 `NEEDS_EXPERIMENT`; chỉnh sửa 設計書 B2 `BLOCKED` bởi thiếu ảnh có nhãn và thiết bị mục tiêu. Protocol này là công việc chuẩn bị của B2, không phải kết luận kỹ thuật hoặc phê duyệt thay đổi nghiệp vụ.
