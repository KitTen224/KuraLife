---
document_id: KRL-API-001
document_name: API設計書（Web API）
project_name: KuraLife
version: 0.21
date: 2026/11/20
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - implementation reference
---

# API設計書（Web API）

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | API設計書（Web API） |
| 文書コード | KRL-API-001 |
| バージョン | 0.21 |
| 作成日 | 2026/11/20 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - implementation reference |

## 1. 文書の目的

本書は、KuraLifeのMobile AppとLaravel Backend間のAPI仕様を定義する。画面、画面フロー、AI処理、ToDo保存およびエラー復帰を同じIDで追跡できるようにする。

## 2. 対象範囲

- React Native Mobile AppからLaravel Web APIを利用する。
- 登録、Login、Session確認、Dashboard、書類解析、ToDo、Payment、Profileを対象とする。
- AI解析結果は、UserがCandidateを選択して保存した場合だけToDoになる。
- Invoice imageは任意保存とし、保存ErrorのRetryはToDo detailからだけ行う。
- Bankによる支払確認、Auto bank verification、Next.js WebおよびPublic APIは`OUT OF SCOPE`とする。

## 3. 記載ルール

| ラベル | 意味 |
|---|---|
| `DESIGN DECISION` | システム整合性とUser操作を基準に決定した内容。 |
| `TBD` | Providerの現行条件、Data/Infrastructureの実装など、別途確認する内容。 |
| `OUT OF SCOPE` | MVPでは実装しない内容。 |

関連資料：`KRL-FL-001`、`KRL-SF-002`、`KRL-UL-001`、`KRL-DATA-001`、`KRL-AI-001`。

## 4. システム構成と共通仕様

```text
React Native
    |
    | HTTPS / JSON / multipart/form-data
    v
Laravel API (/api/v1)
    |---------------- Gemini API（Backend adapter経由）
    |---------------- Supabase PostgreSQL
    |---------------- Supabase Storage（private bucket）
```

| 項目 | 仕様 | 状態 |
|---|---|---|
| Base path | `/api/v1` | `DESIGN DECISION` |
| Protocol | HTTPS | `DESIGN DECISION` |
| Format | JSON UTF-8、画像Uploadはmultipart | `DESIGN DECISION` |
| Field | APIは`snake_case`、UI Component IDは既存のcamelCaseを維持 | `DESIGN DECISION` |
| Timezone | NotificationとQuotaの基準は`Asia/Tokyo` | `DESIGN DECISION` |
| Auth | Laravel Sanctum Bearer token、Token有効期間30日 | `DESIGN DECISION` |
| Request ID | `X-Request-Id`を受け取り、Responseにも`request_id`を返す | `DESIGN DECISION` |
| Retry protection | 書込みAPIは`Idempotency-Key`を使用する | `DESIGN DECISION` |

### 4.1 Request Header

```text
Authorization: Bearer <access_token>
Accept: application/json
Content-Type: application/json
X-Request-Id: <request_id>
Idempotency-Key: <unique_key>
```

TokenはMobileのSecure Storageに保存し、通常のAsyncStorageには保存しない。Password、Token、Gemini API keyおよびSupabase service credentialはLogやResponseに出力しない。

### 4.2 共通Response

```json
{
  "data": {},
  "meta": {},
  "request_id": "request-01"
}
```

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "入力内容を確認してください。",
    "details": {}
  },
  "request_id": "request-01"
}
```

## 5. Interface一覧

| API ID | Method / Path | 内容 | Screen / Flow | Auth |
|---|---|---|---|---|
| `API-AUTH-001` | `POST /auth/register` | Account作成 | `SCR-AUTH-001` | No |
| `API-AUTH-002` | `POST /auth/login` | Login | `SCR-AUTH-002` | No |
| `API-AUTH-003` | `GET /auth/session` | Session確認 | App launch | Yes |
| `API-AUTH-004` | `POST /auth/logout` | Logout・Token revoke | Profile | Yes |
| `API-HOME-001` | `GET /dashboard` | Summary、ToDo preview、Payment | `SCR-HOME-001` | Yes |
| `API-HOME-002` | `GET /dashboard/payments` | Expand時のPayment取得 | `SCR-HOME-001` | Yes |
| `API-DOC-001` | `POST /analysis-sessions` | PagesをAI解析へ送信 | `SCR-DOC-002` | Yes |
| `API-DOC-002` | `GET /analysis-sessions/{id}` | AI status/result取得 | `SCR-AI-001` | Yes |
| `API-DOC-003` | `POST /analysis-sessions/{id}/retry` | AI Retry | `SCR-AI-001` | Yes |
| `API-DOC-004` | `DELETE /analysis-sessions/{id}` | Transient data削除 | Cancel / Confirm | Yes |
| `API-DOC-005` | `POST /analysis-sessions/{id}/translation` | Full translationを要求・取得 | `MOD-AI-001` | Yes |
| `API-AI-QUOTA-001` | `GET /ai/quota` | AI quota表示 | Review / AI | Yes |
| `API-TODO-001` | `POST /todos` | Candidateを1件保存 | `MOD-TODO-001` | Yes |
| `API-TODO-002` | `GET /todos` | ToDo list取得 | `SCR-TODO-001` | Yes |
| `API-TODO-003` | `GET /todos/{id}` | ToDo detail取得 | `MOD-TODO-001` | Yes |
| `API-TODO-004` | `PATCH /todos/{id}` | ToDo編集 | `MOD-TODO-001` | Yes |
| `API-TODO-005` | `POST /todos/{id}/complete` | 完了記録 | `MOD-TODO-001` | Yes |
| `API-TODO-006` | `DELETE /todos/{id}` | ToDo削除 | `MOD-TODO-001` | Yes |
| `API-TASK-PLAN-001` | `POST /task-plans` | 確認済みGoal + 選択Subtaskを一括保存 | `MOD-TODO-001` | Yes |
| `API-TASK-PLAN-002` | `GET /task-plans/{id}` | Goal、Subtask、進捗を取得 | `MOD-TODO-001`、`SCR-TODO-001` | Yes |
| `API-TODO-NOTIF-001` | `POST/PATCH /todos`、`PATCH /todos/{id}` | ToDoごとの通知opt-in/lead-day設定 | `MOD-TODO-001` | Yes |
| `API-TASK-PLAN-NOTIF-001` | `POST /task-plans` | Goal/Subtaskへの通知combo設定一括適用 | `MOD-TODO-001` | Yes |
| `API-PAY-001` | `PATCH /payment-records/{id}` | Payment recordを一件編集 | `SCR-HOME-001` | Yes |
| `API-PAY-002` | `DELETE /payment-records/{id}` | Payment recordを一件削除 | `SCR-HOME-001` | Yes |
| `API-PAY-003` | `GET /payment-schedules` | Ownerの定期支払Schedule一覧 | `SCR-PAY-001` | Yes |
| `API-PAY-004` | `POST /payment-schedules` | 定期支払Schedule作成 | `SCR-PAY-001` | Yes |
| `API-PAY-005` | `PATCH /payment-schedules/{id}` | 定期支払Schedule編集 | `SCR-PAY-001` | Yes |
| `API-PAY-006` | `DELETE /payment-schedules/{id}` | 定期支払Schedule削除 | `SCR-PAY-001` | Yes |
| `API-IMG-001` | `POST /todos/{id}/invoice-image` | Invoice image保存・Retry | `MOD-TODO-001` | Yes |
| `API-IMG-002` | `GET /invoice-images/{id}/view-url` | Owner確認後、5分のView URLを発行 | `SCR-HOME-001`、`MOD-TODO-001` | Yes |
| `API-PROFILE-001` | `GET /me` | Profile取得 | `SCR-PROFILE-001` | Yes |
| `API-PROFILE-002` | `PATCH /me` | Profile更新 | `SCR-PROFILE-001` | Yes |
| `API-NOTIF-001` | `GET /me/notification-settings` | Notification設定取得 | Profile | Yes |
| `API-NOTIF-002` | `PATCH /me/notification-settings` | Notification設定更新 | Profile | Yes |
| `API-NOTIF-003` | `POST /me/devices` | Push Token登録・Refresh・Permission同期 | Login後/ToDo保存成功後/App復帰 | Yes |
| `API-NOTIF-004` | `DELETE /me/devices/{id}` | Logout/端末切替時にDevice Revoke | Logout/Account切替 | Yes |
| `API-ACCOUNT-001` | `DELETE /me` | Account削除 | `MOD-AUTH-001` | Yes |

## 6. 主要API仕様

### 6.1 Authentication

#### API-AUTH-001 - Register

`POST /api/v1/auth/register`

| Input | Rule |
|---|---|
| `email` | Lowercase normalize、最大254文字、Email format。 |
| `password` | 12-72文字。PasswordをLogに出さない。 |
| `password_confirmation` | Passwordと一致する。 |
| `display_name` | 任意。省略、`null`または空白だけの場合はProfileの`NULL`にする。入力する場合はTrim後1-80文字。入力なしをValidation Errorにしない。 |

Successは`201 Created`。Userと`user_profiles`を作成し、`display_name`未入力でも登録・Session作成を許可する。重複Emailは`409 EMAIL_ALREADY_EXISTS`とする。

#### API-AUTH-002 - Login

`POST /api/v1/auth/login`

Inputは`email`と`password`。Successは`200 OK`。Login Errorは`INVALID_CREDENTIALS`とし、Emailの存在を推測できる情報を返さない。15分間に5回失敗した場合は`429 AUTH_RATE_LIMITED`とする。

#### API-AUTH-003 / 004

- `GET /api/v1/auth/session`：有効ならUser summaryを返す。期限切れは`401 SESSION_EXPIRED`。
- `POST /api/v1/auth/logout`：現在のTokenをRevokeする。認証済みの現在Device IDをRequestに含めた場合は、そのUserのDeviceも同じ処理でRevokeする。ClientはLocal TokenとTransient dataを削除する。Network Error時はServer側Revoke成功を推測せず、次回認証後にDevice状態を同期する。

### 6.2 Dashboard・ToDo・Payment

#### API-HOME-001 - Dashboard

`GET /api/v1/dashboard`

Responseは`priority_summary`、最大5件の`todo_preview`、`payment_summary`およびNotification settingを含む。未確認の`due_at`、`amount`は推測しない。`payment_summary`にsigned URLやStorage keyを含めない。

#### API-HOME-002 - Payment expand

`GET /api/v1/dashboard/payments?billing_month=YYYY-MM|unknown&page=1&per_page=20`

同じ月・同じ種類のPayment recordを統合しない。`payment_state`は`unpaid`、`paid_by_user`、`unconfirmed`を区別する。`paid_by_user`は銀行の確認を意味しない。

Responseの各行は`payment_record_id`、`todo_id`（`null`可）、`record_title`、`category_code`、`billing_month`（`YYYY-MM`または`null`）、`issued_at`、`due_at`、`paid_at`、`payment_state`、`amount_minor`、`currency_code`および保存済みの`invoice_image_id`（ない場合は`null`）を含む。`billing_month=unknown`は対象月未確認のRecordだけを返す。Image IDは同じRecord・有効なToDoに関連付けられた保存済み画像だけを返し、signed URLやStorage keyは一覧に含めない。OwnerのRecordだけを返し、ToDo削除後の未リンクRecordも表示する。月・種類の同一値で行を統合しない。

並び順は`due_at ASC NULLS LAST`、同日の場合は`issued_at DESC NULLS LAST`、さらに`payment_record_id ASC`とする。Pageをまたぐ同月・同CategoryのRecordも統合しない。

#### API-PAY-001 / 002 - Payment record個別操作

- `PATCH /api/v1/payment-records/{id}`：OwnerのRecord IDだけを対象に、`record_title`、`category_code`、`billing_month`、`issued_at`、`due_at`、`paid_at`、`payment_state`、`amount_minor`、`payment_schedule_id`を部分更新する。`todo_id = null`でも許可する。`record_title`は空でない文字列、`category_code`は`KRL-DATA-001` §4.0の7 code、`payment_state`は`unpaid/paid_by_user/unconfirmed`とし、この3項目に`null`を許さない。Amountは`null`または0以上、`billing_month`は`YYYY-MM`または`null`、その他の日付は有効な`YYYY-MM-DD`または`null`。月はDBに月初日で保存する。`payment_schedule_id`を指定した場合は同じOwnerのScheduleとCategoryを検証し、同一Schedule・月のOccurrenceを二重作成しない。Responseは更新した一件の`payment_record_id`とFieldsを返す。
- Billsの未Link提案からのSchedule作成は二段階で行う。Userが既存Formを明示的にSaveした後、Mobileは`API-PAY-004`を成功させてから同じOwnerの元Payment recordへ`API-PAY-001`で`payment_schedule_id`を設定する。後段のLinkが失敗しても先に作成したScheduleは削除せず、自動Retryもしない。MobileはRefresh可能なActionable Errorを表示し、Owner/category/monthの既存Validationを各APIに委ねる。
- `paid_by_user`への更新はUserの記録であり、`paid_at`が省略された場合は更新日を保存する。Payment recordにOwnerのToDoが紐付いている場合、同じTransactionでToDoを`completed`にする。逆に`API-TODO-005`で支払いToDoを完了した場合も、紐付く未完了Payment recordを`paid_by_user`へ更新する。これは銀行・Combini・支払先の確認ではない。
- `unpaid/unconfirmed`に変更するRequestは`paid_at=null`を明示し、Backendは状態と支払日の矛盾を`422 VALIDATION_ERROR`で拒否する。`paid_by_user`の`paid_at`はUserが実際の日付を記録した場合だけ保存し、不明なら`null`を許す。
- `DELETE /api/v1/payment-records/{id}`：OwnerがDashboardの一件削除をConfirmした後、そのRecordだけをHard Deleteし`204 No Content`を返す。関連Imageの`payment_record_id`は`NULL`にし、ToDoとそのImageは残す。他の同月・同種類Recordを削除しない。異なるOwnerまたは存在しないIDは`404 RESOURCE_NOT_FOUND`とし、他人のRecordの存在を示さない。

#### API-PAY-003～006 - Payment schedule

- `GET /api/v1/payment-schedules`はBearer tokenのUserがOwnerであるScheduleだけを返し、`start_month ASC, id ASC`で並べる。Responseは`payment_schedule_id`、`schedule_title`、`category_code`、`payment_method`、`start_month`、`end_month`およびScheduleに紐付く`payment_records`を含み、月は`YYYY-MM`で返す。
- `POST /api/v1/payment-schedules`は`schedule_title`（1～200文字）、既存Categoryの`category_code`、`payment_method`（`convenience_store/bank_transfer/automatic_card/other`）、`start_month`、`end_month`を受ける。月は`YYYY-MM`または月初日の`YYYY-MM-01`を受け、月初日として保存する。終了月が開始月より前なら`422 VALIDATION_ERROR`とする。
- `PATCH /api/v1/payment-schedules/{id}`と`DELETE /api/v1/payment-schedules/{id}`はOwnerのIDだけを対象にし、他Userの存在を推測できる応答を返さない。削除はScheduleだけを削除し、既存のPayment recordは変更しない。
- Scheduleは月Boardの管理範囲を定義し、紐付く`payment_records`が存在する月は同じOccurrenceとして表示する。まだRecordがない未来月の生成・AIによるRecurring判定は後続Batchで追加する。Invoice imageの撮影・保存・検証は現Batchの対象外とする。

#### API-TODO-001 - Candidate保存

`POST /api/v1/todos`

一回のRequestで一つのCandidateだけを保存する。

| Input | 内容 |
|---|---|
| `analysis_session_id` | Transient analysis session ID。User ownershipを確認する。 |
| `candidate_id` | 保存対象のCandidate ID。 |
| `title`, `action` | Userが確認・編集した内容。 |
| `category`, `importance` | Categoryは`KRL-DATA-001` §4.0の7 code。Importanceは`high/medium/low/unknown`。不明なCategoryは`unknown`。 |
| `due_at`, `amount` | 不明の場合は`null`。推測値を入れない。 |
| `payment` | `payment_detected`、`amount_minor`、`currency_code`、`billing_month`。`payment_detected=true`の時だけ、ToDoと同じTransactionで`payment_state=unpaid`、`paid_at=null`、`issued_at=null`、`payment_schedule_id=null`の一件を作成する。 |
| `invoice_image_requested` | UserがInvoice image保存を選択した場合だけ`true`。 |

Saveは`201 Created`。`Idempotency-Key`によりNetwork Retryで二重保存しない。Session/CandidateのOwner、Terminal状態、`expires_at`を同じDB Transactionで排他確認し、Purgeが先に確定したCandidateは保存しない。先にCommitされたToDoだけをDurableとして保持する。`payment_detected=false`のCandidateはPayment recordを作成しない。Payment情報がある場合は作成した`payment_record_id`をResponseに含める。ToDo保存成功とInvoice image保存失敗は別状態として扱う。Durable save transactionのcommit成功後にだけ、analysis sessionのTransient image/result/candidateを即時purgeし、状態を`saved-and-purged`として扱う。Save failureまたは結果不明時はTransientを保持し、Retryまたは固定5分TTL fallbackに委ねる。

`API-TASK-PLAN-001`のGoal/Subtask保存も同じ規則で、`payment_detected=true`の各保存Candidateに一件ずつPayment recordを同一Transactionで作成する。Task Planの既存Idempotency-Key再送は既存Planを返し、Payment recordを追加作成しない。Recurring Scheduleは作成せず、`payment_schedule_id`はNULLとする。

#### API-TODO-002 - 006

- `GET /api/v1/todos`：`view=all|overdue|due_soon|completed`、`sort=due_at_asc|importance_desc|created_at_desc`、最大20件/page。
- `GET /api/v1/todos/{id}`：ToDo detail取得。ToDoが有効な場合、関連するPayment record IDと保存済みInvoice image IDの一覧も返す。URLやStorage keyは返さない。
- `PATCH /api/v1/todos/{id}`：`title`、`action`、`due_at`、`amount`、`importance`を編集する。既存の`payment`編集を同時に送る場合は対象`payment_record_id`を必須にし、Owner/ToDo一致を確認して一件だけ更新する。複数Recordを月やCategoryで推測して選ばない。ToDoの`due_at`とPaymentの`due_at`は別Fieldであり、明示されない側を自動変更しない。ToDoの`due_at`を変えた場合だけ未送信ReminderをCancelし、新しい未来の予定を再計算する。
- `POST /api/v1/todos/{id}/complete`：Userの完了記録を保存し、未送信/Retry待ちNotificationをCancelする。紐付くPayment recordがあれば同じTransactionで`payment_state=paid_by_user`、`paid_at=completed_at`へ更新する。Payment recordがないToDoにはPaymentを推測作成しない。
- `DELETE /api/v1/todos/{id}`：Confirm後にSoft Deleteする。同じDB Transactionで紐付くPayment recordの`todo_id`を`NULL`にし、Record履歴は保持する。関連Invoice imageは既存Policyに従って削除し、以後新しいView URLを発行しない。未送信/Retry待ちNotificationもCancelする。FKのON DELETE SET NULLだけに依存しない。

#### API-TODO-NOTIF-001 - 002 - ToDoごとの通知設定

`POST /api/v1/todos`、`PATCH /api/v1/todos/{id}`およびToDo/Task PlanのResponseは、任意の`notification` objectを扱う。`notification.enabled=true`の時だけToDo単位でopt-inし、`lead_days`は`[1,3,7]`から最大2件を選ぶ。省略時の既定値は`[3,1]`だが、通知は有効化しない。`enabled=false`は既存のToDo設定を無効化し、ProfileのApp settingを変更しない。

Responseの`notification`は`enabled`、`lead_days`、`time: "09:00"`、`timezone: "Asia/Tokyo"`を返す。`due_at=null`のToDoには通知予定を作成しない。Task Planの`POST /api/v1/task-plans`で同じ`notification` objectを受けた場合、保存されるGoalと選択Subtaskの全ToDoへ同じ設定を同一Transactionで適用する。保存後は`PATCH /todos/{id}`で各ToDoを個別変更できる。App settingは引き続きMaster switchであり、このToDo設定を代用しない。

期限変更、完了、削除時は未送信/Retry待ちDeliveryのCancelと未来予定の再計算を起動する契約Hookを持つ。Stage 7-AではDelivery生成・Scheduler・FCM送信は実装せず、09:00後の当日分を遡及しない規則も維持する。

### 6.3 AI解析・Gemini API

#### API-DOC-001 - Analysis開始

`POST /api/v1/analysis-sessions`、`multipart/form-data`

| Input | Rule |
|---|---|
| `pages[]` | 1-10ページ、順序を維持する。JPEG/PNG、5 MB/page、30 MB/batch以内。 |
| `explanation_language` | `ja_simple`、`vi`、`my`、`ne`、`id`、`km`。 |
| `quality_warning_acknowledged` | Quality `注意`の場合だけ`true`。Quality `NG`は送信不可。 |
| `privacy_review_status` | `confirmed`のみ受付。`required`/`blocked`は`PRIVACY_REVIEW_REQUIRED`または`PRIVACY_BLOCKED`としてProvider前に拒否。`PROPOSED`。 |
| `client_batch_id` | 二重送信防止用ID。 |

Successは`202 Accepted`で、`analysis_session_id`、`status: queued`、`retry_count: 0`、`quota_remaining`を返す。Queue jobが開始した時に`analyzing`へ遷移する。

#### Gemini利用ルール

- MobileからGeminiを直接呼ばない。Laravelの`AiDocumentAnalyzer` adapterを経由する。
- API keyはBackend secret/envだけに保存し、ResponseやGitに出さない。
- `GEMINI_MODEL_ID`はBackend configとし、MVPの初期値は`gemini-3.5-flash-lite`とする。Mobile APIにモデル名を依存させない。
- Provider requestにはStructured OutputsのJSON schemaを指定し、Laravel側で意味的なValidationも行う。
- GeminiのRaw JSONはMobileへ返さず、KuraLifeの内部schemaに変換する。
- Laravel queueで非同期処理し、Provider timeoutは60秒、Analysis sessionは5分でExpiredにする。
- 同じUserの処理中Analysisは1件だけ。2件目は`409 ANALYSIS_ALREADY_RUNNING`。
- `privacy_review_status`はBackendが再検証する。Mobileの表示やFlagだけを信頼せず、Privacy Review未確認BatchをQueue/Providerへ渡さない。検出・Masking PreviewはTransientで、Security boundaryはOwner check、Private Storage、Purgeとする。

#### API-DOC-002 / 003 / 004

- `GET /api/v1/analysis-sessions/{id}`：期限内は`queued`、`analyzing`、`result`、`error`を返す。`queued`と`analyzing`はPolling継続、`result`だけReview可能。OwnerのTerminal行または`expires_at <= Server now`ならDB行が残っていても`410 ANALYSIS_EXPIRED`、Purge済みまたは他Owner/不明IDなら`404 RESOURCE_NOT_FOUND`とし、いずれもTransient本文を返さない。`completed`はSession Statusとして使わない。
- `POST /api/v1/analysis-sessions/{id}/retry`：同じBatchで1回だけRetryする。RetryもProduction quota enforcement時は1回消費する。UIは`SCR-DOC-002`の同じprimary actionを`Retry AI`に変更し、別Retry blockを表示しない。
- AI解析Retryが許可された場合、`error -> queued -> analyzing`と遷移する。Active Sessionは`queued`と`analyzing`の両方を含む。
- 2回目のAI Errorでは`AI_REVIEW_REQUIRED`を返し、画像をTransientとして保持してReviewまたはCancelへ戻す。3回目のRetryは不可。
- `DELETE /api/v1/analysis-sessions/{id}`：保存前Confirm、Reviewの「確認を終える」、close-without-save、Logout、Session expiredまたはTimeout時にOwner Sessionを即時Terminal化し、Candidate/AI resultへのアクセスを止める。Terminal状態のCommitが成功したら`202 Accepted`で即時Purge受付を返す。Queue投入失敗でもServerの期限走査が拾う。Storage Objectの削除確認後にSession/Page metadataをHard Deleteする。Storage障害時に成功済みToDoを削除せず、Backendが後で再試行する。現在のSessionでSave成功したToDoの件数に応じた遷移先はMobileが`KRL-SF-002` §8.2に従い決める。

#### JOB-ANL-PURGE-001 - Server-side transient cleanup

- `expires_at`はSession作成時から5分で固定する。Serverの期限JobはMobileのLogout/Background/App Killイベントに依存せず、期限到来またはTerminalのSessionを走査する。APIのRead/Save/TranslationとQueue jobのProvider送信直前・Result保存直前もServer時刻で期限を確認する。期限切れ後のProvider Resultは保存せず、APIはOwnerのTerminal行が残る間`410 ANALYSIS_EXPIRED`を返す。
- 対象をTerminalにして未保存Candidate/Resultを使えなくし、`analysis_pages.temporary_object_key`と`analysis_sessions.translation_object_key`をPrivate Storage APIで削除する。存在しないObjectは再実行時の完了とし、Object削除確認後にPage/Session metadataをHard Deleteする。DB metadataだけを先に消してObject Keyを失わない。
- Storage/Queue障害ではTerminal metadataとObject Keyを再試行用に保持し、期限Jobの次回走査で再試行する。処理遅延と失敗はPIIなしのError code/Session IDで監視する。User/APIからは期限後に再取得できない。5分以内の物理削除は障害時に保証できないため、実測と運用AlertをRelease gateにする。Account削除JobもObject削除確認前に参照を失わない。

`API-DOC-002`の`result`は検証済みの`document_summary`、`document_language: ja`、`category`、`importance`、`candidates[]`および`warnings[]`を返す。Candidateの`due_at`は`YYYY-MM-DD`または`null`である。Provider schemaの`due_date`をBackendでValidation後に`due_at`へ写し、時刻/端末Timezoneを推測して付けない。`POST /todos`にもUserが確認・編集した`due_at`を渡す。全文翻訳の本文はこのResponseに含めない。

`category`と`candidates[].category`は`KRL-DATA-001` §4.0の7 codeだけを許可する。Providerの`kuralife-ai-result-v2`を検証し、旧v1や未知codeは成功結果として返さない。`unknown`でもReviewを続けられ、Userが確認・修正したCategoryをToDoへ保存する。

原文が完全な令和日付の場合は`KRL-AI-001`の正規化・原文照合後の値だけを`due_at`に採用する。欠損、無効な暦日、変換不一致または期限かどうか不明な日付は`null`とし、`warnings[]`に確認理由を含める。UserはReviewで日付を確認・編集できる。ResponseやToDoには時刻を補完しない。

#### API-DOC-005 - Full translation

`POST /api/v1/analysis-sessions/{id}/translation`

- Owner本人の`result`状態で、Session期限内に`MOD-AI-001`を開いた場合だけ受け付ける。Requestの言語指定は使わず、Sessionに保存された`explanation_language`を使用する。`ja_simple`はやさしい日本語、原文の`document_language`は`ja`である。
- 初回または明示的なTranslation Retryは同じ順序の一時Pageを使ってProviderを呼ぶ。送信したRequestは成功/失敗を問わず既存の5回/User/JST日のQuotaとGlobal limitに含める。解析Retry `API-DOC-003`の回数は増やさない。
- Backendは`KRL-AI-001` §6.6の翻訳専用schemaを検証し、全Pageが揃った場合だけ`200 OK`で`status: available`、`original_text`、`full_translation`、`explanation_language`、`page_count`、`expires_at`を返す。Page区切りと順序を保つ。翻訳途中や欠落を完成した全文として返さない。

| `data`のField | Type / Rule |
|---|---|
| `status` | `available`。全Pageの検証成功時だけ返す。 |
| `original_text` | String。原文をPage順に連結し、Page境界を残す。 |
| `full_translation` | String。選択言語の翻訳を同じPage順で連結する。 |
| `explanation_language` | Sessionの`ja_simple/vi/my/ne/id/km`。 |
| `page_count` | Integer。SessionのPage数と一致する。 |
| `expires_at` | Sessionの有効期限。既存の5分TTLを延長しない。 |

- 成功した翻訳はSession期限までprivateなTransient領域に置き、再表示はProviderを再呼出しせず返す。通信Retryは同じ`Idempotency-Key`の結果を再利用する。明示的に失敗後再試行する場合は新しいKeyを用いる。Raw document/prompt/provider responseは長期保存やLogへ出さない。
- 翻訳失敗は`502 TRANSLATION_UNAVAILABLE`で、元の解析Result、短い説明およびCandidateを維持する。ModalはRetryまたはCloseを表示する。期限切れは`410 ANALYSIS_EXPIRED`、非`result`状態は`409 ANALYSIS_NOT_READY`、Quota不足は`429 AI_DAILY_LIMIT_REACHED`とし、Providerを呼ばない。

#### API-AI-QUOTA-001 - Quota

`GET /api/v1/ai/quota`

| Field | 内容 |
|---|---|
| `daily_limit` | Production gateの値は5 provider requests/User/day。local/device testing期間はquota enforcementを延期する。 |
| `used` / `remaining` | Backend counterの値。 |
| `reset_at` | `Asia/Tokyo`の次回00:00。 |

Quality `NG`、Production quota超過、Providerへ送信する前のValidation ErrorはQuotaを消費しない。Providerへ送信したRequestはSuccess/Errorに関係なく1回として数える。local/device testingではこのQuota enforcementを適用しない。Backendに`AI_GLOBAL_DAILY_LIMIT`と`AI_ENABLED`を設け、費用またはPrivacy問題がある場合は全体停止できるようにする。Production quota enforcementは後続のrelease gateで有効化する。

### 6.4 Invoice image・Notification・Account

#### API-PROFILE-001 / 002

`GET /api/v1/me`のUser summaryは`display_name`と`ui_language`を返す。`PATCH /api/v1/me`は両fieldを独立して更新し、省略fieldは維持する。`display_name`はStringまたは`null`で、`null`/空白だけなら`NULL`へ、非空値はTrim後1-80文字へ正規化する。`ui_language`は`auto/ja/vi/my/ne/id/km`のいずれかで、`auto`はDevice localeに追従する。従来のProfile初期値`ja`は移行時に`auto`へ変更する。AI説明言語`ja_simple/vi/my/ne/id/km`とは別項目で、UIの日本語codeは`ja`を使用する。UI languageの有効値以外は422とする。

#### API-IMG-001 - Invoice image

`POST /api/v1/todos/{id}/invoice-image`

- ToDo保存後だけ呼び出す。
- Userが保存を選択した場合だけUploadする。
- `payment_record_id`は任意。ただしDashboardの特定Payment行へ画像を表示する場合は`API-TODO-001`が返したRecord IDを渡し、Backendが同じOwner/ToDoへのLinkを検証する。MVPでは一Recordに有効な保存済み画像は最大1件。Responseは`invoice_image_id`、`payment_record_id`、`invoice_image_status`を返し、signed URLは含めない。
- StorageはSupabase Storageのprivate bucketを使用する。Storage keyやPublic URLをMobileへ返さない。
- Upload ErrorはToDoをRollbackせず、`invoice_image_status: failed`としてdetailからRetryする。
- DashboardからInvoice image Retryを実行しない。

#### API-IMG-002 - Invoice image表示URL

`GET /api/v1/invoice-images/{id}/view-url`

- Laravelが認証UserとImageのOwner、ToDoが有効であること、Imageの`status=saved`とObject参照を確認する。別UserのIDや削除済みImageは`404 RESOURCE_NOT_FOUND`、保存前/失敗中は`409 IMAGE_NOT_READY`。Dashboardは`API-HOME-002`の`invoice_image_id`で要求し、ToDo detailも同じImage IDを使う。
- 確認後にPrivate Objectのsigned URLを要求時だけ発行し、TTLを300秒（5分）にする。`200 OK`は`invoice_image_id`、`signed_url`、`expires_at`を返し、`Cache-Control: no-store`を指定する。URLとStorage keyをDB、App/Server log、Analyticsに保存しない。
- Imageを再表示する時、またはURL期限切れでLoadに失敗した時は同じEndpointを再要求して新しいURLを取得する。List/Payment expandの時点で先にURLを発行しない。Objectがない場合は`404 RESOURCE_NOT_FOUND`としてURLを発行せず、画像なし状態へ戻す。MobileはURLを永続Cacheに保存せず、Preview Close/Logout時に表示Stateから破棄する。既に発行したURLは個別に取り消せないため、LogoutやRecord削除で即時無効になったとは表示しない。

#### API-NOTIF-001 / 002

`GET/PATCH /api/v1/me/notification-settings`

`GET`は`app_notification_enabled`、有効Ruleの`lead_days: [3,1]`と09:00 `Asia/Tokyo`の表示情報を返す。現在端末のOS PermissionはMobileがOSから読み取り、ServerのApp設定と別表示する。`PATCH`はOwnerの`app_notification_enabled`だけをBooleanで更新し、成功後は未送信/Retry待ちDeliveryを再評価する。OFFならCancel、ONなら未来の予定だけ対象にする。MVPではRule日数をこのAPIから編集しない。初期App設定はONだが、OS PermissionとTokenがない間は送信しない。App settingはToDoのopt-in設定とは別のMaster switchである。

保存成功後のMobile triggerは、手動ToDo、通常Candidate、ToDoを1件以上含むpartial Candidate、またはTask Planに限定する。failureとToDo 0件のpartialではPermission Promptを行わない。Promptの既実施状態はUser + Installation単位で保持し、後続saveはPromptなしでPermission/Token/Device状態を同期する。Permission取得、Token取得、Device APIの失敗は、成功済みのsaveまたはnavigationをBlockしない。`undetermined`/`unavailable`はClient側で保持し、`denied`として送信しない。

#### API-NOTIF-003 / 004 - Device token lifecycle

- `POST /api/v1/me/devices`：認証済みUserが`installation_key`（端末InstallationごとのRandom ID）、`platform: ios|android`、`os_permission_status: granted|provisional|denied`、許可時の`push_token`を送る。`granted/provisional`にはTokenが必須。`denied`は`push_token`を送らず、Serverは同じUser + Installationの有効DeviceをRevokeし、Tokenを保持しない。Serverは`installation_key`をHash化し、Tokenを暗号化保存、比較用にKeyed HMACを保存する。User + InstallationでUpsertして`device_id`を返し、Token Refresh/App復帰時に`token_updated_at`とPermissionを更新する。TokenをResponse/Logへ返さない。
- 別Userが同じTokenを登録した場合は旧Ownerの有効Deviceを先にRevokeする。Token/Installationが不正なら`422 VALIDATION_ERROR`。MobileはLogout/Account切替前に`DELETE /api/v1/me/devices/{id}`を呼び、SDK側の登録も無効化する。ServerはOwner IDのみRevokeして`204`を返す。他Userまたは存在しないIDは`404 RESOURCE_NOT_FOUND`。Network ErrorでServer Revokeが未確認ならSuccessと推測せず、次回同期時に再試行する。現在のSDK VersionでToken APIかInstallation ID APIのどちらを使うかはNative実装時に確認する。
- iOSはAPNs連携、Android API 33以降は`POST_NOTIFICATIONS`を考慮する。`@react-native-firebase/app`と`@react-native-firebase/messaging`のNative設定と実機疎通はImplementation gateで検証する。Permission拒否/取消はToDo管理を止めず、ProfileにはOS状態とApp設定を別々に示す。

#### JOB-NOTIF-001 / 002 - 期限通知の生成・FCM送信

- `JOB-NOTIF-001`はServerが09:00 `Asia/Tokyo`に起動し、`due_at - 3日`または`due_at - 1日`が当日のToDoだけを対象にする。`scheduled_at`はそのJST 09:00のUTC時刻を保存する。09:00後に新規保存/期限変更したToDoの当日分は遡って送らない。未期限/Completed/Deleted/過期、App OFF、Rule OFF、OS Permissionなし、Revoke済み/Tokenなしは送信対象外。ToDo・Rule・Device・予定時刻のUniqueで二重Job起動時も一件だけ作成する。予定日を過ぎた未送信分は翌日に送らない。過期ToDoは画面の警告だけにする。
- `JOB-NOTIF-002`はDeliveryを一件ずつ原子的にClaimし、各試行の直前にToDoの期限/状態、Rule、App設定、Device Owner/Permission/Tokenを再確認する。期限変更、完了、削除、設定OFF、Device Revoke時の未送信・Retry待ちを`cancelled`にする。`PATCH /todos/{id}`の期限変更と`POST /todos/{id}/complete`/`DELETE /todos/{id}`は同じCancel/再計算を起動し、新期限の未来の3日/1日の予定だけ次回対象にする。FCM Request開始と状態変更が競合した場合、既に受理されたPushは取消不能なので、Tap時に最新ToDoを再取得する。Worker異常終了で`sending`に残った行は`unknown`へ移し、自動再送しない。
- Laravel BackendからFCM HTTP v1へService Account由来の短命OAuth Tokenで送る。FCMの`200` + Message IDで`status=accepted`と`sent_at`を記録するが、これは端末表示の証拠ではない。Push本文は`ToDo「<title>」の期限は<due_date>です。`とする。`<due_date>`はToDoの`due_at`を`Asia/Tokyo`の表示日付に変換した値であり、DB/APIのField名は`due_at`のままとする。金額、書類原文、画像、Payment詳細を含めない。Data payloadは`todo_id`だけとし、Tap時はOwner APIから最新ToDoを取得する。FCM保持期限は予定JST日の23:59:59までに設定する。
- 明示的な一時Error（429/500/503）は`Retry-After`を優先し、なければ1分以上からの指数Backoff + Jitterで同じ予定JST日内に合計最大3試行する。`UNREGISTERED`はTokenをRevokeして再送しない。`INVALID_ARGUMENT`はPayload妥当性を確認し、妥当な時だけToken無効として扱う。Credential/設定Errorは`failed`として運用確認に回す。Request Timeoutなど受理の有無が不明な場合は`unknown`で自動再送しない。`accepted`をDevice到達と表示しない。

#### API-ACCOUNT-001

`DELETE /api/v1/me`

`MOD-AUTH-001`でConfirm後だけ実行する。SuccessではSessionを無効化しLoginへ戻る。ToDo、Invoice imageおよびAccount関連データの削除は同じDeletion jobで扱う。

### Stage 3 implementation contract

Stage 3 uses the existing `/api/v1` envelope and Sanctum ownership boundary.

- `POST /todos` is the manual durable ToDo creation endpoint for Stage 3. AI Candidate save is deferred until the analysis/session dependency exists and is not implemented here.
- ToDo list supports `view=all|overdue|due_soon|completed`, `sort=due_at_asc|importance_desc|created_at_desc`, and pagination with a maximum of 20 records per page. `due_at` is date-only; `due_soon` means today through today + 3 days in `Asia/Tokyo`.
- ToDo completion is `POST /todos/{id}/complete` and is idempotent. Reopen is not exposed because the current confirmed API contract has no reopen transition. Delete is soft delete and unlinks Payment records in the same transaction; history remains.
- Manual Payment CRUD uses `POST/GET /payment-records`, `GET/PATCH/DELETE /payment-records/{id}`. `billing_month` is `YYYY-MM` at the API boundary and is stored as the first day of that month. Multiple records per month and independent records with `todo_id=null` are allowed.
- Payment state is `unpaid|paid_by_user|unconfirmed`; `paid_by_user` is a user assertion only, never bank verification. `amount_minor` and `currency_code` are stored as exact integer/ISO-4217-style code pairs; Dashboard never mixes currencies.
- `GET /dashboard` returns `priority_summary`, maximum-five `todo_preview` upcoming/overdue lists, and a monthly `payment_summary`. `GET /dashboard/payments` is the paginated monthly history view.

### Stage 5/6 task plan contract

- `POST /api/v1/task-plans` accepts one confirmed `goal` and zero or more selected `subtasks` for a related Task Plan. The server creates `task_plans`, one goal ToDo and selected subtask ToDos in one transaction. An independent AI task is not forced into a Task Plan and uses the normal confirmed ToDo save flow.
- The request requires an `Idempotency-Key`. Repeating the same key for the same User returns the existing plan and does not create duplicate ToDos.
- `task_plan_id`, `parent_todo_id`, `role` (`goal|subtask|standalone`), `sort_order`, nullable `source_page_no` and `important_note` preserve the relationship and source context. A user-added subtask may have `source_page_no: null`; the API must not invent a page number. Raw images, raw prompt and original extracted text are not saved in the durable plan.
- The document deadline is date-only and must match the goal deadline. A subtask deadline may be null or must be today through the document deadline; a goal/source deadline is not editable in the Candidate Review.
- `GET /api/v1/task-plans/{id}` is owner-only and returns the goal, subtasks and completed/total progress. Completing a subtask does not automatically claim that the goal is completed.
- Notification scheduling remains deferred to Stage 7; this contract only preserves the dates and relationship needed later.

### Stage 2 implementation contract

The current Auth/Profile implementation resolves technical details without
changing the MVP boundary:

- Mobile API authentication is Laravel Sanctum bearer-token authentication.
  Issued tokens have an explicit 30-day `expires_at`; web sessions are not the
  native mobile API authentication boundary.
- Register and profile responses expose only the public user summary
  (`user_id`, normalized `email`, `display_name`, `ui_language`, `account_status`) and the
  access-token fields required at register/login. Password hashes and token
  records are never serialized.
- Validation errors use `422 VALIDATION_ERROR`; duplicate normalized email uses
  `409 EMAIL_ALREADY_EXISTS`; invalid credentials use `401 INVALID_CREDENTIALS`;
  missing/revoked credentials use `401 UNAUTHENTICATED`; expired credentials
  use `401 SESSION_EXPIRED`; five failed credentials in fifteen minutes use
  `429 AUTH_RATE_LIMITED`.
- `DELETE /api/v1/me` remains deferred until the data-lifecycle/account-
  deletion slice. Stage 2 does not expose a success response for deletion.

## 7. Error・復帰仕様

| HTTP | Code | Clientの動作 |
|---:|---|---|
| 400 | `INVALID_REQUEST` | Requestを修正する。自動Retryしない。 |
| 401 | `SESSION_EXPIRED` | Transient dataを削除してLoginへ戻る。 |
| 403 | `FORBIDDEN` | 権限Errorを表示する。 |
| 404 | `RESOURCE_NOT_FOUND` | ListまたはDashboardをReloadする。 |
| 409 | `IMAGE_NOT_READY` | 画像の保存状態を表示し、ToDo detailでUpload Retryを案内する。 |
| 409 | `CONFLICT` / `ANALYSIS_ALREADY_RUNNING` | 二重処理を防ぎ、現在の状態を表示する。 |
| 409/410 | `ANALYSIS_NOT_READY` / `ANALYSIS_EXPIRED` | 翻訳を開始せず、解析待ちまたは再撮影へ案内する。 |
| 413 | `FILE_TOO_LARGE` | 画像を圧縮または再撮影する。 |
| 422 | `VALIDATION_ERROR` / `QUALITY_NG` | FieldまたはQualityを修正する。 |
| 429 | `AI_DAILY_LIMIT_REACHED` / `RETRY_LIMIT` | 当日または同BatchのRetryを停止する。 |
| 502/503 | `AI_PROVIDER_ERROR` / `DEPENDENCY_UNAVAILABLE` | Error表示後、許可されたRetryだけ行う。 |
| 502 | `TRANSLATION_UNAVAILABLE` | 短い説明とCandidateを保持し、Modal内でRetryまたはCloseを表示する。 |

## 8. Privacy・Usage・Lifecycle

- Developmentは`AI_MODE=mock`または匿名化したTest documentを使い、実際の個人情報をGemini Free Tierへ送らない。
- School testでもBackend経由、5回/day/User、usage aggregateのみのLogとする。
- Public release前に、Geminiの現行Quota、Data-use、Retention、費用および契約条件を確認する。Free Tierを本番で個人情報処理する根拠にはしない。
- Gemini Usage logは日付、User reference、model、page数、status、duration等だけを30日保持し、画像、Raw promptおよびPIIを保存しない。
- Transient imageとAI resultはCancel、Logout、Session expired、Background 5分超過またはExpired時にアクセス停止し、`JOB-ANL-PURGE-001`でObjectとmetadataを削除する。Mobileが停止してもServer期限Jobが実行する。
- Account削除時は関連ToDoとInvoice imageも削除し、Public URLを作成しない。
- AI送信前は`FR-SEC-001`のPrivacy Reviewを通過し、User確認済みBatchだけをProviderへ渡す。My Numberの完全Block/Warning、Detector位置、Consent文面およびAudit metadata retentionは`KRL-SEC-001`で`PROPOSED/TBD`。

## 9. Traceability

| Flow / Screen | API | 保存・状態 |
|---|---|---|
| Login / Session | `API-AUTH-001`～`004` | Sessionのみ。未保存Transientは復元しない。 |
| Review → AI → Full translation | `API-DOC-001`～`005` | Analysis/TranslationはTransient。QuotaをBackendで管理する。 |
| AI Candidate → ToDo | `API-TODO-001` | Userが選択したCandidateだけSaved。 |
| Dashboard / Payment | `API-HOME-001`～`002` | Payment recordを統合しない。 |
| ToDo Detail / Image | `API-TODO-003`～`006`、`API-IMG-001` | Image ErrorでもSaved ToDoを保持する。 |
| Profile / Delete | `API-PROFILE-*`、`API-NOTIF-*`、`API-ACCOUNT-001` | Permission拒否でも主要機能をBlockしない。 |
| Payment / Image view | `API-HOME-002`、`API-PAY-001/002`、`API-IMG-001/002` | Record IDごとに操作し、画像URLはOwner確認後に要求時だけ発行する。 |
| Deadline / Notification | `API-NOTIF-001`～`004`、`JOB-NOTIF-001/002` | `FR-NOT-001`の3日前/1日前・09:00 JST、Device別送信、Retry/Cancelを追跡する。 |
| Privacy Review → AI | `API-DOC-001`、`API-DOC-002` | `FR-SEC-001`、`KRL-SEC-001`、Transient privacy status、未確認/BlockのProvider前拒否。 |

## 10. 実装前の確認事項

| No. | 確認内容 | 確認先 |
|---:|---|---|
| 1 | Gemini model ID、現行Free Tier quota、Data-use、Retention | `KRL-AI-001` / Provider確認 |
| 2 | Logical entity、Quota counter、Queue、Purge jobの物理設計 | `KRL-DATA-001` / `KRL-TD-001` / `KRL-INF-001`。Queue driverと運用Parameterは`TBD`。 |
| 3 | Geminiの品質、Latency、Usage量およびTest document | `KRL-TS-001` |
| 4 | FCM/APNs CredentialのProvisioning・Rotation、Native SDK適合性、Pushの運用上限 | Architecture / Operation。Provider/09:00/RetryはB5で決定済み。 |

## 11. チェックリスト

- [ ] MobileがGemini API keyを持っていない。
- [ ] Production gateではBackendが5回/day/UserのQuotaを検査し、Retryも数える。local/device testingでは繰返し検証をQuotaでBlockしない。
- [ ] 同一UserのAnalysisを1件に制限している。
- [ ] Quality `NG`、Session expired、AI Error、Save Errorから復帰できる。
- [ ] 未選択CandidateをToDoに保存しない。
- [ ] Invoice image RetryはToDo detailだけにある。
- [ ] 同月・同種類のPayment recordを統合しない。
- [ ] 通知をDevice別に送信し、FCM受理をDevice到達と誤表示せず、期限変更/完了/削除/設定OFFで未送信分をCancelする。
- [ ] Free Tierで実際の個人情報を使用しない。
- [ ] API Error、Usage logおよびDeletion処理をTest仕様へ追跡できる。

## 12. 改訂履歴

| 0.10 | 2026/11/09 | Stage 2 Authentication/Profile contract: Sanctum bearer token expiry, auth/profile endpoints, error codes, rate-limit boundary and account-deletion deferral. |
| 0.11 | 2026/11/09 | Stage 3 manual ToDo/Payment CRUD, Dashboard summary, date-only due logic, pagination and ownership contract. |
| 0.21 | 2026/11/20 | Profile APIにUI languageの`auto/ja/vi/my/ne/id/km`更新とsummary返却を追加。Device locale追従、旧`ja`初期値移行、AI explanation languageとのcode分離を定義。 |
| 0.9 | 2026/11/06 | `FR-SEC-001`を参照するPrivacy Review request、Backend再検証、Provider前拒否、Privacy traceabilityを追加。検出・Masking・Block範囲は`PROPOSED/TBD`。 |

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | API contractの初版Draft。 |
| 0.2 | 2026/10/30 | Gemini Backend adapter、Quota、Privacy、Retry、ToDo/Image分離および主要API仕様を整理。 |
| 0.3 | 2026/10/30 | MVP modelを`gemini-3.8-flash`に決定し、Structured Outputs利用をAPI ruleへ追加。 |
| 0.4 | 2026/10/30 | Round 1 B1: `queued`開始、Resultの`due_at`、全文翻訳APIと言語CodeをAI Contractへ同期。 |
| 0.5 | 2026/10/30 | Round 1 B3/F05/F10/F12/NEW-01: 7 Category、令和日付、Review終了、任意`display_name`を反映。 |
| 0.6 | 2026/10/30 | Round 1 B4/F11/F13: Payment record個別編集/削除、ToDo Soft Delete時Unlink、Image ID別5分View URLを定義。 |
| 0.7 | 2026/10/30 | Round 1 B5/F03: FCM Device登録、09:00 JSTのDispatch、3回以内Retry、Cancel/OverdueとDelivery状態を定義。 |
| 0.8 | 2026/10/30 | Round 1 B6/NEW-04: 固定5分期限のServer判定、`JOB-ANL-PURGE-001`、Storage障害時の再試行を定義。 |
| 0.12 | 2026/11/12 | Product Owner承認のGoal + Subtask Task Plan、atomic save、Idempotency-Key、owner boundary、deadline validationとprogress readを追加。 |
| 0.13 | 2026/11/12 | AI task outputのstandalone/Task Plan分岐と、User追加Subtaskのnullable `source_page_no`を反映。Task Plan APIは関連Goal package用に限定し、独立Taskを無理にGoalへ変換しない。 |
| 0.14 | 2026/11/13 | Stage 6 Batch 0: local/device testing時のquota enforcement延期（production gateは維持）、同一Sessionのinline Retry、即時cleanupと5分TTL fallbackを同期。 |
| 0.15 | 2026/11/17 | Product Owner決定によりBillsの定期支払Schedule API（API-PAY-003～006）、Owner isolation、月初日Normalize、Invoice image延期を追加。 |
| 0.16 | 2026/11/17 | Payment recordにSchedule linkを追加し、ScheduleのOccurrence、Bills Check、Payment history、支払いToDo完了を同じRecordで同期。 |
| 0.17 | 2026/11/18 | Stage 6 P2D-A: AI Candidateの`payment_detected`、Payment factsの保存、standalone/Task Planのatomic Payment record作成とIdempotency規則を追加。 |
| 0.18 | 2026/11/18 | Stage 6 P2D-B: Billsの未Link Payment提案から、明示的Save後にSchedule作成→元Record Linkを行う二段階処理と非破壊Link失敗を追加。 |
| 0.19 | 2026/11/18 | Stage 7 Batch 7-A: ToDo単位のopt-in通知設定、Task Plan combo一括適用、`[1,3,7]`から最大2件のlead-day validation、通知summaryおよび期限変更/完了/削除Hookを追加。Scheduler/Provider deliveryは未実装。 |
| 0.20 | 2026/11/19 | Challenge確認済みの保存成功後trigger、User+Installation一回Promptと後続silent sync、failure/partial 0の非Prompt、Permission/API非Block、Permission状態のClient保持およびdeniedのTokenなしRevokeを反映。FCM/APNs実送信の完了は宣言しない。 |
