---
document_id: KRL-DATA-001
document_name: データ設計書（Logical Data Design）
project_name: KuraLife
version: 0.2
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - review required
---

# データ設計書（Logical Data Design）

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | データ設計書（Logical Data Design） |
| 文書コード | KRL-DATA-001 |
| バージョン | 0.2 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - review required |

## 1. Mục đích và phạm vi

Tài liệu này định nghĩa logical data model và vòng đời dữ liệu của KuraLife. Mục tiêu là để nhóm biết dữ liệu nào được lưu lâu dài, dữ liệu nào chỉ tồn tại tạm trong flow AI, các bảng liên hệ với nhau như thế nào và cách mở rộng sau MVP.

Đây là logical design. Kiểu cột, tên index, migration và chi tiết physical table sẽ được chuyển thành `KRL-TD-001` sau khi logical model được duyệt.

## 2. Nguyên tắc thiết kế đã chốt

### 2.1 Data boundary

| Nhóm | Quy tắc |
|---|---|
| Durable data | Chỉ lưu Account, ToDo đã xác nhận, Payment record, Invoice image do User chọn lưu, Notification setting và history cần cho chức năng. |
| Transient data | Analysis session, page tạm, AI result và Candidate chưa lưu chỉ tồn tại trong thời gian xử lý. |
| AI result | Xem AI result không đồng nghĩa với lưu lâu dài. Chỉ Candidate được User chọn và Save mới tạo ToDo. |
| Raw document | Không tạo kho lưu toàn bộ giấy tờ gốc lâu dài trong MVP. Ảnh AI dùng storage tạm có TTL. |
| User ownership | Mọi dữ liệu nghiệp vụ phải gắn với `user_id`; Mobile không truy cập Database trực tiếp. |

### 2.2 Quy tắc để dễ mở rộng

- Dùng UUID cho ID nghiệp vụ; không dùng ID có ý nghĩa như mã tháng hoặc số thứ tự User.
- Không dùng PostgreSQL enum cho category, importance hoặc payment state; dùng code ổn định và master/lookup table để thêm giá trị không phải đổi schema.
- Không tạo cột lặp như `payment_1`, `payment_2`, `image_url_1`. Dữ liệu lặp phải là child table.
- Một ToDo có thể có nhiều Payment record và nhiều Invoice image để không khóa MVP vào một record duy nhất.
- Tiền dùng `amount_minor` + `currency_code`; không lưu số tiền bằng text hoặc float.
- `billing_month` là tháng nghiệp vụ dạng Date; `issued_at`, `due_at`, `paid_at` là thời điểm riêng và không được trộn ý nghĩa.
- JSONB chỉ dùng cho metadata mở rộng hoặc provider metadata; các field cần filter/sort phải là column rõ ràng.
- Mọi bảng chính có `created_at`, `updated_at`; dữ liệu cần xóa riêng có `deleted_at` hoặc trạng thái lifecycle rõ ràng.

## 3. Nhóm dữ liệu và entity

```text
User
 ├─ UserProfile
 ├─ UserDevice ─ NotificationSetting ─ NotificationRule
 ├─ ToDo ──< PaymentRecord
 │       ├─< InvoiceImage
 │       ├─< ToDoEvent
 │       └─< NotificationDelivery
 ├─ AIUsageDaily ─< AIUsageEvent
 └─ AnalysisSession [Transient]
       ├─< AnalysisPage [Transient]
       └─< AnalysisCandidate [Transient] ── 0..1 ToDo
```

`AnalysisSession` là technical transient entity có TTL, không phải kho Document lâu dài. `AnalysisCandidate` chỉ giữ link đến ToDo sau khi User đã Save.

## 4. Table / Entity一覧

| ID | Logical entity | Loại | Lifetime | Mục đích |
|---|---|---|---|---|
| `TBL-USER-001` | User | Master | Durable | Account và ownership root. |
| `TBL-USER-002` | UserProfile | Master | Durable | Thông tin Profile, UI language và timezone. |
| `TBL-USER-003` | UserDevice | Master | Durable | Device/push token và OS permission state. |
| `TBL-NOTIF-001` | NotificationSetting | Master | Durable | App notification bật/tắt. |
| `TBL-NOTIF-002` | NotificationRule | Master | Durable | Quy tắc nhắc hạn, ban đầu 3 ngày và 1 ngày. |
| `TBL-CAT-001` | Category | Master | Durable | `行政`, `保険`, `税金`, `unknown` và giá trị mở rộng. |
| `TBL-IMP-001` | ImportanceLevel | Master | Durable | `low`, `medium`, `high`, `unknown`. |
| `TBL-ANL-001` | AnalysisSession | Transient | TTL tối đa 5 phút sau background/expiry | Trạng thái một lần AI analysis. |
| `TBL-ANL-002` | AnalysisPage | Transient | Theo AnalysisSession | Thứ tự page và temporary object reference. |
| `TBL-ANL-003` | AnalysisCandidate | Transient | Đến khi Save/discard/expiry | Candidate do AI tạo để User chọn. |
| `TBL-TODO-001` | ToDo | Transaction | Durable | Công việc đã được User xác nhận. |
| `TBL-PAY-001` | PaymentRecord | Transaction | Durable | Lịch sử khoản phí theo từng record. |
| `TBL-IMG-001` | InvoiceImage | Transaction | Durable khi User chọn lưu | Metadata của ảnh trong private storage. |
| `TBL-TODO-002` | ToDoEvent | Transaction | Durable theo policy | History tạo/sửa/hoàn thành/xóa. |
| `TBL-NOTIF-003` | NotificationDelivery | Transaction | Durable ngắn hạn | Lịch gửi, kết quả gửi và chống gửi trùng. |
| `TBL-AI-001` | AIUsageDaily | Operation | 30 ngày hoặc aggregate | Counter 5 request/User/day và cost control. |
| `TBL-AI-002` | AIUsageEvent | Operation | 30 ngày | Usage/error/latency không chứa raw PII. |

## 5. Logical entity detail

### 5.1 User và Profile

#### `TBL-USER-001 User`

| Field logical | Bắt buộc | Ý nghĩa |
|---|---:|---|
| `user_id` | Yes | UUID, khóa ownership. |
| `email_normalized` | Yes | Email lowercase, unique. |
| `account_status` | Yes | `active`, `deletion_requested`, `deleting`, `deleted`. |
| `last_login_at` | No | Phục vụ security/monitoring. |
| `created_at`, `updated_at` | Yes | Lifecycle timestamp. |

Password hash, token và auth credential do Laravel/Sanctum quản lý; không lưu raw password.

#### `TBL-USER-002 UserProfile`

| Field logical | Ý nghĩa |
|---|---|
| `user_id` | PK và FK đến User. |
| `display_name` | Nullable, không bắt buộc cho MVP. |
| `ui_language` | Ngôn ngữ UI; tách biệt với AI explanation language. |
| `timezone` | Default `Asia/Tokyo`; dùng cho hiển thị nếu User thay đổi sau này. |
| `created_at`, `updated_at` | Lifecycle timestamp. |

#### `TBL-USER-003 UserDevice`

Một User có thể có nhiều Device.

| Field logical | Ý nghĩa |
|---|---|
| `device_id` | UUID. |
| `user_id` | Owner. |
| `platform` | `ios`, `android`. |
| `push_token_encrypted` | Token đã mã hóa; nullable khi chỉ test local. |
| `os_permission_status` | `unknown`, `granted`, `denied`. Đây là trạng thái device, không phải quyền backend. |
| `last_seen_at` | Lần cuối Device gọi API. |
| `revoked_at` | Khi logout device hoặc token không còn dùng. |

### 5.2 Notification

#### `TBL-NOTIF-001 NotificationSetting`

Một User có một setting record.

| Field logical | Ý nghĩa |
|---|---|
| `user_id` | PK/FK đến User. |
| `app_notification_enabled` | User có bật App setting hay không. |
| `created_at`, `updated_at` | Lifecycle timestamp. |

OS Permission không ghi đè `app_notification_enabled`; hai trạng thái được hiển thị riêng trong Profile.

#### `TBL-NOTIF-002 NotificationRule`

Dùng child table để sau này thêm nhắc 7 ngày hoặc rule khác mà không thêm cột mới.

| Field logical | Ý nghĩa |
|---|---|
| `rule_id` | UUID. |
| `user_id` | Owner. |
| `rule_code` | Ví dụ `deadline_reminder`. |
| `lead_days` | MVP có `3` và `1`. |
| `enabled` | Bật/tắt rule. |

Unique logic: cùng User không tạo trùng `rule_code + lead_days`.

### 5.3 Analysis transient data

#### `TBL-ANL-001 AnalysisSession`

| Field logical | Ý nghĩa |
|---|---|
| `analysis_session_id` | UUID. |
| `user_id` | Owner. |
| `status` | `analyzing`, `result`, `error`, `cancelled`, `expired`. |
| `explanation_language` | `ja_simple`, `vi`, `my`, `ne`, `id`, `km`. |
| `retry_count` | Initial `0`, tối đa một Retry trong cùng Batch. |
| `page_count` | 1-10. |
| `error_code` | Nullable, không lưu raw provider response. |
| `expires_at` | Thời điểm purge bắt buộc. |
| `created_at`, `updated_at` | Lifecycle timestamp. |

Không lưu raw image hoặc raw AI prompt ở bảng durable. Temporary object reference phải có TTL và private access.

#### `TBL-ANL-002 AnalysisPage`

| Field logical | Ý nghĩa |
|---|---|
| `analysis_page_id` | UUID. |
| `analysis_session_id` | Owner session. |
| `page_no` | 1-10, unique trong session. |
| `temporary_object_ref` | Đường dẫn object tạm, không phải public URL. |
| `quality_status` | `ok`, `warning`, `ng`. |
| `expires_at` | Không vượt quá session expiry. |

#### `TBL-ANL-003 AnalysisCandidate`

| Field logical | Ý nghĩa |
|---|---|
| `candidate_id` | UUID hoặc key ổn định trong session. |
| `analysis_session_id` | Session chứa Candidate. |
| `title`, `action` | Nội dung AI đề xuất, User có thể sửa. |
| `category_code` | FK logic đến Category. |
| `importance_code` | FK logic đến ImportanceLevel. |
| `due_at` | Nullable khi chưa xác định. |
| `amount_minor`, `currency_code` | Nullable khi chưa xác định. |
| `source_page_no` | Trang nguồn để traceability. |
| `save_status` | `unselected`, `saved`, `discarded`. |
| `saved_todo_id` | Nullable; link sau khi Save. |

Candidate chưa Save không được Dashboard, ToDo list hoặc Notification trả về.

### 5.4 Durable ToDo và Payment

#### `TBL-TODO-001 ToDo`

| Field logical | Bắt buộc | Ý nghĩa |
|---|---:|---|
| `todo_id` | Yes | UUID. |
| `user_id` | Yes | Owner. |
| `title` | Yes | Tên ToDo đã User xác nhận. |
| `action` | No | Nội dung cần thực hiện. |
| `category_code` | Yes | `行政`, `保険`, `税金` hoặc `unknown`. |
| `importance_code` | Yes | Master code; default `unknown` nếu AI chưa xác định. |
| `due_at` | No | Nullable; không suy luận ngày. |
| `amount_minor` | No | Nullable; số tiền nhỏ nhất của currency. |
| `currency_code` | No | Default `JPY`. |
| `status_code` | Yes | `open`, `completed`, `deleted`. |
| `completed_at` | No | User ghi nhận hoàn thành. |
| `created_from` | Yes | `ai_candidate` hoặc `manual`. |
| `created_at`, `updated_at` | Yes | Lifecycle timestamp. |

`completed` chỉ là User đã ghi nhận. Không dùng field này để nói ngân hàng đã xác nhận thanh toán.

#### `TBL-PAY-001 PaymentRecord`

Một User có nhiều record; một ToDo có thể liên hệ với nhiều Payment record.

| Field logical | Ý nghĩa |
|---|---|
| `payment_record_id` | UUID. |
| `user_id` | Owner. |
| `todo_id` | Nullable FK logic đến ToDo. |
| `record_title` | Tên record hiển thị. |
| `category_code` | Category của khoản phí. |
| `billing_month` | Tháng phát sinh, không chứa ngày giờ. |
| `issued_at` | Ngày phát hành. |
| `due_at` | Hạn thanh toán. |
| `paid_at` | Ngày User đánh dấu đã thanh toán. |
| `payment_state` | `unpaid`, `paid_by_user`, `unconfirmed`. |
| `amount_minor`, `currency_code` | Số tiền và currency. |
| `created_at`, `updated_at` | Lifecycle timestamp. |

Không tạo unique constraint theo `user_id + billing_month + category_code`; cùng tháng/cùng loại vẫn có thể có nhiều record.

#### `TBL-IMG-001 InvoiceImage`

| Field logical | Ý nghĩa |
|---|---|
| `invoice_image_id` | UUID. |
| `user_id`, `todo_id` | Ownership và liên hệ ToDo. |
| `storage_key` | Private object key; không lưu public URL. |
| `status` | `pending`, `saved`, `failed`, `deleted`. |
| `content_type`, `byte_size`, `checksum` | Validation và chống upload trùng. |
| `uploaded_at`, `deleted_at` | Lifecycle timestamp. |

ToDo save và InvoiceImage save là hai lifecycle khác nhau. Image Error không rollback ToDo; Retry chỉ từ ToDo detail.

#### `TBL-TODO-002 ToDoEvent`

Dùng event table thay vì thêm nhiều cột history vào ToDo.

| Field logical | Ý nghĩa |
|---|---|
| `todo_event_id` | UUID. |
| `todo_id`, `user_id` | Ownership. |
| `event_type` | `created`, `updated`, `completed`, `deleted`, `image_saved`, `image_failed`. |
| `event_at` | Thời điểm xảy ra. |
| `metadata` | JSONB nhỏ cho field thay đổi, không chứa raw image/secret. |

### 5.5 Notification delivery và AI usage

#### `TBL-NOTIF-003 NotificationDelivery`

| Field logical | Ý nghĩa |
|---|---|
| `notification_delivery_id` | UUID. |
| `user_id`, `todo_id`, `rule_id` | Ownership và lý do gửi. |
| `scheduled_at` | Thời điểm dự kiến gửi theo Japan time. |
| `sent_at` | Thời điểm gửi thành công. |
| `status` | `scheduled`, `sent`, `failed`, `cancelled`. |
| `provider_message_id`, `error_code` | Traceability khi gửi push. |

Unique logic: cùng ToDo và cùng Rule không tạo một notification delivery đang active lần thứ hai.

#### `TBL-AI-001 AIUsageDaily`

Dùng để enforce 5 provider requests/User/day.

| Field logical | Ý nghĩa |
|---|---|
| `user_id` | Owner. |
| `jst_date` | Ngày theo `Asia/Tokyo`. |
| `request_count` | Tất cả provider request đã gửi. |
| `success_count`, `error_count` | Phân tích usage. |
| `last_request_at` | Lần gọi gần nhất. |
| `model_id` | Model đã dùng. |

Unique key: `user_id + jst_date`. Quality `NG` hoặc request bị block trước Provider không tăng counter; Retry có tăng counter.

#### `TBL-AI-002 AIUsageEvent`

Giữ tối đa 30 ngày để review cost/latency. Chỉ lưu status, page count, duration, model/provider và error code; không lưu ảnh, raw prompt hoặc nội dung PII.

## 6. Relationship và constraint chính

| Relationship | Cardinality | Constraint |
|---|---:|---|
| User - ToDo | 1:N | ToDo luôn có owner. |
| User - PaymentRecord | 1:N | Không gộp record cùng tháng/cùng loại. |
| ToDo - PaymentRecord | 1:N hoặc 0:N | Cho phép record chưa liên kết ToDo. |
| ToDo - InvoiceImage | 1:N | MVP UI có thể hiển thị một ảnh, model không khóa số lượng. |
| ToDo - ToDoEvent | 1:N | History không overwrite bằng cột cố định. |
| AnalysisSession - AnalysisPage | 1:N | `page_no` unique trong session, tối đa 10. |
| AnalysisSession - AnalysisCandidate | 1:N | Candidate giữ đến khi Save/discard/expiry. |
| AnalysisCandidate - ToDo | 0..1:1 | Chỉ Candidate đã Save mới có link ToDo. |
| User - AIUsageDaily | 1:N | Unique theo User và JST date. |
| User - NotificationRule | 1:N | Cho phép thêm rule sau MVP. |

## 7. Data lifecycle

### 7.1 Analysis transient

```text
Created -> Analyzing -> Result -> Candidate selected -> ToDo saved
                    \-> Error -> Retry once -> Result / Review required
Cancel / Logout / Session expired / Background > 5 min -> Purge
```

- `AnalysisSession`, `AnalysisPage`, `AnalysisCandidate` không phải dữ liệu lâu dài.
- `AnalysisSession` có metadata transient `privacy_review_status` (`required/confirmed/blocked`) và `redaction_applied`; phải purge cùng Session. Không lưu raw PII, raw label hoặc detection coordinates lâu dài.
- Khi User Save một Candidate, chỉ ToDo và Payment record cần thiết được tạo durable.
- Khi AI Error lần hai, giữ ảnh tạm để Review; không Retry lần ba.
- Purge job phải xóa metadata, temporary object và queue payload liên quan.

### 7.2 ToDo, Payment và Image

- ToDo: `open` → `completed` hoặc `deleted`.
- `due_at = null` không tạo Notification.
- Payment record giữ riêng `billing_month`, `issued_at`, `due_at`, `paid_at`, `payment_state`.
- Invoice image: `pending` → `saved` hoặc `failed`; User có thể Retry từ detail.
- Xóa ToDo thì xóa Invoice image liên quan; không giữ public copy.

### 7.3 Account deletion

1. User Confirm ở `MOD-AUTH-001`.
2. Đổi Account thành `deletion_requested`/`deleting` và revoke Session.
3. Xóa UserProfile, Device, Notification, ToDo, PaymentRecord, InvoiceImage và transient data.
4. Usage event gắn User bị xóa; chỉ giữ aggregate không thể nhận diện nếu cần thống kê.
5. Backup được mã hóa; bản sao cũ hết hạn tối đa sau 7 ngày và không dùng để trả dữ liệu cho App.

## 8. Privacy・Access control

- Mobile chỉ gọi Laravel API; không có Supabase service key hoặc Database credential.
- Laravel kiểm tra `user_id` ownership ở mọi query ToDo, Payment, Image, Device và Analysis session.
- Supabase Storage dùng private bucket; signed URL có thời gian sống ngắn.
- PII, raw image, raw prompt và Provider response không ghi vào application log.
- Development dùng Mock/anonymized document; không dùng dữ liệu cá nhân thật với Gemini Free Tier.
- RLS hoặc DB policy được dùng như defense-in-depth nếu không xung đột với Laravel service role; API vẫn là security boundary chính.
- Privacy Review chỉ là UX/contract gate; owner check, private storage và purge vẫn bắt buộc. Detector, masking, block/warning và audit retention là `PROPOSED/TBD` trong `KRL-SEC-001`.

## 9. Index và khả năng mở rộng

Physical index sẽ được chốt ở `KRL-TD-001`, nhưng logical design phải chuẩn bị các access pattern sau:

| Query | Index candidate |
|---|---|
| ToDo list theo User và status/due | `(user_id, status_code, due_at)` |
| Dashboard Payment theo tháng | `(user_id, billing_month, due_at)` |
| Analysis polling | `(user_id, status, expires_at)` |
| Purge transient | `(expires_at)` |
| Notification chống trùng | `(todo_id, rule_id, status)` |
| Quota | unique `(user_id, jst_date)` |

Không index mọi JSONB field. Field cần filter/sort phải được chuẩn hóa thành column hoặc master code.

## 10. Traceability

| Requirement / Flow | Data chính |
|---|---|
| Register / Login / Delete | User, UserProfile, UserDevice |
| Capture / Review / AI | AnalysisSession, AnalysisPage, AnalysisCandidate, AIUsageDaily |
| Candidate save | AnalysisCandidate → ToDo |
| Dashboard / Payment | ToDo, PaymentRecord, InvoiceImage |
| ToDo complete / history | ToDo, ToDoEvent |
| Notification | NotificationSetting, NotificationRule, NotificationDelivery |
| Cost / quota | AIUsageDaily, AIUsageEvent |

## 11. Phần cần chuyển sang physical design

| No. | Nội dung | Tài liệu tiếp theo |
|---:|---|---|
| 1 | PostgreSQL type, PK/FK, NOT NULL, CHECK và unique constraint | `KRL-TD-001` |
| 2 | Migration order và seed cho Category/Importance/NotificationRule | `KRL-TD-001` |
| 3 | Queue driver, cache, purge scheduler và backup job | `KRL-ADR-001` |
| 4 | RLS policy, Supabase role và Laravel service credential | Security/Architecture |
| 5 | Test dữ liệu, cascade deletion và restore | `KRL-TS-001` |

## 12. Checklist review

- [ ] Durable và Transient data đã được phân biệt.
- [ ] Candidate chưa Save không xuất hiện trong ToDo/Notification.
- [ ] Payment record cùng tháng/cùng loại không bị unique nhầm.
- [ ] `billing_month`, `issued_at`, `due_at`, `paid_at` và `payment_state` tách riêng.
- [ ] Invoice image không dùng public URL và Retry từ Dashboard không tồn tại.
- [ ] Quota theo User/JST date và Retry được ghi nhận.
- [ ] Xóa Account có cascade rõ ràng và có thời gian hết hạn backup.
- [ ] Category, Importance, Notification rule có thể mở rộng không cần thêm cột lặp.
- [ ] Không lưu raw image, raw prompt hoặc secret trong log lâu dài.
- [ ] Có thể chuyển logical model thành physical table definition.

## 13. 改訂履歴

| Version | Date | Nội dung |
|---|---|---|
| 0.1 | 2026/10/30 | Bản thảo logical data model, lifecycle, privacy và khả năng mở rộng. |
