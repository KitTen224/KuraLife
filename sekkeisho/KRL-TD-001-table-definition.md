---
document_id: KRL-TD-001
document_name: テーブル定義書（PostgreSQL）
project_name: KuraLife
version: 1.7
date: 2026/11/20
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
| バージョン | 1.7 |
| 作成日 | 2026/11/20 |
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
| 11 | `task_plans` | Transaction | Goal + Subtaskの保存単位 |
| 12 | `todos` | Transaction | User確認済みToDo |
| 13 | `payment_records` | Transaction | Payment historyの個別Record |
| 14 | `payment_schedules` | Transaction | Userが管理する定期支払Schedule |
| 15 | `invoice_images` | Transaction | Invoice image metadata |
| 15 | `todo_events` | Transaction | ToDo変更History |
| 16 | `notification_deliveries` | Transaction | Notification送信管理 |
| 17 | `ai_usage_daily` | Operation | 5 request/User/dayのCounter |
| 18 | `ai_usage_events` | Operation | Usage/Error/Latency |
| 19 | `account_deletion_jobs` | Operation | Account削除の実行管理 |

Laravel Sanctumの`personal_access_tokens`、Queueの`jobs`/`failed_jobs`およびCache tableはFramework-managed tableとする。

## 4. Table定義（主要Column）

### 4.1 User・Profile・Notification

| Table | 主なColumn | PK / FK / Constraint |
|---|---|---|
| `users` | `id uuid`, `email_normalized varchar(254)`, `password varchar(255)`, `account_status varchar(32)`, `last_login_at`, `deleted_at`, timestamps | PK `id`、UNIQUE `email_normalized`。PasswordはHashのみ。 |
| `user_profiles` | `user_id uuid`, `display_name varchar(80) NULL`, `ui_language varchar(10) DEFAULT 'auto'`, `timezone varchar(64)`, timestamps | PK/FK `user_id -> users.id` CASCADE。登録時に行を作成し、Name未入力はNULL。`ui_language`は`auto/ja/vi/my/ne/id/km`。Default timezoneは`Asia/Tokyo`。既存の`ja`初期値はmigrationで`auto`へ移行。 |
| `user_devices` | `id uuid`, `user_id`, `device_key_hash`, `platform`, `push_token_encrypted`, `push_token_hash`, `os_permission_status`, `token_updated_at`, `last_seen_at`, `revoked_at` | PK `id`、FK User CASCADE、UNIQUE `user_id + device_key_hash`。Tokenは暗号化保存、比較用HashはKeyed HMAC。有効TokenはUserをまたいで一Owner。 |
| `notification_settings` | `user_id`, `app_notification_enabled boolean DEFAULT true`, timestamps | PK/FK User CASCADE。OS Permissionとは分離し、許可前は送信しない。 |
| `notification_rules` | `id uuid`, `user_id`, `rule_code`, `lead_days`, `enabled`, timestamps | FK User CASCADE、UNIQUE `user_id + rule_code + lead_days`。MVP Seedは`3/1`有効、追加日数はSeedしない。 |

Stage 2 local migration note: the Stage 1 Laravel baseline already created
`users.id` as an auto-incrementing integer. The local additive schema therefore
uses `foreignId('user_id')` for `user_profiles` and Sanctum's matching integer
tokenable key. A future new production schema must decide UUID alignment before
cloud migration; this implementation does not rewrite or reset the local DB.

### Stage 3 local implementation note

Stage 3 adds the Category/Importance master tables and the `todos`,
`todo_events` and `payment_records` tables. The local migrations use integer
foreign keys to the existing Laravel `users.id`; the documented production UUID
alignment gate remains unresolved until the pre-cloud schema decision. Payment
uses nullable `todo_id` with `ON DELETE SET NULL` as a database safety net, while
soft-deleting a ToDo performs the required unlink in the application transaction.

### 4.2 Master code

| Table | Column | Seed |
|---|---|---|
| `categories` | `code varchar(32) PK`, `label_ja`, `active`, `sort_order`, timestamps | `KRL-DATA-001` §4.0の7 codeとLabel。`administrative`＝行政、`insurance`＝保険、`tax`＝税金、`housing`＝住居・家賃、`utility`＝公共料金、`school`＝学校関係、`unknown`＝分類不明。 |
| `importance_levels` | `code varchar(32) PK`, `label_ja`, `active`, `sort_order`, timestamps | `high`、`medium`、`low`、`unknown` |

Master tableにすることで、新しいCategory/Importanceを追加してもToDo tableにColumnを追加しない。

### 4.3 AI transient data

| Table | 主なColumn | PK / FK / Constraint |
|---|---|---|
| `analysis_sessions` | `id uuid`, `user_id`, `status`, `privacy_review_status varchar(16)`, `redaction_applied boolean`, `explanation_language`, `retry_count`, `page_count`, `translation_object_key text nullable`, `last_error_code`, `expires_at timestamptz NOT NULL`, timestamps | FK User CASCADE。`privacy_review_status`は`required/confirmed/blocked`、`redaction_applied`はDefault `false`。Privacy metadataはTransientでSessionと同じ5分Purge対象。Statusは`queued/analyzing/result/error/cancelled/expired`。 |
| `analysis_pages` | `id uuid`, `analysis_session_id`, `page_no`, `temporary_object_key`, `quality_status`, `expires_at`, `created_at` | FK Session CASCADE、UNIQUE `session_id + page_no`、pageは1-10。 |
| `analysis_candidates` | `id uuid`, `analysis_session_id`, `candidate_key`, `role`, `parent_candidate_key`, `sort_order`, `title`, `action`, `category_code`, `importance_code`, `due_at date nullable`, `amount_minor`, `currency_code`, `billing_month char(7) nullable`, `payment_detected boolean default false`, `source_page_no nullable`, `save_status`, `saved_todo_id`, timestamps | FK Session、Category、Importance、ToDo。UNIQUE `session_id + candidate_key`。`role`は`standalone/goal/subtask`、`sort_order`は提案・User変更後の順序。`payment_detected=true`の保存CandidateだけがPayment record連携対象。 |

Raw image、Raw prompt、Provider responseを長期保存しない。Cancel、Logout、Session expired、Background 5分超過またはExpired時にPurgeする。App Killでも`expires_at`を読むServer側`JOB-ANL-PURGE-001`が期限到来を検出する。Terminal化時にCandidate行/Result内容を破棄し、Private Storage APIによるObject削除確認後にPage/Session行をHard Deleteする。Storage失敗時はTerminalのSessionとObject Keyだけを再試行用に残し、保存済みToDoを削除しない。DB行の削除だけでStorage Object削除済みとはみなさない。
`explanation_language`は`ja_simple/vi/my/ne/id/km`だけを許可する。原文言語`ja`とは別である。翻訳Objectは暗号化Private領域に置き、Session期限またはPurge時に削除する。Candidateの`due_at`はProviderの`due_date`をValidationした日付値（`YYYY-MM-DD`またはNULL）であり、時刻を補完しない。

### 4.4 ToDo・Payment・Image

| Table | 主なColumn | PK / FK / Constraint |
|---|---|---|
| `task_plans` | `id`, `user_id`, `title varchar(200)`, `document_type_code`, `document_importance_code`, `due_at date nullable`, `status_code`, `created_from`, `idempotency_key varchar(128) nullable`, `deleted_at`, timestamps | FK User/Importance。UNIQUE `(user_id, idempotency_key)`。Statusは`open/completed/deleted`。Raw image/original textなし。 |
| `todos` | `id uuid`, `user_id`, `task_plan_id nullable`, `parent_todo_id nullable`, `role`, `sort_order`, `source_page_no nullable`, `title varchar(200)`, `action text`, `important_note text nullable`, `category_code`, `importance_code`, `due_at date nullable`, `amount_minor`, `currency_code`, `status_code`, `completed_at`, `created_from`, `deleted_at`, timestamps | FK User/TaskPlan/self/Category/Importance。Roleは`standalone/goal/subtask`。GoalはPlan root、SubtaskはGoal child。Statusは`open/completed/deleted`。 |
| `todo_notification_rules` | `id`, `todo_id`, `lead_days smallint`, `enabled boolean DEFAULT true`, timestamps | FK ToDo CASCADE。UNIQUE `(todo_id, lead_days)`。`lead_days IN (1,3,7)`。有効行がToDoのopt-in設定を表し、ProfileのApp settingとは別管理。 |
| `payment_records` | `id uuid`, `user_id`, `todo_id uuid NULL`, `payment_schedule_id integer NULL`, `record_title NOT NULL`, `category_code NOT NULL`, `billing_month date NULL`, `issued_at date NULL`, `due_at date NULL`, `paid_at date NULL`, `payment_state NOT NULL`, `amount_minor integer NULL`, `currency_code`, timestamps | FK User CASCADE、ToDo/PaymentSchedule ON DELETE SET NULL。Stateは`unpaid/paid_by_user/unconfirmed`。月・種類のUniqueは禁止。Scheduleに紐付くRecordはBillsの同じOccurrenceとして表示する。Userが個別削除した場合はこの行だけHard Delete。 |
| `invoice_images` | `id uuid`, `user_id`, `todo_id`, `payment_record_id uuid NULL`, `storage_key`, `status`, `content_type`, `byte_size`, `checksum`, `uploaded_at`, `deleted_at`, timestamps | FK User/ToDo、PaymentRecord ON DELETE SET NULL。Storage key UNIQUE。Statusは`pending/saved/failed/deleted`。ImageとRecordのOwner/ToDo一致はBackendで検証。 |
| `todo_events` | `id uuid`, `todo_id`, `user_id`, `event_type`, `event_at`, `metadata jsonb`, `created_at` | FK User/ToDo。Append-only。 |

ToDoの通常Deleteは`deleted_at`を使用する。Invoice imageはUserが保存を選択した場合だけ作成し、保存ErrorでもToDoをRollbackしない。

### 4.4A Payment schedules

| Table | 主なColumn | PK / FK / Constraint |
|---|---|---|
| `payment_schedules` | `id integer`, `user_id`, `schedule_title varchar(200)`, `category_code`, `payment_method`, `start_month date`, `end_month date`, timestamps | FK User/Category CASCADE。`payment_method`は`convenience_store/bank_transfer/automatic_card/other`。開始月・終了月は月初日、終了月は開始月以降。Schedule削除時も既存Payment recordは削除しない。 |

### 4.5 Notification・AI usage・Security

| Table | 主なColumn | PK / FK / Constraint |
|---|---|---|
| `notification_deliveries` | `id uuid`, `user_id`, `todo_id`, `rule_id`, `device_id`, `scheduled_at timestamptz`, `sent_at timestamptz NULL`, `status`, `provider_message_id NULL`, `error_code NULL`, `attempt_count integer DEFAULT 0`, `next_attempt_at timestamptz NULL`, timestamps | FK User/ToDo/Rule/Device。ToDo + Rule + scheduled time + Deviceで一行。`sent_at`はFCM受理時刻でありDevice到達ではない。 |
| `ai_usage_daily` | `user_id`, `jst_date date`, `daily_limit`, `request_count`, `success_count`, `error_count`, `last_request_at`, timestamps | PK composite `user_id + jst_date`。Default limitは5。 |
| `ai_usage_events` | `id uuid`, `user_id`, `analysis_session_id`, `provider`, `model_id`, `page_count`, `result_status`, `error_code`, `duration_ms`, `requested_at`, `created_at` | User/SessionはSET NULL可能。30日保持。Raw PIIなし。 |
| `account_deletion_jobs` | `id uuid`, `user_id`, `status`, `requested_at`, `started_at`, `completed_at`, `attempt_count`, `last_error_code`, timestamps | User削除後は`user_id`をNULL可能。Active jobはUserごとに1件。 |

## 5. Relationship

```text
users
 ├─ user_profiles / user_devices / notification_settings / notification_rules
 ├─ todos ──< invoice_images / todo_events / notification_deliveries / todo_notification_rules
 ├─ task_plans ──< todos（goal ──< subtask）
 ├─ payment_schedules ──< payment_records (payment_schedule_id nullable, todo_id nullable) ──< invoice_images (payment_record_id nullable)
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
| `analysis_sessions` | Status CHECK（`queued/analyzing/result/error/cancelled/expired`）、Privacy CHECK（`required/confirmed/blocked`）、`redaction_applied NOT NULL DEFAULT false`、説明言語CHECK（`ja_simple/vi/my/ne/id/km`）、Partial unique active session/User（`queued`、`analyzing`）、Index `(expires_at, status)` | Privacy Review未確認のProvider送信、二重AI、入力不整合とServer側期限Purge漏れを防止。期限後のAPI/JobはDB行の残存に関係なく拒否する |
| `analysis_pages` | UNIQUE `analysis_session_id + page_no` | Page順を保持 |
| `analysis_candidates` | UNIQUE `analysis_session_id + candidate_key` | Candidate重複防止 |
| `task_plans` | UNIQUE `(user_id, idempotency_key)` when key is present; Index `(user_id, status_code, due_at)` | Atomic save retry and owner-scoped progress lookup |
| `todos` | `(user_id, status_code, due_at)` | List/Dashboard検索 |
| `todos` | `task_plan_id`, `parent_todo_id`, CHECK `role IN ('standalone','goal','subtask')` | Goal/Subtask ownership and ordered progress tree |
| `payment_records` | `(user_id, billing_month, due_at)`、`(payment_schedule_id, billing_month)`、`todo_id`。CHECK：`amount_minor IS NULL OR amount_minor >= 0`、`payment_state IN ('unpaid','paid_by_user','unconfirmed')`、`payment_state = 'paid_by_user' OR paid_at IS NULL`、`billing_month IS NULL OR EXTRACT(DAY FROM billing_month) = 1` | Payment history、Schedule Occurrence、状態と支払日の整合、ToDo Soft Delete時のUnlink |
| `invoice_images` | `payment_record_id`が非NULLかつ`status='saved'`かつ`deleted_at IS NULL`の場合だけPartial unique | MVPで1 Recordに有効な保存済み画像を最大1件にする |
| `user_devices` | Partial UNIQUE `push_token_hash` WHERE `revoked_at IS NULL`、CHECK `platform IN ('ios','android')`、Permissionは`unknown/granted/provisional/denied` | 同じTokenの有効Ownerを一人に限定し、iOSの暫定許可を区別する |
| `notification_deliveries` | UNIQUE `(todo_id, rule_id, scheduled_at, device_id)`、Index `(status, next_attempt_at)`、CHECK `status IN ('queued','sending','retry_wait','accepted','failed','cancelled','unknown')`、`attempt_count BETWEEN 0 AND 3` | DeviceごとのIdempotency、RetryとCancelの追跡。`scheduled_at`は09:00 JSTをUTC保存 |
| `todo_notification_rules` | UNIQUE `(todo_id, lead_days)`、CHECK `lead_days IN (1,3,7)`、Index `(todo_id, enabled, lead_days)` | ToDoごとのopt-inと最大2件のlead-dayを明示的に保存する。予定生成・Cancel・再計算の入力となる。 |
| `ai_usage_daily` | PK `user_id + jst_date` | Daily quota |

`payment_records`には`user_id + billing_month + category_code`のUniqueを作らない。同月・同種類の複数Recordを許可する。
ToDoの通常DeleteはSoft Deleteなので、FKのON DELETE SET NULLは動作しない。`todos.deleted_at`設定と紐付く`payment_records.todo_id = NULL`を同じDB Transactionで行う。Record単独DeleteはConfirm後に一行だけHard Deleteし、`invoice_images.payment_record_id`だけをNULLにする。ImageはToDo所有のまま保持する。

### 6.1 Payment schedule constraints

`payment_schedules`は`user_id`でOwner scopeを分離し、`payment_method`を4値に制限する。`start_month`と`end_month`は月初日として保存し、`end_month >= start_month`をBackendとDBで検証する。`payment_records.payment_schedule_id`は同じUserのScheduleだけを参照し、Scheduleの月CheckとPayment historyを同じOccurrenceへ集約する。

## 7. Delete・Data lifecycle

| Data | Normal operation | Expiry / Account deletion |
|---|---|---|
| Analysis session/page/candidate | Cancel時は即時アクセス停止、Server Purgeを起動 | 作成から5分の固定期限、Logout、Account削除でもServer Purge。Object削除失敗時はTerminal metadataで再試行し、成功後Hard delete。Saved ToDoは保持 |
| ToDo | `open` → `completed` / `deleted` | Account deletionで関連データをCascade |
| Payment record | ToDo通常削除後も`todo_id=NULL`で保持。Userが一件を削除する時だけその行をHard Delete | Account deletionで削除 |
| Invoice image | Private Storage、Error時Retry。View URLは開く時にOwner確認後TTL 5分で発行し、DB/Logには保存しない | ToDo/User削除時にObjectとmetadataを削除。Record単独削除ではImageを残す |
| User device / Delivery | Token Refresh時は暗号化値と更新時刻を更新。Logout/Account切替/無効TokenではDeviceをRevoke。DeliveryはDevice別に`queued/retry_wait/accepted/failed/cancelled/unknown`を保持 | Account削除で関連Token/Deliveryを削除。Retention期間の最終値はPrivacy/Operation設計で確認 |
| AI usage | Daily counterでQuota管理 | Eventは30日、User削除時は匿名化/削除 |
| Backup | 暗号化して運用 | 最大7日後に期限切れ、Appへ復元しない |

## 8. Seed・Migration順

### 8.1 Seed

1. Category: `administrative`, `insurance`, `tax`, `housing`, `utility`, `school`, `unknown`。Labelと順序は`KRL-DATA-001` §4.0に従い、`unknown`を最後に置く。
2. Importance: `high`, `medium`, `low`, `unknown`。
3. NotificationRule: User登録時に`deadline_reminder/3`、`deadline_reminder/1`を有効で作成し、NotificationSettingはONで作成する。ただしOS Permission/Tokenがない間は送信しない。

### 8.2 Migration order

The local migration order adds `payment_schedules` after the master `categories` table and before feature-level schedule API tests.

1. PostgreSQL extension、Laravel auth、`users`。
2. `categories`、`importance_levels`。
3. Profile、Device、Notification tables。
4. `todos`、`payment_records`、`invoice_images`、`todo_events`。
5. `notification_deliveries`。
6. `analysis_sessions`、`analysis_pages`、`analysis_candidates`。
7. `ai_usage_daily`、`ai_usage_events`、`account_deletion_jobs`。
8. Deferred FK、Index、RLS/Policyを追加してMigration testを実行する。

### 8.3 Payment schedule lifecycle

| Data | Normal operation | Expiry / Account deletion |
|---|---|---|
| Payment schedule | Userが作成・編集・削除し、月Boardの管理範囲を保持する | Account deletionで削除。Schedule削除時も既存Payment recordは変更しない |

## 9. Security・実装ルール

- MobileにDB credential、Supabase service key、Gemini API keyを入れない。
- Laravelの全QueryでToken Userのownershipを確認する。
- Invoice imageはSupabase Storage private bucketに置き、Owner確認後に要求されたImage IDに対してTTL 5分のsigned URLだけを返す。URLをDB/Logに保存しない。
- Push tokenは暗号化保存、比較用にKeyed HMACを使用する。FCM Service Accountの秘密鍵とOAuth tokenをMobile/DB/Logに出さず、BackendでだけFCM HTTP v1に送る。
- LogにPassword、Token、API key、Raw image、Raw prompt、PIIを出力しない。
- DevelopmentはMockまたは匿名化Documentを使用し、Gemini Free Tierで実際の個人情報を処理しない。
- RLSはDefense-in-depth、Laravel Authorizationを主なSecurity boundaryとする。
- `privacy_review_status`と`redaction_applied`はTransient metadataとして扱い、Raw PII、Detection coordinates、Raw prompt/provider responseをColumnやLogに保存しない。MobileのFlagだけを信頼せずBackendで再検証する。
- `FR-SEC-001`のPrivacy Review statusは`analysis_sessions`へだけ保存し、ToDo/PaymentのDurable recordへ自動コピーしない。

## 10. 次の確認事項

| No. | 内容 | 確認先 |
|---:|---|---|
| 1 | Supabase RLS、Role、Laravel service credential | Architecture / Security |
| 2 | Queue、Cache、Purge Scheduler、Backupの実装方式 | `KRL-INF-001`。TopologyはB6で定義、具体Parameterは`TBD`。 |
| 3 | Backup restore、Cascade delete、QuotaのTest | `KRL-TS-001` |
| 4 | FCM/APNs credential provisioning・rotationと実機疎通 | Operation / Device test。Provider、SDK、FCM Message IDの意味はB5で定義済み。 |
| 5 | Privacy detector、Masking、Block/Warning、Consent、Audit metadata retention | `KRL-SEC-001`。現時点は`PROPOSED/TBD`。 |

## 11. チェックリスト

- [ ] 全TableにPK、Owner/FK、Delete policyがある。
- [ ] Durable dataとTransient dataを分離している。
- [ ] Paymentの月、発行日、期限、支払日、状態を分離している。
- [ ] 同月・同種類のPayment recordをUniqueで統合していない。
- [ ] Soft DeleteしたToDoのPayment recordを保持し、OwnerによるRecord単独操作が他のRecordへ影響しない。
- [ ] ImageはDB BLOB/Public URLではなくPrivate Storageを使用する。
- [ ] Candidate、Quota、NotificationがAPI Flowと追跡できる。
- [ ] 09:00 JSTの予定をUTC保存し、Device別のUnique/状態/最大3試行を検証できる。
- [ ] Migration順、Deferred FK、Indexを実装できる。
- [ ] `analysis_sessions`のPrivacy metadataがTransient/Purge対象である。
- [ ] Raw PII、Detection coordinates、Raw prompt/provider responseをColumnやLogに保存しない。

## 12. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | PostgreSQL physical table、constraint、index、seed、migrationを整理。 |
| 0.2 | 2026/10/30 | ToDo/Payment/Image、Transient AI、Quota、Delete policyを実装用に簡略化。 |
| 0.3 | 2026/10/30 | Round 1 B1: Queue Status、翻訳Transient Object、説明言語Codeと`due_at` Mappingを同期。 |
| 0.4 | 2026/10/30 | Round 1 B3/F05/NEW-01: Category seedを7 codeへ拡張し、`display_name`のNULL許可を明記。 |
| 0.5 | 2026/10/30 | Round 1 B4/F11/F13: Record単独操作とSoft Delete時Unlink、ImageのRecord参照、5分View URLを定義。 |
| 0.6 | 2026/10/30 | Round 1 B5/F03: Device Token管理、Device別Delivery、FCM受理/Retry/CancelのConstraintを追加。 |
| 0.7 | 2026/10/30 | Round 1 B6/NEW-04: 5分の固定Session期限、Server側Purge対象Index、Storage削除確認と失敗時の再試行を定義。 |
| 1.0 | 2026/11/09 | Stage 3 Category/Importance, ToDo, ToDoEvent and PaymentRecord tables with local integer FK compatibility. |
| 0.9 | 2026/11/09 | Stage 2 local migration compatibility with the existing integer users.id documented; no destructive rewrite. |
| 0.8 | 2026/11/06 | `analysis_sessions`へPrivacy Review status/Masking metadataとCHECKを追加し、Transient/Purge/Backend再検証ルールを同期。 |
| 1.1 | 2026/11/12 | Product Owner承認のTaskPlan物理表、ToDoのGoal/Subtask FK、order/source/note fields、Idempotencyと期限制約を追加。 |
| 1.2 | 2026/11/12 | AI Candidateのstandalone/Goal/Subtask分岐、`sort_order`、User追加Subtaskのnullable `source_page_no`を反映。 |
| 1.3 | 2026/11/17 | Billsの定期支払管理用`payment_schedules`、Owner isolation、月初日範囲制約、Payment recordと独立した削除Lifecycleを追加。 |
| 1.4 | 2026/11/17 | `payment_records.payment_schedule_id`を追加し、Scheduleの月Occurrence、Payment history、関連ToDo完了を一つのRecordへ統合。 |
| 1.5 | 2026/11/18 | Stage 6 P2D-A: transient `analysis_candidates.payment_detected` とAI Candidate保存時のPayment record作成規則を追加。 |
| 1.6 | 2026/11/18 | Stage 7 Batch 7-A: ToDoごとの明示的な`todo_notification_rules`、offset制約、Task Plan combo適用およびApp setting分離を追加。 |
| 1.7 | 2026/11/20 | `user_profiles.ui_language`のdefaultを`auto`へ変更し、既存`ja` defaultをDevice locale追従へ移行。許可値と手動選択codeを追加。 |
