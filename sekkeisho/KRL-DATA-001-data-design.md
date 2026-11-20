---
document_id: KRL-DATA-001
document_name: データ設計書（Logical Data Design）
project_name: KuraLife
version: 1.4
date: 2026/11/20
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - implementation reference
---

# データ設計書（Logical Data Design）

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | データ設計書（Logical Data Design） |
| 文書コード | KRL-DATA-001 |
| バージョン | 1.4 |
| 作成日 | 2026/11/20 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - implementation reference |

## 1. 文書の目的

本書は、KuraLifeのLogical Data Model、データの保存範囲、ライフサイクル、Privacyおよび拡張ルールを定義する。物理型、Migration、Indexの詳細は、次の`KRL-TD-001`で定義する。

## 2. 設計方針

| 方針 | 内容 |
|---|---|
| Durable / Transient | Userが確認したToDo等は保存する。AI解析中の画像、Result、未選択Candidateは一時データとする。 |
| User ownership | 業務データは必ず`user_id`で所有者を確認する。MobileからDBへ直接接続しない。 |
| 拡張性 | UUID、Lookup code、子Table、1:N関係を使用し、列の追加や重複列を減らす。 |
| Payment | `billing_month`、`issued_at`、`due_at`、`paid_at`、`payment_state`を分離する。 |
| 金額 | `amount_minor`と`currency_code`で管理し、Floatや表示用Textで保存しない。 |
| Code | Category、Importance、Notification ruleはMaster/Codeとして管理する。PostgreSQL enumを業務値に使用しない。 |
| JSONB | Provider metadata等の拡張情報だけに使用し、検索・Sortする値は通常Columnにする。 |

## 3. Entity overview

```text
User
 ├─ UserProfile / UserDevice / NotificationSetting / NotificationRule
 ├─ TaskPlan ──< ToDo（Goal ──< Subtask）
 ├─ ToDo ──< InvoiceImage / ToDoEvent / NotificationDelivery
 ├─ PaymentRecord (ToDo link optional) ──< InvoiceImage (Record link optional)
 ├─ AIUsageDaily ─< AIUsageEvent
 └─ AnalysisSession [Transient]
       ├─< AnalysisPage [Transient]
       └─< AnalysisCandidate [Transient] ── 0..1 ToDo
```

| ID | Logical entity | 種別 | 保存期間 | 目的 |
|---|---|---|---|---|
| `TBL-USER-001` | User | Master | Long-term | AccountとOwner。 |
| `TBL-USER-002` | UserProfile | Master | Long-term | Profile、UI language、Timezone。 |
| `TBL-USER-003` | UserDevice | Master | Long-term | Device、Push token、OS Permission。 |
| `TBL-NOTIF-001` | NotificationSetting | Master | Long-term | App notificationのON/OFF。 |
| `TBL-NOTIF-002` | NotificationRule | Master | Long-term | 期限3日前・1日前のRule。 |
| `TBL-CAT-001` | Category | Master | Long-term | MVPの7 codeを本書で定義し、AI/API/UIとDB seedで共有する。 |
| `TBL-IMP-001` | ImportanceLevel | Master | Long-term | `low`、`medium`、`high`、`unknown`。 |
| `TBL-ANL-001` | AnalysisSession | Transient | 最大5分 | AI処理の状態。 |
| `TBL-ANL-002` | AnalysisPage | Transient | Session中 | Page順と一時画像参照。 |
| `TBL-ANL-003` | AnalysisCandidate | Transient | Save/Discardまで | Userが選択するAI Candidate。 |
| `TBL-TASK-001` | TaskPlan | Transaction | Long-term | AI書類から保存した目標とSubtaskのまとまり。Document importanceと主期限を保持する。 |
| `TBL-TODO-001` | ToDo | Transaction | Long-term | Userが確認して保存したTask。 |
| `TBL-PAY-001` | PaymentRecord | Transaction | Long-term | Payment historyの個別Record。 |
| `TBL-IMG-001` | InvoiceImage | Transaction | Userが保存した期間 | Private Storageの画像metadata。 |
| `TBL-TODO-002` | ToDoEvent | Transaction | Policyによる | ToDoの変更・完了History。 |
| `TBL-NOTIF-003` | NotificationDelivery | Transaction | 短期保存 | Notificationの送信管理。 |
| `TBL-AI-001` | AIUsageDaily | Operation | 30日 | UserごとのAI quota counter。 |
| `TBL-AI-002` | AIUsageEvent | Operation | 30日 | Usage、Error、Latencyの確認。 |

## 4. Core Table specification

### 4.0 Category master（`TBL-CAT-001`）

| code | label_ja | 対象 |
|---|---|---|
| `administrative` | 行政 | 行政関係の書類 |
| `insurance` | 保険 | 保険関係の書類 |
| `tax` | 税金 | 税金関係の書類 |
| `housing` | 住居・家賃 | 住居・家賃関係の書類 |
| `utility` | 公共料金 | 電気・ガス・水道などの請求書類 |
| `school` | 学校関係 | 学校関係の書類 |
| `unknown` | 分類不明 | 根拠不足、判定不能 |

`administrative`、`insurance`、`tax`は統合しない。AI分類が不確かな場合は`unknown`とし、異なる既知Categoryへ推測して押し込まない。DocumentとCandidateのCategory、および保存されたToDo/Payment recordの`category_code`は同じMaster codeを参照する。UserがReviewで修正したCategoryを保存し、元のAI分類に自動で戻さない。

### 4.1 User / Profile / Notification

| Entity | 主な項目 | 関係・ルール |
|---|---|---|
| User | `user_id`, `email_normalized`, `account_status`, timestamps | `account_status`: `active`、`deletion_requested`、`deleting`、`deleted`。Password/TokenはAuth管理。 |
| UserProfile | `user_id`, `display_name`, `ui_language`, `timezone` | Userと1:1。`display_name`は任意・NULL可。登録時に未入力でもProfile行を作成する。`ui_language=auto`はDevice locale追従、または`ja/vi/my/ne/id/km`を指定する。AI explanation languageとは分離する。 |
| UserDevice | `device_id`, `user_id`, `device_key_hash`, `platform`, encrypted `push_token`, `push_token_hash`, `os_permission_status`, `token_updated_at`, `last_seen_at`, `revoked_at` | User 1:N。Tokenは暗号化し、比較用HashはKeyed HMAC。OS PermissionはApp設定と分離する。同一Tokenの有効Ownerを一人に限定する。 |
| NotificationSetting | `user_id`, `app_notification_enabled` | Userと1:1。MVP初期値はONだが、OS Permissionを得るまでは送信しない。Permission拒否でもToDoをBlockしない。 |
| NotificationRule | `rule_id`, `user_id`, `rule_code`, `lead_days`, `enabled` | User 1:N。MVPは3日・1日を有効にSeedし、ProfileではApp全体のON/OFFを操作する。追加日数は本Batchで増やさない。 |

Stage 2 implementation uses the existing Laravel foundation's integer
`users.id` and matching `user_profiles.user_id` foreign key so additive
migrations do not rewrite the already-running local schema. UUID alignment for
a new production schema remains a pre-cloud migration decision. The API still
uses `user_id` as an opaque response value and enforces ownership server-side.

### Stage 3 implementation contract

The local Stage 3 schema adds `categories`, `importance_levels`, `todos`,
`todo_events` and `payment_records` using the existing integer `users.id`
compatibility shape. ToDo `due_at` is a date-only value with no fabricated time;
overdue and due-soon calculations use the server `Asia/Tokyo` calendar date.
ToDo deletion is soft delete plus transactional Payment unlink. Payment records
remain durable, may be unlinked, may repeat in the same month, and use
`amount_minor` plus `currency_code` without cross-currency aggregation. Account
deletion, InvoiceImage, NotificationDelivery and AI Candidate persistence remain
outside Stage 3.

### 4.2 Analysis transient data

| Entity | 主な項目 | ルール |
|---|---|---|
| AnalysisSession | `analysis_session_id`, `user_id`, `status`, `privacy_review_status`, `redaction_applied`, `explanation_language`, `retry_count`, `translation_result_ref`, `expires_at` | `privacy_review_status`は`required/confirmed/blocked`のTransient metadata。`redaction_applied`は実際に適用した場合だけ`true`。いずれもSessionと同じ5分LifecycleでPurgeし、Raw PII、検出座標、Raw labelをDurable保存しない。その他は`queued`、`analyzing`、`result`、`error`、`cancelled`、`expired`。 |
| AnalysisPage | `analysis_page_id`, `analysis_session_id`, `page_no`, `temporary_object_ref`, `quality_status` | 1-10 page、順序を維持。Public URLやDB BLOBを作らない。 |
| AnalysisCandidate | `candidate_id`, `analysis_session_id`, `candidate_key`, `role`, `parent_candidate_key`, `sort_order`, `title`, `action`, `important_note`, `category_code`, `importance_code`, `due_at`, `amount_minor`, `source_page_no nullable`, `save_status`, `saved_todo_id` | Independent actionは`standalone`、関連する複数ActionはGoal + Subtask package。`sort_order`はAI提案順とUserの並べ替え順を保持する。Session期限または終了時にCandidate行を削除する。SaveされたTaskPlan/ToDoは独立して保持する。 |

AIを表示しただけではDurable dataを作成しない。Cancel、Logout、Session expired、Background 5分超過またはExpired時にPurgeする。AI Errorが2回目になった場合はReviewのため画像を一時保持し、同一Batchの3回目Retryは許可しない。

Providerの`candidates[].due_date`はBackendで検証後、AnalysisCandidate/API/ToDoの`due_at`へ日付のみで写す。未確認値は`null`とし、時刻やDevice Timezoneを補完しない。全文翻訳の原文/翻訳文はCandidateやToDoへ保存せず、同じSessionに紐づく暗号化Private Transient Objectとして最大`expires_at`まで保持する。Account削除やSession Purgeの対象に含める。

### 4.3 ToDo / Payment / Invoice image

| Entity | 主な項目 | ルール |
|---|---|---|
| TaskPlan | `task_plan_id`, `user_id`, `title`, `document_type_code`, `document_importance_code`, `due_at`, `status_code`, `created_from`, `idempotency_key` | User 1:N。関連Actionを保存する場合だけGoalと選択Subtaskを同じTransactionで作る。独立Actionは通常のstandalone ToDoとして保存し、TaskPlanを強制しない。Raw image/original textは持たない。 |
| ToDo | `todo_id`, `user_id`, `task_plan_id nullable`, `parent_todo_id nullable`, `role`, `sort_order`, `source_page_no`, `title`, `action`, `important_note`, `category_code`, `importance_code`, `due_at`, `amount_minor`, `currency_code`, `status_code`, `completed_at`, `created_from` | `standalone`、`goal`、`subtask`。GoalはSubtaskの親、SubtaskはGoalと同じTaskPlanを参照する。Goalの主期限は固定し、Subtaskの期限は今日〜主期限内。 |
| PaymentRecord | `payment_record_id`, `user_id`, `todo_id nullable`, `record_title`, `category_code`, `billing_month nullable`, `issued_at`, `due_at`, `paid_at`, `payment_state`, amount | `unpaid`、`paid_by_user`、`unconfirmed`。同月・同種類を統合しない。対象月が読めない場合は未確認のまま保持し、ToDoを通常削除してもRecordを残す。 |
| InvoiceImage | `invoice_image_id`, `user_id`, `todo_id`, `payment_record_id nullable`, `storage_key`, `status`, `content_type`, `byte_size`, `checksum`, timestamps | `pending`、`saved`、`failed`、`deleted`。ToDoが所有し、Payment recordとのLinkはDashboardで正しい行の画像を選ぶための任意参照。Supabase Storage private bucketを使用する。 |
| ToDoEvent | `todo_event_id`, `todo_id`, `user_id`, `event_type`, `event_at`, `metadata` | Historyを列追加で増やさずEventで拡張する。 |

ToDo保存とInvoice image保存は別Lifecycleとする。Image保存ErrorでもToDoはRollbackしない。RetryはToDo detailからだけ行う。

#### PaymentRecordとInvoiceImageのLifecycle（B4）

- Userが確認したPayment情報から作成したRecordは`payment_record_id`で個別に識別する。同じ`billing_month`・CategoryのRecordを統合せず、`todo_id = NULL`のRecordも履歴に表示する。編集・削除は必ずRecord IDとUser ownershipで対象を一件に限定する。
- Recordの`record_title`、`category_code`、`billing_month`、`issued_at`、`due_at`、`paid_at`、`payment_state`、`amount_minor`を個別に編集できる。日付・金額が不明なら`NULL`を許し、銀行確認とみなさない。Recordの編集は紐付くToDoの`due_at`やNotificationを自動変更しない。ToDoの期限を変える場合は既存のToDo編集を使う。
- `billing_month`が不明なRecordは月を推測せず`NULL`で保持し、Dashboardの「対象月未確認」に表示する。`paid_at`はUserが記録した日だけを入れる。`unpaid/unconfirmed`の時は`paid_at=NULL`、`paid_by_user`の時だけ記録日を任意で保持できる。状態を戻す編集では`paid_at`を明示的に空欄にして整合性を確認する。
- UserがToDoを通常削除する時は、ToDoの`deleted_at`を設定する同じDB Transactionで紐付くRecordの`todo_id`を`NULL`にする。FKの`ON DELETE SET NULL`は物理削除時の保護であり、Soft Delete時には自動実行されない。Recordは残し、ToDoに紐付くInvoiceImageは既存の削除Policyに従ってObjectとMetadataを削除する。
- UserがPayment recordを単独で削除する時はConfirm後にそのRecordだけをHard Deleteする。紐付くToDo、他のRecord、ToDoの完了履歴は残す。画像の`payment_record_id`は`NULL`へ外し、画像自体はToDoに残す。新たなSoft Delete保持期間は設けない。
- InvoiceImageは常にOwnerのToDoを参照し、Payment recordの行に画像を表示する場合だけ同じOwner/ToDoの`payment_record_id`も保持する。MVPでは一つのPayment recordにつき有効な保存済み画像は最大1件。Record未リンクまたはToDo削除後の行には画像Buttonを表示しない。
- Private Storageの`storage_key`だけを保存し、signed URLはDB・Logに保存しない。Userが画像を開く時だけOwnerと保存状態を確認してTTL 5分のURLを発行する。期限切れ後の再表示は同じImage IDで新しいURLを取得する。

### 4.4 Notification / AI usage

| Entity | 主な項目 | ルール |
|---|---|---|
| NotificationDelivery | `notification_delivery_id`, `user_id`, `todo_id`, `rule_id`, `device_id`, `scheduled_at`, `sent_at`, `status`, `attempt_count`, `next_attempt_at`, `provider_message_id`, `error_code` | ToDo・Rule・09:00 JSTの予定時刻・Deviceごとに一件。`sent_at`はFCM受理時刻であり、端末表示時刻ではない。 |
| AIUsageDaily | `user_id`, `jst_date`, `request_count`, `success_count`, `error_count`, `last_request_at`, `model_id` | `user_id + jst_date`を一意とし、5 provider requests/User/dayを管理する。 |
| AIUsageEvent | user reference、model、page数、status、duration、error code | 最大30日。画像、Raw prompt、PIIは保存しない。 |

#### Notification delivery lifecycle（B5）

- FCMをiOS/Android共通Gatewayとし、iOSではAPNs連携が必要。BackendはFCM HTTP v1へServer側の短命OAuth credentialで送信する。Service Account秘密鍵、Push token、Authorization headerはMobile bundle・API Response・Logに出さない。`@react-native-firebase/app`と`@react-native-firebase/messaging`はReact Native側の実装候補としてD2で承認済みだが、Native project/実機適合性は実装時に検証する。
- 手動ToDo、通常Candidate、ToDoを1件以上含むpartial Candidate、Task Planの保存成功後だけOS Permissionを要求する。failureまたはToDo 0件のpartialではPromptしない。Prompt済み状態はUser + Installation単位で保持し、後続saveではPromptなしでPermission/Token/Device状態を同期する。Permission/API失敗はsave/navigationをBlockせず、`undetermined`/`unavailable`はClient側に保持する。OS Permissionが`granted`/`provisional`のときだけPush tokenを付けてDeviceを登録し、`denied`はTokenなしで同期してBackendにRevokeさせる。Token取得時・Refresh時・App復帰時にOwnerとPermissionを更新する。Logout、Account切替、Token無効判定では旧DeviceをRevokeする。同じTokenが別Userで登録された場合、旧Ownerの有効Deviceを無効化してから新Ownerへ関連付ける。Permission拒否・App setting OFFでもToDoを使える。
- `denied`の同期はTokenなしで行い、Backendは同じUser + Installationの有効DeviceをRevokeしてTokenを保持しない。`undetermined`/`unavailable`を`denied`として保存しない。
- `due_at`がある未完了・未削除ToDoの3日前と1日前、`Asia/Tokyo`の09:00を`scheduled_at`としてUTC保存する。Schedulerはその時刻に有効なRule・App設定・OS Permission・Tokenを確認してDevice単位のDeliveryを作る。09:00後に新規作成または期限変更したToDoの当日分は遡ってPushせず、未来の予定だけ対象にする。`due_at`未確認、期限超過、Completed、Deletedでは作らない。過期はDashboard/ToDoの警告だけでPushしない。予定日を過ぎた通知は後日送らない。
- 送信直前にToDoの状態/期限、Rule、App設定、Device Owner/Permission/Revocationを再確認する。期限変更、完了、削除、設定OFFまたはDevice無効化で未送信・Retry待ちのDeliveryを`cancelled`にする。新しい期限の未来の予定だけ再計算し、過去の09:00分を推測して再送しない。既にFCMに受理されたPushは取り消せない。
- Delivery状態は`queued -> sending -> accepted`、明示的な一時Errorなら`retry_wait -> sending`（合計最大3試行）、恒久Errorなら`failed`、送信前に対象外なら`cancelled`、Timeoutなど受理結果が不明なら`unknown`とする。`accepted`はFCMの受理であり端末到達の証拠ではない。`unknown`とWorker異常終了後に残った`sending`は受理済みの可能性があるため自動再送しない。
- 一時ErrorのRetryは同じJST予定日内だけ。FCMの`Retry-After`を優先し、なければ指数Backoff（初回待ち最低1分、Jitterあり）を使う。Token無効はDeviceをRevokeして再送しない。FCMに渡す有効期間は予定JST日の23:59:59までとし、遅延した古いPushを翌日へ持ち越さない。Push本文は確認済みのToDo名と期限のみとし、金額・書類原文・画像・Payment情報を含めない。

## 5. Relationship・Constraint

| Relationship | Cardinality | Constraint |
|---|---:|---|
| User - ToDo | 1:N | ToDoは必ずUserを持つ。 |
| User - PaymentRecord | 1:N | 月・種類によるUnique制約を作らない。 |
| ToDo - PaymentRecord | 1:N / 0:N | 未リンクRecordを許可する。通常ToDo削除時はDB Transactionで`todo_id=NULL`にする。 |
| ToDo - InvoiceImage | 1:N | MVP UIは1枚でもModelは複数を許可する。 |
| PaymentRecord - InvoiceImage | 0:1（MVPの有効画像） | Image側に任意FK。Record削除時はFKだけ外し、ToDo所有のImageは残す。 |
| ToDo - ToDoEvent | 1:N | Create、Update、Complete、Deleteを記録する。 |
| ToDo/Rule/Device - NotificationDelivery | 1:N | 同じ予定時刻とDeviceの重複を防ぐ。送信前は最新ToDo/Permission/設定を確認する。 |
| AnalysisSession - Page/Candidate | 1:N | Page順、Candidate選択状態を保持する。 |
| AnalysisCandidate - ToDo | 0..1:1 | Save時だけlinkする。 |
| User - AIUsageDaily | 1:N | `user_id + jst_date`をUniqueにする。 |

## 6. Data lifecycle・Privacy

### 6.1 Analysis flow

```text
Created -> Analyzing -> Result -> Candidate Save -> ToDo
                    \-> Error -> Retry once -> Result / Review required
Cancel / Expired / Logout / Background > 5 min -> Purge
```

- Temporary imageは暗号化されたprivate objectとして扱う。
- Raw document、Raw prompt、Provider responseを長期保存しない。
- Privacy Review statusとMasking metadataはTransientに限定し、`privacy_review_status=confirmed`をProvider前の必要条件とする。Detectorの場所、Block/Warning範囲、検出座標を残すかは`KRL-SEC-001`の`PROPOSED/TBD`。
- `FR-SEC-001`のPrivacy Review statusはAnalysisSessionにだけ一時保持し、ToDo/Paymentへ自動伝播させない。
- QuotaはBackendで管理し、Quality `NG`やProvider送信前のErrorは回数に含めない。
- Providerへ送信したRequestはSuccess/Errorを問わず1回と数え、Retryも1回と数える。

#### Server-side transient purge（B6/NEW-04）

- `expires_at = created_at + 5分`をSession作成時に固定する。すべてのRead、Candidate Save、翻訳、Queue開始・結果保存の直前にServer時刻で期限とTerminal状態を検査し、期限後のTransient参照/再生成を拒否する。開始済みProvider requestの外部処理を取り消せるとは扱わず、期限後の結果を保存しない。
- Cancel、Review終了、Logout、Account削除要求ではServerでSessionを即時Terminalにし、未保存CandidateとResultをアクセス不能にする。MobileがKill/Offlineで通知できなくても、Serverの期限Jobが対象を拾う。Background 5分超過のLocal破棄は補助でありServer削除の前提にしない。
- `JOB-ANL-PURGE-001`は期限到来SessionとTerminal Sessionを継続的に走査し、`analysis_pages.temporary_object_key`とSessionの翻訳Object参照を使ってPrivate Storage APIでObject削除を確認する。DBのStorage metadata行だけ先に消してObjectを孤立させない。Object不在は再実行時の完了として扱い、削除確認後にPage/Session metadataをHard Deleteする。Candidate/Resultの内容はTerminal化時に破棄し、Object削除失敗時もAPIから読めない。
- Storage失敗・Worker停止時はObject keyを含む最小限のTerminal metadataを残し、Server Jobが再試行・運用Alertする。LogにはSession ID、処理時刻、Error codeだけを残し、Object key、画像、翻訳文、PIIは出さない。期限からの物理削除遅延を監視し、5分以内の物理消去を未検証のまま保証しない。
- PurgeとCandidate Saveは同じSessionを排他確認し、先にCommitされたSaveだけをDurable ToDoとして残す。Purgeの再実行やAccount削除は保存済みToDo/Paymentを通常Session Purgeの対象にしない。Account削除では全Transient Objectの削除確認前に参照metadataを失わない。

### 6.2 Account deletion

1. UserがDelete ModalでConfirmする。
2. Sessionをrevokeし、Accountを`deleting`にする。
3. Profile、Device、Notification、ToDo、Payment、Invoice image、Transient dataを削除する。
4. Userに紐づくUsage eventを削除する。匿名Aggregateが必要な場合はUserを再識別できない形にする。
5. 暗号化Backupは最大7日で期限切れにする。BackupからAppへデータを返さない。

### 6.3 Access control

- MobileはLaravel APIだけを利用し、Supabase service keyとDB credentialを持たない。
- Laravelは全ResourceでUser ownershipを確認する。
- Invoice imageはprivate bucket、Owner確認後に開く時だけTTL 5分のsigned URLを発行する。URL自体は保存・Log出力しない。
- LogにPassword、Token、Gemini key、Raw image、Raw prompt、PIIを出力しない。
- DevelopmentはMockまたは匿名化Documentを使用し、Gemini Free Tierで実際の個人情報を処理しない。
- Privacy ReviewはUX/contract gateであり、Backend Owner check、Private Storage、Purgeを置き換えない。Notificationには原文、画像、識別番号、金額などのSensitive dataを入れない。

## 7. 拡張性ルール

- Category、Importance、Notification ruleはMaster/child tableで追加する。
- Payment、Invoice image、Notification deliveryは1:Nにし、固定列の追加を避ける。
- `metadata`は小さな補足情報だけに使い、業務検索項目をJSONBへ隠さない。
- `due_at`、`amount_minor`、AI分類が不明の場合は`null`または`unknown`とし、推測値を保存しない。
- 物理Indexは`user_id + status + due_at`、`user_id + billing_month`、`expires_at`、`user_id + jst_date`を基本候補とする。

## 8. 次の物理設計へ渡す項目

| No. | 内容 | 次資料 |
|---:|---|---|
| 1 | PostgreSQL type、PK/FK、NOT NULL、CHECK、Unique | `KRL-TD-001` |
| 2 | Category/Importance/NotificationRuleのSeed | `KRL-TD-001` |
| 3 | Queue、Cache、Purge Scheduler、Backup | `KRL-INF-001`。TopologyはB6で定義、具体Parameterは`TBD`。 |
| 4 | Supabase role、RLS、Laravel service credential | Security / Architecture |
| 5 | Cascade delete、Quota、RestoreのTest | `KRL-TS-001` |

## 9. チェックリスト

- [ ] Durable/Transient、Candidate/ToDoの境界が明確である。
- [ ] Paymentの月・発行日・期限・支払日・状態を分離し、同月・同種類を統合していない。
- [ ] ToDoをSoft DeleteしてもPaymentRecordを一件ずつ保持し、未リンクRecordを編集・削除できる。
- [ ] FCM受理と端末到達を区別し、Device単位の09:00 JST予定、最大3回のRetry、期限/設定変更時のCancelを追跡できる。
- [ ] Invoice imageをPrivate Storageで扱い、Public URLを保存していない。
- [ ] User/JST date単位のAI quota、Account deletion、Backup expiryを管理できる。
- [ ] Master/child tableによりCategory、Rule、Imageを追加できる。
- [ ] Logical modelをPhysical table definitionへ変換できる。
- [ ] AnalysisSessionのPrivacy metadataはTransientで、期限Purgeに含まれる。
- [ ] Durable dataにRaw PII、検出座標、Raw prompt/provider responseを保存しない。

## 10. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | Logical data model、Lifecycle、Privacyおよび拡張ルールを整理。 |
| 0.2 | 2026/10/30 | Entity、Relation、Transient AI、Quota、Payment、Invoice imageおよびAccount deletionを実装用に整理。 |
| 0.3 | 2026/10/30 | Round 1 B1: Session Status、翻訳Transient Refおよび`due_date`から`due_at`へのMappingを明記。 |
| 0.4 | 2026/10/30 | Round 1 B3/F05/NEW-01: MVPの7 Category codeと日本語Label、`display_name`の任意性を確定。 |
| 0.5 | 2026/10/30 | Round 1 B4/F11/F13: PaymentRecordの独立Lifecycle、ToDo Soft Delete時のUnlink、Image行Linkと5分signed URLを定義。 |
| 0.6 | 2026/10/30 | Round 1 B5/F03: FCM Device、09:00 JSTのDelivery、Retry/Cancel/OverdueとProvider受理状態を定義。 |
| 0.7 | 2026/10/30 | Round 1 B6/NEW-04: Client終了に依存しない期限判定、Storage Object先行削除、再試行と保存済みToDo保護を定義。 |
| 1.0 | 2026/11/09 | Stage 3 ToDo/Payment/Dashboard lifecycle, date-only due dates, transactional Payment unlink and currency-separated totals. |
| 0.9 | 2026/11/09 | Stage 2 local integer user-id compatibility documented; production UUID alignment remains a pre-cloud gate. |
| 0.8 | 2026/11/06 | AnalysisSessionへPrivacy Review status/Masking metadataのTransient設計を追加し、Data lifecycleとAccess controlを`KRL-SEC-001`と同期。Detector、Block範囲、Retentionは`PROPOSED/TBD`。 |
| 1.1 | 2026/11/12 | Product Owner承認のTaskPlan、Goal/Subtask relation、document/task importance、important note、source deadlineとatomic保存境界を追加。 |
| 1.2 | 2026/11/12 | AIがstandaloneまたはGoal + Subtaskを選択できる可変Task model、Candidateの`sort_order`、User追加Subtaskのnullable source pageを反映。 |
| 1.3 | 2026/11/19 | Challenge確認済みのNotification trigger対象、User+Installation一回Prompt、後続silent sync、failure/partial 0の非Prompt、非Block、deniedのTokenなしRevoke、undetermined/unavailableのClient保持を反映。FCM/APNs実送信の完了は宣言しない。 |
| 1.4 | 2026/11/20 | Profile UI languageをUserProfileで保持し、`auto`でDevice locale追従、manual codeを`ja/vi/my/ne/id/km`とする。AI explanation languageとの分離を明記。 |
