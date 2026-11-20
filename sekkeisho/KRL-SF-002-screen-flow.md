---
document_id: KRL-SF-002
document_name: 画面フロー
project_name: KuraLife
version: 3.1
date: 2026/11/20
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
| バージョン | 3.1 |
| 作成日 | 2026/11/20 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - implementation reference |

## 1. 本書の目的

このファイルは、開発メンバーが画面のつながりとエラー時の戻り先を確認するための実装用フローである。

基本の流れは次のとおりである。

```text
Login -> Dashboard -> 撮影前プライバシー準備 -> 書類撮影 -> 画像確認 -> Privacy Review -> AI解析 -> ToDo確認・保存
```

Home（`SCR-HOME-001`）はToDo previewと対象月のPayment記録状況を表示する。Payment historyはBills（`SCR-PAY-001`）の末尾に表示し、完了Recordの単体Delete/Delete allを提供する。PaymentRecordのEdit UIは設けない。Homeの月次状態はUserの記録を集計したもので、銀行確認を示さない。Notification設定はProfile内で扱い、Notification ScreenとWelcome Screenは作成しない。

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
| Usage policy | `SCR-POLICY-001` | ProfileからDraftの利用ポリシーを確認する。 |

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
    home -->|"read doc"| prep["SCR-DOC-000\nPre-capture privacy preparation"]
    prep -->|"ready"| doc["SCR-DOC-001\nNative Document Scanner"]
    doc -->|"pages ready"| review["SCR-DOC-002\nReview"]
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
| 1 | 「書類を読み取る」を押す。 | `SCR-HOME-001` | `SCR-DOC-000` |
| 2 | 書類種別を選び、手動で覆う情報の例を確認する。 | `SCR-DOC-000` | 同じScreen |
| 3 | 「撮影準備完了」を押す。 | `SCR-DOC-000` | Native Document Scannerを直接開く |
| 4 | Camera Permissionを許可する。 | Native scanner permission state | Native scanner |
| 5 | 1ページ以上を撮影し、scannerの完了操作を行う。 | Native Document Scanner | `SCR-DOC-002` |
| 6 | Reviewで追加撮影を選ぶ。 | `SCR-DOC-002` | Native Document Scannerを直接開く |
| 7 | Reviewで画像を選択、削除、追加、順序変更する。 | `SCR-DOC-002` | 同じScreen / Native Document Scanner |
| 8 | Review内でAI説明言語を1つ選ぶ。 | `SCR-DOC-002` | 同じScreen |
| 9 | Privacy Reviewを開始し、必要ならSensitive/Masking Previewを確認する。 | `SCR-DOC-002` | 同じScreenのPrivacy state |
| 10 | Privacy Reviewを`confirmed`にしてMock AI Reviewへ送信する。 | `SCR-DOC-002` | `SCR-AI-001` |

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
| Camera Permission拒否 | Retryを表示する。OSが再Promptできない場合だけ端末Settings案内を表示し、Cancelを許可する。 |

### 6.3 Stage 5 Core UX refinement

Product Owner確認済みのStage 5 behaviorを次のとおり実装参照として確定する。

| UX area | Canonical behavior |
|---|---|
| Pre-capture preparation | Homeの主ボタンは`SCR-DOC-000`へ進む。書類種別を選ぶと、必要な情報を覆う手動ガイド例を表示する。「撮影準備完了」は中間のKuraLife画面を挟まず、Native Document Scannerを直接開く。CancelはTransient batchを破棄してHomeへ戻る。自動検出・自動Masking・安全保証とは扱わない。 |
| Review | `SCR-DOC-002`にpreview、horizontal page rail、page delete、Add page、explanation languageのSelect box、Privacy boundary、Send、Cancelを置く。Language専用Screenは主経路に使わない。未選択時の説明言語は日本語。 |
| Page navigation | 左右矢印は選択pageの移動だけに使う。表示番号は1始まり。Page order変更は別の明示controlで行い、矢印と混同させない。 |
| Add page | `SCR-DOC-002`のAdd pageからNative Document Scannerを直接開き、成功時にReviewへ戻る。Cancel時は既存batchを変更しない。 |
| Mock error | Processing failureはbatch/languageを保持して`SCR-DOC-002`へ戻し、inline errorと明示Retryを表示する。無限自動Retryはしない。 |
| AI explanation | 成功時だけ`SCR-AI-001`へ進む。Explanationを主内容とし、原文はcollapsed stateで表示する。Result表示だけでは保存しない。 |
| Candidate save | `Add to ToDo`でGoal + Subtaskを包む一つのTask Plan combo Reviewへ進む。Candidateはin-memory transient draftとし、combo全体を選択した後、Subtaskの追加/削除/並べ替え/編集を行い、最後の`Save task plan`でだけ`API-TASK-PLAN-001`を呼ぶ。Goal/source deadlineは固定する。独立ActionはGoalを強制せず通常のToDo候補として扱う。 |
| Cancel lifecycle | Capture/AI/CandidateをCancelすると確認後にTransient dataを破棄してHomeへ戻る。保存済みToDoは破棄しない。 |

```mermaid
%%{ init: { "flowchart": { "curve": "linear", "rankSpacing": 80, "nodeSpacing": 50, "padding": 24 }, "themeVariables": { "edgeLabelBackground": "#ffffff" } } }%%
%% Title: Capture and review flow
graph LR
    home["Dashboard"] --> prep["Pre-capture privacy preparation"]
    prep -->|"ready"| capture["Native Document Scanner"]
    prep -.->|"cancel"| home
    capture --> permission{"Camera permission?"}
    permission -->|"allow / pages captured"| review["Review + language"]
    permission -.->|"deny"| permissionError["Permission error"]
    permissionError -.->|"retry"| permission
    review -.->|"Add page"| add["Native Document Scanner"]
    add -.->|"success or cancel"| review
    review --> quality{"Image quality"}
    quality -->|"OK/warning"| privacy["Privacy/mock boundary"]
    quality -.->|"NG"| reviewError["Inline review error"]
    reviewError -.->|"Retry or edit"| review
    privacy -->|"confirmed"| send["Mock AI processing"]
    privacy -.->|"required/sensitive/blocked"| review

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    classDef decision fill:#F0A500,stroke:#D97706,color:#111
    classDef external fill:#6B7280,stroke:#374151,color:#fff,stroke-dasharray:4
    class home,capture,review,add,reviewError userFacing
    class permission,quality decision
    class permissionError security
    class send external
```

## 7. FLOW-AI-001 - AI解析・ToDo候補

### 7.1 AI解析

| Step | 操作・処理 | 次の状態 |
|---:|---|---|
| 1 | `SCR-DOC-002`からMock AI Reviewを送信する。 | `SCR-AI-001` Analyzing |
| 2 | Systemがページ順を維持してAIへ送る。 | Processing |
| 3 | 結果を表示する。 | 分類、重要度（値のみのCompact Chip）、説明、抽出値 |
| 4 | Userが結果を確認する。 | Goal + Subtask Task Plan選択へ |
| 5 | 必要なら全文翻訳を開く。Sessionの`result`と有効期限を確認し、`API-DOC-005`で翻訳を要求する。 | `MOD-AI-001` Loading → Result / Error |

`API-DOC-001`の`queued`と処理中の`analyzing`は、どちらも`SCR-AI-001`のLoadingとして表示する。Stage 5 Mockでは成功時だけExplanationを表示し、failure時はページbatchを保持して`SCR-DOC-002`へ戻る。`API-DOC-002`が`result`を返した後だけCandidate確認と全文翻訳を有効にする。`error`時は既存の解析Retry規則を使い、翻訳だけのErrorはSession Statusを変更しない。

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

- Task Plan comboは初期状態`未選択`。独立Actionは単独Candidateとして扱う。
- `SCR-AI-001`の`Add to ToDo`でCandidate Reviewへ進み、combo全体を選択・解除する。
- Combo内でSubtaskを追加、削除、上下移動、許可された範囲の編集ができる。Goalは固定する。
- 最終的な`Save to ToDo`で確認済みのcomboまたはstandalone Candidateを保存する。保存前はすべてin-memory transient draftである。
- 保存したCandidateだけがToDoになる。削除したSubtaskや見送ったCandidateはDashboard、ToDo list、Notificationに出さない。
- Candidateの`payment_detected=true`は保存時にPayment historyへ一件を同時作成する。`false`またはPayment factsなしはPaymentを作成しない。作成Recordは未払い・Provider未確認として扱い、定期Scheduleは推測しない。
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
    list --> plan["Task Plan group"]
    plan --> goal["Goal"]
    goal --> subtasks["Indented Subtasks + progress"]
    plan -.->|"toggle group"| subtasks
    list --> task["ToDo row"]
    task --> complete["Mark complete"]
    complete --> history["Completed history"]
    task --> more["More action modal"]
    more -.->|"Close / Back"| task
    more --> edit["Edit fields"]
    edit --> save["Save changes"]
    more -.->|"Open + due date"| reminder["Reminder settings"]
    more -->|"Delete"| delete["Delete confirm"]
    delete -.->|"cancel"| more
    delete -->|"confirm"| list
    list -.->|"filter"| filtered["Filtered list"]

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    class home,list,plan,goal,subtasks,task,more,edit,save,complete,history,filtered,reminder userFacing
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

Task Planに属するToDoはTask Plan groupで表示し、Goalを先頭、Subtaskを`SUBTASKS` labelと連続したindent lineの下へ配置する。進捗は`GET /task-plans/{id}`の`progress.completed/total`を使い、Filterで取得した行だけから再計算しない。Groupは展開/折りたたみ可能。Goalが現在のFilterに一致しなくても親子関係を説明する必要がある場合はread-only contextとして表示する。Task Plan detail取得に失敗した場合は取得可能なToDoを保ち、進捗を推測せずUnavailableを表示する。

ToDo rowはtitle、期限、状態、重要度を表示する。Openかつ期限ありの行だけ、保存済み`notification.enabled`に基づき`Reminders on/off`とReminder settings操作を表示する。Completed rowと期限なしOpen rowには通知状態/Reminder settingsを表示しない。状態表示はProvider配信・端末受信を意味せず、Profile App Master switchとOS Permissionは別に扱う。

`More`はAction modalを開き、Edit、条件を満たす場合のReminder settings、Deleteを表示する。明示的な`Close`とAndroid Backで閉じる。DeleteはConfirm後にOwner APIで削除する。Reminder modalは選択行のEnabled/lead_daysを初期表示し、空のlead_daysは`[3,1]`を使用する。`[1,3,7]`から1件または2件を選択し、予定時刻は09:00 JST固定。Save成功後Listを再取得し、Error時はModal内のDraftを保持する。

### 9.2 Paymentの重要ルール

- Homeでは対象月のPayment aggregateだけを表示し、個別Record行・history・totalは表示しない。`paid_by_user`はUserの記録であり銀行確認ではない。
- Bills（`SCR-PAY-001`）のPayment historyはページ末尾に置き、`paid_by_user` Recordを一件ずつ表示する。単体DeleteまたはDelete allを確認後に`API-PAY-002`で行う。history RecordのEdit UIは設けない。
- Delete allは全ページから取得した`paid_by_user` Record snapshotだけを逐次削除する。Planとlinked ToDoは残し、Planに紐付く削除済み月のCheckは未記録に戻る。失敗時は処理済み件数を表示し、残存Recordを再取得する。
- 同じ月・同じ種類のPayment recordを1つにまとめない。Payment stateは`unpaid`、`paid_by_user`、`unconfirmed`を区別し、`paid_at`はUserの記録時刻とする。
- Homeの月次summaryは`payment_summary`から0件・全件`paid_by_user`・未記録ありを区別し、銀行や支払先の確認と誤認させない。
- Payment planの追加はMonthly board Headerから行い、PlanごとのEdit/Deleteは各rowに置く。EditはModalでplan name、Category、Payment method、start/end monthを編集する。Deleteは確認し、過去Payment recordは削除しない。
- Monthly board Progressの分母は当月に有効なPlan数、分子は同月に`paid_by_user`のRecordがあるPlan数だけとする。
- ToDoを削除した場合もPayment recordは残し、ToDoとのLinkだけを外す。ToDoに所有されるInvoice imageは既存の削除規則に従う。Recordだけの削除ではToDoとImageを残す。
- Invoice imageの保存は任意。保存ErrorのRetryは`MOD-TODO-001`からだけ行う。AI Candidate保存で作成したPayment recordはToDoと同じTransactionに属し、Bills historyへ表示される。Task Plan combo内の各`payment_detected=true` Candidateは各ToDoに一件ずつLinkし、同じIdempotency-Keyの再送では増えない。

### 9.3 Bills・定期支払管理

> Bills末尾のPayment historyとMonthly boardの月セルは同じ`payment_record` Occurrenceを表示する。Bills Checkと支払いToDo完了は同じOccurrenceを更新し、関連ToDoも一度の操作で同期する。
- Scheduleに紐付く月セルは`payment_records.payment_schedule_id`でOccurrenceを参照する。Bills Checkは`paid_by_user`と`paid_at`を同じRecordへ保存する。
- `paid_by_user`への更新は銀行、Combiniまたは支払先の確認を意味しない。支払いToDoが紐付いている場合だけ、同じ操作でToDoを完了する。

- Main navigationの`Bills`から`SCR-PAY-001`を開く。
- Monthly board HeaderからPlanを追加する。各Plan rowにEdit/Deleteを置き、Edit Modalで表示名、Category、Payment method、開始月、終了月を変更できる。`Payment method`は`convenience_store/bank_transfer/automatic_card/other`とする。
- Plan DeleteはConfirmし、PlanだけをBoardから外して過去RecordはHistoryに残す。独立したManage plans sectionは作らない。
- 横方向の月Boardで各月の未確認・User記録済みを表示する。Progressは現在月だけのActive planと`paid_by_user` Recordから計算する。
- Userが月をCheckした時だけ`paid_by_user`相当の記録と`paid_at`を保存する。Checkは銀行、Combiniまたは支払先の確認を意味しない。
- 実際の支払証跡画像の撮影・保存は現Batchでは対象外とし、将来の別決定までUIから提供しない。
- `payment_schedule_id=null`のPayment recordはBillsに「Suggested recurring plan」として表示する。選択は既存Schedule formの表示名・Category・管理開始月をRecordから事前入力するだけで、APIを呼ばない。UserがSaveを押した時だけ`API-PAY-004`でScheduleを作成し、成功後に`API-PAY-001`で元RecordへSchedule IDをLinkする。Link失敗時も作成済みScheduleは削除せず、再試行しないActionable Errorを表示する。Recurringの推測、未来月の自動生成、AI呼出しは行わない。
- Payment historyはページ末尾に置き、完了済み`paid_by_user` Recordだけを表示する。Record単体DeleteとDelete allをConfirmする。Delete allは全pagination pageを取得し、Plan/ToDoを保持する。削除失敗時は部分結果を示して残存一覧を再取得する。History itemにはEdit actionを表示しない。

## 10. FLOW-ACCOUNT-001 - Profile・Notification・削除

### 10.1 Notification

| タイミング | 動作 |
|---|---|
| Profileを開く | OS PermissionとApp settingを分け、MVP固定の3日前/1日前・09:00 JSTと有効/無効の理由を表示する。日数別Toggleは作らない。 |
| ToDo保存成功後 | 手動ToDo、通常Candidate、またはToDoを1件以上含むpartial Candidate、Task Planの保存成功後だけ対象にする。failureまたはToDo 0件のpartialはPromptしない。User + Installation単位でPromptは一度だけ行い、以後の保存ではPromptせずPermission/Token状態をバックグラウンド同期する。 |
| Permission/API失敗 | Permission、Token取得、Device APIのErrorは保存・画面遷移をBlockしない。`undetermined`/`unavailable`はClient側に保持し、`denied`と偽装しない。 |
| Permission拒否/取消 | `denied`はTokenなしでDeviceを登録してBackendにRevokeさせ、ToDo保存、完了、履歴確認は利用できる。ProfileにOS設定への案内を出す。 |
| App setting OFF/ON | OFFは`API-NOTIF-002`で未送信/Retry待ちをCancel。ONはOS Permission/Tokenが有効な場合だけ未来の予定を対象とする。 |
| ToDo/Task Plan notification | MOD-TODO-001のTask Plan reviewにunchecked-default checkboxを表示する。未選択時は`POST /task-plans`から`notification`を省略し、選択時は`{ enabled: true, lead_days: [3,1] }`を付けてGoalと選択Subtaskへ同一設定をatomic適用する。Helper textは期限3日前・1日前の09:00 JSTを示す。保存後は各ToDo行のReminder settingsから対象`todo_id`だけを`PATCH /todos/{id}`で更新する。失敗時は設定Draftを保持してModalを開いたままErrorを表示する。Profile App settingはMaster switch、OS Permissionとは別管理する。 |
| ToDo期限変更・完了・削除 | 未送信/Retry待ちをCancelし、期限変更だけ新期限の未来の3日前/1日前を再計算する。FCM受理済みPushは取消不能。 |
| 09:00 JSTの予定日 | 未完了・期限あり・App/OS許可・有効DeviceだけをDevice別に送る。一時Errorは同日最大3試行。過期ToDoにはPushしない。 |
| Pushを開く | `todo_id`から最新状態を取得し、有効ToDoなら`MOD-TODO-001`を開く。削除済み/権限なしなら`SCR-HOME-001`に戻して現在状態を表示する。 |

FCMのMessage IDはProvider受理を示し、端末に表示された証拠ではない。Foreground/Background/通知Previewの実機動作は`KRL-TS-001`で検証する。独立Notification Screenは作らない。

### 10.3 UI language・利用ポリシー

| タイミング | 動作 |
|---|---|
| 初回/`auto` | `expo-localization`のDevice locale優先順から最初の対応言語`ja/vi/my/ne/id/km`を選ぶ。対応localeがない場合は`ja`を使う。AndroidではApp復帰時にDevice localeを再取得する。 |
| Languageを手動選択 | Profileから`PATCH /api/v1/me`の`ui_language`を保存する。User preferenceはDevice localeより優先し、保存失敗時は有効設定を変更しない。 |
| Device languageへ戻す | `ui_language: auto`を保存し、Device locale追従へ戻す。 |
| Usage policyを開く | ProfileのLinkから`SCR-POLICY-001`を開き、Draft表示を常時出す。CloseでProfileへ戻る。 |

UI language codeはAI explanation languageのcodeと別管理する。日本語UIは`ja`、AI explanationの簡単な日本語は`ja_simple`を使う。利用ポリシー文面はReview前のDraftとし、正式な規約として表示しない。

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
| `SCR-HOME-001` | 書類読取 | Always | `SCR-DOC-000` | Transient Batch開始 |
| `SCR-DOC-000` | 撮影準備完了 | 書類種別選択済み | Native Document Scanner | 種別と手動Masking例をTransient stateへ保持。中間KuraLife画面なし |
| Native Document Scanner | 撮影完了 | 1-10 pages | `SCR-DOC-002` | ページ順を保持 |
| `SCR-DOC-002` | Add page | 10ページ未満 | Native Document Scanner | 既存batchを保持し、成功時だけ1ページ追加 |
| `SCR-DOC-002` | Privacy Review | Quality valid + language chosen | 同Screen state | `required/sensitive/confirmed/blocked`を表示 |
| `SCR-DOC-002` | Send | Quality valid + language chosen + Privacy confirmed | `SCR-AI-001` | User確認済みBatchだけをMock/AIへ送信 |
| `SCR-DOC-002` | Quality NG | Detected | 同ScreenのError state | AI送信をBlock |
| `SCR-AI-001` | 全文翻訳 | Result available | `MOD-AI-001` | 保存なし |
| `SCR-AI-001` | Add to ToDo | Candidate exists | `MOD-TODO-001` | Candidate ReviewのDraftのみ |
| `MOD-TODO-001` | Save to ToDo | User confirms | `SCR-HOME-001` | 選択Candidateだけを保存しHomeへ |
| `SCR-AI-001` | 確認を終える | Session内Saved ToDoが1件以上 | `SCR-TODO-001` | 未保存Candidateは確認後に破棄、保存済みToDoは保持 |
| `SCR-AI-001` | 確認を終える | Session内Saved ToDoが0件 | `SCR-HOME-001` | 未保存Candidateは確認後に破棄、ToDoを作成しない |
| `MOD-TODO-001` | Retry image | Previous image Error | `MOD-TODO-001` | ImageだけRetry |
| `SCR-HOME-001` | ToDo | Always | `SCR-TODO-001` | 保存済みToDoを読む |
| `SCR-HOME-001` | Payment行Edit | Record Owner | 同ScreenのEdit state | `API-PAY-001`で一件更新。ToDo/通知は維持 |
| `SCR-HOME-001` | Payment行Delete confirm | Record Owner | 同ScreenのConfirm/結果state | `API-PAY-002`で一件削除。Cancel時は変更なし |
| `SCR-HOME-001` | Bills navigation | Authenticated User | `SCR-PAY-001` | `Bills`を開く |
| `SCR-PAY-001` | Payment schedule create/edit/delete | Record Owner | 同ScreenのForm/Confirm/結果state | `API-PAY-003`～`API-PAY-006` |
| `SCR-HOME-001` | 画像を表示 | 保存済みImage IDあり | 同ScreenのInline image state | `API-IMG-002`を開く時に呼ぶ。期限切れなら再取得 |
| `SCR-TODO-001` | Goal disclosure | Task Plan group exists | 同ScreenのExpanded/Collapsed state | ToDo一覧内でGroupを展開/折りたたむ |
| `SCR-TODO-001` | Complete | ToDo is open | 同ScreenのList | 完了後Listを再取得し、未送信Reminderを停止 |
| `SCR-TODO-001` | More / Close / Android Back | ToDo row exists | 同ScreenのAction modal / List | Edit、条件付きReminder settings、Deleteを表示し、Close/Backで戻る |
| `SCR-TODO-001` | More -> Edit / Delete | Selected ToDo | 同ScreenのEdit form / Delete confirm | Editは同Screenで保存。Deleteは確認後にOwner APIを呼ぶ |
| `SCR-TODO-001` | More -> Reminder settings | ToDo is open and has due date | `MOD-TODO-002` | 対象ToDoだけを編集し、保存後にListを再取得 |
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
- [ ] ReviewのPage番号は1始まりで、選択Preview/Thumbnail/Orderが一致する。
- [ ] Add pageでNative Document Scannerを直接開き、Cancelで既存Batchと言語選択を保持する。
- [ ] Mock failureはReviewへ戻り、明示Retry以外で再処理しない。
- [ ] Candidate ReviewのFinal Save前にSaved ToDoを作成しない。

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
| 1.0 | 2026/11/10 | Product Owner承認のStage 5 Core UX: Unified Review、Add page child、Mock failure復帰、Explanation/Candidate分離、Final Save boundaryを反映。 |
| 1.1 | 2026/11/11 | HomeとCameraの間に撮影前プライバシー準備Screenを追加。書類種別、手動Masking例、Ready/Cancel遷移を定義。自動Detector/Redactionは実装範囲外。 |
| 1.2 | 2026/11/12 | `I’m ready — open camera`からNative Document Scannerを直接開く動作へ修正。KuraLife側のCamera中間画面を廃止し、Add pageと最終ページ削除後も直接scannerを開く。 |
| 1.3 | 2026/11/12 | Reviewの説明言語を6個の個別Radio cardから1つのSelect boxへ変更。未選択時は日本語を既定値とし、説明文を短くした。 |
| 1.4 | 2026/11/12 | AI解析結果の重要度を値のみのCompact Chipで表示し、「Importance:」の接頭辞を表示しない。 |
| 1.5 | 2026/11/12 | Product Owner承認のGoal + Subtask Task Plan、Goal/source deadline lock、Subtask編集範囲、atomic `Save task plan`とprogress表示を反映。 |
| 1.6 | 2026/11/12 | Goal + Subtaskを個別Candidateではなく一つのTask Plan comboとして選択・保存するFlowへ修正。 |
| 1.7 | 2026/11/12 | AIがstandaloneまたはGoal + Subtaskを返せる可変Task形、Combo内Subtaskの追加/削除/並べ替え、User追加Subtaskのsource page nullを反映。 |
| 1.8 | 2026/11/13 | Stage 6 Batch 0: `SCR-DOC-002`上のSending/Analyzing overlay、inline `Retry AI`、cancel/close/save-success時の即時Transient cleanupと5分TTL fallbackを反映。blank processing screenと別Retry blockは設けない。 |
| 1.9 | 2026/11/17 | Product Owner決定によりPayment historyをDashboardだけの補助領域から拡張し、`SCR-PAY-001`のBills定期支払管理、月別Check、Payment methodおよびInvoice image延期を追加。 |
| 2.0 | 2026/11/17 | Bills上部のPayment historyとScheduleのOccurrenceを同一`payment_record`で統合し、Bills Checkと支払いToDo完了を相互同期する契約を追加。 |
| 2.1 | 2026/11/18 | Stage 6 P2D-A: AI Candidate保存時のPayment history連携、false時の非作成、Task Plan atomic/idempotent保存を反映。 |
| 2.2 | 2026/11/18 | Stage 6 P2D-B: 未Link PaymentのBills提案、明示的なSave後のSchedule作成と元Record Link、Link失敗時の非破壊Errorを追加。 |
| 2.3 | 2026/11/18 | Stage 7 Batch 7-A: Task Plan comboの通知設定一括適用と保存後のToDo個別編集、Profile Master switchとの分離を追加。 |
| 2.4 | 2026/11/19 | Challenge確認済みの保存成功後Notification trigger（manual ToDo、通常/partial Candidate、Task Plan）、User+Installation一回Prompt、後続saveのsilent sync、failure/partial 0の非Prompt、Permission/API非Block、deniedのTokenなしRevokeおよびundetermined/unavailableのClient保持を反映。FCM/APNs実機送信の実装完了は宣言しない。 |
| 2.5 | 2026/11/19 | Stage 7-D: Task Plan通知checkboxの未選択既定、未選択時のnotification省略、選択時の固定`[3,1]` payloadとGoal/選択Subtaskへのatomic適用を明記。 |
| 2.6 | 2026/11/20 | Stage 7-D small batch: FLOW-TODO-002 §9.1に、完了状態にかかわらないToDo別Opt-inラベルと配信/端末受信、Profile/OS状態との区別を追加。 |
| 3.0 | 2026/11/20 | ProfileでのDevice locale追従/6言語手動設定、`auto` API保存、Draft利用ポリシーへの画面遷移を追加。 |
| 2.7 | 2026/11/20 | Stage 7-D small batch: ToDo行から対象一件のReminder settingsを開き、保存値/default、1〜2 lead-days、09:00 JST、PATCH成功再取得と失敗Draft保持を追加。 |
| 2.8 | 2026/11/20 | Stage 8 UX Batch 1: HomeをToDo previewと月次Payment aggregateに絞り、Payment historyをHomeから除外。個別Record操作の移動先はTBD。 |
| 2.9 | 2026/11/20 | Stage 8 UX Batch 2: BillsのProgressを当月に限定し、Monthly board Header/rowからPlan CRUD、末尾Historyの単体/Delete allをConfirm付きで行うFlowへ更新。 |
| 3.1 | 2026/11/20 | SCR-TODO-001のGoal/Subtask hierarchyとAPI progress、Completed/期限なしToDoのReminder UI条件、More action modalのClose/Android Backを反映。 |
