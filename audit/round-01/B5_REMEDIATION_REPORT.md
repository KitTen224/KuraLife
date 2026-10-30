# KuraLife — Báo cáo chỉnh sửa thiết kế Batch B5

- **Ngày:** 2026-10-30
- **Phạm vi:** F03, chỉ sửa 設計書 Markdown và baseline phụ thuộc trực tiếp.
- **Quyết định nhóm trong chat (D2):** FCM cho iOS/Android với `@react-native-firebase/app` + `@react-native-firebase/messaging`; bắt đầu gửi lúc 09:00 JST vào ngày trước hạn 3 và 1 ngày; quá hạn chỉ cảnh báo trong app; lỗi tạm thời thử tối đa 3 lần trong cùng ngày, token không hợp lệ thì dừng. Nhóm chốt bổ sung: hai mốc 3/1 ngày cố định trong MVP, Profile chỉ bật/tắt toàn app.
- **Trạng thái Git trước sửa:** `main...origin/main [ahead 3]`, working tree sạch.
- **Backup trước sửa:** [`_work/backups/20261030-141154-b5-notification/`](../../_work/backups/20261030-141154-b5-notification/), gồm bản gốc của 9 file đã sửa.

## 1. Kết quả Finding

| Finding | Mức độ thực tế | Trạng thái | Căn cứ | Còn lại |
|---|---|---|---|---|
| F03 | P1 cho push implementation; audit gốc ghi P0 | `FIXED` ở mức thiết kế | Baseline chốt D2; `KRL-DATA-001` định nghĩa Device/Delivery lifecycle; `KRL-TD-001` có ràng buộc per-device; `KRL-API-001` có Device API và job contract; Flow/Screen/Test truy vết được. | Native SDK, APNs credential, Firebase project, Laravel sender, migration và kiểm thử thiết bị đều `NOT RUN`. Chưa xác nhận Push thực tế đến thiết bị. |

Không xử lý F04, F07/F08/F14, NEW-04 hoặc các finding khác trong batch này. Audit đề xuất FCM, package và 09:00 JST; đây chỉ trở thành quyết định chính thức sau khi người dùng duyệt D2 trong chat, không phải do audit tự quyết.

## 2. Nguyên nhân gốc và dependency

| Root cause | Trước → sau | Nguồn và tài liệu phụ thuộc |
|---|---|---|
| Kênh và thời điểm Push chỉ là `TBD`. | FCM cho iOS/Android, React Native Firebase, APNs trên iOS; `due_at - 3/-1` lúc 09:00 JST. Không gửi Push quá hạn. | [baseline](../../2026-10-28_kuralife-design-baseline.md) → [KRL-FL-001](../../sekkeisho/KRL-FL-001-function-list.md) `FR-NOT-001`, [KRL-SF-001](../../sekkeisho/KRL-SF-001-screen-list-v0.2.md), [KRL-SF-002](../../sekkeisho/KRL-SF-002-screen-flow.md), [KRL-UL-001](../../sekkeisho/KRL-UL-001-screen-layout.md). |
| `notification_deliveries` chỉ có ToDo/Rule/Time; một User có nhiều Device nên không theo dõi được token nào đã được FCM nhận hay bị lỗi. | Delivery theo `(todo_id, rule_id, scheduled_at, device_id)`; token mã hóa, Hash so sánh bằng Keyed HMAC; API đăng ký/thu hồi Device; phân biệt `accepted` từ FCM và hiển thị trên thiết bị. | [KRL-DATA-001](../../sekkeisho/KRL-DATA-001-data-design.md) §4.1/4.4 → [KRL-TD-001](../../sekkeisho/KRL-TD-001-table-definition.md) §4.1/4.5/6 → [KRL-API-001](../../sekkeisho/KRL-API-001-api-design.md) `API-NOTIF-003/004`, `JOB-NOTIF-001/002` → [KRL-TS-001](../../sekkeisho/KRL-TS-001-test-specification.md) `TC-NOT-004～007`. |
| Chưa có vòng đời Cancel/Retry khi sửa hạn, hoàn thành, xóa, App OFF hoặc token hết hiệu lực. | Recheck ngay trước gửi, Cancel phần chưa gửi, Retry có giới hạn và `Retry-After`; Timeout/worker crash không rõ kết quả thì `unknown`, không tự gửi lại. Push đã được FCM nhận không thể thu hồi. | `KRL-DATA-001` §4.4 → `KRL-API-001` `API-TODO-004/005/006`, `JOB-NOTIF-002` → `KRL-SF-002` §10.1/11 → `KRL-TS-001` `TC-NOT-002/003/005/006`. |

Đối chiếu 企画書 `KuraLife.docx` §6.7 cho thấy ý tưởng người dùng chỉnh thời điểm nhắc (`想定`), trong khi baseline đã chốt 3 và 1 ngày. Đây là **phát hiện bổ sung trong lúc B5 review**, đã được nhóm quyết định rõ: giữ hai mốc cố định trong MVP; không thêm Toggle theo từng mốc. Các `notification_rules` có `enabled` để lưu cấu trúc hiện có, nhưng Profile MVP chỉ điều khiển `app_notification_enabled`.

## 3. Change log theo file

| File | Vị trí | Trước → sau; lý do |
|---|---|---|
| [baseline](../../2026-10-28_kuralife-design-baseline.md) | Mục B5 cuối file | Ghi D2 và quyết định giữ 3/1 ngày cố định; tách quyết định đã chốt khỏi `TBD` lịch sử. |
| [KRL-FL-001](../../sekkeisho/KRL-FL-001-function-list.md) v0.4 | FR-NOT-001, §4/5 | Requirement thêm FCM/09:00/overdue; thêm `AC-NOT-001-08～11`. Tổng 90 AC; 83 AC gốc vẫn `PROPOSED`. |
| [KRL-DATA-001](../../sekkeisho/KRL-DATA-001-data-design.md) v0.6 | §4.1/4.4/5 | Device token lifecycle, Delivery per-device, 09:00 JST, Retry/Cancel/TTL và trạng thái FCM受理. |
| [KRL-TD-001](../../sekkeisho/KRL-TD-001-table-definition.md) v0.6 | §4.1/4.5/6–10 | Thêm `push_token_hash`, Device FK, Unique/Status/attempt constraint, mặc định App ON sau đăng ký nhưng chỉ gửi khi OS cho phép. |
| [KRL-API-001](../../sekkeisho/KRL-API-001-api-design.md) v0.7 | Danh mục API, §6.1/6.2/6.4, §9–12 | `API-NOTIF-003/004`, `JOB-NOTIF-001/002`, tích hợp Cancel vào ToDo edit/complete/delete, giới hạn retry và lỗi FCM. Nội dung Push dùng `<due_date>` hiển thị từ `due_at`, khớp `KRL-FL-001`; không đổi tên field. |
| [KRL-SF-001](../../sekkeisho/KRL-SF-001-screen-list-v0.2.md) v0.5 | §4/5.7/6/Trace/TBD | Profile hiển thị OS/App/Device state và lịch cố định; quá hạn cảnh báo trên UI, không Push tiếp. |
| [KRL-SF-002](../../sekkeisho/KRL-SF-002-screen-flow.md) v0.7 | §9.1/10.1/11/TBD | Luồng Permission, OFF/ON, Push Tap, Cancel sau sửa hạn/hoàn thành/xóa; bỏ TBD cũ về Push quá hạn. |
| [KRL-UL-001](../../sekkeisho/KRL-UL-001-screen-layout.md) v0.6 | §4.9/5/7 | Profile có lịch 09:00, lý do không gửi, trạng thái đồng bộ Device; không tạo Screen mới. |
| [KRL-TS-001](../../sekkeisho/KRL-TS-001-test-specification.md) v0.7 | §2/5/10/11/Execution | Mở rộng `TC-NOT-001～003`, thêm `TC-NOT-004～007`, làm rõ `TC-SEC-002` và giữ toàn bộ execution ở `NOT RUN`. |

## 4. Kiểm chứng và regression

- Đã đối chiếu `FR-NOT-001 → SCR-PROFILE-001/SCR-HOME-001/MOD-TODO-001 → API-NOTIF-001～004/JOB-NOTIF-001/002 → user_devices/notification_rules/notification_deliveries → TC-NOT-001～007/TC-SEC-002`.
- Kiểm tra tĩnh **PASS** trên 9 file đã sửa: frontmatter khớp version bảng metadata, link Markdown tương đối tồn tại, code fence cân bằng, bảng đúng số cột. `KRL-FL-001` có **90 AC ID duy nhất** (83 gốc + 3 B4 + 4 B5).
- `git diff --check` **PASS**. Cảnh báo LF/CRLF của Git trên Windows không phải lỗi whitespace. Scope không chạm 企画書, PDF, app code, migration, AWS/Supabase, template hoặc batch khác.
- **`NOT RUN`:** FCM HTTP v1, APNs/iOS/Android native build, Token/FID API theo version SDK, Laravel queue/scheduler, DB constraint, race condition, thông báo ngoài đời và màn hình khóa. Không dùng FCM Message ID làm bằng chứng thiết bị đã hiển thị.

## 5. Nguồn kỹ thuật và rủi ro còn lại

- [React Native Firebase Messaging](https://rnfirebase.io/messaging/usage) nêu tích hợp iOS/Android và quyền thông báo; [Server Integration](https://rnfirebase.io/messaging/server-integration) nêu vòng đời token khi logout. SDK hiện có API token và hướng chuyển sang Installation ID; lựa chọn API cụ thể phải kiểm trên version và native project thực tế. Đây là **gate kỹ thuật**, không phải quyết định lại FCM đã duyệt.
- [FCM HTTP v1](https://firebase.google.com/docs/cloud-messaging/send/v1-api) dùng OAuth phía server; [FCM error codes](https://firebase.google.com/docs/cloud-messaging/error-codes) phân biệt lỗi tạm thời, token không hợp lệ và credential error; [message lifespan](https://firebase.google.com/docs/cloud-messaging/customize-messages/setting-message-lifespan) cho phép đặt hạn giữ Push. Thiết kế suy ra TTL đến cuối ngày JST để tránh nhắc cũ vào ngày sau. FCM nhận yêu cầu không đồng nghĩa thiết bị đã hiển thị.
- Chuỗi ToDo title + deadline đã được baseline xác nhận. ToDo title do User nhập có thể chứa thông tin nhạy cảm trên Lock Screen; `AC-NOT-001-07` vẫn là AC gốc `PROPOSED`. Nếu nhóm muốn thông báo Lock Screen chung chung và chỉ hiện chi tiết sau khi mở app, đó là thay đổi nội dung `CONFIRMED` và cần quyết định riêng. B5 không tự thay nội dung này.
- FCM có thể đã nhận Push trước khi ToDo được hoàn thành/xóa hoặc khi Network trả kết quả không rõ. DB Unique chống tạo trùng Delivery nhưng không bảo đảm thiết bị chỉ hiển thị đúng một lần. Vì vậy Timeout/worker crash không tự Retry, Push Tap luôn đọc lại ToDo hiện tại.
- Account logout khi Offline có thể chưa Revoke được Device phía Server; Client cần vô hiệu đăng ký SDK và đồng bộ lại sau khi có mạng. Phải kiểm chứng thực tế trước release.

## 6. Trạng thái tiếp theo

- **B2/F04:** `BLOCKED` vì E1 chưa có bộ ảnh gắn nhãn và thiết bị mục tiêu.
- **B6/F07/NEW-04:** `NOT_STARTED`. Cần chốt D5 về queue/scheduler, purge/privacy và hạ tầng; B5 chỉ định nghĩa contract notification, không sửa INF của B6.
- **B7/F08/F14:** `NOT_STARTED`, chờ các batch nguồn ổn định và D10.
- Backup, các thay đổi 設計書 và báo cáo vẫn ở working tree; không commit/push/deploy.
