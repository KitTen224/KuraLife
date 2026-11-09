---
document_id: KRL-SF-002
document_name: 画面フロー
project_name: KuraLife
version: 0.9
date: 2026/11/06
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - implementation reference
---

# 画面フロー

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | 画面フロー |
| 文書コード | KRL-SF-002 |
| バージョン | 0.9 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - implementation reference |

## 1. 本書の目的

このファイルは、開発メンバーが画面のつながりとエラー時の戻り先を確認するための実装用フローである。

基本の流れは次のとおりである。

```text
Login -> Dashboard -> 書類撮影 -> 画像確認 -> Privacy Review -> AI解析 -> ToDo確認・保存
```

Payment historyはDashboard内、Notification設定はProfile内で扱う。MVPでは独立したPayment Screen、Notification Screen、Welcome Screenを作成しない。

## 2. 記号と状態

### 2.1 Screen / Modal

| 種類 | 意味 |
|---|---|
| Screen | 独立した画面。Navigationで移動する。 |
| Modal | 現在の画面の上に表示する。Close後は元の画面に戻る。 |
| State | Loading、Error、Empty、Permissionなど、画面内の状態。 |

### 2.2 状態ラベル

| ラベル | 意味 |
|---|---|
| `CONFIRMED` | 既に確認済みの内容。 |
| `DESIGN DECISION v0.2` | v0.2で設計判断した内容。 |
| `PROPOSED` | まだ確認が必要な提案。 |
| `TBD` | 別の設計書または技術検証で決める内容。 |
| `OUT OF SCOPE` | MVPでは実装しない内容。 |

### 2.3 矢印

- 実線: 通常の主フロー。
- 破線: Back、Cancel、Errorからの復帰。
- `Transient`: 現在のFlow中だけの一時データ。保存しない。
- `Saved`: Userが確認して保存したデータ。

## 3. 主ナビゲーション

| ナビゲーション | Screen | 役割 |
|---|---|---|
| Home | `SCR-HOME-001` | 期限、ToDo、Paymentを確認する。 |
| ToDo | `SCR-TODO-001` | 保存済みToDoを管理する。 |
| Profile | `SCR-PROFILE-001` | AccountとNotificationを管理する。 |

書類読取はHomeの主ボタン「書類を読み取る」から開始する。

## 4. 全体フロー

```mermaid
%%{ init: { "flowchart": { "curve": "linear", "rankSpacing": 80, "nodeSpacing": 50, "padding": 24 }, "themeVariables": { "edgeLabelBackground": "#ffffff" } } }%%
%% Title: KuraLife MVP screen flow overview
graph LR
    launch["App launch"] --> session["Session check"]
    session -->|"valid"| home["SCR-HOME-001\nDashboard"]
    session -.->|"invalid"| login["SCR-AUTH-002\nLogin"]
    login -->|"success"| home
    home -->|"read doc"| doc["SCR-DOC-001\nCapture"]
    doc -->|"review"| review["SCR-DOC-002\nReview"]
    review -->|"privacy review"| privacy["Privacy Review\nrequired/confirmed/blocked"]
    privacy -->|"confirmed"| ai["SCR-AI-001\nAI result"]
    privacy -.->|"blocked/error"| review
    ai -->|"save"| todo["MOD-TODO-001\nToDo detail"]
    todo -->|"done"| home
    home -->|"manage"| list["SCR-TODO-001\nToDo list"]
    home -->|"settings"| profile["SCR-PROFILE-001\nProfile"]
    profile -.->|"delete"| delete["MOD-AUTH-001\nDelete confirm"]
    delete -.->|"success"| login

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    class launch,home,doc,review,privacy,ai,todo,list,profile userFacing
    class session,login,delete,privacy security
```

## 5. FLOW-AUTH-001 - 起動・Login

| Step | User/System | 操作 | 次の画面・状態 |
|---:|---|---|---|
| 1 | System | Appを起動する。 | Session checking |
| 2 | System | Sessionを確認する。 | 有効: `SCR-HOME-001` / 無効: `SCR-AUTH-002` |
| 3 | User | Login情報を入力する。 | 成功: `SCR-HOME-001` |
| 4 | User | 登録リンクを押す。 | `SCR-AUTH-001` |
| 5 | User | 登録を完了する。 | `SCR-HOME-001` |

| Error | 表示 | 復帰 |
|---|---|---|
| Session expired | Session期限切れ | `SCR-AUTH-002`へ移動。未保存データは復元しない。 |
| Login error | Form内Error | 入力修正またはRetry。 |
| Network error | 接続Error | Retry。 |
| Register duplicate | 項目Error | 入力修正またはLoginへ戻る。 |

## 6. FLOW-DOC-001 - 書類撮影・画像確認

### 6.1 主フロー

| Step | User action | From | To |
|---:|---|---|---|
| 1 | 「書類を読み取る」を押す。 | `SCR-HOME-001` | `SCR-DOC-001` |
| 2 | Camera Permissionを許可する。 | Permission state | Camera preview |
| 3 | 1ページを撮影する。 | `SCR-DOC-001` | 同じScreen |
| 4 | 追加撮影または完了を選ぶ。 | `SCR-DOC-001` | `SCR-DOC-002` |
| 5 | 順序、削除、再撮影を確認する。 | `SCR-DOC-002` | 同じScreen |
| 6 | AI説明言語を選ぶ。 | `SCR-DOC-002` | 同じScreen |
| 7 | Privacy Reviewを開始し、必要ならSensitive/Masking Previewを確認する。 | `SCR-DOC-002` | 同じScreenのPrivacy state |
| 8 | Privacy Reviewを`confirmed`にしてAIへ送信する。 | `SCR-DOC-002` | `SCR-AI-001` |

### 6.2 必須ルール

| 条件 | 動作 |
|---|---|
| 最大ページ数 | 10ページ。11ページ目は同じBatchに追加しない。 |
| Quality `OK` | 送信できる。 |
| Quality `注意` | 問題を表示し、Userが確認した場合だけ送信できる。 |
| Quality `NG` | 送信できない。問題ページを再撮影する。 |
| AI説明言語未選択 | 送信できない。送信前に選択する。 |
| Privacy Review `required` | 送信できない。User確認を求める。 |
| Sensitive found | 理由と可能な場合のTransient Previewを表示し、未確認なら送信しない。 |
| Privacy `blocked/error` | Providerへ送信せず、Retry、Retake、CancelまたはBackへ戻す。 |
| Camera Permission拒否 | Retry、端末Settings案内、Cancelを表示する。 |

```mermaid
%%{ init: { "flowchart": { "curve": "linear", "rankSpacing": 80, "nodeSpacing": 50, "padding": 24 }, "themeVariables": { "edgeLabelBackground": "#ffffff" } } }%%
%% Title: Capture and review flow
graph LR
    home["Dashboard"] --> capture["Capture document"]
    capture --> permission{"Camera permission?"}
    permission -->|"allow"| shot["Capture page"]
    permission -.->|"deny"| permissionError["Permission error"]
    permissionError -.->|"retry"| permission
    shot --> review["Review pages"]
    review --> quality{"Image quality"}
    quality -->|"OK"| language["Choose AI language"]
    quality -->|"warning"| confirm["Confirm send"]
    quality -.->|"NG"| retake["Retake page"]
    retake -.->|"back"| review
    confirm --> language
    language --> privacy["Privacy Review"]
    privacy -->|"confirmed"| send["Send to AI"]
    privacy -.->|"required/sensitive/blocked"| review

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    classDef decision fill:#F0A500,stroke:#D97706,color:#111
    classDef external fill:#6B7280,stroke:#374151,color:#fff,stroke-dasharray:4
    class home,capture,shot,review,language,confirm,retake userFacing
    class permission,quality decision
    class permissionError security
    class send external
```

## 7. FLOW-AI-001 - AI解析・ToDo候補

### 7.1 AI解析

| Step | 操作・処理 | 次の状態 |
|---:|---|---|
| 1 | `SCR-DOC-002`から送信する。 | `SCR-AI-001` Analyzing |
| 2 | Systemがページ順を維持してAIへ送る。 | Processing |
| 3 | 結果を表示する。 | 分類、重要度、説明、抽出値 |
| 4 | Userが結果を確認する。 | Candidate選択へ |
| 5 | 必要なら全文翻訳を開く。Sessionの`result`と有効期限を確認し、`API-DOC-005`で翻訳を要求する。 | `MOD-AI-001` Loading → Result / Error |

`API-DOC-001`の`queued`と処理中の`analyzing`は、どちらも`SCR-AI-001`のLoadingとして表示する。`API-DOC-002`が`result`を返した後だけCandidate確認と全文翻訳を有効にする。`error`時は既存の解析Retry規則を使い、翻訳だけのErrorはSession Statusを変更しない。

### 7.2 不明値

| 不明な項目 | 表示 | 動作 |
|---|---|---|
| 分類 | `分類不明` | Candidateを確認できる。 |
| 期限 | `期限: 未確認` | Deadline notificationを作らない。 |
| 金額 | `金額: 未確認` | 金額を推測しない。 |
| 重要度 | `重要度: 未判定` | ToDo Modalで修正できる。 |
| Full translation | Translation Error | Short explanationとCandidateは残す。Session有効・QuotaありならModal内Retry、期限切れ/Quota不足ならClose。 |
| AI/JSON/Provider/Timeout | Error + Retry | ToDoを作成しない。 |

### 7.3 AI Retry

```text
AI error
  -> Retry 1回目
      -> Success: 結果を表示
      -> Error 2回目: Memory内に画像を保持 -> ReviewまたはCancel
```

- 同じBatchの3回目Retryはしない。
- Reviewへ戻り、ページを再撮影・削除・変更した場合は新しい解析としてRetry回数をリセットする。
- Cancel、App終了、Session期限切れ、Background 5分超過で未保存画像とAI resultを復元しない。MobileはLocal stateを破棄し、Serverは作成から固定5分の`expires_at`以降のRead/Saveを拒否する。App KillでClient通知がない場合も`JOB-ANL-PURGE-001`がPrivate ObjectとTransient metadataを削除する。Storage失敗時はServerで再試行する。
- AI resultを表示しただけではToDoを保存しない。

状態: `DESIGN DECISION v0.2`。

## 8. FLOW-TODO-001 - Candidate保存

### 8.1 保存ルール

- Candidateは初期状態`未選択`。
- Candidateごとに選択、編集、保存を行う。
- 選択して保存したCandidateだけがToDoになる。
- 未選択CandidateはDashboard、ToDo list、Notificationに出さない。
- 請求書画像保存はOFFが初期値。ONの場合だけ保存処理を行う。

### 8.2 一部保存後の動作

| 状態 | 動作 |
|---|---|
| Candidateを保存した | 保存済みと表示し、二重保存を防ぐ。 |
| 未処理Candidateがある | `SCR-AI-001`に残り、続けて選択できる。 |
| 画像を見直したい | Userが選んだ場合だけ`SCR-DOC-002`へ戻る。 |
| Reviewで画像を変更した | AI resultをStaleにし、再解析する。 |
| 全Candidateを処理した | `SCR-AI-001`で「確認を終える」を選べる。自動で結果画面を閉じない。 |
| Userが「確認を終える」を選んだ | 未保存Candidateがあれば既存の`保存せずに戻りますか`で破棄を確認する。Session内の保存済みToDoが1件以上なら`SCR-TODO-001`、0件なら`SCR-HOME-001`へ進む。 |

Candidateが0件でも解析結果の説明を表示し、Userが「確認を終える」を押した時に`SCR-HOME-001`へ戻す。未選択Candidateが残る限り自動遷移しない。保存済みToDoの件数は現在のAnalysis Sessionに紐づくSave成功数で判断し、失敗したSaveや選択のみのCandidateは数えない。終了時は`API-DOC-004`でSessionのTransient dataを破棄するが、保存済みToDoは削除しない。

### 8.3 保存前に離れる

`SCR-AI-001`から保存前に離れる場合は、必ず`保存せずに戻りますか`を表示する。

| User action | 動作 |
|---|---|
| Cancel | `SCR-AI-001`に残る。 |
| Confirm | `API-DOC-004`の`202 Accepted`でSessionを即時利用不可にし、Server Purgeを受け付ける。未保存Candidate、AI result、未保存画像ObjectはServerが削除確認まで処理し、保存済みToDoは残す。保存済みToDoがある場合は、その旨を確認文に補足する。Backによる終了もSave成功数0件ならHome、1件以上ならToDo listへ進む。API受付Errorは成功と表示せず、Retryを案内する。 |
| Appを閉じる | 次回起動時にTransient dataを復元しない。Serverは期限で自律的にPurgeし、AppからのDelete Request到達に依存しない。 |

## 9. FLOW-TODO-002 - ToDo・Payment管理

```mermaid
%%{ init: { "flowchart": { "curve": "linear", "rankSpacing": 80, "nodeSpacing": 50, "padding": 24 }, "themeVariables": { "edgeLabelBackground": "#ffffff" } } }%%
%% Title: ToDo management flow
graph LR
    home["Dashboard"] --> list["ToDo list"]
    list --> detail["ToDo detail"]
    detail --> edit["Edit fields"]
    edit --> save["Save changes"]
    detail --> complete["Mark complete"]
    complete --> history["Completed history"]
    detail -.->|"delete"| delete["Delete confirm"]
    delete -.->|"cancel"| detail
    delete -->|"confirm"| list
    list -.->|"filter"| filtered["Filtered list"]

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    class home,list,detail,edit,save,complete,history,filtered userFacing
    class delete security
```

### 9.1 ToDo状態

| 状態 | 条件 | 表示・通知 |
|---|---|---|
| 未期限 | 期限まで3日より長い | 期限日を表示。3日前/1日前に通知。 |
| 近日期限 | 期限まで3日以内 | `近日期限`を表示。 |
| 期限超過 | 期限を過ぎ、未完了 | `期限超過`をDashboard/ToDoで表示し、追加Pushはしない。 |
| 完了 | Userが完了を記録 | `完了`、`completed_at`を表示。未送信通知を停止。 |
| 期限未確認 | `due_at = 未確認` | 通知を作らない。 |

### 9.2 Paymentの重要ルール

- Payment historyは`SCR-HOME-001`内で月別に表示する。
- 同じ月・同じ種類のPayment recordを1つにまとめない。
- 多い場合はPayment領域をExpand/Collapseする。
- ToDo完了はUserの記録であり、銀行や支払先の確認ではない。
- Payment stateは`unpaid`、`paid_by_user`、`unconfirmed`を区別する。
- `paid_at`はUserが記録した日である。
- Invoice imageの保存は任意。保存ErrorのRetryは`MOD-TODO-001`からだけ行う。
- `API-HOME-002`は`payment_record_id`ごとの行を返す。対象月不明は「対象月未確認」に表示し、`todo_id=null`でも履歴から消さない。
- Dashboard内の行で`API-PAY-001`を使って一件編集する。Payment編集はToDo期限・通知を自動更新しない。Record削除は対象を示してConfirmした後`API-PAY-002`で一件だけ行う。Cancelでは変更しない。
- ToDoを削除した場合もPayment recordは残し、ToDoとのLinkだけを外す。ToDoに所有されるInvoice imageは既存の削除規則に従う。Recordだけの削除ではToDoとImageを残し、ImageのRecord Linkだけを外す。
- 行に保存済み`invoice_image_id`がある時だけ「画像を表示」を出し、押した時に`API-IMG-002`から5分URLを取得してInline表示する。期限切れは再取得し、表示Errorと保存ErrorのRetryを混同しない。

## 10. FLOW-ACCOUNT-001 - Profile・Notification・削除

### 10.1 Notification

| タイミング | 動作 |
|---|---|
| Profileを開く | OS PermissionとApp settingを分け、MVP固定の3日前/1日前・09:00 JSTと有効/無効の理由を表示する。日数別Toggleは作らない。 |
| 最初のToDo保存後 | Notification Permissionを要求する。許可時はFCM登録を`API-NOTIF-003`で同期する。主要FlowはBlockしない。 |
| Permission拒否/取消 | Device登録をRevokeし、ToDo保存、完了、履歴確認は利用できる。ProfileにOS設定への案内を出す。 |
| App setting OFF/ON | OFFは`API-NOTIF-002`で未送信/Retry待ちをCancel。ONはOS Permission/Tokenが有効な場合だけ未来の予定を対象とする。 |
| ToDo期限変更・完了・削除 | 未送信/Retry待ちをCancelし、期限変更だけ新期限の未来の3日前/1日前を再計算する。FCM受理済みPushは取消不能。 |
| 09:00 JSTの予定日 | 未完了・期限あり・App/OS許可・有効DeviceだけをDevice別に送る。一時Errorは同日最大3試行。過期ToDoにはPushしない。 |
| Pushを開く | `todo_id`から最新状態を取得し、有効ToDoなら`MOD-TODO-001`を開く。削除済み/権限なしなら`SCR-HOME-001`に戻して現在状態を表示する。 |

FCMのMessage IDはProvider受理を示し、端末に表示された証拠ではない。Foreground/Background/通知Previewの実機動作は`KRL-TS-001`で検証する。独立Notification Screenは作らない。

### 10.2 アカウント削除

```mermaid
%%{ init: { "flowchart": { "curve": "linear", "rankSpacing": 80, "nodeSpacing": 50, "padding": 24 }, "themeVariables": { "edgeLabelBackground": "#ffffff" } } }%%
%% Title: Account deletion flow
graph LR
    profile["Profile"] --> modal["Delete confirmation"]
    modal -.->|"cancel"| profile
    modal -->|"confirm"| processing["Deleting"]
    processing -->|"success"| login["Login"]
    processing -.->|"error"| error["Delete error"]
    error -.->|"retry"| processing

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    class profile,login,error userFacing
    class modal,processing security
```

- Delete Modalで最終確認する。
- Cancelではデータを変更しない。
- SuccessではSessionを無効化し、`SCR-AUTH-002`へ戻る。
- Delete ErrorをSuccessと表示しない。
- データの完全削除時期は`KRL-DATA-001`で定義する。

## 11. 画面遷移マトリクス

| From | Trigger | Condition | To | Data effect |
|---|---|---|---|---|
| App launch | Session check | Valid | `SCR-HOME-001` | User dataを読み込む |
| App launch | Session check | Invalid | `SCR-AUTH-002` | 新規データなし |
| `SCR-AUTH-002` | Login success | Valid credentials | `SCR-HOME-001` | Session作成 |
| `SCR-AUTH-001` | Register success | Valid form | `SCR-HOME-001` | Account/Session作成 |
| `SCR-HOME-001` | 書類読取 | Always | `SCR-DOC-001` | Transient Batch開始 |
| `SCR-DOC-001` | 撮影完了 | 1-10 pages | `SCR-DOC-002` | ページ順を保持 |
| `SCR-DOC-002` | Privacy Review | Quality valid + language chosen | 同Screen state | `required/sensitive/confirmed/blocked`を表示 |
| `SCR-DOC-002` | Send | Quality valid + language chosen + Privacy confirmed | `SCR-AI-001` | User確認済みBatchだけをAIへ送信 |
| `SCR-DOC-002` | Quality NG | Detected | 同ScreenのError state | AI送信をBlock |
| `SCR-AI-001` | 全文翻訳 | Result available | `MOD-AI-001` | 保存なし |
| `SCR-AI-001` | Candidate編集 | Candidate exists | `MOD-TODO-001` | Draftのみ |
| `MOD-TODO-001` | Save | User confirms | `SCR-AI-001` | Selected ToDoを保存しReviewまたは終了Actionへ |
| `SCR-AI-001` | 確認を終える | Session内Saved ToDoが1件以上 | `SCR-TODO-001` | 未保存Candidateは確認後に破棄、保存済みToDoは保持 |
| `SCR-AI-001` | 確認を終える | Session内Saved ToDoが0件 | `SCR-HOME-001` | 未保存Candidateは確認後に破棄、ToDoを作成しない |
| `MOD-TODO-001` | Retry image | Previous image Error | `MOD-TODO-001` | ImageだけRetry |
| `SCR-HOME-001` | ToDo | Always | `SCR-TODO-001` | 保存済みToDoを読む |
| `SCR-HOME-001` | Payment行Edit | Record Owner | 同ScreenのEdit state | `API-PAY-001`で一件更新。ToDo/通知は維持 |
| `SCR-HOME-001` | Payment行Delete confirm | Record Owner | 同ScreenのConfirm/結果state | `API-PAY-002`で一件削除。Cancel時は変更なし |
| `SCR-HOME-001` | 画像を表示 | 保存済みImage IDあり | 同ScreenのInline image state | `API-IMG-002`を開く時に呼ぶ。期限切れなら再取得 |
| `SCR-TODO-001` | Row select | Row exists | `MOD-TODO-001` | ToDoを編集 |
| `MOD-TODO-001` | Due edit / Complete / Delete | Owner operation succeeds | 同ModalまたはToDo一覧 | 未送信NotificationをCancel。Due editは未来の予定だけ再計算 |
| `SCR-PROFILE-001` | Notification OFF/ON | Save success | 同Screen | `API-NOTIF-002`で更新し、OS Permissionとは別状態を表示 |
| Push tap | `todo_id`を再取得 | 有効ToDo | `MOD-TODO-001` | 現在のToDoを表示。Pushの旧本文を正としない |
| Push tap | `todo_id`を再取得 | 削除済み/権限なし | `SCR-HOME-001` | 現在状態を表示。古いPushからデータを復元しない |
| `SCR-PROFILE-001` | Delete | Always | `MOD-AUTH-001` | Confirm前は変更なし |
| `MOD-AUTH-001` | Confirm delete | Success | `SCR-AUTH-002` | Session無効化 |

## 12. 次の設計書で決めるTBD

| 項目 | 決定先 |
|---|---|
| Background 5分後のLocal state破棄 | React Native Lifecycle設計。Server側の期限Purgeは`JOB-ANL-PURGE-001`で定義済み。 |
| 画像変更時の再解析確認文言 | Basic Design / Layout |
| Invoice image save Errorの再表示UI | Basic Design / API設計 |
| FCM/APNsの実機受信・Token API Version | Native実装/Device test。Overdue PushなしはB5で決定済み。 |
| Account削除時の完全削除・Backup | `KRL-DATA-001` |

## 13. 実装チェックリスト

- [ ] Login -> Dashboard -> Capture -> Review -> AI -> ToDo saveが動く。
- [ ] Permission、Quality NG、AI Error、Network Error、Save Errorから復帰できる。
- [ ] Privacy Reviewの未確認、Sensitive found、Blocked/ErrorでAI送信が止まり、復帰操作がある。
- [ ] Userが選択していないCandidateを保存しない。
- [ ] 不明な期限・金額・Payment confirmationを自動生成しない。
- [ ] 同月・同種類のPayment recordを統合しない。
- [ ] Invoice imageはUserが選択した場合だけ保存する。
- [ ] 保存前に`保存せずに戻りますか`を表示する。
- [ ] Notification Permissionを拒否してもToDoを使える。
- [ ] Modalを閉じた後に正しいScreenへ戻る。

## 14. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | 詳細なFlow、Error branch、Mermaid図および画面遷移マトリクスの初版。 |
| 0.2 | 2026/10/30 | Reviewで確認した保存前Confirm、AI Retry/Privacy、Notification、PaymentおよびCandidate継続処理を反映。 |
| 0.3 | 2026/10/30 | 開発メンバー向けに重複説明とレビュー用情報を整理し、短い実装参照形式に変更。 |
| 0.4 | 2026/10/30 | Round 1 B1: 全文翻訳のOn-demand RequestとError復帰を明記。 |
| 0.5 | 2026/10/30 | Round 1 B3/F12: Candidate終了操作、0件/保存ありの遷移とSaved ToDo保護を確定。 |
| 0.6 | 2026/10/30 | Round 1 B4/F11/F13: Payment record個別操作、ToDo削除後の履歴、画像表示URLのOn-demand取得を追加。 |
| 0.7 | 2026/10/30 | Round 1 B5/F03: 09:00 JST Push、Permission/App設定、期限変更時Cancel、過期のUI表示を同期。 |
| 0.8 | 2026/10/30 | Round 1 B6/NEW-04: App Kill時にもServerが期限Purgeし、Local破棄と分離することを明記。 |
| 0.9 | 2026/11/06 | `FR-SEC-001`のPrivacy ReviewをCapture→AIフロー、Mermaid図、必須ルール、遷移表、Checklistへ追加。Detector/Masking/Block範囲は`PROPOSED/TBD`。 |
