---
document_id: KRL-UL-001
document_name: 基本設計書（画面）
project_name: KuraLife
version: 1.19
date: 2026/12/02
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - implementation reference
---

# 基本設計書（画面）

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | 基本設計書（画面） |
| 文書コード | KRL-UL-001 |
| バージョン | 1.19 |
| 作成日 | 2026/12/02 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - implementation reference |

## 1. 本書の目的

本書は、開発メンバーが画面の配置、必要なComponent、主な操作および画面内Stateを確認するための実装用設計書である。

詳細な理由、検討内容および補足は、次のDraftに記載する。

[`KRL-UL-001_screen-layout-draft.md`](../drafts/KRL-UL-001_screen-layout-draft.md)

## 2. 共通レイアウト

### 2.1 Wireframe

画像がない場合は、次のようなLow-fidelity Wireframeを使用する。最終画像、Icon、ColorおよびSpacingは後続設計で決定する。

```text
┌─────────────────────────┐
│ Status bar              │
├─────────────────────────┤
│ Screen title        ⋯   │  App bar
├─────────────────────────┤
│ Main message / state    │
│ Main content / list     │
│                         │
│ PRIMARY ACTION          │
├─────────────────────────┤
│ Home  ToDo  Bills  Profile │  Main navigation
└─────────────────────────┘
```

### 2.2 共通ルール

- Primary actionは1画面1つを基本とする。
- 重要な内容を画面上部に置き、Actionは画面端やKeyboardの下に置かない。
- Loading、Empty、Error、Permission、SuccessはLabelまたはMessageで表示する。
- 不明な期限、金額、分類は推測せず`未確認`、`未判定`または`分類不明`と表示する。
- Modalを閉じた後は、開く前のScreenへ戻る。
- Main navigationは`Home / ToDo / Bills / Profile`とする。

## 3. Screen / Modal一覧

| Layout ID | ID | 名称 | Priority |
|---|---|---|---|
| UL-001 | `SCR-AUTH-001` | ユーザー登録 | P0 |
| UL-002 | `SCR-AUTH-002` | ログイン | P0 |
| UL-003 | `SCR-HOME-001` | ダッシュボード | P0 |
| UL-004A | `SCR-DOC-000` | 撮影前プライバシー準備 | P0 |
| UL-004 | `SCR-DOC-001` | 書類撮影（Native Document Scanner） | P0 |
| UL-005 | `SCR-DOC-002` | 撮影画像確認・送信 | P0 |
| UL-006 | `SCR-AI-001` | AI解析結果確認 | P0 |
| UL-007 | `MOD-TODO-001` | ToDo確認・詳細 | P0 |
| UL-008 | `SCR-TODO-001` | ToDo一覧 | P1 |
| UL-008A | `SCR-PAY-001` | Bills・定期支払管理 | P1 |
| UL-009 | `SCR-PROFILE-001` | プロフィール | P1 |
| UL-010 | `MOD-AI-001` | 全文翻訳 | P1 |
| UL-011 | `MOD-AUTH-001` | アカウント削除確認 | P1 |
| UL-012 | `SCR-POLICY-001` | 利用ポリシー（Draft） | P1 |

## 4. 画面別基本設計

### 4.1 画面レイアウト（画面名：ユーザー登録、画面ID：SCR-AUTH-001）

**内容:** 登録Form、Validation、登録Button、Login link。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `registerTitle` | Text | ユーザー登録 | — |
| `registerEmailInput` | Input | Email | ○ |
| `registerDisplayNameInput` | Input | 表示名（任意、空欄可、最大80文字） | ○ |
| `registerPasswordInput` | Input | Password | ○ |
| `registerPasswordConfirmInput` | Input | Confirm password | ○ |
| `registerErrorMessage` | ErrorMessage | FieldごとのError | — |
| `registerButton` | Button | Account作成 | — |
| `loginLink` | Button | `SCR-AUTH-002`へ | — |

**機能説明:** UserがAccountを作成する。

**処理内容:** Form入力 → Validation → Register API → Success時`SCR-HOME-001` / Error時Retry。表示名未入力でも送信でき、ProfileはNameなしの状態で作成する。

**State:** Validation error、Duplicate、Loading、Network error、Success。

### 4.2 画面レイアウト（画面名：ログイン、画面ID：SCR-AUTH-002）

**内容:** Email、Password、Login button、Register link。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `loginTitle` | Text | KuraLife / Login | — |
| `loginEmailInput` | Input | Email | ○ |
| `loginPasswordInput` | Input | Password | ○ |
| `loginErrorMessage` | ErrorMessage | Auth / Network Error | — |
| `loginButton` | Button | `SCR-HOME-001`へ | — |
| `registerLink` | Button | `SCR-AUTH-001`へ | — |

**機能説明:** Userが自分のAccountへLoginする。

**処理内容:** Session check → Login API → Success時Dashboard / Error時Retry。Session expired時は未保存Transient dataを復元しない。

**State:** Session checking、Auth error、Loading、Network error、Session expired。

### 4.3 画面レイアウト（画面名：ダッシュボード、画面ID：SCR-HOME-001）

**内容:** ToDo preview、月次支払状況、書類読取Button、Main navigation。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `dashboardTitle` | Text | Home / 今日の対応 | — |
| `todoPreviewList` | List | 未完了ToDo最大5件。各行に期限と重要度Chipを表示 | — |
| `todoImportanceChip` | Chip | `High` / `Medium` / `Low` / `Unknown`。重要度の値を短く表示 | — |
| `monthlyPaymentSummary` | Card | 対象月、全件User記録済み / 未記録あり / Payment recordなし。銀行確認ではない旨を表示 | — |
| `readDocumentButton` | Button | `SCR-DOC-000`へ | — |
| `mainNavigation` | Navigation | Home / ToDo / Bills / Profile | — |
| `dashboardStateMessage` | ErrorMessage | Empty / Error | — |

**機能説明:** Userが未完了ToDoの期限・重要度と、対象月のPayment記録状況を一目で確認する。

**処理内容:** Dashboard APIからOverdue/Upcomingの未完了ToDoを取得して最大5件表示し、各行へ重要度Chipを付ける。独立したOverdue / Due soon summaryは表示しない。対象月のPaymentは`payment_summary`だけから集約し、件数0、全件`paid_by_user`、未記録ありを区別する。状態はUser記録であり、銀行確認を意味しない。Payment historyと完了RecordのDeleteはBillsにある。Payment recordの編集UIは提供しない。

**State:** Loading、Error、ToDo empty、重要度Unknown、期限Unknown、Payment recordなし、全件User記録済み、未記録Paymentあり、Refresh。

### 4.3A 画面レイアウト（画面名：Bills・定期支払管理、画面ID：SCR-PAY-001）
**内容:** Monthly boardのHeaderから定期支払Planを追加し、各Plan rowから編集・削除する。Progressは今月だけを集計する。Payment historyはページ末尾に表示し、BillsはPayment providerの入金確認ではなく、Userが自分で記録する管理画面とする。
#### 項目説明
| 項目ID | 部品 | 内容 | 入力 |
|---|---|---|:---:|
| `paymentProgressSummary` | Summary | 今月のActive payment plan数と、同月に`paid_by_user`として記録された件数だけを表示 | — |
| `paymentHistorySection` | List | Bills画面末尾にRecord title、対象月、User記録日を表示。Plan rowとは別のHistory list | — |
| `paymentHistoryDelete` | Button + confirm state | 選択したHistory recordだけ削除。Plan/ToDoは残し、関連Month cellは未記録へ戻る | ○ |
| `paymentHistoryDeleteAll` | Button + confirm state | 表示中の全`paid_by_user` History recordを削除。Plan/ToDoは残し、関連Month cellは未記録へ戻る | ○ |
| `paymentMonthBoard` | Month board | Scheduleの開始月から終了予定月までを横方向の月セルで表示 | — |
| `paymentMonthBoardHeader` | Header + Button | Monthly board titleとAdd plan actionを表示。独立したManage plans sectionは設けない | — |
| `paymentScheduleRowActions` | Button group | 各Plan rowにEditとDeleteを配置 | ○ |
| `paymentScheduleEditorModal` | Native Modal | Plan name、Type/Category、Payment method、Start/Expected end month、Save、Cancel、Validation | ○ |
| `paymentScheduleDelete` | Button + native confirm | 一件のPlanだけをBoardから削除し、保存済みPayment historyは保持 | ○ |
| `paymentMonthCheck` | Check cell | 同じ`payment_record`の未確認 / User記録済みを切り替え、記録済み時は`paid_at`相当の日時を表示 | ○ |
| `paymentMethodLabel` | Label | Convenience store、Bank transfer、Automatic card payment、Other | — |
| `paymentRecurringSuggestion` | List/Button | `payment_schedule_id=null`のPayment recordを提案として表示。選択時は既存Formへ表示名・Category・開始月・終了月（開始月から表示6か月分）を事前入力するだけで保存しない | ○ |

**処理内容:** Progressは当月に有効なPlanだけを分母とし、同月の`paid_by_user` recordだけを完了数にする。Add planはMonthly board HeaderからModalを開く。Editは対象ScheduleのPlan name/Category/Payment method/start/end monthを事前入力し、`PATCH /payment-schedules/{id}`成功後に一覧を再取得する。CancelまたはValidation/API errorは保存済みScheduleを変更しない。DeleteはConfirm後`DELETE /payment-schedules/{id}`を呼び、ScheduleをBoardから外して既存Payment historyは保持する。`payment_schedule_id=null`のPayment recordはSuggested recurring planとして表示する。選択は既存Formへ事前入力するだけで保存しない。UserがSaveを押した時だけScheduleを作成し、成功後に元RecordをLinkする。Link失敗時はScheduleを残してActionable Errorを表示し、自動Retry/Deleteはしない。Bills Checkと支払いToDo完了は同じ`payment_record`を更新し、関連ToDoがあれば完了状態も同期する。Historyはページ末尾で`paid_by_user` recordsだけを表示し、個別DeleteまたはDelete allで明示確認を行う。Delete allは全ページを取得してから対象History snapshotを逐次削除し、失敗時は削除済み件数と残件を表示する。Plan/ToDoは削除せず、Planに紐付くRecordを削除した場合はそのMonth cellが未記録へ戻る。月CheckはUserの記録であり、銀行確認ではない。
**State:** Loading、Empty、Current-month progress、Schedule create/edit modal、Category/Method selection、Month check save、Delete plan confirm/cancel/error、History empty/list, individual delete, delete-all progress/partial error, Offline retry。
**OUT OF SCOPE:** 支払票の折り目や店舗印を含むInvoice imageの撮影・保存・検証は現Batchでは提供しない。

### 4.4A 画面レイアウト（画面名：撮影前プライバシー準備、画面ID：SCR-DOC-000）

**内容:** Sensitive information guide、document type selection、manual cover example、Ready、Cancel。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `privacyPreparationWarning` | Text/Card | 撮影前に氏名、住所、識別番号、口座番号など不要な情報を手動で覆う案内 | — |
| `documentTypeSelect` | Radio cards | 書類種別を1つ選ぶ | ○ |
| `manualCoverGuide` | Illustration/Card | 選択種別に対応する黒塗り例。自動検出・自動Maskingではない | — |
| `captureReadyButton` | Button | KuraLifeの中間画面を挟まずNative Document Scannerを直接開く | — |
| `preparationCancelButton` | Button | Transient stateを破棄してHomeへ戻る | — |

**機能説明:** Userが撮影前に書類種別を選び、必要な情報を自分で覆うためのStage 5 mock guideを確認する。

**処理内容:** 種別選択 → 種別ごとの手動Cover guide表示 → ReadyでNative Document Scannerを直接開く。Guideは実際の画像を検出・加工せず、Privacy保証やRedaction結果を表さない。

**State:** 種別未選択、Guide表示、Cancel。

### 4.4 Native Document Scanner連携（画面ID：SCR-DOC-001）

**内容:** `expo-camera`のNative Document Scannerを直接開く。AndroidはGoogle ML Kitベース、iOSはVisionKitベースのNative UIを表示し、KuraLife独自のCamera中間画面は表示しない。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `nativeDocumentScanner` | Native screen | Document edge detection、capture、crop、rotate、delete、page completionを担当 | — |
| `cameraPermissionState` | Permission | 初回はOS prompt、再Prompt不可の場合だけSettings案内、Cancel | — |
| `scannerResultState` | State | Cancel、Error、1-10 pages result | — |

**機能説明:** Userが1つの書類を1〜10ページ撮影する。Native scannerを閉じると、成功時はReviewへ戻り、Cancel/Error時は現在のKuraLife画面に残って再試行できる。

**処理内容:** `SCR-DOC-000`のReady → Permission check → Native scanner → 撮影画像をTransient batchへ追加 → 10ページで追加停止 → 完了時`SCR-DOC-002`へ遷移。自動送信はしない。ReviewのAdd pageと最終ページ削除後の再撮影も同じNative scannerを直接開く。

**State:** Camera permission、Permission denied、Camera error、Capturing、Page limit。

### 4.5 画面レイアウト（画面名：撮影画像確認・送信、画面ID：SCR-DOC-002）

**内容:** Image preview、horizontal page rail、Page add/delete/reorder、AI説明言語、Privacy/mock boundary、Send/Cancel action。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `documentPageList` | Horizontal rail | Page順。選択Pageを1始まりで表示 | — |
| `documentPagePreview` | Image | 現在のPage | — |
| `pageSelectButton` | Button | Thumbnailを選択しPreviewと同期 | — |
| `pageDeleteButton` | IconButton | 各Thumbnailの`X`でPage削除 | — |
| `pageNavigateButton` | Button | 左右矢印で選択Pageを移動。Reorderには使わない | — |
| `pageReorderButton` | Button | 明示的にPage順を前後へ移動 | — |
| `pageAddButton` | Button | Native Document Scannerを直接開き、成功時にReviewへ戻る | — |
| `imageQualityState` | Text | OK / 注意 / NG | — |
| `qualityMessage` | ErrorMessage | 問題箇所 | — |
| `aiLanguageSelect` | Select box | AI説明言語を1つ選択。UI languageとは分離。未選択時は日本語 | ○ |
| `privacyReviewBanner` | Banner | Privacy Review required / Sensitive found / Confirmed / Blocked | — |
| `sensitiveInfoWarning` | Warning | 検出候補と理由。検出結果は安全性の保証ではない。 | — |
| `redactionPreview` | Image/Text | 実装可能な場合だけ一時的にマスキングPreviewを表示 | — |
| `privacyConfirmButton` | Checkbox/Button | UserがBatch単位で確認する | ○ |
| `sendToAiButton` | Button | Privacy confirmed + language selected後にMock/AIへ | — |
| `captureCancelButton` | Button | Confirm後にTransient batchを破棄してHomeへ | — |

**機能説明:** UserがPage、画像品質、Privacy ReviewおよびAI説明言語を確認して送信する。

**処理内容:** Page選択 → Page削除/追加/順序変更 → Quality確認 → Review内Language選択 → Privacy/mock boundary → AI送信。表示Page番号は1始まりで、Preview、Thumbnail active state、Payload page orderを一致させる。Add pageはNative Document Scannerを直接開き、Cancel時は既存batchを変更しない。`OK`は送信可、`注意`は明示確認後、`NG`は送信不可。Privacy Reviewが`confirmed`でない場合、送信を開始しない。Mock failureはbatchと言語を保持したまま同Screenのinline Errorへ戻す。Review UIはBackendのOwner check、Private Storage、Purgeの代替ではない。

**Trace:** `FR-SEC-001` → `KRL-SEC-001` → `KRL-AI-001` / `KRL-API-001`。

**State:** Empty、Quality OK、Quality warning、Quality NG、Privacy review required、Sensitive found、Privacy confirmed、Privacy blocked/error、Language未選択、Sending、Retry、Mock processing error。

### 4.6 画面レイアウト（画面名：AI解析結果確認、画面ID：SCR-AI-001）

**内容:** AI status、Classification、Explanation-first content、Warning、Original text accordion、Add to ToDo、Close。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `aiAnalysisState` | Loading | Analyzing / Error / Result | — |
| `documentClassification` | Text | 行政 / 保険 / 税金 / 住居・家賃 / 公共料金 / 学校関係 / 分類不明。`KRL-DATA-001` §4.0のcodeをLabelへ変換。 | — |
| `documentImportanceChip` | Chip | AIが分類した重要度を値のみ（High / Medium / Low / Unknown）で表示する。「Importance:」の接頭辞は表示しない。 | — |
| `aiExplanation` | Card | 選択言語の説明 | — |
| `aiWarning` | Warning | 不確実性・Mock boundary | — |
| `originalTextAccordion` | Disclosure | Original extracted text。初期状態はCollapsed | — |
| `fullTranslationButton` | Button | `MOD-AI-001`を開く | — |
| `candidateReviewButton` | Button | Candidateがある場合だけ`MOD-TODO-001`を開く | — |
| `resultCloseButton` | Button | ToDoを保存せずHomeへ戻る | — |

**機能説明:** UserがAI resultを確認し、保存するCandidateを選択する。

**処理内容:** AI result表示 → Explanationを読む → 必要ならOriginal textを開く → `Add to ToDo`でCandidate Reviewへ進む。Candidate編集・選択はこのScreenで行わず、Result表示だけでは保存しない。Candidate 0件は理由を表示し、保存画面へ誘導しない。`Close`はToDoを作成せずHomeへ戻る。

**State:** Analyzing、Partial/unknown、分類不明、未確認、Provider error、Retry、Candidate 0件、Candidate selection。

**Privacy:** AI Error 2回目は期限内だけ画像をMemoryに保持してReviewへ戻れる。Cancel、App終了、Session expiry、Background 5分超過でLocalの未保存データを破棄する。App Kill時もServer側`JOB-ANL-PURGE-001`が固定5分の期限に従ってTransient Objectを削除し、期限後の再取得を許可しない。

### 4.7 画面レイアウト（画面名：AI提案ToDo確認、画面ID：MOD-TODO-001）

**内容:** Task PlanのGoal、Subtask list、円形Multi-select、Quick edit、Validation、Progress、Atomic Final Save、Cancel。

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `taskPlanGoal` | Card | AIが返したGoal。Task Planの親として固定表示し、タイトル・主期限・source factは編集不可 | — |
| `candidateList` | List inside Task Plan card | GoalとSubtaskを一つのTask Plan comboとして表示。初期状態はcombo全体が未選択 | ○ |
| `candidateSourcePage` | Text | Source pageがある場合に表示 | — |
| `candidateSelectControl` | Checkbox（円形表示） | Task Plan comboの外側に一つだけ表示。選択/解除はGoalと全Subtaskへ一括適用し、個別Subtaskの選択は行わない | ○ |
| `taskPlanNotificationOptIn` | Checkbox | Task Plan通知の明示的Opt-in。初期状態は未選択 | ○ |
| `candidateQuickEdit` | Form | SubtaskのAction/Important note/期限を編集。期限は今日〜Goal期限内。AI提案SubtaskのTitle/source factは編集不可。User追加Subtaskは入力時にTitleを設定し、source pageはnull | ○ |
| `candidateAddSubtask` | Button/Form | Comboへ有用なSubtaskを追加。Title、Action、Important note、期限を入力し、追加時はcombo末尾へ置く | ○ |
| `candidateRemoveSubtask` | Button | Combo内のSubtaskを一件削除。未保存のTransient draftだけを変更し、Saved ToDoは削除しない | ○ |
| `candidateReorderSubtask` | Button | Subtaskを上/下へ一段移動し、combo内の実行順を変更する。Goalは移動しない | ○ |
| `candidateImportance` | Chip | Task importanceを表示。Document importanceとは分離 | — |
| `candidateCount` | Text | Combo選択状態と、内部Subtask数を表示 | — |
| `taskPlanProgress` | Text | 選択数、GoalとSubtaskの関係、保存後に追跡する進捗を表示 | — |
| `candidateSaveButton` | Button | `Save task plan`。この時だけ`API-TASK-PLAN-001`を呼ぶ | — |
| `candidateCancelButton` | Button | Confirm後にDraftを破棄してHomeへ | — |

**機能説明:** UserがMock/AIのGoal + Subtask packageを一時的に確認・編集し、Task Plan combo全体を明示的に選択してGoalと全Subtaskを一緒に保存する。

**処理内容:** Goal確認 → Combo選択 → Task Plan通知Opt-in（初期未選択。選択時は期限3日前・1日前の09:00 JST通知をGoalと選択Subtaskへ一括適用。未選択時は通知objectを送らない。ProfileのApp Master switchは別管理） → Subtaskの追加/削除/並べ替え → Quick edit → Validation → Atomic Final Save。Stage 5 MockではCandidate draftをin-memoryで保持し、raw image/original textをAsyncStorageや長期DBへ保存しない。Goal/source deadlineは固定、Subtask期限は今日〜Goal期限内。User追加Subtaskのsource pageはnullとし、ページ番号を推測しない。Save成功後はHomeへ戻る。Save失敗時はDraftを残してRetryする。同じIdempotency-Keyで再送してもTask Planを重複作成しない。

### 4.8 画面レイアウト（画面名：ToDo確認・詳細、画面ID：MOD-TODO-002）

**内容:** Bottom sheet、ToDo fields、Payment fields、per-ToDo notification settings、Invoice image option、Save、Close。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `todoDetailTitle` | Text | AI候補 / ToDo詳細 | — |
| `todoTitleInput` | Input | ToDo名 | ○ |
| `todoActionInput` | Input | 対応内容 | ○ |
| `todoDueDateInput` | Input | 期限 / 未確認 | ○ |
| `todoPaymentFields` | Input | Month / Issued / Due / State | ○ |
| `todoImportanceSelect` | Select | 重要度 | ○ |
| `todoNotificationEnabledSwitch` | Switch | 対象ToDoだけの通知Opt-in。Profile App Master switchおよびOS Permissionとは独立 | ○ |
| `todoNotificationLeadDays` | Multi-select | `[1,3,7]`から1件または2件。初期値はResponseの保存値、未設定時は`[3,1]` | ○ |
| `todoNotificationScheduleHelp` | Text | 選択日数の通知予定時刻は09:00 JST固定 | — |
| `invoiceImageSaveSwitch` | Switch | Invoice image保存 | ○ |
| `savedInvoiceImages` | Button + inline image | 保存済みImage IDをToDo detailで開く。Record削除後もToDo所有Imageを参照可能 | ○ |
| `invoiceImageError` | ErrorMessage | Image保存Error | — |
| `todoSaveButton` | Button | ToDo保存 | — |
| `todoCloseButton` | IconButton | Close | — |

**機能説明:** Candidateまたは保存済みToDoを確認、編集、保存、完了記録する。保存済みToDoの通知設定は選択中の一件だけを変更する。

**処理内容:** Field編集 → Validation → ToDo保存。保存済みToDoのPayment編集は対象`payment_record_id`を明示して一件だけ変更し、別RecordやToDo期限を推測で同期しない。Invoice imageはSwitch ON時だけ保存する。ToDo保存成功後にImage保存が失敗してもToDoはSavedとし、Image RetryはこのDetailだけで行う。保存済みImageはIDを開いた時だけ`API-IMG-002`で5分URLを取得し、期限切れなら再取得する。

**State:** Validation、Save success/error、Completed、Overdue、Unknown value、Invoice image save error、per-ToDo notification draft/save error。

### 4.9 画面レイアウト（画面名：ToDo一覧、画面ID：SCR-TODO-001）

**内容:** Task PlanごとのGoal/Subtask階層と進捗、standalone ToDo、状態Filter、Primary complete、More actions、Secondary Add、Empty state。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `todoListTitle` | Text | ToDo | — |
| `todoViewSelector` | Horizontal filter | Open / Overdue / Due soon / Completed。初期値はOpen | ○ |
| `todoList` | List | Standalone ToDoとTask Plan groupを優先度・期限順に表示 | — |
| `taskPlanGroup` | Card | Task Plan title、Goal、Subtaskを一つの親子groupとして表示 | — |
| `taskPlanProgress` | Progress + text | Task Plan APIの`progress.completed/total`を数値とbarで表示。0件、取得失敗を区別 | — |
| `taskPlanDisclosureButton` | Button | Groupを展開/折りたたみ、表示状態を示す | ○ |
| `todoRow` | Task row | Title / Due / Status / Importance chip。Openかつdueありの場合だけ保存済み`notification.enabled`を表示し、完了行には通知状態を表示しない | — |
| `todoSubtaskConnector` | Indent + vertical line | Goalの下に`SUBTASKS`としてSubtaskを並べ、親子関係を示す | — |
| `todoQuickCompleteButton` | Primary Button | Open ToDoを完了記録 | — |
| `todoMoreButton` | Secondary Button | Action modalを開く | — |
| `todoMoreModal` | Native Modal | `Close`、Edit、条件付きReminder settings、Delete。Android Backでも閉じる | — |
| `todoReminderSettingsModal` | Native Modal | Openかつ期限ありの選択ToDoだけを対象に、Enabled、1〜2件のlead-day、09:00 JST、Save、Cancel、Errorを表示 | — |
| `todoDeleteConfirm` | Native Alert | Delete前に明示確認 | — |
| `todoAddButton` | Secondary Button | Manual Add。Listが主、Addはsecondary | — |
| `todoEmptyState` | Text | Empty message / CTA | — |

**機能説明:** UserがStandalone ToDoとTask PlanのGoal/Subtask関係、Subtaskの完了進捗、期限、重要度を確認して作業する。Completed ToDoにはReminder設定とnotification statusを表示しない。Reminder設定はOpenかつ期限ありのToDoだけに提供する。Openかつ期限ありのReminderラベルも保存済み`notification.enabled`を示し、配信・端末受信、Profile App Master switch、OS Permissionの状態は表さない。

**処理内容:** 選択中ViewのToDoを取得 → 各Task Planのdetailを取得 → `task_plan_id`でgroup化 → GoalとSubtaskを接続して表示 → Task Plan APIの`progress.completed/total`で進捗を表示する。Filter結果に一致しないGoalがgroup contextとして必要な場合はRead-onlyで表示する。Task Plan detail取得失敗時は取得可能なToDoを表示し、Progressを推測せず`Progress unavailable`とする。行のCompleteは即時実行する。MoreからEdit、条件付きReminder settings、Deleteを選び、Deleteは確認後にAPIを呼ぶ。More modalはCloseまたはAndroid Backで閉じる。Reminder settingsは成功後Listを再取得し、失敗時はModal内にDraftとErrorを保持する。Manual AddはHeaderまたはEmpty state CTAから開く。

**State:** Loading、Empty、Filter result、Overdue、Completed、Expanded/Collapsed group、Progress unavailable、Action modal、Reminder modal、Delete confirmation、Error。

### 4.9 画面レイアウト（画面名：プロフィール、画面ID：SCR-PROFILE-001）

**内容:** Gradient Profile header、masked email付きAccount summary、Display name、UI language、OS permission、App setting、Notification schedule、Usage policy、Logout、Delete。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `profileTitle` | Gradient header | Profile、表示名、Account status、Initial avatarを表示 | — |
| `accountSummary` | Header summary | Emailはlocal-partの先頭と末尾だけを表示し、中央をmaskする。短いlocal-part（3文字未満）は全体をmaskし、domainは表示する。 | — |
| `profileEmail` | Text | 表示時のみEmailをmaskする。Auth/APIに使う元Emailは変更しない。 | — |
| `profileDisplayNameInput` | Input | 表示名（任意）。空欄で保存すると未設定。 | ○ |
| `profileUiLanguage` | Select list | `Device language (auto)`または日本語`ja`、Tiếng Việt`vi`、မြန်မာ`my`、नेपाली`ne`、Bahasa Indonesia`id`、ភាសាខ្មែរ`km`。初期値は端末の優先localeとし、手動選択はUser Profileへ保存 | ○ |
| `profileUsagePolicyLink` | Link row | `SCR-POLICY-001`を開く | — |
| `osNotificationPermission` | Text + action | 未確認 / 許可 / 暫定許可 / 拒否。拒否時は端末設定への案内 | — |
| `notificationSettingSwitch` | Switch | App Notification setting | ○ |
| `notificationSchedule` | Text | 期限3日前 / 1日前、09:00 JST。期限超過後の追加Pushなし | — |
| `notificationEffectiveState` | Text | App OFF / OS拒否 / Token未登録 / 送信対象。FCM受理を端末到達と表示しない | — |
| `todoNotificationSetting` | Form | ToDoごとの通知opt-in。lead-dayは`[1,3,7]`から最大2件、既定値は`[3,1]`、09:00 JST固定。Task Plan保存時はGoal/Subtaskへ一括適用し、保存後は個別編集可能 | ○ |
| `profileSaveButton` | Button | Setting保存 | — |
| `deleteAccountButton` | Button | `MOD-AUTH-001`を開く | — |

**機能説明:** UserがAccount、UI language、Notificationおよび利用ポリシーを確認する。Profile上のEmail表示は先頭/末尾以外のlocal-partをmaskし、Account識別と認証/APIで使うEmail値は変更しない。UI languageの`auto`はDeviceの優先localeのうち最初に対応する言語を使い、対応言語がない場合は`ja`を使う。AI explanation languageの`ja_simple`とは異なる。

**処理内容:** Setting取得 → OS PermissionとApp settingを別表示 → Name/Languageを保存。`display_name`と`ui_language`は`API-PROFILE-002`で独立更新する。手動Language selection後はUser Profile値を使用し、Device language選択時は`auto`を保存する。最初のToDo保存成功後にPermissionを要求し、許可なら`API-NOTIF-003`でDeviceを同期する。拒否・取消なら送信不可の理由と端末設定への案内を表示し、ToDoをBlockしない。App OFFは`API-NOTIF-002`で保存し、未送信Reminderを止める。Logout/Account切替時はDeviceをRevokeする。Rule日数の個別編集UIはMVPに追加しない。

**State:** Loading、Save success/error、Permission unknown/granted/provisional/denied、Device sync error、App OFF、Delete processing/error/success。Account削除のSuccessはTransient/保存Data lifecycleの処理結果を確認してから表示する。

### 4.11 画面レイアウト（画面名：利用ポリシー、画面ID：SCR-POLICY-001）

**内容:** Profileから開く閲覧専用画面。確認用のDraft badge、利用に関する注意事項、Close。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `usagePolicyTitle` | Text | 利用ポリシー（草案） | — |
| `usagePolicyDraftNotice` | Badge + Text | Draftであり、正式な規約ではないことを表示 | — |
| `usagePolicySections` | Text sections | アプリ利用、AI情報の誤り、Payment状態と専門助言に関する草案 | — |
| `usagePolicyClose` | Button | Profileへ戻る | — |

**機能説明:** Userが利用上の注意事項の草案を確認する。草案は正式公開前に運営者/法務担当の確認が必要。

**State:** Read-only。Draft noticeは常時表示する。

### 4.10 画面レイアウト（画面名：全文翻訳、画面ID：MOD-AI-001）

**内容:** Full-height sheet、Close、原文、翻訳文、Scroll、Retry。Modalを開いた時に`API-DOC-005`へ翻訳を要求する。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `translationHeader` | Text | 全文翻訳 | — |
| `translationCloseButton` | IconButton | `SCR-AI-001`へ戻る | — |
| `originalText` | Text | Responseの`original_text`。Page区切りを保持 | — |
| `translatedText` | Text | Responseの`full_translation`。Long text scroll | — |
| `translationState` | Loading | Loading / Error / Result。Session expiredとQuota不足を区別 | — |
| `translationRetryButton` | Button | `TRANSLATION_UNAVAILABLE`時だけ同じSessionで明示Retry | — |

**機能説明:** AI resultの全文翻訳を読み、Close後に元のAI resultへ戻る。

**処理内容:** Open → `API-DOC-005` → Translation loading → `original_text`と`full_translation`を表示。成功後の再表示はSession内のTransient結果を使う。Long textはBodyだけScrollする。Translation Error時は`SCR-AI-001`の短い説明とCandidateを残し、RetryまたはCloseを表示する。期限切れ・Quota不足ではProviderへ再送せず、理由とCloseを表示する。翻訳をToDoへ自動保存しない。

**State:** Loading、Long text scroll、Translation error、Retry。

### 4.11 画面レイアウト（画面名：アカウント削除確認、画面ID：MOD-AUTH-001）

**内容:** Warning、削除対象の説明、Cancel、Delete、Processing/Error。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `deleteModalTitle` | Text | アカウント削除 | — |
| `deleteWarningMessage` | Text | 削除の影響 | — |
| `deleteCancelButton` | Button | Cancel | — |
| `deleteConfirmButton` | Button | Delete | — |
| `deleteStateMessage` | Loading | Processing / Success / Error | — |

**機能説明:** Account削除前に影響を説明し、最終確認する。

**処理内容:** Open → ConfirmまたはCancel。Success時はSessionを無効化して`SCR-AUTH-002`へ戻る。Error時はRetryを表示し、Successと誤認させない。

**State:** Confirm、Cancel、Delete error、Success、Session invalidated。

## 5. 共通処理

| 処理 | 内容 |
|---|---|
| Session check | ValidはDashboard、InvalidはLogin。未保存Transient dataは復元しない。 |
| Notification | 最初のToDo保存成功後にPermissionを要求する。拒否しても主要FlowをBlockしない。09:00 JSTの3日前/1日前だけを対象にし、期限超過は画面警告のみ。 |
| AI Retry | 同じBatchは2回目のError後に3回目Retryをしない。Reviewへ戻って画像変更時は新しい解析とする。 |
| Transient data | Cancel、App close、Session expiry、Background 5分超過でLocal stateを破棄する。ServerはApp Killでも期限到来後にTransient dataをPurgeする。 |
| Invoice image | Userが保存を選択した場合だけ保存する。保存ErrorのRetryはToDo Detailから行う。Dashboardは画像を開く時だけ5分URLを要求し、期限切れなら再取得する。 |

## 6. 画面遷移

| From | Trigger | Condition | To |
|---|---|---|---|
| App launch | Session check | Valid | `SCR-HOME-001` |
| App launch | Session check | Invalid | `SCR-AUTH-002` |
| `SCR-AUTH-002` | Login success | Valid credentials | `SCR-HOME-001` |
| `SCR-HOME-001` | 書類読取 | Always | `SCR-DOC-000` |
| `SCR-DOC-000` | 撮影準備完了 | 種別選択済み | `SCR-DOC-001` |
| `SCR-DOC-001` | 撮影完了 | 1〜10 pages | `SCR-DOC-002` |
| `SCR-DOC-002` | Send | Quality valid + language selected | `SCR-AI-001` |
| `SCR-AI-001` | Candidate編集 | Candidate exists | `MOD-TODO-001` |
| `MOD-TODO-001` | Save | User confirms | `SCR-AI-001` / Home / ToDo |
| `SCR-HOME-001` | ToDo | Always | `SCR-TODO-001` |
| `SCR-TODO-001` | Goal disclosure | Task Plan group exists | 同GroupのExpanded/Collapsed state |
| `SCR-TODO-001` | Complete | ToDo is open | 同Listを再取得。未送信Reminderを停止 |
| `SCR-TODO-001` | More / Close / Android Back | ToDo row exists | 同ScreenのAction modalを表示/閉じる |
| `SCR-TODO-001` | More -> Edit / Delete | Selected ToDo | 同ScreenのEdit form / Delete confirmation |
| `SCR-TODO-001` | More -> Reminder settings | ToDo is open and has due date | `MOD-TODO-002` |
| `SCR-PROFILE-001` | Delete | Always | `MOD-AUTH-001` |
| `MOD-AUTH-001` | Delete success | Success | `SCR-AUTH-002` |

## 7. TBD

| No. | 項目 | 決定先 |
|---:|---|---|
| 1 | React Nativeの最終Component名とNavigation実装 | Implementation設計 |
| 2 | 登録項目、Password規則、Token/Session | API・認証設計 |
| 3 | AI Provider、JSON Schema、Error形式 | AI設計 |
| 4 | 画像品質検出の技術閾値 | 画像処理技術検証 |
| 5 | Account削除時の完全削除、保持、Backup | Data設計 |
| 6 | FCM/APNs Native設定とOS別受信/Preview動作 | 実機Test。ChannelとOverdue動作はB5で定義済み。 |
| 7 | Invoice image表示時の端末Cache/Preview終了動作の実機確認 | Test仕様。Private Storage、保存Lifecycle、5分URLはData/API設計で定義済み。 |
| 8 | Privacy detector、Masking Preview、My NumberのBlock/Warning、Consent文面、Admin raw document権限 | `KRL-SEC-001`。実装前に`PROPOSED/TBD`を確認する。 |

## 8. 実装チェックリスト

- [ ] 各Screen/ModalにWireframe、Component一覧、主処理、Stateがある。
- [ ] Component IDがScreen、Flowおよび実装で追跡できる。
- [ ] Primary actionが各Screenで1つに整理されている。
- [ ] AI CandidateとSaved ToDoを区別している。
- [ ] 未確認の期限・金額・分類を推測値として表示しない。
- [ ] Payment recordを同月・同種類でも統合しない。
- [ ] Invoice imageはUserが選択した場合だけ保存する。
- [ ] Permission拒否、AI Error、Save Errorから復帰できる。
- [ ] Modal Close後に正しいScreenへ戻る。
- [ ] 長いTextと文字拡大で内容が切れない。
- [ ] Privacy ReviewのRequired/Sensitive/Confirmed/Blockedが画面上で区別される。
- [ ] Privacy Previewを永続データやLogへ自動保存しない。

## 9. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | 基本設計書(Android)の構成に合わせた詳細版。 |
| 0.2 | 2026/10/30 | 実装用に説明、TBDおよび処理内容を整理し、主要なLayout情報に絞った。 |
| 0.3 | 2026/10/30 | Round 1 B1: 全文翻訳Modalのデータ取得、Retry、期限切れ表示をAPI Contractと同期。 |
| 0.4 | 2026/10/30 | Round 1 B3/F05/F12/NEW-01: 7 Category、Review終了Action、任意表示名の入力を同期。 |
| 0.5 | 2026/10/30 | Round 1 B4/F11/F13: Dashboard内のPayment個別操作、未確認月、5分Image URL表示Stateを追加。 |
| 0.6 | 2026/10/30 | Round 1 B5/F03: Profileの09:00 JST表示、OS/App/Device状態とPush権限Errorを追加。 |
| 0.7 | 2026/10/30 | Round 1 B6/NEW-04: Local state破棄とApp Kill時のServer期限Purgeを区別。 |
| 0.8 | 2026/11/06 | `SCR-DOC-002`へPrivacy ReviewのComponent、State、送信GateとAccount deletionのLifecycle表示を追加。Detector・Masking・Block範囲は`PROPOSED/TBD`。 |
| 0.9 | 2026/11/10 | Product Owner承認のUnified Review、child Add page、Explanation-first、Candidate Review分離、ToDo list-first UXを反映。 |
| 1.0 | 2026/11/11 | HomeとCameraの間に`SCR-DOC-000`を追加。書類種別選択、手動で覆う情報のmock guide、Ready/Cancel動作を定義。自動Detector/Redactionは含めない。 |
| 1.1 | 2026/11/12 | `SCR-DOC-001`をNative Document Scanner連携として定義。Before CaptureのReady、ReviewのAdd page、最終ページ削除後はいずれもKuraLifeの中間Camera画面を挟まずscannerを直接開く。 |
| 1.2 | 2026/11/12 | Reviewの説明言語をSelect boxに変更し、短い説明文と日本語の既定値を定義。個別Radio cardの2行Gridは採用しない。 |
| 1.3 | 2026/11/12 | AI解析結果の重要度Chipを値のみのCompact表示に統一し、「Importance:」の接頭辞を表示しない。 |
| 1.4 | 2026/11/12 | Product Owner承認のTask Plan Goal/Subtask UI、円形選択、編集範囲、期限制約、進捗表示とatomic保存APIを反映。 |
| 1.5 | 2026/11/12 | Candidateを個別選択するUIを廃止し、GoalとSubtaskを包むTask Plan comboを外側の一つの選択対象として定義。Goalは固定、Subtaskはcombo選択後に編集可能。 |
| 1.6 | 2026/11/12 | Combo内Subtaskの追加・削除・上下移動、User追加Subtaskのnullable source page、AI提案の有用性優先を反映。 |
| 1.7 | 2026/11/17 | Product Owner決定によりMain navigationへBillsを追加し、定期支払Schedule、Category別月Board、User記録時刻、Invoice image延期の画面契約を追加。 |
| 1.8 | 2026/11/17 | Bills上部のPayment history、Scheduleと同一Occurrenceの表示、Bills Checkと支払いToDo完了の同期を追加。 |
| 1.9 | 2026/11/18 | Stage 6 P2D-A: Candidate reviewにPayment detected情報と保存後のPayment history連携を表示。Recurring Scheduleは作成しない。 |
| 1.10 | 2026/11/18 | Stage 6 P2D-B: Billsの未Link Payment提案、明示的Save後の二段階Schedule/Record Link、Link失敗時の非破壊Errorを追加。 |
| 1.11 | 2026/11/18 | Stage 7 Batch 7-A: Task Plan combo通知設定、保存後のToDo個別通知編集、既定`[3,1]`・選択肢`[1,3,7]`・09:00 JST表示を追加。App settingはMaster switchとして分離。 |
| 1.12 | 2026/11/19 | Stage 7-D: MOD-TODO-001へ未選択既定のTask Plan通知Opt-in checkboxを追加し、選択時の`[3,1]`・09:00 JST・Goal/Subtask一括適用と未選択時の通知省略を明記。 |
| 1.13 | 2026/11/20 | Stage 7-D small batch: SCR-TODO-001の各行に保存済み`notification.enabled`由来のOpt-inラベルを追加。配信/端末受信とProfile/OS状態を示さず、完了行にも表示。 |
| 1.17 | 2026/11/20 | ProfileにDevice locale追従または6言語の手動選択を追加し、利用ポリシーDraftを閲覧する`SCR-POLICY-001`を追加。AI explanation languageとは別codeを使用。 |
| 1.14 | 2026/11/20 | Stage 7-D small batch: MOD-TODO-002にToDo別Enabled/lead-day設定と09:00 JST表示、SCR-TODO-001に行別設定ModalのAction・成功/失敗動作を追加。 |
| 1.15 | 2026/11/20 | Stage 8 UX Batch 1: SCR-HOME-001からOverdue/Due soon summaryとPayment record詳細を外し、各ToDoの重要度ChipとUser記録ベースの月次支払状況へ変更。個別Record操作の移動先はTBD。 |
| 1.16 | 2026/11/20 | Stage 8 UX Batch 2: SCR-PAY-001でProgressを当月だけに限定し、Plan CRUDをMonthly board Header/rowへ配置。Payment historyを末尾へ移し、paid record単体/Delete allのConfirmとModal編集を追加。 |
| 1.18 | 2026/11/20 | ToDo listのTask Plan Goal/Subtask group、API進捗表示、Completed ToDoのReminder UI除外、More modalのClose/Android Backを同期。 |
| 1.19 | 2026/12/02 | ProfileをGradient headerとAccount summaryに再構成し、画面表示だけEmail local-partの中央をmaskする。元Email/Auth/API値は変更しない。 |
