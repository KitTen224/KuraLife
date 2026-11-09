---
document_id: KRL-UL-001
document_name: 基本設計書（画面）
project_name: KuraLife
version: 0.8
date: 2026/11/06
date: 2026/10/30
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
| バージョン | 0.8 |
| 作成日 | 2026/10/30 |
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
│ Home  ToDo  Profile     │  Main navigation
└─────────────────────────┘
```

### 2.2 共通ルール

- Primary actionは1画面1つを基本とする。
- 重要な内容を画面上部に置き、Actionは画面端やKeyboardの下に置かない。
- Loading、Empty、Error、Permission、SuccessはLabelまたはMessageで表示する。
- 不明な期限、金額、分類は推測せず`未確認`、`未判定`または`分類不明`と表示する。
- Modalを閉じた後は、開く前のScreenへ戻る。
- Main navigationは`Home / ToDo / Profile`とする。

## 3. Screen / Modal一覧

| Layout ID | ID | 名称 | Priority |
|---|---|---|---|
| UL-001 | `SCR-AUTH-001` | ユーザー登録 | P0 |
| UL-002 | `SCR-AUTH-002` | ログイン | P0 |
| UL-003 | `SCR-HOME-001` | ダッシュボード | P0 |
| UL-004 | `SCR-DOC-001` | 書類撮影 | P0 |
| UL-005 | `SCR-DOC-002` | 撮影画像確認・送信 | P0 |
| UL-006 | `SCR-AI-001` | AI解析結果確認 | P0 |
| UL-007 | `MOD-TODO-001` | ToDo確認・詳細 | P0 |
| UL-008 | `SCR-TODO-001` | ToDo一覧 | P1 |
| UL-009 | `SCR-PROFILE-001` | プロフィール | P1 |
| UL-010 | `MOD-AI-001` | 全文翻訳 | P1 |
| UL-011 | `MOD-AUTH-001` | アカウント削除確認 | P1 |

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

**内容:** Priority summary、ToDo preview、Payment history、書類読取Button、Main navigation。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `dashboardTitle` | Text | Home / 今日の対応 | — |
| `prioritySummary` | Card | Overdue / Due soon | — |
| `priorityTodoCard` | Card | 最優先ToDo | — |
| `todoPreviewList` | List | 未完了ToDo最大5件 | — |
| `paymentHistorySection` | List | 月別Payment record | — |
| `paymentMonthFilter` | Select | 対象月、対象月未確認 | ○ |
| `paymentRecordRow` | Row | `payment_record_id`単位の種類・月・金額・期限・状態。ToDo未リンクは「ToDoなし」 | — |
| `paymentRecordEdit` | Inline form | 選択した一件のTitle、Category、月、発行日、期限、User記録の支払日・状態、金額 | ○ |
| `paymentRecordDelete` | Button + confirm state | Record名を確認して一件だけ削除。Cancel時は変更なし | ○ |
| `invoiceImageView` | Button + inline image | `invoice_image_id`がある行だけ表示。開く時に5分URLを取得 | ○ |
| `invoiceImageViewState` | State | Loading、URL期限切れ、取得/読込Error、画像なし | — |
| `readDocumentButton` | Button | `SCR-DOC-001`へ | — |
| `mainNavigation` | Navigation | Home / ToDo / Profile | — |
| `dashboardStateMessage` | ErrorMessage | Empty / Error | — |

**機能説明:** Userが今日対応すべきToDo、期限およびPaymentを確認する。

**処理内容:** Overdue → Due soon → その他の未完了の順に表示。ToDoは最大5件。Paymentは同月・同種類でも統合せず、件数が多い場合はExpand/Collapse。対象月不明のRecordは専用区分に置く。編集・削除は`payment_record_id`で一件だけ指定し、`todo_id=null`も操作できる。Payment編集はToDo期限・通知を変更しない。削除後は一覧を再取得する。画像は保存済みの`invoice_image_id`で開く時だけ`API-IMG-002`を呼び、期限切れ時は再要求する。URLを永続保存しない。

**State:** Loading、Empty、Overdue、Due soon、Completed、Payment multiple/unknown month、Record edit validation/save、Delete confirm/cancel/error、Image loading/expired/error。

### 4.4 画面レイアウト（画面名：書類撮影、画面ID：SCR-DOC-001）

**内容:** Camera preview、撮影ガイド、Page counter、Capture button、撮影済みPage、Cancel。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `cameraPreview` | Image | Camera preview | — |
| `documentGuide` | Text | 撮影ガイド | — |
| `pageCounter` | Text | `1/10` | — |
| `captureButton` | Button | 1ページ撮影 | — |
| `capturedPageList` | List | 撮影済みPage | — |
| `captureCancelButton` | Button | Cancel | — |
| `cameraPermissionState` | Permission | Retry / Settings / Cancel | — |

**機能説明:** Userが1つの書類を1〜10ページ撮影する。

**処理内容:** Permission check → 撮影画像をTransient batchへ追加 → 10ページで追加停止 → 完了時`SCR-DOC-002`へ遷移。自動送信はしない。

**State:** Camera permission、Permission denied、Camera error、Capturing、Page limit。

### 4.5 画面レイアウト（画面名：撮影画像確認・送信、画面ID：SCR-DOC-002）

**内容:** Page list、Image preview、Quality result、AI説明言語、Send button。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `documentPageList` | List | Page順 | — |
| `documentPagePreview` | Image | 現在のPage | — |
| `pageRetakeButton` | Button | 再撮影 | — |
| `pageDeleteButton` | Button | Page削除 | — |
| `imageQualityState` | Text | OK / 注意 / NG | — |
| `qualityMessage` | ErrorMessage | 問題箇所 | — |
| `aiLanguageSelect` | Select | AI説明言語 | ○ |
| `privacyReviewBanner` | Banner | Privacy Review required / Sensitive found / Confirmed / Blocked | — |
| `sensitiveInfoWarning` | Warning | 検出候補と理由。検出結果は安全性の保証ではない。 | — |
| `redactionPreview` | Image/Text | 実装可能な場合だけ一時的にマスキングPreviewを表示 | — |
| `privacyConfirmButton` | Checkbox/Button | UserがBatch単位で確認する | ○ |
| `sendToAiButton` | Button | Privacy confirmed後に`SCR-AI-001`へ | — |

**機能説明:** UserがPage、画像品質、Privacy ReviewおよびAI説明言語を確認して送信する。

**処理内容:** Page編集 → Quality確認 → Privacy Review → Language選択 → AI送信。`OK`は送信可、`注意`は明示確認後、`NG`は再撮影まで送信不可。Privacy Reviewが`confirmed`でない場合、送信を開始しない。`sensitive_found`では理由と可能な場合のTransient Previewを示し、`blocked/error`では復帰操作だけを示す。Review UIはBackendのOwner check、Private Storage、Purgeの代替ではない。

**Trace:** `FR-SEC-001` → `KRL-SEC-001` → `KRL-AI-001` / `KRL-API-001`。

**State:** Empty、Quality OK、Quality warning、Quality NG、Privacy review required、Sensitive found、Privacy confirmed、Privacy blocked/error、Language未選択、Sending、Retry。

### 4.6 画面レイアウト（画面名：AI解析結果確認、画面ID：SCR-AI-001）

**内容:** AI status、Classification、Importance、Explanation、抽出値、全文翻訳、Candidate list、Save。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `aiAnalysisState` | Loading | Analyzing / Error / Result | — |
| `documentClassification` | Text | 行政 / 保険 / 税金 / 住居・家賃 / 公共料金 / 学校関係 / 分類不明。`KRL-DATA-001` §4.0のcodeをLabelへ変換。 | — |
| `documentImportance` | Text | 高 / 中 / 低 / 未判定 | — |
| `aiExplanation` | Card | 選択言語の説明 | — |
| `extractedValues` | List | Due / Amount / Action | — |
| `fullTranslationButton` | Button | `MOD-AI-001`を開く | — |
| `candidateList` | List | ToDo Candidate | ○ |
| `candidateSaveButton` | Button | `MOD-TODO-001`を開く | — |
| `reviewFinishButton` | Button | 確認を終える。未保存Candidateがある場合は破棄確認へ進む。 | — |
| `unsavedLeaveModal` | Modal | `保存せずに戻りますか` | — |

**機能説明:** UserがAI resultを確認し、保存するCandidateを選択する。

**処理内容:** AI result表示 → Candidate選択 → Detail編集 → ToDo保存。Result表示だけでは保存しない。`確認を終える`で未保存Candidateがあれば既存のConfirmを表示し、現在のSessionでSaved ToDoが0件ならHome、1件以上ならToDo listへ進む。Candidateが0件でも結果を読んだ後に終了できる。保存済みToDoは破棄しない。

**State:** Analyzing、Partial/unknown、分類不明、未確認、Provider error、Retry、Candidate 0件、Candidate selection。

**Privacy:** AI Error 2回目は期限内だけ画像をMemoryに保持してReviewへ戻れる。Cancel、App終了、Session expiry、Background 5分超過でLocalの未保存データを破棄する。App Kill時もServer側`JOB-ANL-PURGE-001`が固定5分の期限に従ってTransient Objectを削除し、期限後の再取得を許可しない。

### 4.7 画面レイアウト（画面名：ToDo確認・詳細、画面ID：MOD-TODO-001）

**内容:** Bottom sheet、ToDo fields、Payment fields、Invoice image option、Save、Close。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `todoDetailTitle` | Text | AI候補 / ToDo詳細 | — |
| `todoTitleInput` | Input | ToDo名 | ○ |
| `todoActionInput` | Input | 対応内容 | ○ |
| `todoDueDateInput` | Input | 期限 / 未確認 | ○ |
| `todoPaymentFields` | Input | Month / Issued / Due / State | ○ |
| `todoImportanceSelect` | Select | 重要度 | ○ |
| `invoiceImageSaveSwitch` | Switch | Invoice image保存 | ○ |
| `savedInvoiceImages` | Button + inline image | 保存済みImage IDをToDo detailで開く。Record削除後もToDo所有Imageを参照可能 | ○ |
| `invoiceImageError` | ErrorMessage | Image保存Error | — |
| `todoSaveButton` | Button | ToDo保存 | — |
| `todoCloseButton` | IconButton | Close | — |

**機能説明:** Candidateまたは保存済みToDoを確認、編集、保存、完了記録する。

**処理内容:** Field編集 → Validation → ToDo保存。保存済みToDoのPayment編集は対象`payment_record_id`を明示して一件だけ変更し、別RecordやToDo期限を推測で同期しない。Invoice imageはSwitch ON時だけ保存する。ToDo保存成功後にImage保存が失敗してもToDoはSavedとし、Image RetryはこのDetailだけで行う。保存済みImageはIDを開いた時だけ`API-IMG-002`で5分URLを取得し、期限切れなら再取得する。

**State:** Validation、Save success/error、Completed、Overdue、Unknown value、Invoice image save error。

### 4.8 画面レイアウト（画面名：ToDo一覧、画面ID：SCR-TODO-001）

**内容:** View selector、Sort、ToDo list、Status label、Empty state。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `todoListTitle` | Text | ToDo | — |
| `todoViewSelector` | Select | 要対応 / 未完了 / 期限超過 / 完了履歴 | ○ |
| `todoSortControl` | Select | 期限 / 重要度 | ○ |
| `todoList` | List | 保存済みToDo | — |
| `todoRow` | Card | Title / Due / Status | — |
| `todoEmptyState` | Text | Empty message / CTA | — |

**機能説明:** Userが保存済みToDoを状態、期限および重要度で確認する。

**処理内容:** ToDo取得 → View/Sort表示 → Row選択で`MOD-TODO-001`。OverdueまたはDue soonがある場合は初期Viewを`要対応`とする。

**State:** Loading、Empty、Filter result、Overdue、Completed、Error。

### 4.9 画面レイアウト（画面名：プロフィール、画面ID：SCR-PROFILE-001）

**内容:** Account summary、OS permission、App setting、Notification schedule、Save、Delete。

#### 項目説明

| 項目ID | 部品 | 内容 | 入力可 |
|---|---|---|:---:|
| `profileTitle` | Text | Profile | — |
| `accountSummary` | Card | Account情報 | — |
| `profileDisplayNameInput` | Input | 表示名（任意）。空欄で保存すると未設定。 | ○ |
| `osNotificationPermission` | Text + action | 未確認 / 許可 / 暫定許可 / 拒否。拒否時は端末設定への案内 | — |
| `notificationSettingSwitch` | Switch | App Notification setting | ○ |
| `notificationSchedule` | Text | 期限3日前 / 1日前、09:00 JST。期限超過後の追加Pushなし | — |
| `notificationEffectiveState` | Text | App OFF / OS拒否 / Token未登録 / 送信対象。FCM受理を端末到達と表示しない | — |
| `profileSaveButton` | Button | Setting保存 | — |
| `deleteAccountButton` | Button | `MOD-AUTH-001`を開く | — |

**機能説明:** UserがAccountとNotificationを管理する。

**処理内容:** Setting取得 → OS PermissionとApp settingを別表示 → Save。`display_name`は`API-PROFILE-002`で任意に更新・空欄化できる。最初のToDo保存成功後にPermissionを要求し、許可なら`API-NOTIF-003`でDeviceを同期する。拒否・取消なら送信不可の理由と端末設定への案内を表示し、ToDoをBlockしない。App OFFは`API-NOTIF-002`で保存し、未送信Reminderを止める。Logout/Account切替時はDeviceをRevokeする。Rule日数の個別編集UIはMVPに追加しない。

**State:** Loading、Save success/error、Permission unknown/granted/provisional/denied、Device sync error、App OFF、Delete processing/error/success。Account削除のSuccessはTransient/保存Data lifecycleの処理結果を確認してから表示する。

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
| `SCR-HOME-001` | 書類読取 | Always | `SCR-DOC-001` |
| `SCR-DOC-001` | 撮影完了 | 1〜10 pages | `SCR-DOC-002` |
| `SCR-DOC-002` | Send | Quality valid + language selected | `SCR-AI-001` |
| `SCR-AI-001` | Candidate編集 | Candidate exists | `MOD-TODO-001` |
| `MOD-TODO-001` | Save | User confirms | `SCR-AI-001` / Home / ToDo |
| `SCR-HOME-001` | ToDo | Always | `SCR-TODO-001` |
| `SCR-TODO-001` | Row select | Row exists | `MOD-TODO-001` |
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
