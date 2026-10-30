---
document_id: KRL-SF-002
document_name: 画面フロー
project_name: KuraLife
version: 0.2
date: 2026/10/30
author: TRUONG THI KIM THUONG / Codex UX design pass
group: ASIA UNITY
status: Draft - v0.2 review round 1 decisions applied
---

# 画面フロー

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | 画面フロー |
| 文書コード | KRL-SF-002 |
| バージョン | 0.2 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG / Codex UX design pass |
| グループ名 | ASIA UNITY |
| ステータス | Draft - v0.2 review round 1 decisions applied |

## 1. 本書の目的と範囲

本書は、KuraLife MVPにおける画面遷移と主要な画面フローを定義する。各フローを「前提条件 -> ユーザー操作 -> システム処理 -> 次画面 -> 保存結果」の順に整理し、画面設計、API設計、データ設計およびテスト仕様へ追跡できるようにする。

本書の対象は次のとおりである。

- 起動、Session確認、ユーザー登録およびLogin。
- 複数ページの書類撮影、画像品質チェック、AI説明言語の選択およびAI送信。
- AI解析結果の確認、ToDo候補の個別選択、編集および保存。
- ToDoの進捗管理、完了、期限超過および履歴確認。
- 任意の請求書画像保存と、Dashboard内の月別支払履歴確認。
- Profile、Notification Permissionおよびアカウント削除。
- Permission、Error、Retry、Cancel、Backおよび一時データの扱い。

本書の対象外は、API request/response、JSON Schema、Database Table、Data Lifecycleの詳細、ScreenのPixel-level Layout、Next.js Web、自動銀行照合、関連書類チェック、対応漏れチェックおよびAI Follow-up Detectionである。

## 2. 本書の記載内容と状態定義

### 2.1 本書の記載内容

| 項目 | 内容 |
|---|---|
| Flow一覧 | MVPの主要フローと開始・終了地点を示す。 |
| Mermaid図 | 画面と主要な分岐を一度に確認できるように示す。実線は主フロー、破線は戻る・キャンセル・復帰を表す。 |
| 詳細フロー | User action、System action、Condition、次画面およびデータ状態を示す。 |
| 画面遷移マトリクス | From、Trigger、Condition、To、Edge typeおよびData effectを対応付ける。 |
| レビュー事項 | 次の設計工程へ進む前に確認が必要な点を示す。 |

### 2.2 状態・記号の定義

| 状態 | 意味 |
|---|---|
| `CONFIRMED` | 企画書、ベースラインまたは既存の明確な決定で確認済み。 |
| `CONFIRMED (user review 2026/10/30)` | 2026/10/30のレビューでユーザーが明示的に確認した内容。 |
| `DESIGN DECISION v0.2` | システム整合性、ユーザー操作およびPrivacyを基準にv0.2で設計判断した内容。 |
| `PROPOSED` | 本書で提示するが、次のレビューで確認が必要な内容。 |
| `TBD` | 本書だけでは決めず、別の設計書または技術検証で決める内容。 |
| `OUT OF SCOPE` | MVPでは実装しない内容。 |

画面遷移の矢印は次のように扱う。

- 実線の矢印: 通常の主フロー。
- 破線の矢印: Back、Cancel、Permission拒否、Error復帰などの補助フロー。
- `Modal`: 現在のScreenの上に表示し、処理完了またはClose後に元のScreenへ戻る。
- `Transient`: 現在のFlowのmemory内だけで扱い、ユーザー確認前に永続化しない。
- `Saved`: ユーザーの明示確認後に保存されたデータ。

### 2.3 文書コード

`KRL-SF-001`は`画面一覧`に使用しているため、本書の画面フローには`KRL-SF-002`を使用する。

## 3. Flow一覧

| Flow ID | Flow名 | 開始 | 主な終了 | 状態 |
|---|---|---|---|---|
| `FLOW-AUTH-001` | 起動・認証 | App launch | `SCR-HOME-001`またはLogin | `DESIGN DECISION v0.2` |
| `FLOW-DOC-001` | 書類撮影・画像確認 | `SCR-HOME-001` | `SCR-DOC-002`送信準備完了 | `DESIGN DECISION v0.2` |
| `FLOW-AI-001` | AI送信・結果確認 | `SCR-DOC-002` | `SCR-AI-001` | `DESIGN DECISION v0.2` |
| `FLOW-TODO-001` | ToDo候補選択・保存 | `SCR-AI-001` | ToDo保存または戻る | `DESIGN DECISION v0.2` |
| `FLOW-TODO-002` | ToDo進捗管理 | `SCR-HOME-001` / `SCR-TODO-001` | 完了、編集または削除 | `PROPOSED` |
| `FLOW-PAY-001` | 請求書画像・支払履歴 | `MOD-TODO-001` | DashboardのPayment record | `CONFIRMED (user review 2026/10/30)` |
| `FLOW-ACCOUNT-001` | Profile・アカウント削除 | `SCR-PROFILE-001` | LoginまたはProfile | `PROPOSED` |

### 3.1 FlowとFRの対応

| Flow ID | 関連Functional Requirement |
|---|---|
| `FLOW-AUTH-001` | `FR-AUTH-001`, `FR-AUTH-002` |
| `FLOW-DOC-001` | `FR-DOC-001`, `FR-DOC-002`, `FR-AI-004` |
| `FLOW-AI-001` | `FR-AI-001`, `FR-AI-002`, `FR-AI-003`, `FR-AI-004`, `FR-AI-005` |
| `FLOW-TODO-001` | `FR-TODO-001`, `FR-AI-003`, `FR-AI-005`, `FR-PAY-001` |
| `FLOW-TODO-002` | `FR-TODO-002`, `FR-NOT-001`, `FR-DASH-001` |
| `FLOW-PAY-001` | `FR-PAY-001`, `FR-PAY-002` |
| `FLOW-ACCOUNT-001` | `FR-AUTH-003`, `FR-NOT-001` |

## 4. 全体フロー

本図では、アプリの主要な画面遷移を一度に確認する。実線は通常の主フロー、破線はBack、CancelまたはError recoveryを表す。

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
    review -->|"send"| ai["SCR-AI-001\nAI result"]
    ai -->|"save"| todo["MOD-TODO-001\nToDo detail"]
    todo -->|"done"| home
    home -->|"manage"| list["SCR-TODO-001\nToDo list"]
    home -->|"settings"| profile["SCR-PROFILE-001\nProfile"]
    profile -.->|"delete"| delete["MOD-AUTH-001\nDelete confirm"]
    delete -.->|"success"| login

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    classDef decision fill:#F0A500,stroke:#D97706,color:#111
    class launch,home,doc,review,ai,todo,list,profile userFacing
    class session,login,delete security
```

### 4.1 レビュー済みの主要判断

1. Sessionがない場合はLoginを入口とし、MVPではWelcome専用Screenを作成しない。
2. 書類読取はbottom navigationの独立項目ではなく、Dashboardの主操作とする。
3. `SCR-AI-001`は撮影Flow内の拡張ページとし、独立したNavigation入口を持たない。
4. Payment historyはDashboard内に表示し、MVPではPayment Screenを作成しない。

## 5. FLOW-AUTH-001 - 起動・認証

### 5.1 主フロー

| Step | Actor | 条件・操作 | From | To | データ状態 |
|---:|---|---|---|---|---|
| 1 | User/System | アプリを起動する | App launch | Session checking | ユーザーデータ未読込 |
| 2 | System | 現在のSessionを確認する | Session checking | `SCR-HOME-001`または`SCR-AUTH-002` | 新規データなし |
| 3 | User | Login情報を入力してSubmitする | `SCR-AUTH-002` | Loading -> Home | 成功時にSession有効 |
| 4 | User | 登録リンクを選択する | `SCR-AUTH-002` | `SCR-AUTH-001` | ToDoデータなし |
| 5 | User | 登録を完了する | `SCR-AUTH-001` | `SCR-HOME-001` | Account/Session作成 |

### 5.2 Errorと復帰

| 分岐 | 条件 | 表示 | 復帰操作 | 状態 |
|---|---|---|---|---|
| A-01 | Session期限切れ | Session期限切れを表示 | Loginへ移動。未保存AIデータは自動復元しない | `DESIGN DECISION v0.2` |
| A-02 | Login失敗 | Form内にErrorを表示し、アカウント存在を推測させない | 入力修正またはRetry | `CONFIRMED` |
| A-03 | Login中のNetwork error | 接続エラーを表示 | RetryまたはLoginに残る | `CONFIRMED` |
| A-04 | 登録済み情報との重複 | 該当項目のErrorを表示 | 入力修正またはLoginへ戻る | `CONFIRMED` |
| A-05 | 認証中にAppを閉じる | 次回起動時にSessionを再確認 | 未完了Formを自動復元しない | `PROPOSED` |

## 6. FLOW-DOC-001 - 書類撮影・画像確認

### 6.1 複数ページ撮影

| Step | User action | From | To | 表示結果 |
|---:|---|---|---|---|
| 1 | 「書類を読み取る」を押す | `SCR-HOME-001` | `SCR-DOC-001` | Camera previewを表示 |
| 2 | Camera Permissionを許可する | Permission state | Camera preview | 撮影可能 |
| 3 | 現在のページを撮影する | `SCR-DOC-001` | `SCR-DOC-001` | Thumbnailとページ数を更新 |
| 4 | ページ追加または撮影完了を選ぶ | `SCR-DOC-001` | `SCR-DOC-002` | 撮影順でページを表示 |
| 5 | 確認、削除、再撮影または並び替えを行う | `SCR-DOC-002` | `SCR-DOC-002` | 順序番号を更新 |
| 6 | AI説明言語を選択する | `SCR-DOC-002` | `SCR-DOC-002` | 送信ボタン直前に選択状態を表示 |
| 7 | AIへ送信する | `SCR-DOC-002` | `SCR-AI-001` | Analyzingへ遷移 |

### 6.2 ページ数と画像品質

| 条件 | 遷移・処理 | 送信可否 | 一時データ |
|---|---|---|---|
| 1〜10ページ、Quality `OK` | AI送信へ進む | 可 | 現在のFlow内で保持 |
| Quality `注意` | 問題を確認して送信または再撮影 | 明示確認後に可 | 現在のFlow内で保持 |
| Quality `NG` | 問題ページを再撮影 | 不可 | AIへ送信しない |
| 11ページ以上 | 追加撮影を停止する | 同一Batchでは不可 | 新しいBatchを開始 |
| AI説明言語未選択 | Reviewに残る | 不可 | 画像は未送信 |

### 6.3 Mermaid flow - CaptureとReview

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
    language --> send["Send to AI"]

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    classDef decision fill:#F0A500,stroke:#D97706,color:#111
    classDef external fill:#6B7280,stroke:#374151,color:#fff,stroke-dasharray:4
    class home,capture,shot,review,language,confirm,retake userFacing
    class permission,quality decision
    class permissionError security
    class send external
```

## 7. FLOW-AI-001 - AI送信・結果確認

### 7.1 主フロー

| Step | Actor | 操作・処理 | From | To | データ状態 |
|---:|---|---|---|---|---|
| 1 | User | 画像と言語が有効な状態で送信する | `SCR-DOC-002` | `SCR-AI-001` Analyzing | 画像はTransient |
| 2 | System | ページ順を維持して送信する | Analyzing | Processing | AI result未保存 |
| 3 | System | 構造化された結果を受信する | Processing | Result view | ToDo未保存 |
| 4 | User | 分類、重要度、説明および抽出値を確認する | Result view | Result view | ユーザー確認中 |
| 5 | User | 必要に応じて全文翻訳を開く | `SCR-AI-001` | `MOD-AI-001` | TranslationはTransient |
| 6 | User | Modalを閉じる | `MOD-AI-001` | `SCR-AI-001` | Save stateは変更しない |

### 7.2 不確実な結果

| 条件 | 表示 | 継続可否 | 保存規則 |
|---|---|---|---|
| 書類分類を判定できない | `分類不明` | 可 | Candidateを選択できる |
| 期限を読み取れない | `期限: 未確認` | 可 | Deadline notificationを作成しない |
| 金額を読み取れない | `金額: 未確認` | 可 | 金額を自動生成しない |
| 重要度の根拠が不足 | `重要度: 未判定` | 可 | ToDo ModalでUserが修正できる |
| Translationのみ失敗 | Short explanationと抽出値を残す | 可 | Full translationだけをError扱いにする |
| JSON、ProviderまたはTimeoutのError | ErrorとRetryを表示 | 不可 | ToDoを作成しない |

### 7.3 AI RetryとPrivacy

同じ画像Batchが2回目のAI処理でも失敗した場合は、画像を直ちに削除せず、Reviewへ戻れるようにする。多ページ書類を再撮影する負担を減らす一方で、保持範囲は現在のFlow内に限定する。

```text
AI error
  -> Retry 1回目
      -> Success: 結果を表示
      -> Error 2回目: Memory内に画像を保持 -> ReviewまたはCancel
```

次の規則を適用する。

- 画像は現在のFlowのmemory内だけで保持し、Database、Object Storageまたは長期Fileには保存しない。
- 同じ画像Batchについて、同一Flow内で3回目のRetryは許可しない。
- UserはReviewへ戻り、ページを再撮影、削除または変更できる。Batchが変更された場合は、新しい解析を開始し、Retry回数をリセットする。
- Cancel、App終了、Session期限切れ、またはAppがBackgroundで5分を超えた場合、未保存の画像とAI resultを削除する。
- Batchを変更せずにReviewへ戻った場合は、確認または再撮影のみを許可し、同じBatchを自動再送しない。

状態: `DESIGN DECISION v0.2`。

## 8. FLOW-TODO-001 - ToDo候補の選択・保存

### 8.1 Candidateの規則

- CandidateごとにCheckboxを持つ。
- Candidateの初期状態は`未選択`とする。
- Userは保存前にCandidateを編集できる。
- 選択して保存したCandidateだけが保存済みToDoになる。
- 選択されなかったCandidateはDashboard、ToDo listおよびNotificationに表示しない。

### 8.2 保存フロー

| Step | User action / System | From | To | 状態 |
|---:|---|---|---|---|
| 1 | Candidateを1つ以上選択する | `SCR-AI-001` | `SCR-AI-001` | Selected、未保存 |
| 2 | 編集するCandidateを開く | `SCR-AI-001` | `MOD-TODO-001` | Memory内Draft |
| 3 | ToDo名、内容、期限、金額、重要度を編集する | `MOD-TODO-001` | `MOD-TODO-001` | 未保存 |
| 4 | 必要に応じて請求書画像保存を選ぶ | `MOD-TODO-001` | `MOD-TODO-001` | Image save intent = ON/OFF |
| 5 | ToDoを保存する | `MOD-TODO-001` | Saving | Double submitを防止 |
| 6 | 保存が成功する | Saving | `SCR-AI-001`、HomeまたはToDo list | Candidateが保存済みになる |
| 7 | 次のCandidateを選択する | `SCR-AI-001` | `MOD-TODO-001` | 未処理CandidateはTransient |

### 8.3 保存前にFlowを離れる場合

`SCR-AI-001`を保存前に離れる場合は、未保存の画像とAI resultを含むため確認を表示する。Userが2026/10/30のレビューでこの確認を承認した。

| User action | 動作 | 状態 |
|---|---|---|
| 編集済みまたは未処理Candidateがある状態でBack | `保存せずに戻りますか`を表示 | `CONFIRMED (user review 2026/10/30)` |
| ConfirmでCancel | `SCR-AI-001`に残る | `CONFIRMED (user review 2026/10/30)` |
| Confirmで離脱 | 保存済みToDoは保持し、未保存Candidate、AI resultおよび画像を削除する | `DESIGN DECISION v0.2` |
| Appを閉じる | 次回起動時にCandidateまたはTransient画像を復元しない | `DESIGN DECISION v0.2` |

### 8.4 一部Candidate保存後の動作

一部のCandidateを保存した後、Userを自動的に`SCR-DOC-002`へ戻さない。`SCR-AI-001`に残り、未処理Candidateを続けて確認できるようにする。

- 保存済みCandidateは`保存済み`と表示し、二重保存を防止する。
- 未選択Candidateは残し、選択、編集および保存を続けられる。
- Userが「画像を見直す」を選択した場合だけ、`SCR-DOC-002`へ戻る。
- Userが画像を変更、削除または再撮影した場合、現在のAI resultをStaleとし、Candidate保存前に再解析を要求する。
- すべてのCandidateを処理した場合は完了結果を表示し、HomeまたはToDo listへ進む。

状態: `DESIGN DECISION v0.2`。

## 9. FLOW-TODO-002 - ToDo進捗管理

### 9.1 主フロー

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
    classDef decision fill:#F0A500,stroke:#D97706,color:#111
    class home,list,detail,edit,save,complete,history,filtered userFacing
    class delete security
```

### 9.2 Deadline状態

| 状態 | 条件 | UI動作 | Notification |
|---|---|---|---|
| 未期限 | `due_at`まで3日より長い | 期限日を表示 | 3日前/1日前のScheduleに従う |
| 近日期限 | 3日以内 | `近日期限`と期限日を表示 | 許可されていればScheduleに従う |
| 期限超過 | `due_at`を過ぎ、未完了 | `期限超過`を表示 | Overdue後の規則は`TBD` |
| 完了 | Userが完了を記録 | `完了`と`completed_at`を表示 | 未送信Reminderを停止 |
| 期限未確認 | `due_at`が`未確認` | `未確認`を表示 | Deadline notificationを作成しない |

### 9.3 Payment ToDoの完了

Payment ToDoをUserが完了にした場合、次のように扱う。

1. User actionによりToDoを`completed`にする。
2. Payment recordを`paid_by_user`として表示する。
3. `payment confirmed`または同じ意味の表示は行わない。
4. `paid_at`はUserが記録した日であり、銀行から自動推測した日ではない。

## 10. FLOW-PAY-001 - 請求書画像・月別支払履歴

### 10.1 請求書画像の任意保存

| Step | 操作 | 結果 |
|---:|---|---|
| 1 | Payment CandidateのToDoを開く | `請求書画像を保存`はOFFで表示 |
| 2 | ToggleをONにする | 保存意図を記録するが、保存済みとは表示しない |
| 3 | ToDoを保存する | ToDo保存と画像保存を分けて処理する |
| 4 | ToDoと画像の両方が成功する | DashboardのPayment rowに`画像を表示`を表示 |
| 5 | ToDo成功、画像保存失敗 | ToDoは保持し、画像ErrorとRetryをToDo detailに表示 |
| 6 | ToggleをONにしない | 請求書画像をUpload/保存しない |

### 10.2 DashboardのPayment record

```text
Dashboard
  -> billing_monthを選択
  -> 各Payment recordを表示
       -> 同月・同種類でも別の行として表示
       -> amount、due_at、payment stateを確認
       -> 保存済み画像があればInline表示
```

同じ月にrecordが多い場合は、DashboardのPayment領域内でExpand/Collapseを使用する。MVPでは独立したPayment Screenを作成しない。請求書画像のRetryはToDo detail（`MOD-TODO-001`）からだけ実行し、Dashboardには独立したRetryを置かない。

状態: `CONFIRMED (user review 2026/10/30)`。

## 11. FLOW-ACCOUNT-001 - Profile、Notificationおよびアカウント削除

### 11.1 Notification Permission

| Entry point | 条件 | 動作 |
|---|---|---|
| Profile | OS Permission未許可 | `通知を許可`と端末Settingsの案内を表示 |
| Profile | App setting OFF | App-level NotificationをON/OFFできる |
| 最初のToDo保存後 | Notificationの価値を理解できるタイミング | FlowをブロックしないPromptを表示 |

Notification Permissionは最初のToDo保存後に要求する。App起動直後には要求せず、ToDo保存・確認を妨げない。状態: `CONFIRMED (user review 2026/10/30)`。

### 11.2 アカウント削除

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

### 11.3 維持する規則

- Modalは、削除が復元困難な操作であることを説明する。
- CancelではProfileに戻り、データを変更しない。
- SuccessではSessionを無効化し、Loginへ戻る。
- ErrorをSuccessと誤認させない。
- 即時削除、Backup/Logの保持および完全削除時期は`KRL-DATA-001`で定義する。

## 12. 画面遷移マトリクス

| From | Trigger | Condition | To | Edge type | Data effect |
|---|---|---|---|---|---|
| App launch | Session check | Valid | `SCR-HOME-001` | Main | User dataを読み込む |
| App launch | Session check | Invalid | `SCR-AUTH-002` | Main | 新規データなし |
| `SCR-AUTH-002` | Login success | Credentials valid | `SCR-HOME-001` | Main | Sessionを作成 |
| `SCR-AUTH-002` | Registerを押す | Always | `SCR-AUTH-001` | Main | 新規データなし |
| `SCR-AUTH-001` | Register success | Form valid | `SCR-HOME-001` | Main | Account/Sessionを作成 |
| `SCR-HOME-001` | 書類読取を押す | Always | `SCR-DOC-001` | Main | Transient Batchを開始 |
| `SCR-DOC-001` | 撮影完了 | 1-10 pages | `SCR-DOC-002` | Main | ページ順をMemory内で保持 |
| `SCR-DOC-001` | Camera denied | Permission denied | `SCR-DOC-001` state | Recovery | 画像を送信しない |
| `SCR-DOC-002` | ページ再撮影 | Any | `SCR-DOC-001`または同ページ | Recovery | Transient pageを置換 |
| `SCR-DOC-002` | Send | Quality valid + language chosen | `SCR-AI-001` | Main | Transient imageを送信 |
| `SCR-DOC-002` | Quality NG | Detected | `SCR-DOC-002` state | Recovery | AI送信をBlock |
| `SCR-AI-001` | 全文翻訳を開く | Result available | `MOD-AI-001` | Modal | Persistent saveなし |
| `SCR-AI-001` | Candidateを選択/編集 | Candidate exists | `MOD-TODO-001` | Modal | Draftのみ |
| `MOD-TODO-001` | Save | User confirms | `SCR-AI-001`、HomeまたはToDo list | Main | Selected ToDoを保存。未処理CandidateがあればAI結果に残る |
| `MOD-TODO-001` | Retry image | Toggle ON + previous image error | `MOD-TODO-001` | Recovery | ToDo detailからのみRetry |
| `SCR-HOME-001` | ToDoを押す | Always | `SCR-TODO-001` | Main | 保存済みToDoを読む |
| `SCR-TODO-001` | Rowを押す | Row exists | `MOD-TODO-001` | Modal | 保存済みToDoを編集 |
| `SCR-PROFILE-001` | Deleteを押す | Always | `MOD-AUTH-001` | Modal | Confirm前は変更なし |
| `MOD-AUTH-001` | Delete confirm | Delete success | `SCR-AUTH-002` | Security | Sessionを無効化 |

## 13. 2026/10/30レビューで確認した内容

| 内容 | 決定 | 適用方法 |
|---|---|---|
| Flowコード | `KRL-SF-002`を使用 | Metadataと本書のリンクに反映する。 |
| `SCR-AI-001`から保存前に離脱 | `保存せずに戻りますか`を表示 | Cancelなら残り、Confirmなら未保存データを削除する。 |
| AIが2回目も失敗 | Memory内の画像を保持してReviewへ戻す | 同じBatchの3回目Retryは禁止。Cancel、App終了、Session期限切れまたはBackground 5分超過で削除する。 |
| Notification Permission | 最初のToDo保存後に要求する | Promptは主要FlowをBlockしない。 |
| Payment recordが多い場合 | Dashboard内でExpand/Collapse | Payment Screenは作成しない。 |
| 請求書画像保存Error | ToDo detailからRetryする | Dashboardに独立Retryを置かない。 |
| Candidateを一部保存した場合 | `SCR-AI-001`に残る | Userが明示した場合だけ`SCR-DOC-002`へ戻る。 |

## 14. 次の設計書へ引き継ぐ事項

次の事項は、画面フローだけで決めず、実装方式またはData Lifecycleと合わせて定義する。

1. AppがBackgroundになって5分経過した場合のTransient image purgeをどのMobile lifecycle層で処理するか。
2. `SCR-DOC-002`で画像を変更した場合に、古いAI resultが削除されることを示す確認文言。
3. Candidateをすべて処理した後の優先遷移先をDashboardとToDo listのどちらにするか。
4. Invoice image save Errorを再度ToDo detailで開いたときのError stateとRetry UI。

## 15. 実装・レビュー前チェック

- [ ] Login -> Dashboard -> Capture -> Review -> AI -> ToDo saveの主フローに欠落や不要なLoopがない。
- [ ] Permission、Quality NG、AI Error、Network ErrorおよびSave Errorに復帰方法がある。
- [ ] Userの確認なしにAI Candidateが保存済みToDoにならない。
- [ ] 期限、金額またはPayment confirmationを不明な状態から自動生成しない。
- [ ] 同月・同種類のPayment recordを統合しない。
- [ ] Modalを閉じた後に正しい元Screenへ戻る。
- [ ] Transient dataとSaved dataを各Stepで区別する。
- [ ] 次の設計工程へ移る前に、項目14の引き継ぎ事項を確認する。

## 16. 次のステップ

1. 項目14の引き継ぎ事項を確認する。
2. 不要な分岐を削除し、画面フローを確定する。
3. `KRL-BF-001`、`KRL-BS-001`および`KRL-UL-001`へ遷移ルールを反映する。
4. API、Data LifecycleおよびNotification設計で、Transient/Savedの境界を定義する。

## 17. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | Flow一覧、主フロー、Error flow、Mermaid図および画面遷移マトリクスの初版案。 |
| 0.2 | 2026/10/30 | KRL-SF-002コード、保存前Confirm、AI Retry/Privacy、Notification timing、Payment Expand/Collapse、Invoice image RetryおよびCandidate継続処理を反映。 |
