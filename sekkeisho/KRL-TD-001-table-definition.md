---
document_id: KRL-TD-001
document_name: テーブル定義書（PostgreSQL）
project_name: KuraLife
version: 0.5
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - implementation reference
---

# テーブル定義書（PostgreSQL）

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | テーブル定義書（PostgreSQL） |
| 文書コード | KRL-TD-001 |
| バージョン | 0.5 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - implementation reference |

## 1. 文書の目的

本書は、`KRL-DATA-001`のLogical Data ModelをPostgreSQL/Supabase用の物理Tableへ変換する。Table、Column、PK/FK、Constraint、Index、SeedおよびMigration順を定義する。

## 2. 物理設計の共通規則

| 項目 | 規則 |
|---|---|
| Database | PostgreSQL（Supabase） |
| Naming | Table/Columnはlowercase `snake_case`、Tableは複数形 |
| ID | `uuid` + `gen_random_uuid()` |
| Time | `timestamptz`でUTC保存、表示時に`Asia/Tokyo`へ変換 |
| Month | `billing_month`は日付型。月初日を保存 |
| Money | `bigint amount_minor` + `char(3) currency_code`。Float/Textは使用しない |
| Business code | `varchar` + Master/Check。PostgreSQL enumは使用しない |
| Flexible data | `jsonb`は小さいmetadataだけ。検索項目はColumnにする |
| Image | BinaryはDBに保存せず、Supabase Storage private bucketを使用 |
| API boundary | MobileはLaravel APIだけを使用し、DBへ直接接続しない |

## 3. Table一覧

| No. | Physical table | 種別 | 目的 |
|---:|---|---|---|
| 1 | `users` | Master | AccountとOwner |
| 2 | `user_profiles` | Master | Profile、UI language、Timezone |
| 3 | `user_devices` | Master | Device、Push token、OS Permission |
| 4 | `notification_settings` | Master | App notification設定 |
| 5 | `notification_rules` | Master | 期限3日前/1日前のRule |
| 6 | `categories` | Master | `administrative/insurance/tax/housing/utility/school/unknown` |
| 7 | `importance_levels` | Master | Importance code |
| 8 | `analysis_sessions` | Transient | AI処理のStatus |
| 9 | `analysis_pages` | Transient | Page順とTemporary object |
| 10 | `analysis_candidates` | Transient | AI Candidateの選択状態 |
| 11 | `todos` | Transaction | User確認済みToDo |
| 12 | `payment_records` | Transaction | Payment historyの個別Record |
| 13 | `invoice_images` | Transaction | Invoice image metadata |
| 14 | `todo_events` | Transaction | ToDo変更History |
| 15 | `notification_deliveries` | Transaction | Notification送信管理 |
| 16 | `ai_usage_daily` | Operation | 5 request/User/dayのCounter |
| 17 | `ai_usage_events` | Operation | Usage/Error/Latency |
| 18 | `account_deletion_jobs` | Operation | Account削除の実行管理 |

Laravel Sanctumの`personal_access_tokens`、Queueの`jobs`/`failed_jobs`およびCache tableはFramework-managed tableとする。

## 4. Table定義（主要Column）

### 4.1 User・Profile・Notification

| Table | 主なColumn | PK / FK / Constraint |
|---|---|---|
| `users` | `id uuid`, `email_normalized varchar(254)`, `password varchar(255)`, `account_status varchar(32)`, `last_login_at`, `deleted_at`, timestamps | PK `id`、UNIQUE `email_normalized`。PasswordはHashのみ。 |
| `user_profiles` | `user_id uuid`, `display_name varchar(80) NULL`, `ui_language varchar(10)`, `timezone varchar(64)`, timestamps | PK/FK `user_id -> users.id` CASCADE。登録時に行を作成し、Name未入力はNULL。Default timezoneは`Asia/Tokyo`。 |
| `user_devices` | `id uuid`, `user_id`, `device_key_hash`, `platform`, `push_token_encrypted`, `os_permission_status`, `last_seen_at`, `revoked_at` | PK `id`、FK User CASCADE、UNIQUE `user_id + device_key_hash`。 |
| `notification_settings` | `user_id`, `app_notification_enabled`, timestamps | PK/FK User CASCADE。OS Permissionとは分離。 |
| `notification_rules` | `id uuid`, `user_id`, `rule_code`, `lead_days`, `enabled`, timestamps | FK User CASCADE、UNIQUE `user_id + rule_code + lead_days`。 |

### 4.2 Master code

| Table | Column | Seed |
|---|---|---|
| `categories` | `code varchar(32) PK`, `label_ja`, `active`, `sort_order`, timestamps | `KRL-DATA-001` §4.0の7 codeとLabel。`administrative`＝行政、`insurance`＝保険、`tax`＝税金、`housing`＝住居・家賃、`utility`＝公共料金、`school`＝学校関係、`unknown`＝分類不明。 |
| `importance_levels` | `code varchar(32) PK`, `label_ja`, `active`, `sort_order`, timestamps | `high`、`medium`、`low`、`unknown` |

Master tableにすることで、新しいCategory/Importanceを追加してもToDo tableにColumnを追加しない。

### 4.3 AI transient data

| Table | 主なColumn | PK / FK / Constraint |
|---|---|---|
| `analysis_sessions` | `id uuid`, `user_id`, `status`, `explanation_language`, `retry_count`, `page_count`, `translation_object_key text nullable`, `last_error_code`, `expires_at`, timestamps | FK User CASCADE。Statusは`queued/analyzing/result/error/cancelled/expired`。`translation_object_key`はUserが翻訳を要求した後だけ使うPrivate Transient Object参照。 |
| `analysis_pages` | `id uuid`, `analysis_session_id`, `page_no`, `temporary_object_key`, `quality_status`, `expires_at`, `created_at` | FK Session CASCADE、UNIQUE `session_id + page_no`、pageは1-10。 |
| `analysis_candidates` | `id uuid`, `analysis_session_id`, `candidate_key`, `title`, `action`, `category_code`, `importance_code`, `due_at date nullable`, `amount_minor`, `currency_code`, `source_page_no`, `save_status`, `saved_todo_id`, timestamps | FK Session、Category、Importance、ToDo。UNIQUE `session_id + candidate_key`。 |

Raw image、Raw prompt、Provider responseを長期保存しない。Cancel、Logout、Session expired、Background 5分超過またはExpired時にPurgeする。
`explanation_language`は`ja_simple/vi/my/ne/id/km`だけを許可する。原文言語`ja`とは別である。翻訳Objectは暗号化Private領域に置き、Session期限またはPurge時に削除する。Candidateの`due_at`はProviderの`due_date`をValidationした日付値（`YYYY-MM-DD`またはNULL）であり、時刻を補完しない。

### 4.4 ToDo・Payment・Image

| Table | 主なColumn | PK / FK / Constraint |
|---|---|---|
| `todos` | `id uuid`, `user_id`, `title varchar(200)`, `action text`, `category_code`, `importance_code`, `due_at date nullable`, `amount_minor`, `currency_code`, `status_code`, `completed_at`, `created_from`, `deleted_at`, timestamps | FK User/Category/Importance。Statusは`open/completed/deleted`。Amountは0以上。 |
| `payment_records` | `id uuid`, `user_id`, `todo_id uuid NULL`, `record_title NOT NULL`, `category_code NOT NULL`, `billing_month date NULL`, `issued_at date NULL`, `due_at date NULL`, `paid_at date NULL`, `payment_state NOT NULL`, `amount_minor integer NULL`, `currency_code`, timestamps | FK User CASCADE、ToDo ON DELETE SET NULL。Stateは`unpaid/paid_by_user/unconfirmed`。月・種類のUniqueは禁止。Userが個別削除した場合はこの行だけHard Delete。 |
| `invoice_images` | `id uuid`, `user_id`, `todo_id`, `payment_record_id uuid NULL`, `storage_key`, `status`, `content_type`, `byte_size`, `checksum`, `uploaded_at`, `deleted_at`, timestamps | FK User/ToDo、PaymentRecord ON DELETE SET NULL。Storage key UNIQUE。Statusは`pending/saved/failed/deleted`。ImageとRecordのOwner/ToDo一致はBackendで検証。 |
| `todo_events` | `id uuid`, `todo_id`, `user_id`, `event_type`, `event_at`, `metadata jsonb`, `created_at` | FK User/ToDo。Append-only。 |

ToDoの通常Deleteは`deleted_at`を使用する。Invoice imageはUserが保存を選択した場合だけ作成し、保存ErrorでもToDoをRollbackしない。

### 4.5 Notification・AI usage・Security

| Table | 主なColumn | PK / FK / Constraint |
|---|---|---|
| `notification_deliveries` | `id uuid`, `user_id`, `todo_id`, `rule_id`, `scheduled_at`, `sent_at`, `status`, `provider_message_id`, `error_code`, `attempt_count`, timestamps | FK User/ToDo/Rule。ToDo + Rule + scheduled timeで重複送信を防ぐ。 |
| `ai_usage_daily` | `user_id`, `jst_date date`, `daily_limit`, `request_count`, `success_count`, `error_count`, `last_request_at`, timestamps | PK composite `user_id + jst_date`。Default limitは5。 |
| `ai_usage_events` | `id uuid`, `user_id`, `analysis_session_id`, `provider`, `model_id`, `page_count`, `result_status`, `error_code`, `duration_ms`, `requested_at`, `created_at` | User/SessionはSET NULL可能。30日保持。Raw PIIなし。 |
| `account_deletion_jobs` | `id uuid`, `user_id`, `status`, `requested_at`, `started_at`, `completed_at`, `attempt_count`, `last_error_code`, timestamps | User削除後は`user_id`をNULL可能。Active jobはUserごとに1件。 |

## 5. Relationship

```text
users
 ├─ user_profiles / user_devices / notification_settings / notification_rules
 ├─ todos ──< invoice_images / todo_events / notification_deliveries
 ├─ payment_records (todo_id nullable) ──< invoice_images (payment_record_id nullable)
 ├─ ai_usage_daily ─< ai_usage_events
 └─ analysis_sessions [Transient]
       ├─< analysis_pages
       └─< analysis_candidates ── 0..1 todos
```

## 6. Constraint・Index

| 対象 | 必須Constraint / Index | 目的 |
|---|---|---|
| `users` | UNIQUE `email_normalized` | Account重複防止 |
| `user_profiles` | `display_name IS NULL OR btrim(display_name) <> ''` | 任意Nameの空白だけを保存せず、APIで空欄をNULLに統一 |
| `analysis_sessions` | Status CHECK（`queued/analyzing/result/error/cancelled/expired`）、説明言語CHECK（`ja_simple/vi/my/ne/id/km`）、Partial unique active session/User（`queued`、`analyzing`）、Index `expires_at` | 二重AI、入力不整合とPurge漏れを防止 |
| `analysis_pages` | UNIQUE `analysis_session_id + page_no` | Page順を保持 |
| `analysis_candidates` | UNIQUE `analysis_session_id + candidate_key` | Candidate重複防止 |
| `todos` | `(user_id, status_code, due_at)` | List/Dashboard検索 |
| `payment_records` | `(user_id, billing_month, due_at)`、`todo_id`。CHECK：`amount_minor IS NULL OR amount_minor >= 0`、`payment_state IN ('unpaid','paid_by_user','unconfirmed')`、`payment_state = 'paid_by_user' OR paid_at IS NULL`、`billing_month IS NULL OR EXTRACT(DAY FROM billing_month) = 1` | Payment history、状態と支払日の整合、ToDo Soft Delete時のUnlink |
| `invoice_images` | `payment_record_id`が非NULLかつ`status='saved'`かつ`deleted_at IS NULL`の場合だけPartial unique | MVPで1 Recordに有効な保存済み画像を最大1件にする |
| `notification_deliveries` | `(todo_id, rule_id, scheduled_at)` | Notification Idempotency |
| `ai_usage_daily` | PK `user_id + jst_date` | Daily quota |

`payment_records`には`user_id + billing_month + category_code`のUniqueを作らない。同月・同種類の複数Recordを許可する。
ToDoの通常DeleteはSoft Deleteなので、FKのON DELETE SET NULLは動作しない。`todos.deleted_at`設定と紐付く`payment_records.todo_id = NULL`を同じDB Transactionで行う。Record単独DeleteはConfirm後に一行だけHard Deleteし、`invoice_images.payment_record_id`だけをNULLにする。ImageはToDo所有のまま保持する。

## 7. Delete・Data lifecycle

| Data | Normal operation | Expiry / Account deletion |
|---|---|---|
| Analysis session/page/candidate | Cancel時にPurge | Expiry、Logout、Session expired、Background 5分でHard delete |
| ToDo | `open` → `completed` / `deleted` | Account deletionで関連データをCascade |
| Payment record | ToDo通常削除後も`todo_id=NULL`で保持。Userが一件を削除する時だけその行をHard Delete | Account deletionで削除 |
| Invoice image | Private Storage、Error時Retry。View URLは開く時にOwner確認後TTL 5分で発行し、DB/Logには保存しない | ToDo/User削除時にObjectとmetadataを削除。Record単独削除ではImageを残す |
| AI usage | Daily counterでQuota管理 | Eventは30日、User削除時は匿名化/削除 |
| Backup | 暗号化して運用 | 最大7日後に期限切れ、Appへ復元しない |

## 8. Seed・Migration順

### 8.1 Seed

1. Category: `administrative`, `insurance`, `tax`, `housing`, `utility`, `school`, `unknown`。Labelと順序は`KRL-DATA-001` §4.0に従い、`unknown`を最後に置く。
2. Importance: `high`, `medium`, `low`, `unknown`。
3. NotificationRule: `deadline_reminder/3`、`deadline_reminder/1`。

### 8.2 Migration order

1. PostgreSQL extension、Laravel auth、`users`。
2. `categories`、`importance_levels`。
3. Profile、Device、Notification tables。
4. `todos`、`payment_records`、`invoice_images`、`todo_events`。
5. `notification_deliveries`。
6. `analysis_sessions`、`analysis_pages`、`analysis_candidates`。
7. `ai_usage_daily`、`ai_usage_events`、`account_deletion_jobs`。
8. Deferred FK、Index、RLS/Policyを追加してMigration testを実行する。

## 9. Security・実装ルール

- MobileにDB credential、Supabase service key、Gemini API keyを入れない。
- Laravelの全QueryでToken Userのownershipを確認する。
- Invoice imageはSupabase Storage private bucketに置き、Owner確認後に要求されたImage IDに対してTTL 5分のsigned URLだけを返す。URLをDB/Logに保存しない。
- LogにPassword、Token、API key、Raw image、Raw prompt、PIIを出力しない。
- DevelopmentはMockまたは匿名化Documentを使用し、Gemini Free Tierで実際の個人情報を処理しない。
- RLSはDefense-in-depth、Laravel Authorizationを主なSecurity boundaryとする。

## 10. 次の確認事項

| No. | 内容 | 確認先 |
|---:|---|---|
| 1 | Supabase RLS、Role、Laravel service credential | Architecture / Security |
| 2 | Queue、Cache、Purge Scheduler、Backupの実装方式 | `KRL-ADR-001` |
| 3 | Backup restore、Cascade delete、QuotaのTest | `KRL-TS-001` |
| 4 | Push provider、message ID、secret rotation | Notification / Operation |

## 11. チェックリスト

- [ ] 全TableにPK、Owner/FK、Delete policyがある。
- [ ] Durable dataとTransient dataを分離している。
- [ ] Paymentの月、発行日、期限、支払日、状態を分離している。
- [ ] 同月・同種類のPayment recordをUniqueで統合していない。
- [ ] Soft DeleteしたToDoのPayment recordを保持し、OwnerによるRecord単独操作が他のRecordへ影響しない。
- [ ] ImageはDB BLOB/Public URLではなくPrivate Storageを使用する。
- [ ] Candidate、Quota、NotificationがAPI Flowと追跡できる。
- [ ] Migration順、Deferred FK、Indexを実装できる。

## 12. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | PostgreSQL physical table、constraint、index、seed、migrationを整理。 |
| 0.2 | 2026/10/30 | ToDo/Payment/Image、Transient AI、Quota、Delete policyを実装用に簡略化。 |
| 0.3 | 2026/10/30 | Round 1 B1: Queue Status、翻訳Transient Object、説明言語Codeと`due_at` Mappingを同期。 |
| 0.4 | 2026/10/30 | Round 1 B3/F05/NEW-01: Category seedを7 codeへ拡張し、`display_name`のNULL許可を明記。 |
| 0.5 | 2026/10/30 | Round 1 B4/F11/F13: Record単独操作とSoft Delete時Unlink、ImageのRecord参照、5分View URLを定義。 |
