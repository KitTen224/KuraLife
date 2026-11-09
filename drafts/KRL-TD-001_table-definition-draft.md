---
document_id: KRL-TD-001
document_name: テーブル定義書（PostgreSQL）
project_name: KuraLife
version: 0.2
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - review required
---

# テーブル定義書（PostgreSQL）

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | テーブル定義書（PostgreSQL） |
| 文書コード | KRL-TD-001 |
| バージョン | 0.2 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - review required |

## 1. Mục đích

Tài liệu này chuyển `KRL-DATA-001` từ logical model thành physical table definition cho PostgreSQL/Supabase. Nội dung gồm tên bảng, cột, type, PK/FK, constraint, index, seed data và thứ tự migration.

Đây là thiết kế cho nhóm triển khai Laravel. Mobile không được kết nối trực tiếp PostgreSQL hoặc Supabase service role.

## 2. Quy ước physical database

| Mục | Quy ước |
|---|---|
| Database | PostgreSQL do Supabase cung cấp. |
| Table/column | lowercase `snake_case`, table dùng số nhiều. |
| ID | `uuid` + `gen_random_uuid()` cho entity nghiệp vụ. |
| Time | `timestamptz` lưu UTC; application chuyển sang `Asia/Tokyo` khi hiển thị. |
| Month | `date` và luôn dùng ngày đầu tháng cho `billing_month`. |
| Money | `bigint` cho `amount_minor`, thêm `char(3) currency_code`, default `JPY`. |
| Code | `varchar` + Master table hoặc CHECK; không dùng PostgreSQL enum cho business code. |
| Flexible data | `jsonb` chỉ cho metadata nhỏ, không giấu field cần query/sort. |
| Audit | Table chính có `created_at`, `updated_at`; event table là append-only. |
| Delete | User delete dùng deletion job; dữ liệu transient purge hard delete. ToDo thường dùng `deleted_at`. |

## 3. Table inventory

| No. | Physical table | Type | Logical ID | Mục đích |
|---:|---|---|---|---|
| 1 | `users` | Master | `TBL-USER-001` | Account/owner. |
| 2 | `user_profiles` | Master | `TBL-USER-002` | Profile và localization. |
| 3 | `user_devices` | Master | `TBL-USER-003` | Device và push permission. |
| 4 | `notification_settings` | Master | `TBL-NOTIF-001` | App notification ON/OFF. |
| 5 | `notification_rules` | Master | `TBL-NOTIF-002` | Rule nhắc hạn. |
| 6 | `categories` | Master | `TBL-CAT-001` | `行政`/`保険`/`税金`. |
| 7 | `importance_levels` | Master | `TBL-IMP-001` | Mức độ quan trọng. |
| 8 | `analysis_sessions` | Transient | `TBL-ANL-001` | AI processing status. |
| 9 | `analysis_pages` | Transient | `TBL-ANL-002` | Thứ tự page và temp object. |
| 10 | `analysis_candidates` | Transient | `TBL-ANL-003` | Candidate chưa/đã chọn. |
| 11 | `todos` | Transaction | `TBL-TODO-001` | ToDo User đã xác nhận. |
| 12 | `payment_records` | Transaction | `TBL-PAY-001` | Payment history riêng từng record. |
| 13 | `invoice_images` | Transaction | `TBL-IMG-001` | Image metadata và storage key. |
| 14 | `todo_events` | Transaction | `TBL-TODO-002` | Lịch sử ToDo. |
| 15 | `notification_deliveries` | Transaction | `TBL-NOTIF-003` | Lịch và kết quả gửi notification. |
| 16 | `ai_usage_daily` | Operation | `TBL-AI-001` | Quota 5 request/User/day. |
| 17 | `ai_usage_events` | Operation | `TBL-AI-002` | Cost/latency/error review. |
| 18 | `account_deletion_jobs` | Operation | `TBL-SEC-001` | Theo dõi deletion job và retry. |

Framework-managed: `personal_access_tokens` của Laravel Sanctum, `jobs`, `failed_jobs` và cache table không được coi là business table; migration framework quản lý riêng.

## 4. Table definitions

### 4.1 `users`

| No. | Column | PostgreSQL type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `id` | uuid | No | `gen_random_uuid()` | PK |
| 2 | `email_normalized` | varchar(254) | No | — | UNIQUE |
| 3 | `password` | varchar(255) | No | — | Laravel hash only |
| 4 | `account_status` | varchar(32) | No | `active` | `active/deletion_requested/deleting/deleted` |
| 5 | `last_login_at` | timestamptz | Yes | NULL | — |
| 6 | `deleted_at` | timestamptz | Yes | NULL | Anonymize/hard delete policy |
| 7 | `created_at` | timestamptz | No | `now()` | — |
| 8 | `updated_at` | timestamptz | No | `now()` | — |

Email được normalize lowercase trước khi lưu. Không lưu raw password, API key hoặc access token trong bảng này.

### 4.2 `user_profiles`

| No. | Column | Type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `user_id` | uuid | No | — | PK, FK `users.id` ON DELETE CASCADE |
| 2 | `display_name` | varchar(80) | Yes | NULL | — |
| 3 | `ui_language` | varchar(10) | No | `ja` | Tách khỏi AI language |
| 4 | `timezone` | varchar(64) | No | `Asia/Tokyo` | IANA timezone |
| 5 | `created_at`, `updated_at` | timestamptz | No | `now()` | — |

### 4.3 `user_devices`

| No. | Column | Type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `id` | uuid | No | `gen_random_uuid()` | PK |
| 2 | `user_id` | uuid | No | — | FK `users.id` CASCADE |
| 3 | `device_key_hash` | varchar(128) | No | — | UNIQUE per User |
| 4 | `platform` | varchar(16) | No | — | `ios/android` |
| 5 | `push_token_encrypted` | text | Yes | NULL | Encrypt before save |
| 6 | `os_permission_status` | varchar(16) | No | `unknown` | `unknown/granted/denied` |
| 7 | `last_seen_at`, `revoked_at` | timestamptz | Yes | NULL | — |
| 8 | `created_at`, `updated_at` | timestamptz | No | `now()` | — |

Unique: `user_id + device_key_hash`. Không lưu raw device secret nếu không cần.

### 4.4 `notification_settings`

| No. | Column | Type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `user_id` | uuid | No | — | PK, FK `users.id` CASCADE |
| 2 | `app_notification_enabled` | boolean | No | `true` | Tách với OS permission |
| 3 | `created_at` | timestamptz | No | `now()` | — |
| 4 | `updated_at` | timestamptz | No | `now()` | — |

### 4.5 `notification_rules`

| No. | Column | Type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `id` | uuid | No | `gen_random_uuid()` | PK |
| 2 | `user_id` | uuid | No | — | FK `users.id` CASCADE |
| 3 | `rule_code` | varchar(32) | No | — | `deadline_reminder` |
| 4 | `lead_days` | smallint | No | — | `> 0` |
| 5 | `enabled` | boolean | No | `true` | — |
| 6 | `created_at`, `updated_at` | timestamptz | No | `now()` | — |

Unique: `user_id + rule_code + lead_days`. Seed `deadline_reminder/3` and `deadline_reminder/1`.

### 4.6 `categories` and `importance_levels`

`categories`

| Column | Type | Rule |
|---|---|---|
| `code` | varchar(32) | PK: `administrative`, `insurance`, `tax`, `unknown` |
| `label_ja` | varchar(80) | Display label: `行政`, `保険`, `税金`, `分類不明` |
| `active` | boolean | Default `true` |
| `sort_order` | smallint | Display order |
| `created_at`, `updated_at` | timestamptz | Required |

`importance_levels` có cùng structure: PK `code`, `label_ja`, `active`, `sort_order`, timestamps. Seed `low`, `medium`, `high`, `unknown`. Dùng Master table để thêm code mới mà không đổi cột ToDo.

### 4.7 `analysis_sessions`

| No. | Column | Type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `id` | uuid | No | `gen_random_uuid()` | PK |
| 2 | `user_id` | uuid | No | — | FK `users.id` CASCADE |
| 3 | `status` | varchar(32) | No | `analyzing` | `analyzing/result/error/cancelled/expired` |
| 4 | `explanation_language` | varchar(16) | No | — | `ja_simple/vi/my/ne/id/km` |
| 5 | `retry_count` | smallint | No | `0` | `0..1` |
| 6 | `page_count` | smallint | No | `0` | `1..10` after upload |
| 7 | `last_error_code` | varchar(64) | Yes | NULL | No raw provider response |
| 8 | `expires_at` | timestamptz | No | — | Purge target |
| 9 | `privacy_review_status` | varchar(16) | No | `required` | CHECK `required/confirmed/blocked`; chỉ `confirmed` mới được Provider request |
| 10 | `redaction_applied` | boolean | No | `false` | Chỉ đánh dấu nếu masking thực sự được áp dụng; purge cùng session |
| 11 | `created_at`, `updated_at` | timestamptz | No | `now()` | — |

Partial unique index: one `status='analyzing'` session per User. Purge hard delete after expiry.

### 4.8 `analysis_pages`

| No. | Column | Type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `id` | uuid | No | `gen_random_uuid()` | PK |
| 2 | `analysis_session_id` | uuid | No | — | FK `analysis_sessions.id` CASCADE |
| 3 | `page_no` | smallint | No | — | `1..10`, UNIQUE per session |
| 4 | `temporary_object_key` | text | No | — | Private temp object, not public URL |
| 5 | `quality_status` | varchar(16) | No | — | `ok/warning/ng` |
| 6 | `expires_at` | timestamptz | No | — | Must be <= session expiry |
| 7 | `created_at` | timestamptz | No | `now()` | — |

Không lưu binary image trong PostgreSQL. Object storage tạm phải có TTL và purge job.

### 4.9 `analysis_candidates`

| No. | Column | Type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `id` | uuid | No | `gen_random_uuid()` | PK |
| 2 | `analysis_session_id` | uuid | No | — | FK session CASCADE |
| 3 | `candidate_key` | varchar(64) | No | — | UNIQUE per session |
| 4 | `title` | varchar(200) | No | — | User có thể sửa |
| 5 | `action` | text | Yes | NULL | — |
| 6 | `category_code` | varchar(32) | No | `unknown` | FK `categories.code` |
| 7 | `importance_code` | varchar(32) | No | `unknown` | FK `importance_levels.code` |
| 8 | `due_at` | timestamptz | Yes | NULL | Unknown = NULL |
| 9 | `amount_minor` | bigint | Yes | NULL | `>= 0` |
| 10 | `currency_code` | char(3) | No | `JPY` | ISO 4217 code |
| 11 | `source_page_no` | smallint | Yes | NULL | `1..10` |
| 12 | `save_status` | varchar(16) | No | `unselected` | `unselected/saved/discarded` |
| 13 | `saved_todo_id` | uuid | Yes | NULL | FK `todos.id` SET NULL |
| 14 | `created_at`, `updated_at` | timestamptz | No | `now()` | — |

`saved_todo_id` FK được tạo ở migration sau `todos`; Candidate chưa Save không được đọc từ ToDo API.

### 4.10 `todos`

| No. | Column | Type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `id` | uuid | No | `gen_random_uuid()` | PK |
| 2 | `user_id` | uuid | No | — | FK `users.id` CASCADE |
| 3 | `title` | varchar(200) | No | — | — |
| 4 | `action` | text | Yes | NULL | — |
| 5 | `category_code` | varchar(32) | No | `unknown` | FK categories |
| 6 | `importance_code` | varchar(32) | No | `unknown` | FK importance |
| 7 | `due_at` | timestamptz | Yes | NULL | No inferred date |
| 8 | `amount_minor` | bigint | Yes | NULL | `>= 0` |
| 9 | `currency_code` | char(3) | No | `JPY` | — |
| 10 | `status_code` | varchar(16) | No | `open` | `open/completed/deleted` |
| 11 | `completed_at` | timestamptz | Yes | NULL | Required when completed |
| 12 | `created_from` | varchar(32) | No | `manual` | `manual/ai_candidate` |
| 13 | `deleted_at` | timestamptz | Yes | NULL | Soft delete for normal User delete |
| 14 | `created_at`, `updated_at` | timestamptz | No | `now()` | — |

Normal ToDo delete changes `status_code=deleted`; Invoice image is deleted immediately. Payment history is kept and `todo_id` becomes NULL if the parent is removed physically.

### 4.11 `payment_records`

| No. | Column | Type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `id` | uuid | No | `gen_random_uuid()` | PK |
| 2 | `user_id` | uuid | No | — | FK users CASCADE |
| 3 | `todo_id` | uuid | Yes | NULL | FK todos SET NULL |
| 4 | `record_title` | varchar(200) | No | — | — |
| 5 | `category_code` | varchar(32) | No | `unknown` | FK categories |
| 6 | `billing_month` | date | No | — | First day of month |
| 7 | `issued_at`, `due_at`, `paid_at` | timestamptz | Yes | NULL | Separate meanings |
| 8 | `payment_state` | varchar(24) | No | `unpaid` | `unpaid/paid_by_user/unconfirmed` |
| 9 | `amount_minor` | bigint | Yes | NULL | `>= 0` |
| 10 | `currency_code` | char(3) | No | `JPY` | — |
| 11 | `created_at`, `updated_at` | timestamptz | No | `now()` | — |

Không tạo unique constraint theo User + month + category. `paid_by_user` không phải bank confirmation.

### 4.12 `invoice_images`

| No. | Column | Type | Null | Default | Key / rule |
|---:|---|---|:---:|---|---|
| 1 | `id` | uuid | No | `gen_random_uuid()` | PK |
| 2 | `user_id` | uuid | No | — | FK users CASCADE |
| 3 | `todo_id` | uuid | No | — | FK todos CASCADE |
| 4 | `storage_key` | text | No | — | UNIQUE, private bucket |
| 5 | `status` | varchar(16) | No | `pending` | `pending/saved/failed/deleted` |
| 6 | `content_type` | varchar(64) | No | — | JPEG/PNG validation |
| 7 | `byte_size` | bigint | No | — | `> 0`, max 5 MB/page |
| 8 | `checksum` | varchar(128) | Yes | NULL | Upload deduplication |
| 9 | `uploaded_at`, `deleted_at` | timestamptz | Yes | NULL | — |
| 10 | `created_at`, `updated_at` | timestamptz | No | `now()` | — |

Supabase Storage private bucket giữ binary; database chỉ giữ metadata/key. Retry chỉ từ ToDo detail.

### 4.13 `todo_events`

| Column | Type | Null | Rule |
|---|---|:---:|---|
| `id` | uuid | No | PK |
| `todo_id` | uuid | No | FK todos CASCADE |
| `user_id` | uuid | No | FK users CASCADE |
| `event_type` | varchar(32) | No | created/updated/completed/deleted/image_saved/image_failed |
| `event_at` | timestamptz | No | — |
| `metadata` | jsonb | No | Default `{}`; no secret/PII raw |
| `created_at` | timestamptz | No | `now()` |

Append-only. Không update event cũ; nếu sửa thì thêm event mới.

### 4.14 `notification_deliveries`

| Column | Type | Null | Rule |
|---|---|:---:|---|
| `id` | uuid | No | PK |
| `user_id` | uuid | No | FK users CASCADE |
| `todo_id` | uuid | No | FK todos CASCADE |
| `rule_id` | uuid | Yes | FK notification_rules SET NULL |
| `scheduled_at` | timestamptz | No | Japan time converted to UTC |
| `sent_at` | timestamptz | Yes | — |
| `status` | varchar(16) | No | scheduled/sent/failed/cancelled |
| `provider_message_id` | varchar(128) | Yes | — |
| `error_code` | varchar(64) | Yes | — |
| `attempt_count` | smallint | No | Default 0 |
| `created_at`, `updated_at` | timestamptz | No | `now()` |

Idempotency logic: cùng ToDo + Rule + scheduled time không tạo delivery active thứ hai.

### 4.15 `ai_usage_daily`

| Column | Type | Null | Default | Rule |
|---|---|:---:|---|---|
| `user_id` | uuid | No | — | PK part, FK users CASCADE |
| `jst_date` | date | No | — | PK part, Japan date |
| `daily_limit` | smallint | No | `5` | Snapshot của policy |
| `request_count` | smallint | No | `0` | `0..daily_limit` |
| `success_count`, `error_count` | smallint | No | `0` | — |
| `last_request_at` | timestamptz | Yes | NULL | — |
| `created_at`, `updated_at` | timestamptz | No | `now()` | — |

PK composite: `user_id + jst_date`. Quality NG hoặc validation fail trước Provider không tăng counter; Provider request và Retry đều tăng.

### 4.16 `ai_usage_events`

| Column | Type | Null | Rule |
|---|---|:---:|---|
| `id` | uuid | No | PK |
| `user_id` | uuid | Yes | FK SET NULL khi account delete |
| `analysis_session_id` | uuid | Yes | FK SET NULL sau purge |
| `provider` | varchar(32) | No | `gemini` ban đầu |
| `model_id` | varchar(128) | No | Config tại backend |
| `page_count` | smallint | No | `1..10` |
| `result_status` | varchar(24) | No | success/error/timeout |
| `error_code` | varchar(64) | Yes | — |
| `duration_ms` | integer | Yes | `>= 0` |
| `requested_at` | timestamptz | No | — |
| `created_at` | timestamptz | No | `now()` |

Giữ 30 ngày; không lưu ảnh, raw prompt, raw provider response hoặc nội dung PII.

### 4.17 `account_deletion_jobs`

| Column | Type | Null | Default | Rule |
|---|---|:---:|---|---|
| `id` | uuid | No | `gen_random_uuid()` | PK |
| `user_id` | uuid | Yes | — | FK SET NULL sau khi xóa User |
| `status` | varchar(16) | No | `pending` | pending/running/succeeded/failed |
| `requested_at`, `started_at`, `completed_at` | timestamptz | Yes | NULL | — |
| `attempt_count` | smallint | No | `0` | — |
| `last_error_code` | varchar(64) | Yes | NULL | Không lưu PII |
| `created_at`, `updated_at` | timestamptz | No | `now()` | — |

Chỉ tạo một job active cho mỗi User. Job phải revoke Session trước khi xóa dữ liệu.

## 5. Foreign key và delete policy

| Parent | Child | Normal delete | Account deletion |
|---|---|---|---|
| `users` | Profile, Device, Setting, Rule | Cascade nếu User bị hard delete | Cascade |
| `users` | ToDo, Payment, Image, Event, Delivery | Không hard delete trong thao tác thường | Cascade |
| `todos` | PaymentRecord | Soft delete ToDo; `todo_id` giữ hoặc SET NULL khi hard delete | Cascade |
| `todos` | InvoiceImage | Xóa object và metadata khi User delete Image/ToDo | Cascade |
| `analysis_sessions` | Pages, Candidates | Hard delete khi Cancel/Expired/Purge | Cascade |
| `users` | AIUsageEvent | Không giữ link User sau delete | Set NULL + purge theo retention |

## 6. Seed data

### 6.1 Category

| code | label_ja | active |
|---|---|:---:|
| `administrative` | 行政 | true |
| `insurance` | 保険 | true |
| `tax` | 税金 | true |
| `unknown` | 分類不明 | true |

### 6.2 Importance

| code | label_ja | sort_order |
|---|---|---:|
| `high` | 高 | 1 |
| `medium` | 中 | 2 |
| `low` | 低 | 3 |
| `unknown` | 未判定 | 99 |

### 6.3 Notification rules

| rule_code | lead_days | enabled |
|---|---:|:---:|
| `deadline_reminder` | 3 | true |
| `deadline_reminder` | 1 | true |

## 7. Index và constraint

| Table | Index / constraint | Mục đích |
|---|---|---|
| `users` | unique `email_normalized` | Không trùng Account. |
| `user_devices` | unique `user_id + device_key_hash` | Một device không tạo record trùng. |
| `notification_rules` | unique `user_id + rule_code + lead_days` | Không tạo rule trùng. |
| `analysis_sessions` | partial unique active session/User | Chặn AI chạy song song. |
| `analysis_pages` | unique `analysis_session_id + page_no` | Giữ thứ tự page. |
| `analysis_candidates` | unique `analysis_session_id + candidate_key` | Chống Candidate trùng. |
| `todos` | `(user_id, status_code, due_at)` | ToDo list/Dashboard. |
| `payment_records` | `(user_id, billing_month, due_at)` | Payment history/Expand. |
| `invoice_images` | unique `storage_key` | Chống object key trùng. |
| `notification_deliveries` | `(todo_id, rule_id, scheduled_at)` | Idempotency gửi notification. |
| `ai_usage_daily` | PK `user_id + jst_date` | Quota daily. |
| Transient tables | `expires_at` | Purge job. |

Không tạo unique `user_id + billing_month + category_code`, vì một tháng có thể có nhiều Payment record cùng loại.

## 8. Migration order

1. PostgreSQL extension và `users`/Laravel auth tables.
2. Master: `categories`, `importance_levels`.
3. User: `user_profiles`, `user_devices`, `notification_settings`, `notification_rules`.
4. Core: `todos`, `payment_records`, `invoice_images`, `todo_events`.
5. Notification: `notification_deliveries`.
6. Transient AI: `analysis_sessions`, `analysis_pages`, `analysis_candidates`.
7. Usage/security: `ai_usage_daily`, `ai_usage_events`, `account_deletion_jobs`.
8. Add deferred FK `analysis_candidates.saved_todo_id` và seed data.
9. Add indexes, RLS/policy và chạy migration verification.

## 9. Access control và privacy

- Mobile chỉ gọi Laravel API; không chứa DB credential, Supabase service key hoặc Gemini API key.
- Laravel query luôn gắn `user_id` của token hiện tại.
- Supabase Storage là private bucket; signed URL có thời gian sống ngắn.
- Log không chứa password, token, key, ảnh gốc, raw prompt hoặc PII.
- Development dùng Mock/anonymized documents; không dùng PII thật với Gemini Free Tier.
- RLS được xem là defense-in-depth; API authorization của Laravel là boundary chính.

## 10. Checklist review

- [ ] Mỗi bảng có PK, owner/FK và delete policy.
- [ ] Durable và Transient table đã tách rõ.
- [ ] Payment date/state fields không bị gộp.
- [ ] Payment cùng tháng/cùng loại không bị unique nhầm.
- [ ] Image không lưu binary trong DB và không tạo public URL.
- [ ] Candidate chưa Save không xuất hiện trong ToDo API.
- [ ] Quota composite key theo User/JST date.
- [ ] Master/child table hỗ trợ thêm Category, Rule, Payment, Image.
- [ ] Migration order và deferred FK đã được mô tả.
- [ ] Physical design có thể chuyển thành Laravel migration.

## 11. TBD / quyết định cần xác minh

| No. | Nội dung | Nơi xác minh |
|---:|---|---|
| 1 | Supabase RLS role và Laravel service credential | Architecture/Security |
| 2 | Queue/cache driver và purge scheduler thực tế | `KRL-ADR-001` |
| 3 | Backup restore test và thời gian retention cuối | `KRL-TS-001` |
| 4 | Push provider message ID và secret rotation | Notification/Operation |
| 5 | Privacy detector, masking, block/warning, consent và audit retention | `KRL-SEC-001`; hiện là `PROPOSED/TBD` |

## 12. 改訂履歴

| Version | Date | Nội dung |
|---|---|---|
| 0.1 | 2026/10/30 | Bản thảo physical PostgreSQL table definition, constraint, index, seed và migration order. |
| 0.2 | 2026/11/06 | Thêm `privacy_review_status` và `redaction_applied` vào `analysis_sessions`, cùng CHECK/Purge rules; detector/block scope vẫn `PROPOSED/TBD`. |
