---
document_id: KRL-UL-001
document_name: 基本設計書（画面）
project_name: KuraLife
version: 0.1
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - v0.1 basic design
---

# 基本設計書（画面）

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | 基本設計書（画面） |
| 文書コード | KRL-UL-001 |
| バージョン | 0.1 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - v0.1 basic design |

## 1. 本書の目的

本書は、KuraLife MVPのScreen、Modal、UI Stateおよび画面内Componentの基本設計を定義する。開発メンバーが同じ画面ID、項目ID、処理順を使って実装できることを目的とする。

本書では、学校の`基本設計書(Android)`テンプレートに合わせて、各Screen/Modalを次の順番で記載する。

1. 画面レイアウト（Wireframeの構成）
2. 項目説明（Component、項目ID、入力可否）
3. 機能説明（利用者、概要）
4. 処理内容（Event、Validation、保存、Error、画面遷移）

## 2. 共通レイアウト規則

### 2.1 Wireframe

実装前の画面レイアウトは、最終画像ではなくLow-fidelity Wireframeで定義する。Wireframeには、App bar、主要データ、Primary action、Secondary actionおよびNavigationを表示する。

画像、Icon、ColorおよびSpacingの最終値は、後続のUI Layout設計で決定する。Wireframeだけで実装できるように、Component名と動作は項目説明・処理内容に記載する。

### 2.2 Component ID

- Component IDは画面内の項目を識別するための参照名である。
- IDはScreenごとに固有にする。
- `Button`、`Input`、`Select`、`List`など、操作できるComponentは目的が分かる名前にする。
- 最終的なReact Nativeの変数名を変更する場合も、設計書のIDとの対応を残す。

### 2.3 共通状態

| 状態 | 表示ルール | User action |
|---|---|---|
| Loading | 画面構造を残し、処理中であることを表示する。二重送信を防ぐ。 | 処理完了を待つ。必要な場合はCancel。 |
| Empty | 空である理由と次の操作を同じ領域に表示する。 | Primary actionまたは別Viewへ進む。 |
| Error | 失敗内容、保存済みかどうか、次の操作を表示する。 | Retry、Back、Retakeのいずれか。 |
| Permission | 権限が必要な理由を表示する。 | Retry、端末Settings、Cancel。 |
| Success | どの操作が成功したかを表示する。 | 次のScreenまたはClose。 |
| Unknown | 読み取れない値は`未確認`と表示する。推測値を表示しない。 | Userが確認または編集する。 |

### 2.4 Navigation

主Navigationは`Home / ToDo / Profile`の3つとする。書類読取は`SCR-HOME-001`のPrimary actionから開始する。独立したWelcome、Payment、Notification Screenは作成しない。

## 3. Screen / Modal一覧

| Layout ID | Screen / Modal ID | 名称 | Priority |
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

## 4. 画面レイアウト（Wireframe）共通形式

各Sheetまたは各ScreenのWireframeは、次の形式で作成する。

```text
┌─────────────────────────┐
│ Status bar              │
├─────────────────────────┤
│ Screen title        ⋯   │  App bar
├─────────────────────────┤
│ Main message / state    │
│                         │
│ Main content / list     │
│                         │
│ PRIMARY ACTION          │
├─────────────────────────┤
│ Home  ToDo  Profile     │  Main navigation
└─────────────────────────┘
```

Wireframeを作成できない場合でも、少なくとも次の4点を画面内に示す。

- Userが最初に読む内容。
- Userが押すPrimary action。
- 表示する主要データ。
- 次に遷移するScreenまたはModal。

## 5. 画面別基本設計

### 5.1 画面レイアウト（画面名：ユーザー登録、画面ID：SCR-AUTH-001）

**Wireframe:** App bar、登録Form、Validation message、登録Button、Login linkを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Screen title | `registerTitle` | Text | — | ユーザー登録 |
| 2 | Email | `registerEmailInput` | Input | ○ | 必須、Format validation |
| 3 | Password | `registerPasswordInput` | Input | ○ | Secure input |
| 4 | Confirm password | `registerPasswordConfirmInput` | Input | ○ | Passwordと比較する |
| 5 | Validation message | `registerErrorMessage` | ErrorMessage | — | 該当項目の下に表示 |
| 6 | Register button | `registerButton` | Button | — | 登録を実行する |
| 7 | Login link | `loginLink` | Button | — | `SCR-AUTH-002`へ遷移 |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | 未登録のUser |
| 概要 | Email、Passwordおよび確認Passwordを入力してAccountを作成する。 |

#### 処理内容

1. Screen生成時に空のFormを表示する。
2. UserがEmail、Passwordおよび確認Passwordを入力する。
3. `registerButton`押下時に必須、FormatおよびPassword一致を確認する。
4. Validation Errorの場合は、該当項目の下にMessageを表示し、APIを呼び出さない。
5. 正常な場合はLoadingを表示し、二重送信を防止する。
6. Register成功時はSessionを作成し、`SCR-HOME-001`へ遷移する。
7. NetworkまたはAPI Errorの場合は、入力内容を保持してRetryできるようにする。

### 5.2 画面レイアウト（画面名：ログイン、画面ID：SCR-AUTH-002）

**Wireframe:** KuraLife title、Email、Password、Login button、Register linkを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | App title | `loginTitle` | Text | — | KuraLife |
| 2 | Email | `loginEmailInput` | Input | ○ | User ID |
| 3 | Password | `loginPasswordInput` | Input | ○ | Secure input |
| 4 | Error message | `loginErrorMessage` | ErrorMessage | — | Auth / Network Error |
| 5 | Login button | `loginButton` | Button | — | Dashboardへ遷移 |
| 6 | Register link | `registerLink` | Button | — | `SCR-AUTH-001`へ遷移 |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | 登録済みUser |
| 概要 | Login情報を確認し、User専用のDashboardを表示する。 |

#### 処理内容

1. App起動時にSessionを確認する。
2. 有効なSessionがある場合は`SCR-HOME-001`へ遷移する。
3. Sessionがない場合はLogin Formを表示する。
4. `loginButton`押下時に入力値をValidationする。
5. Auth Errorの場合はForm内にErrorを表示し、Retryできるようにする。
6. Login成功時はSessionを作成し、`SCR-HOME-001`へ遷移する。
7. Session expiredの場合、未保存のTransient dataを復元せず、Loginへ案内する。

### 5.3 画面レイアウト（画面名：ダッシュボード、画面ID：SCR-HOME-001）

**Wireframe:** Priority summary、優先ToDo、ToDo preview、Payment history、書類読取Button、Main navigationを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Screen title | `dashboardTitle` | Text | — | Home |
| 2 | Priority summary | `prioritySummary` | Card | — | Overdue / Due soon |
| 3 | Priority ToDo | `priorityTodoCard` | Card | — | `MOD-TODO-001`を開く |
| 4 | ToDo preview | `todoPreviewList` | List | — | 最大5件 |
| 5 | Payment history | `paymentHistorySection` | List | — | Expand / Collapse |
| 6 | Read document | `readDocumentButton` | Button | — | `SCR-DOC-001`へ遷移 |
| 7 | Main navigation | `mainNavigation` | Navigation | — | Home / ToDo / Profile |
| 8 | State message | `dashboardStateMessage` | ErrorMessage | — | Empty / Error |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | Login済みのUser |
| 概要 | 期限、ToDoおよびPayment historyを確認し、次の対応を開始する。 |

#### 処理内容

1. Screen生成時にUserのToDo、期限およびPayment historyを取得する。
2. ToDoはOverdue、Due soon、その他の未完了の順で表示する。
3. `todoPreviewList`は最大5件を表示し、残りは`SCR-TODO-001`へ案内する。
4. Paymentは`billing_month`を基準に表示し、同月・同種類のrecordも統合しない。
5. Payment recordが多い場合は`paymentHistorySection`をExpand/Collapseする。
6. `readDocumentButton`押下時にTransient batchを作成し、`SCR-DOC-001`へ遷移する。
7. ToDoが0件の場合も構造と「書類を読み取る」Buttonを残す。
8. API Errorの場合は保存済みデータを誤って消さず、Retryを表示する。

### 5.4 画面レイアウト（画面名：書類撮影、画面ID：SCR-DOC-001）

**Wireframe:** Camera preview、撮影ガイド、Page counter、Capture button、撮影済みPage、Cancelを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Camera preview | `cameraPreview` | Image | — | Camera表示領域 |
| 2 | Document guide | `documentGuide` | Text | — | 紙の置き方を案内 |
| 3 | Page counter | `pageCounter` | Text | — | `1/10`形式 |
| 4 | Capture button | `captureButton` | Button | — | 1ページ撮影 |
| 5 | Captured pages | `capturedPageList` | List | — | 撮影済みPage |
| 6 | Cancel button | `captureCancelButton` | Button | — | Batch確認を表示 |
| 7 | Camera permission | `cameraPermissionState` | Permission | — | Retry / Settings / Cancel |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | 書類を読み取りたいUser |
| 概要 | 1つの書類を1〜10ページ撮影し、送信前の確認画面へ進む。 |

#### 処理内容

1. Screen生成時にCamera Permissionを確認する。
2. Permissionがない場合は理由、Retry、端末SettingsおよびCancelを表示する。
3. `captureButton`押下時に撮影画像をTransient batchへ追加する。
4. 10ページに達した場合は同じBatchへの追加を停止する。
5. 撮影完了時は自動送信せず、`SCR-DOC-002`へ遷移する。
6. Batchに画像がある状態でCancelする場合は、破棄確認を表示する。

### 5.5 画面レイアウト（画面名：撮影画像確認・送信、画面ID：SCR-DOC-002）

**Wireframe:** Page list、Image preview、Quality result、AI説明言語Select、Send buttonを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Page list | `documentPageList` | List | — | 送信順を表示 |
| 2 | Page preview | `documentPagePreview` | Image | — | 現在のPage |
| 3 | Retake button | `pageRetakeButton` | Button | — | 再撮影 |
| 4 | Delete button | `pageDeleteButton` | Button | — | Page削除 |
| 5 | Quality state | `imageQualityState` | Text | — | OK / 注意 / NG |
| 6 | Quality message | `qualityMessage` | ErrorMessage | — | 問題箇所 |
| 7 | AI language | `aiLanguageSelect` | Select | ○ | Send前に必須 |
| 8 | Send button | `sendToAiButton` | Button | — | `SCR-AI-001`へ遷移 |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | 書類を撮影したUser |
| 概要 | Page順、画像品質およびAI説明言語を確認してAIへ送信する。 |

#### 処理内容

1. Pageを撮影順に表示し、現在の順番を明示する。
2. UserはPageの並び替え、削除および再撮影を実行できる。
3. Qualityが`OK`の場合は送信できる。
4. `注意`の場合は問題を表示し、Userの確認後だけ送信できる。
5. `NG`の場合は送信を停止し、問題Pageの再撮影を促す。
6. `aiLanguageSelect`未選択の場合は`sendToAiButton`を有効にしない。
7. Send開始時はSendingを表示し、完了後に`SCR-AI-001`へ遷移する。

### 5.6 画面レイアウト（画面名：AI解析結果確認、画面ID：SCR-AI-001）

**Wireframe:** AI status、Classification、Importance、Explanation、抽出値、Translation entry、Candidate list、Save buttonを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | AI status | `aiAnalysisState` | Loading | — | Analyzing / Error / Result |
| 2 | Classification | `documentClassification` | Text | — | 行政 / 保険 / 税金 / 分類不明 |
| 3 | Importance | `documentImportance` | Text | — | 高 / 中 / 低 / 未判定 |
| 4 | AI explanation | `aiExplanation` | Card | — | 選択言語で表示 |
| 5 | Extracted values | `extractedValues` | List | — | Due / Amount / Action |
| 6 | Full translation | `fullTranslationButton` | Button | — | `MOD-AI-001`を開く |
| 7 | Candidate list | `candidateList` | List | ○ | 初期状態は未選択 |
| 8 | Candidate save | `candidateSaveButton` | Button | — | `MOD-TODO-001`を開く |
| 9 | Leave confirm | `unsavedLeaveModal` | Modal | — | `保存せずに戻りますか` |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | AI結果を確認するUser |
| 概要 | 書類内容を理解し、保存するToDo Candidateを選択する。 |

#### 処理内容

1. Screen生成時にAnalyzingを表示し、AI処理中であることを示す。
2. Resultは結論、根拠、行動の順で表示する。
3. 読み取れない期限、金額または分類は`未確認`、`未判定`または`分類不明`と表示する。
4. AI resultを表示しただけではToDoを保存しない。
5. Userが全文翻訳を選択した場合は`MOD-AI-001`を表示する。
6. Candidateは未選択で表示し、選択したCandidateだけを`MOD-TODO-001`の保存対象にする。
7. 保存前にScreenを離れる場合は、必ず`保存せずに戻りますか`を表示する。
8. AI Error 2回目は画像をMemoryに保持し、Reviewへ戻れるようにする。
9. Cancel、App終了、Session期限切れまたはBackground 5分超過時は未保存画像とAI resultを削除する。

### 5.7 画面レイアウト（画面名：ToDo確認・詳細、画面ID：MOD-TODO-001）

**Wireframe:** Bottom sheet header、Candidate/ToDo field、Payment field、Invoice image option、Save、Closeを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Sheet title | `todoDetailTitle` | Text | — | AI候補 / ToDo詳細 |
| 2 | ToDo title | `todoTitleInput` | Input | ○ | ToDo名 |
| 3 | Action description | `todoActionInput` | Input | ○ | 対応内容 |
| 4 | Due date | `todoDueDateInput` | Input | ○ | `未確認`可 |
| 5 | Payment fields | `todoPaymentFields` | Input | ○ | Month / Issued / Due / State |
| 6 | Importance | `todoImportanceSelect` | Select | ○ | User修正可 |
| 7 | Invoice save | `invoiceImageSaveSwitch` | Switch | ○ | 初期OFF |
| 8 | Invoice error | `invoiceImageError` | ErrorMessage | — | Detail内Retry |
| 9 | Save button | `todoSaveButton` | Button | — | ToDo保存 |
| 10 | Close button | `todoCloseButton` | IconButton | — | 元のScreenへ戻る |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | Candidateまたは保存済みToDoを確認するUser |
| 概要 | ToDo項目を編集、保存、完了記録し、必要な場合だけInvoice imageを保存する。 |

#### 処理内容

1. AIから開いた場合は`AI候補`、保存済みToDoから開いた場合はToDo詳細として表示する。
2. UserはToDo名、対応内容、期限、金額および重要度を編集できる。
3. 不明値は`未確認`で表示し、必須入力として強制しない。
4. `todoSaveButton`押下時に必要項目をValidationし、Save中は二重送信を防ぐ。
5. ToDo保存成功後はSaved表示を行い、未処理Candidateがあれば`SCR-AI-001`で続けて選択できる。
6. Invoice imageはSwitchがONの場合だけ保存する。Image保存ErrorでもToDo保存結果をRollbackしない。
7. Invoice imageのRetryはこのDetailからだけ実行する。
8. CompleteはUserの記録であり、銀行または支払先の確認とは表示しない。

### 5.8 画面レイアウト（画面名：ToDo一覧、画面ID：SCR-TODO-001）

**Wireframe:** Header、View selector、Sort、ToDo list、Status label、Empty stateを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Screen title | `todoListTitle` | Text | — | ToDo |
| 2 | View selector | `todoViewSelector` | Select | ○ | 要対応 / 未完了 / 期限超過 / 完了履歴 |
| 3 | Sort control | `todoSortControl` | Select | ○ | 期限 / 重要度 |
| 4 | ToDo list | `todoList` | List | — | 保存済みToDo |
| 5 | ToDo row | `todoRow` | Card | — | Title / Due / Status |
| 6 | Empty state | `todoEmptyState` | Text | — | 次の操作を案内 |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | 保存済みToDoを管理するUser |
| 概要 | ToDoを状態、期限および重要度で確認し、Detailを開く。 |

#### 処理内容

1. Screen生成時に保存済みToDoを取得する。
2. OverdueまたはDue soonがある場合は、初期Viewを`要対応`にする。
3. UserがViewまたはSortを変更した場合、同じToDo dataを表示順だけ変更する。
4. ToDo row選択時に`MOD-TODO-001`を開く。
5. CompleteまたはUndo後はStatusとNotification表示を更新する。
6. ToDoが0件の場合はEmpty stateと書類読取への案内を表示する。

### 5.9 画面レイアウト（画面名：プロフィール、画面ID：SCR-PROFILE-001）

**Wireframe:** Account summary、OS permission、App notification setting、Schedule、Save、Deleteを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Screen title | `profileTitle` | Text | — | Profile |
| 2 | Account summary | `accountSummary` | Card | — | Secret dataを表示しない |
| 3 | OS permission | `osNotificationPermission` | Text | — | Granted / Denied |
| 4 | App setting | `notificationSettingSwitch` | Switch | ○ | App設定 |
| 5 | Notification schedule | `notificationSchedule` | Text | — | 3日前 / 1日前 |
| 6 | Save button | `profileSaveButton` | Button | — | Setting保存 |
| 7 | Delete account | `deleteAccountButton` | Button | — | `MOD-AUTH-001`を開く |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | Login済みのUser |
| 概要 | Account、NotificationおよびAccount削除を管理する。 |

#### 処理内容

1. Screen生成時にAccountとNotification settingを取得する。
2. OS PermissionとApp settingを別々に表示する。
3. Notification PermissionがDeniedでもToDo保存、完了および履歴確認を利用可能にする。
4. Setting保存成功時はSuccessを表示し、Error時はRetryを提供する。
5. 最初のToDo保存成功後にOS Notification Permissionを要求する。ただし主要FlowはBlockしない。
6. `deleteAccountButton`押下時に`MOD-AUTH-001`を表示する。

### 5.10 画面レイアウト（画面名：全文翻訳、画面ID：MOD-AI-001）

**Wireframe:** Full-height sheet、Header、Close、原文、翻訳文、Scroll領域、Retryを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Sheet header | `translationHeader` | Text | — | 全文翻訳 |
| 2 | Close button | `translationCloseButton` | IconButton | — | `SCR-AI-001`へ戻る |
| 3 | Original text | `originalText` | Text | — | 原文 |
| 4 | Translated text | `translatedText` | Text | — | Long text scroll |
| 5 | Translation state | `translationState` | Loading | — | Loading / Error / Result |
| 6 | Retry button | `translationRetryButton` | Button | — | TranslationだけRetry |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | AI resultを確認するUser |
| 概要 | AIの全文翻訳を画面内で読み、Close後にAI resultへ戻る。 |

#### 処理内容

1. `fullTranslationButton`押下時にModalを開く。
2. Loading中もHeaderとCloseを表示する。
3. 長文はBodyだけをScrollし、固定高さで切り捨てない。
4. Translation Errorの場合は短い説明と抽出済み情報を残し、RetryまたはCloseを表示する。
5. Close後は元の`SCR-AI-001`へ戻る。

### 5.11 画面レイアウト（画面名：アカウント削除確認、画面ID：MOD-AUTH-001）

**Wireframe:** Warning、削除対象の説明、Cancel、Delete button、Processing/Error stateを表示する。

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Modal title | `deleteModalTitle` | Text | — | アカウント削除 |
| 2 | Warning message | `deleteWarningMessage` | Text | — | 削除の影響 |
| 3 | Cancel button | `deleteCancelButton` | Button | — | Dataを変更しない |
| 4 | Confirm button | `deleteConfirmButton` | Button | — | Destructive action |
| 5 | Delete state | `deleteStateMessage` | Loading | — | Processing / Success / Error |

#### 機能説明

| 項目 | 内容 |
|---|---|
| 利用者 | Accountを削除したいUser |
| 概要 | Account削除を実行する前に影響を説明し、最終確認を行う。 |

#### 処理内容

1. ProfileからModalを開き、背景Screenの操作を無効にする。
2. Cancel時はModalを閉じ、Dataを変更しない。
3. Confirm時はDeletingを表示し、二重送信を防ぐ。
4. Success時はSessionを無効化し、`SCR-AUTH-002`へ戻る。
5. Error時はDelete errorとRetryを表示し、Successと誤認させない。

## 6. 共通処理

### 6.1 Session check

1. App起動時にSessionを確認する。
2. Validの場合は`SCR-HOME-001`へ遷移する。
3. Invalidの場合は`SCR-AUTH-002`を表示する。
4. Session expired時は未保存Transient dataを復元しない。

### 6.2 Notification permission

1. 最初のToDo保存成功後にOS Permissionを要求する。
2. Permission拒否でもToDo、完了、履歴を利用できる。
3. OS PermissionとApp settingは別の状態として表示する。

### 6.3 Privacy / Transient data

1. AI result、未保存Candidateおよび撮影画像は保存前のTransient dataとして扱う。
2. AI Error 2回目は同じBatchの画像をMemoryに保持し、Reviewへ戻れるようにする。
3. Cancel、App close、Session expiryまたはBackground 5分超過時は未保存データを削除する。
4. Userが保存を選択したInvoice imageだけを保存する。

## 7. 画面遷移と処理の対応

| From | Trigger | Condition | To | Data effect |
|---|---|---|---|---|
| App launch | Session check | Valid | `SCR-HOME-001` | User dataを読み込む |
| App launch | Session check | Invalid | `SCR-AUTH-002` | 新規データなし |
| `SCR-AUTH-002` | Login success | Valid credentials | `SCR-HOME-001` | Session作成 |
| `SCR-HOME-001` | Read document | Always | `SCR-DOC-001` | Transient batch開始 |
| `SCR-DOC-001` | Capture complete | 1〜10 pages | `SCR-DOC-002` | Page順を保持 |
| `SCR-DOC-002` | Send | Quality valid + language selected | `SCR-AI-001` | AIへ送信 |
| `SCR-AI-001` | Candidate edit | Candidate exists | `MOD-TODO-001` | Draftのみ |
| `MOD-TODO-001` | Save | User confirms | `SCR-AI-001`またはHome/ToDo | Selected ToDoを保存 |
| `SCR-HOME-001` | ToDo | Always | `SCR-TODO-001` | Saved ToDoを読む |
| `SCR-TODO-001` | Row select | Row exists | `MOD-TODO-001` | ToDoを編集 |
| `SCR-PROFILE-001` | Delete | Always | `MOD-AUTH-001` | Confirm前は変更なし |
| `MOD-AUTH-001` | Confirm delete | Success | `SCR-AUTH-002` | Session無効化 |

## 8. TBD

| No. | 項目 | 決定先 |
|---:|---|---|
| 1 | React Nativeの最終Component名とnavigation実装 | Implementation設計 |
| 2 | 登録項目、Password規則、Token/Session | API・認証設計 |
| 3 | AI Provider、JSON Schema、Confidence、Error形式 | `KRL-AI-001` |
| 4 | 画像品質検出の技術閾値 | 画像処理技術検証 |
| 5 | Transient imageのLifecycle実装 | `KRL-DATA-001` / React Native Lifecycle |
| 6 | Account削除時の完全削除、保持、Backup | `KRL-DATA-001` |
| 7 | Notification channel、OS API、Overdue後の扱い | Notification設計 |
| 8 | Invoice imageのStorage、容量、保持期間 | Data / API設計 |
| 9 | 最終文言、翻訳品質、実機の文字量 | Basic Design / Localization検証 |

## 9. 実装前チェックリスト

- [ ] 各Screen/ModalにWireframe、`項目説明`、`機能説明`、`処理内容`がある。
- [ ] `項目ID`がWireframe、処理内容および実装の参照名として追跡できる。
- [ ] Primary actionが各Screenで1つに整理されている。
- [ ] Loading、Empty、Error、Permission、Successの必要な状態がある。
- [ ] AI CandidateとSaved ToDoの表示と状態が区別されている。
- [ ] 未確認の期限・金額・分類を推測値として表示しない。
- [ ] Payment recordを同月・同種類でも統合しない。
- [ ] Invoice imageはUserが選択した場合だけ保存する。
- [ ] Notification Permissionを拒否してもToDoを利用できる。
- [ ] Modal Close後に正しい元のScreenへ戻る。
- [ ] 長い翻訳、文字拡大および320px相当の幅で内容が切れないことを確認する。

## 10. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | `基本設計書(Android)`の構成に合わせ、Screen/Modal、項目説明、機能説明、処理内容を整理。 |
