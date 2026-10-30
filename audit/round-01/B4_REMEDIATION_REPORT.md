# KuraLife — Báo cáo chỉnh sửa thiết kế Batch B4

- **Ngày:** 2026-10-30
- **Phạm vi:** F11, F13; chỉ sửa 設計書 Markdown và baseline phụ thuộc trực tiếp.
- **Quyết định nhóm trong chat:** D7 — signed URL ảnh có hiệu lực 5 phút, cấp khi mở ảnh theo Image ID, kiểm owner và cấp lại khi hết hạn; D9 — giữ payment record sau khi xóa ToDo, cho sửa/xóa riêng từng record trên Dashboard.
- **Trạng thái Git trước sửa:** `main...origin/main [ahead 2]`, working tree sạch; không ghi đè thay đổi của thành viên khác.
- **Backup trước sửa:** [`_work/backups/20261030-134949-b4-design/`](../../_work/backups/20261030-134949-b4-design/), gồm bản gốc của 9 file bên dưới.

## 1. Kết quả theo finding

| Finding | Mức độ | Trạng thái thiết kế | Điều kiện đã đáp ứng | Giới hạn |
|---|---|---|---|---|
| F13 | P1 | `FIXED` ở mức thiết kế | `PaymentRecord` có vòng đời riêng; xóa mềm ToDo gỡ `todo_id` trong cùng transaction; Dashboard sửa/xóa theo `payment_record_id`, gồm record không còn ToDo; record khác, ToDo và ảnh được giữ theo quy tắc đã chốt. Có `TC-PAY-005/006`. | API, migration và test runtime chưa triển khai/chạy. |
| F11 | P2 | `FIXED` ở mức thiết kế | Private bucket; ảnh gắn đúng Record ID; URL chỉ cấp khi mở ảnh sau kiểm owner/status/ToDo, TTL 300 giây; hết hạn cấp lại theo Image ID; danh sách không chứa URL/key. Có `TC-PAY-007` và `TC-SEC-003`. | Không thể thu hồi tức thì URL đã phát hành; Cache/Preview trên thiết bị chưa kiểm chứng. |

Không xử lý finding khác trong batch này. F11/F13 từng được xác minh `PARTIALLY_VALID`: phần thiếu contract là có thật, nhưng không áp dụng kết luận của audit rằng mọi Payment record phải luôn gắn ToDo hay TTL mặc định 15 phút. Quyết định D7/D9 của nhóm là nguồn ưu tiên.

## 2. Root cause và thay đổi thực tế

| Root cause | Trước → sau | File nguồn | File phụ thuộc trực tiếp |
|---|---|---|---|
| F13: API chỉ có thao tác ToDo, trong khi model đã cho `payment_records.todo_id` mất liên kết; FK `SET NULL` không chạy khi ToDo bị soft delete. | Có ID và API sửa/xóa riêng một record; soft delete ToDo + unlink record trong cùng DB transaction; record vẫn ở lịch sử, kể cả tháng chưa rõ. Xóa record một mình chỉ gỡ liên kết Image, không xóa ToDo/Image. | [KRL-DATA-001](../../sekkeisho/KRL-DATA-001-data-design.md) §4.3, [KRL-TD-001](../../sekkeisho/KRL-TD-001-table-definition.md) §5–7 | [KRL-API-001](../../sekkeisho/KRL-API-001-api-design.md) `API-HOME-002`, `API-PAY-001/002`, `API-TODO-003/004/006`; [KRL-SF-001](../../sekkeisho/KRL-SF-001-screen-list-v0.2.md) §5.1/5.5, [KRL-SF-002](../../sekkeisho/KRL-SF-002-screen-flow.md) §9.2/11, [KRL-UL-001](../../sekkeisho/KRL-UL-001-screen-layout.md) §4.3/4.7, [KRL-FL-001](../../sekkeisho/KRL-FL-001-function-list.md) §5, [KRL-TS-001](../../sekkeisho/KRL-TS-001-test-specification.md) `TC-PAY-005/006`. |
| F11: chưa có contract truy xuất ảnh theo đúng record, kiểm owner và thời hạn URL; Image chỉ biết ToDo nên một ToDo có nhiều Record dễ hiển thị nhầm ảnh. | Thêm `invoice_images.payment_record_id` nullable; mỗi Record tối đa một ảnh saved đang hiệu lực trong MVP. `API-IMG-002` nhận Image ID, kiểm owner/ToDo/trạng thái và cấp URL 5 phút khi mở; Client không lưu URL bền vững, mở lại hoặc hết hạn thì yêu cầu mới. | `KRL-DATA-001` §4.3/6.3, `KRL-TD-001` §5–7 | `KRL-API-001` `API-IMG-001/002`, `API-HOME-001/002`; `KRL-SF-001`/`KRL-SF-002`/`KRL-UL-001` trạng thái xem ảnh; `KRL-FL-001` `AC-PAY-001-05`; `KRL-TS-001` `TC-PAY-007`/`TC-SEC-003`. |

Ảnh vẫn thuộc ToDo theo chính sách trước B4. Nếu chỉ xóa Payment record, Image còn được mở từ ToDo Detail khi ToDo vẫn hiệu lực. Nếu xóa ToDo, Image theo chính sách xóa hiện có; record vẫn ở Dashboard nhưng không hiển thị nút ảnh. `billing_month = NULL` được giữ là “対象月未確認”, không suy đoán tháng. `payment_state` và `paid_at` phải nhất quán; sửa Payment không tự sửa hạn ToDo hoặc lịch thông báo. Không tạo Payment Screen mới.

## 3. Change log theo file

| File | Vị trí | Trước → sau và lý do |
|---|---|---|
| [baseline](../../2026-10-28_kuralife-design-baseline.md) | Cuối file, B4 | Ghi rõ D7/D9 do người dùng duyệt và ranh giới thiết kế ảnh/Record để các batch sau không chọn lại TTL hoặc lifecycle. |
| [KRL-FL-001](../../sekkeisho/KRL-FL-001-function-list.md) v0.3 | §5 | 83 AC từ draft vẫn `PROPOSED`; thêm 3 AC B4 thành 86 ID: `AC-PAY-001-05`, `AC-PAY-002-08/09`. Thay câu “B4 sẽ quyết định” bằng nguồn API/Data/Test hiện hành. |
| [KRL-DATA-001](../../sekkeisho/KRL-DATA-001-data-design.md) v0.5 | §4.3, §6.3 | Định nghĩa Record độc lập, tháng nullable, quan hệ ảnh theo Record nullable, unlink khi soft delete và TTL/owner. |
| [KRL-TD-001](../../sekkeisho/KRL-TD-001-table-definition.md) v0.5 | §5–7 | Nêu nullable/FK/constraint/index, partial unique cho ảnh saved, cùng transaction khi xóa ToDo; record xóa riêng không kéo ToDo/Image. |
| [KRL-API-001](../../sekkeisho/KRL-API-001-api-design.md) v0.6 | Danh mục API, §6.2/6.4, §7/9 | Thêm `API-PAY-001/002`, `API-IMG-002`; trả ID ảnh theo dòng, không trả URL trong list; validate edit, owner, state, null, 5 phút và lỗi URL. `API-TODO-003/004/006` đồng bộ link và lifecycle. |
| [KRL-SF-001](../../sekkeisho/KRL-SF-001-screen-list-v0.2.md) v0.4 | §4/5.1/5.5/6/10.2 | Dashboard thao tác từng Record, tháng chưa rõ, ảnh inline theo ID, trạng thái expired/error; ToDo Detail xem ảnh còn thuộc ToDo. Tên file lịch sử `v0.2` được giữ để không làm đứt link. |
| [KRL-SF-002](../../sekkeisho/KRL-SF-002-screen-flow.md) v0.6 | §9.2/11 | Bổ sung nhánh edit/delete/confirm, unlink sau ToDo delete, ảnh mở theo yêu cầu và cấp lại URL. |
| [KRL-UL-001](../../sekkeisho/KRL-UL-001-screen-layout.md) v0.5 | §4.3/4.7/5/7 | Thêm phần tử và state trong Dashboard, thao tác ảnh trong ToDo Detail; bỏ TBD cũ về storage/TTL đã được chốt. |
| [KRL-TS-001](../../sekkeisho/KRL-TS-001-test-specification.md) v0.6 | §2/5/9/11/Execution | Thêm `TC-PAY-005/006/007`, mở rộng `TC-SEC-003`, làm rõ ngoại lệ signed URL trong `TC-SEC-002`, cập nhật trace và execution range; chưa ghi `PASS` cho runtime. |

## 4. Kiểm chứng và regression

- Đã rà `git diff` để giới hạn thay đổi trong F11/F13 và tài liệu phụ thuộc; không sửa 企画書, PDF, template, app code, migration hoặc hạ tầng.
- Kiểm tra tĩnh **PASS** trên 9 file: version frontmatter khớp bảng metadata, Markdown link tương đối tồn tại (gồm link đã percent encode), code fence cân bằng, bảng có số cột nhất quán. `KRL-FL-001` có **86 AC ID duy nhất**, gồm 83 ID cũ và 3 ID B4.
- `FR-PAY-001/002 → SCR-HOME-001/MOD-TODO-001 → API-HOME/PAY/IMG/TODO → payment_records/invoice_images → TC-PAY-001–007/TC-SEC-003` được đối chiếu. Không đổi taxonomy 7 code, quy tắc Review, notification 3/1 ngày hay chính sách account deletion.
- `git diff --check` **PASS**; Git chỉ cảnh báo môi trường Windows sẽ chuẩn hóa LF/CRLF khi Git chạm file, không có lỗi whitespace.
- **`NOT RUN`:** test API/app/DB/migration, kiểm tra signed URL thực tế, phản ứng Cache iOS/Android, Supabase Storage, tải PDF và QA hình ảnh. Không có ứng dụng hoặc migration nào được chạy ở batch này.

## 5. Quyết định, rủi ro còn lại và batch kế tiếp

1. D7 và D9 đã được nhóm quyết định; B4 không còn quyết định nghiệp vụ chặn chỉnh sửa thiết kế. 83 AC gốc trong `KRL-FL-001` vẫn `PROPOSED`; nhóm chưa duyệt nội dung từng AC.
2. URL đã cấp có thể dùng đến lúc hết hạn, kể cả sau logout hoặc xóa Record; 5 phút là giới hạn đã chọn, không phải thu hồi tức thì. [Tài liệu Supabase về private download/signed URL](https://supabase.com/docs/guides/storage/serving/downloads) là căn cứ kỹ thuật; hành vi Cache/Preview vẫn cần thiết bị thật.
3. B2/F04 còn chờ E1 với ảnh có nhãn và thiết bị mục tiêu. B5/F03 là batch kế tiếp theo backlog, nhưng D2 (push provider/SDK, giờ gửi, retry, overdue) chưa được nhóm chốt; chỉ nên chuẩn bị phân tích contract khi chưa có quyết định. B6/F07/NEW-04 và B7/F08/F14 chờ các dependency theo [batch plan](REMEDIATION_BATCH_PLAN.md).
4. Backup và diff chưa được commit/push. PDF xuất bản từ 設計書 chưa được tái tạo; cần làm sau khi nguồn Markdown được nhóm review.
