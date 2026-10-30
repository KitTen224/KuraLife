---
document_id: KRL-API-001
document_name: API設計書（Web API）
project_name: KuraLife
version: 0.5
date: 2026/10/30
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
| バージョン | 0.5 |
| 作成日 | 2026/10/30 |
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
| `API-IMG-001` | `POST /todos/{id}/invoice-image` | Invoice image保存・Retry | `MOD-TODO-001` | Yes |
| `API-PROFILE-001` | `GET /me` | Profile取得 | `SCR-PROFILE-001` | Yes |
| `API-PROFILE-002` | `PATCH /me` | Profile更新 | `SCR-PROFILE-001` | Yes |
| `API-NOTIF-001` | `GET /me/notification-settings` | Notification設定取得 | Profile | Yes |
| `API-NOTIF-002` | `PATCH /me/notification-settings` | Notification設定更新 | Profile | Yes |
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
- `POST /api/v1/auth/logout`：現在のTokenをrevokeし、ClientはLocal TokenとTransient dataを削除する。

### 6.2 Dashboard・ToDo・Payment

#### API-HOME-001 - Dashboard

`GET /api/v1/dashboard`

Responseは`priority_summary`、最大5件の`todo_preview`、`payment_summary`およびNotification settingを含む。未確認の`due_at`、`amount`は推測しない。

#### API-HOME-002 - Payment expand

`GET /api/v1/dashboard/payments?billing_month=YYYY-MM&page=1&per_page=20`

同じ月・同じ種類のPayment recordを統合しない。`payment_state`は`unpaid`、`paid_by_user`、`unconfirmed`を区別する。`paid_by_user`は銀行の確認を意味しない。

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
| `payment` | `billing_month`、`issued_at`、`payment_state`。 |
| `invoice_image_requested` | UserがInvoice image保存を選択した場合だけ`true`。 |

Saveは`201 Created`。`Idempotency-Key`によりNetwork Retryで二重保存しない。ToDo保存成功とInvoice image保存失敗は別状態として扱う。

#### API-TODO-002 - 006

- `GET /api/v1/todos`：`view=all|overdue|due_soon|completed`、`sort=due_at_asc|importance_desc|created_at_desc`、最大20件/page。
- `GET /api/v1/todos/{id}`：ToDo detail取得。
- `PATCH /api/v1/todos/{id}`：`title`、`action`、`due_at`、`amount`、`importance`、`payment`を編集する。
- `POST /api/v1/todos/{id}/complete`：Userの完了記録を保存し、未送信Notificationを停止する。
- `DELETE /api/v1/todos/{id}`：Confirm後に削除する。関連Invoice imageも削除する。

### 6.3 AI解析・Gemini API

#### API-DOC-001 - Analysis開始

`POST /api/v1/analysis-sessions`、`multipart/form-data`

| Input | Rule |
|---|---|
| `pages[]` | 1-10ページ、順序を維持する。JPEG/PNG、5 MB/page、30 MB/batch以内。 |
| `explanation_language` | `ja_simple`、`vi`、`my`、`ne`、`id`、`km`。 |
| `quality_warning_acknowledged` | Quality `注意`の場合だけ`true`。Quality `NG`は送信不可。 |
| `client_batch_id` | 二重送信防止用ID。 |

Successは`202 Accepted`で、`analysis_session_id`、`status: queued`、`retry_count: 0`、`quota_remaining`を返す。Queue jobが開始した時に`analyzing`へ遷移する。

#### Gemini利用ルール

- MobileからGeminiを直接呼ばない。Laravelの`AiDocumentAnalyzer` adapterを経由する。
- API keyはBackend secret/envだけに保存し、ResponseやGitに出さない。
- `GEMINI_MODEL_ID`はBackend configとし、MVPの初期値は`gemini-3.8-flash`とする。Mobile APIにモデル名を依存させない。
- Provider requestにはStructured OutputsのJSON schemaを指定し、Laravel側で意味的なValidationも行う。
- GeminiのRaw JSONはMobileへ返さず、KuraLifeの内部schemaに変換する。
- Laravel queueで非同期処理し、Provider timeoutは60秒、Analysis sessionは5分でExpiredにする。
- 同じUserの処理中Analysisは1件だけ。2件目は`409 ANALYSIS_ALREADY_RUNNING`。

#### API-DOC-002 / 003 / 004

- `GET /api/v1/analysis-sessions/{id}`：`queued`、`analyzing`、`result`、`error`、`cancelled`、`expired`を返す。`queued`と`analyzing`はPolling継続、`result`だけReview可能。`completed`はSession Statusとして使わない。
- `POST /api/v1/analysis-sessions/{id}/retry`：同じBatchで1回だけRetryする。RetryもQuotaを1回消費する。
- AI解析Retryが許可された場合、`error -> queued -> analyzing`と遷移する。Active Sessionは`queued`と`analyzing`の両方を含む。
- 2回目のAI Errorでは`AI_REVIEW_REQUIRED`を返し、画像をTransientとして保持してReviewまたはCancelへ戻す。3回目のRetryは不可。
- `DELETE /api/v1/analysis-sessions/{id}`：保存前Confirm、Reviewの「確認を終える」、Logout、Session expiredまたはTimeout時にCandidate、AI result、未保存画像を削除する。保存済みToDoは削除しない。現在のSessionでSave成功したToDoの件数に応じた遷移先はMobileが`KRL-SF-002` §8.2に従い決める。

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
| `daily_limit` | 5 provider requests/User/day。 |
| `used` / `remaining` | Backend counterの値。 |
| `reset_at` | `Asia/Tokyo`の次回00:00。 |

Quality `NG`、Quota超過、Providerへ送信する前のValidation ErrorはQuotaを消費しない。Providerへ送信したRequestはSuccess/Errorに関係なく1回として数える。Backendに`AI_GLOBAL_DAILY_LIMIT`と`AI_ENABLED`を設け、費用またはPrivacy問題がある場合は全体停止できるようにする。

### 6.4 Invoice image・Notification・Account

#### API-PROFILE-001 / 002

`GET/PATCH /api/v1/me`では`display_name`をStringまたは`null`で扱う。`PATCH`で省略した場合は既存値を維持し、`null`または空白だけを指定した場合は`NULL`へ更新する。非空値はTrim後1-80文字でValidationする。Name未設定でもProfile、Dashboard、ToDoを使用できる。`ui_language`とAI説明言語は別項目として扱う。

#### API-IMG-001 - Invoice image

`POST /api/v1/todos/{id}/invoice-image`

- ToDo保存後だけ呼び出す。
- Userが保存を選択した場合だけUploadする。
- StorageはSupabase Storageのprivate bucketを使用し、必要時だけ短いsigned URLを返す。
- Upload ErrorはToDoをRollbackせず、`invoice_image_status: failed`としてdetailからRetryする。
- DashboardからInvoice image Retryを実行しない。

#### API-NOTIF-001 / 002

`GET/PATCH /api/v1/me/notification-settings`

BackendのApp settingとDeviceのOS Permissionを分けて扱う。最初のToDo保存後にPermissionを要求するが、拒否されてもToDoをBlockしない。NotificationはJapan timeで期限3日前と1日前に作成し、`due_at`不明またはCompletedのToDoには作成しない。

#### API-ACCOUNT-001

`DELETE /api/v1/me`

`MOD-AUTH-001`でConfirm後だけ実行する。SuccessではSessionを無効化しLoginへ戻る。ToDo、Invoice imageおよびAccount関連データの削除は同じDeletion jobで扱う。

## 7. Error・復帰仕様

| HTTP | Code | Clientの動作 |
|---:|---|---|
| 400 | `INVALID_REQUEST` | Requestを修正する。自動Retryしない。 |
| 401 | `SESSION_EXPIRED` | Transient dataを削除してLoginへ戻る。 |
| 403 | `FORBIDDEN` | 権限Errorを表示する。 |
| 404 | `RESOURCE_NOT_FOUND` | ListまたはDashboardをReloadする。 |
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
- Transient imageとAI resultはCancel、Logout、Session expired、Background 5分超過またはExpired時に削除する。
- Account削除時は関連ToDoとInvoice imageも削除し、Public URLを作成しない。

## 9. Traceability

| Flow / Screen | API | 保存・状態 |
|---|---|---|
| Login / Session | `API-AUTH-001`～`004` | Sessionのみ。未保存Transientは復元しない。 |
| Review → AI → Full translation | `API-DOC-001`～`005` | Analysis/TranslationはTransient。QuotaをBackendで管理する。 |
| AI Candidate → ToDo | `API-TODO-001` | Userが選択したCandidateだけSaved。 |
| Dashboard / Payment | `API-HOME-001`～`002` | Payment recordを統合しない。 |
| ToDo Detail / Image | `API-TODO-003`～`006`、`API-IMG-001` | Image ErrorでもSaved ToDoを保持する。 |
| Profile / Delete | `API-PROFILE-*`、`API-NOTIF-*`、`API-ACCOUNT-001` | Permission拒否でも主要機能をBlockしない。 |

## 10. 実装前の確認事項

| No. | 確認内容 | 確認先 |
|---:|---|---|
| 1 | Gemini model ID、現行Free Tier quota、Data-use、Retention | `KRL-AI-001` / Provider確認 |
| 2 | Logical entity、Quota counter、Queue、Purge jobの物理設計 | `KRL-DATA-001` / `KRL-TD-001` |
| 3 | Geminiの品質、Latency、Usage量およびTest document | `KRL-TS-001` |
| 4 | Push transport、Secret rotation、Global limitの環境値 | Architecture / Operation |

## 11. チェックリスト

- [ ] MobileがGemini API keyを持っていない。
- [ ] Backendが5回/day/UserのQuotaを検査し、Retryも数える。
- [ ] 同一UserのAnalysisを1件に制限している。
- [ ] Quality `NG`、Session expired、AI Error、Save Errorから復帰できる。
- [ ] 未選択CandidateをToDoに保存しない。
- [ ] Invoice image RetryはToDo detailだけにある。
- [ ] 同月・同種類のPayment recordを統合しない。
- [ ] Free Tierで実際の個人情報を使用しない。
- [ ] API Error、Usage logおよびDeletion処理をTest仕様へ追跡できる。

## 12. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | API contractの初版Draft。 |
| 0.2 | 2026/10/30 | Gemini Backend adapter、Quota、Privacy、Retry、ToDo/Image分離および主要API仕様を整理。 |
| 0.3 | 2026/10/30 | MVP modelを`gemini-3.8-flash`に決定し、Structured Outputs利用をAPI ruleへ追加。 |
| 0.4 | 2026/10/30 | Round 1 B1: `queued`開始、Resultの`due_at`、全文翻訳APIと言語CodeをAI Contractへ同期。 |
| 0.5 | 2026/10/30 | Round 1 B3/F05/F10/F12/NEW-01: 7 Category、令和日付、Review終了、任意`display_name`を反映。 |
