---
document_id: KRL-FL-001
document_name: 機能一覧
project_name: KuraLife
version: 0.7
date: 2026/11/20
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft
---

# 機能一覧

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | 機能一覧 |
| 文書コード | KRL-FL-001 |
| バージョン | 0.7 |
| 作成日 | 2026/11/20 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft（受入条件案） |

## 1. 対象・前提

- 日本在住の外国人を対象としたスマートフォンアプリである。
- 主なテスト対象は、市区町村が発行する国民健康保険に関する納付書類とする。
- 入力書類の原文は日本語とする。
- AIによる説明・翻訳の対応言語は、ベトナム語、ミャンマー語、ネパール語、インドネシア語、カンボジア語とする。
- AIへ送信する前に、ユーザーが説明・翻訳言語を選択する。
- 選択言語によるAIの説明を表示し、画面上の操作から全文翻訳をポップアップ表示できるものとする。

## 2. 機能一覧

| No. | 機能ID | 大分類 | 機能名 | 機能概要 | 備考 |
|---:|---|---|---|---|---|
| 1 | FR-AUTH-001 | 認証 | ユーザー登録 | ユーザーがアカウントを新規登録する。 | 必須機能 |
| 2 | FR-AUTH-002 | 認証 | ログイン | 登録済みユーザーがログインする。 | ユーザーごとにデータを分離 |
| 3 | FR-AUTH-003 | 認証 | アカウント削除 | ユーザーが自分のアカウント削除を申請・実行する。 | 削除対象の詳細はデータ設計で定義 |
| 3A | FR-AUTH-004 | Profile | UI言語・利用ポリシー | UI言語を端末設定または六つの対応言語から選択し、利用ポリシーを確認する。 | 選択はUser Profileに保存。正式なTermsは承認前のDraftとする |
| 4 | FR-DOC-001 | 書類 | 書類撮影 | スマートフォンのカメラで書類を撮影する。 | 複数ページ対応 |
| 5 | FR-DOC-002 | 書類 | 画像品質チェック | AI送信前に、ぼけ、暗さ、傾き、反射、欠落などを確認する。 | 不良時は再撮影を促す |
| 5A | FR-SEC-001 | Security / Privacy | 個人情報レビュー | AI送信前に、書類に含まれる個人情報の扱いをユーザーが確認し、未確認・ブロック状態では送信しない。 | `KRL-SEC-001`参照。検出方式とブロック範囲は`PROPOSED/TBD` |
| 6 | FR-AI-001 | AI | 書類内容解析 | 日本語の書類画像から内容を解析し、確認用の結果を作成する。 | 不明な情報を推測しない |
| 7 | FR-AI-002 | AI | 書類分類 | 書類を`KRL-DATA-001` §4.0の7 Categoryに分類する。 | `行政/保険/税金`を分離し、判定不能は`分類不明` |
| 8 | FR-AI-003 | AI | 重要度判定 | 書類の重要度をAIが提案する。 | ユーザーが修正可能。期限3日前以内は「近日期限」 |
| 9 | FR-AI-004 | AI | 説明・翻訳 | 選択言語でAIの説明を表示し、全文翻訳をポップアップ表示する。 | AI送信前に言語を選択 |
| 10 | FR-AI-005 | AI | 対応情報抽出 | 書類からToDo、期限、金額などの対応情報を抽出する。 | 保存前にユーザーが確認 |
| 11 | FR-TODO-001 | ToDo | ToDo確認・編集・登録 | AIが抽出したToDoを確認・編集し、必要なものだけ登録する。 | 1書類から複数登録可能 |
| 12 | FR-TODO-002 | ToDo | ToDo進捗管理 | ToDoの未完了・完了状態と完了履歴を管理する。 | 完了後は期限通知を停止 |
| 13 | FR-NOT-001 | 通知 | 期限通知 | サーバーの日本時間を基準に、期限の3日前と1日前の09:00 JSTにFCM Pushを予定する。過期後は画面警告のみ。 | 通知文例：`ToDo「<title>」の期限は<due_date>です。`。一時Errorは同日最大3試行。 |
| 14 | FR-DASH-001 | ダッシュボード | 状況一覧表示 | 未完了、近日期限、期限超過、完了済みのToDoを一覧表示する。 | — |
| 15 | FR-PAY-001 | 支払 | 請求書画像保存 | ユーザーが選択した場合に限り、請求書画像を保存する。 | 自動保存しない |
| 16 | FR-PAY-002 | 支払 | 月別支払履歴 | 支払年月、発行日、期限、支払日、支払状態などを管理する。 | 同じ月・同じ種類の複数記録を登録可能 |

## 3. 共通ルール・対象外

- AIの解析結果は、ユーザーが確認・編集した後にToDoとして保存する。
- 原則として、AIの元解析結果や全文書画像は自動保存しない。請求書画像はユーザーが保存を選択した場合のみ保存する。
- 銀行口座や決済サービスとの自動照合は対象外とする。
- 対応漏れチェック、関連書類チェック、AIによる追加フォローアップ検出、Next.js Web版は、現時点のMVP対象外とする。

## 4. 詳細設計で定義する事項

- アカウント削除時のデータ削除・保持ルール。
- AIサービス、モデル、JSON形式、信頼度およびエラー処理。
- FCM/APNs Credential運用、Native SDK実機接続および端末別受信結果の検証。送信チャネル、09:00 JST、期限超過後PushなしはB5で定義済み。
- 画面遷移、画面レイアウト、API、データベースの詳細。

## 5. 受入条件（FR別）

Draft由来の83件は[`drafts/KRL-FL-001_function-list.md`](../drafts/KRL-FL-001_function-list.md)のAC IDを保持し、現行設計に照らして日本語に整理した**受入条件案（PROPOSED）**である。B4で3件、B5で4件、Privacy Reviewで6件、ToDo UXで3件の設計上のACを追加し、合計99件とする。元の83件を一括して`CONFIRMED`にせず、追加ACも実装・Test結果を意味しない。技術検証または別Batchの決定が必要な項目は各Groupに記す。実行結果は`KRL-TS-001`に記録する。

| FR | AC ID範囲 | 主なTest ID |
|---|---|---|
| `FR-AUTH-001` | `AC-AUTH-001-01〜04` | `TC-AUTH-001/002/006` |
| `FR-AUTH-002` | `AC-AUTH-002-01〜04` | `TC-AUTH-003/004` |
| `FR-AUTH-003` | `AC-AUTH-003-01〜05` | `TC-AUTH-005` |
| `FR-AUTH-004` | `AC-AUTH-004-01〜04` | `TC-AUTH-007`、`TC-POLICY-001` |
| `FR-DOC-001` | `AC-DOC-001-01〜07` | `TC-DOC-001/002/003` |
| `FR-DOC-002` | `AC-DOC-002-01〜04` | `TC-DOC-004/005/006`、E1 |
| `FR-AI-001` | `AC-AI-001-01〜05` | `TC-AI-002/003/010/012` |
| `FR-AI-002` | `AC-AI-002-01〜05` | `TC-AI-010/017` |
| `FR-AI-003` | `AC-AI-003-01〜06` | `TC-AI-010/018` |
| `FR-AI-004` | `AC-AI-004-01〜06` | `TC-AI-001/013/014` |
| `FR-AI-005` | `AC-AI-005-01〜04` | `TC-AI-003/010/015/016` |
| `FR-TODO-001` | `AC-TODO-001-01〜05` | `TC-TODO-001/002/003/005/009` |
| `FR-TODO-002` | `AC-TODO-002-01〜08` | `TC-TODO-007/010/011/018〜021` |
| `FR-NOT-001` | `AC-NOT-001-01〜11` | `TC-NOT-001〜007`、`TC-SEC-002` |
| `FR-DASH-001` | `AC-DASH-001-01〜05` | `TC-DASH-001` |
| `FR-PAY-001` | `AC-PAY-001-01〜05` | `TC-PAY-003/004/007`、`TC-SEC-003` |
| `FR-PAY-002` | `AC-PAY-002-01〜09` | `TC-PAY-001/002/005/006` |
| `FR-SEC-001` | `AC-SEC-001-01〜06` | `TC-PRIV-001〜007` |

### 5.1 認証

**`FR-AUTH-001` ユーザー登録**

- `AC-AUTH-001-01`: Email、Password、確認用Passwordが有効なら、表示名が空欄でも登録できる。
- `AC-AUTH-001-02`: 不正な入力は該当Fieldに理解できるErrorを表示する。
- `AC-AUTH-001-03`: 既存Emailで重複Accountを作成しない。
- `AC-AUTH-001-04`: Passwordを平文で保存せず、Response/Logにも出さない。

**`FR-AUTH-002` ログイン**

- `AC-AUTH-002-01`: 正しい認証情報で有効なSessionを作成する。
- `AC-AUTH-002-02`: 誤った認証情報でSessionを作成しない。
- `AC-AUTH-002-03`: 認証されていないRequestを保護APIで拒否する。
- `AC-AUTH-002-04`: Login ErrorからEmailの存在や機密情報を推測できない。

**`FR-AUTH-003` アカウント削除**

- `AC-AUTH-003-01`: 削除実行前に最終確認を表示する。
- `AC-AUTH-003-02`: 削除完了後、同じAccountでログインできない。
- `AC-AUTH-003-03`: 所有するToDo、履歴、Payment、画像を承認済みData lifecycleに従って処理する。
- `AC-AUTH-003-04`: 使用中のSession/Tokenを無効化する。
- `AC-AUTH-003-05`: Transient data、Cache、Logを承認済みRetention/Delete policyに従って処理する。

`AC-AUTH-003-03/05`のBackup/Logを含む完全削除の検証条件はB6で確定する。

**`FR-AUTH-004` Profile UI言語・利用ポリシー**

- `AC-AUTH-004-01`: UI言語を端末優先言語の自動選択、または`ja/vi/my/ne/id/km`から選択できる。
- `AC-AUTH-004-02`: 手動選択をUser単位でServerに保存し、自動選択へ戻せる。
- `AC-AUTH-004-03`: 対応言語が端末設定にない場合、日本語UIへfallbackする。
- `AC-AUTH-004-04`: Profileから利用ポリシーを開ける。正式承認前はDraftと明示する。

### 5.2 書類撮影と品質

**`FR-DOC-001` 書類撮影**

- `AC-DOC-001-01`: 撮影前にCamera権限を確認し、拒否時は復帰方法を示す。
- `AC-DOC-001-02`: 撮影した画像を送信前に表示する。
- `AC-DOC-001-03`: AI送信前に撮り直せる。
- `AC-DOC-001-04`: 一つの書類を複数Pageで撮影できる。
- `AC-DOC-001-05`: Page順を維持してReviewとAIへ渡す。
- `AC-DOC-001-06`: Pageごとに確認、削除、再撮影ができる。
- `AC-DOC-001-07`: 未確認の撮影画像を長期保存しない。

**`FR-DOC-002` 画像品質チェック**

- `AC-DOC-002-01`: 判定可能な画像は品質状態を示し、条件を満たす場合にAI送信を許可する。
- `AC-DOC-002-02`: 読取困難と判定したPageは理由と再撮影操作を示す。
- `AC-DOC-002-03`: `NG`のPageを自動でAIへ送信しない。
- `AC-DOC-002-04`: 品質判定をAI読取成功の保証として表示しない。

`OK/注意/NG`の検出項目、精度、閾値はB2/E1の測定まで`TBD`。ここではUI動作だけを記す。

### 5.3 AI

**`FR-AI-001` 書類内容解析**

- `AC-AI-001-01`: Review結果に書類分類、要約、重要度、対応情報を含める。
- `AC-AI-001-02`: 原文に根拠がない日付、金額、行動を作らない。
- `AC-AI-001-03`: 不明値を`null`、`unknown`または未確認として示す。
- `AC-AI-001-04`: 不正なJSON、Timeout、Provider ErrorからToDoを自動保存しない。
- `AC-AI-001-05`: 保存前にUserが結果を確認できる。

**`FR-AI-002` 書類分類**

- `AC-AI-002-01`: 書類のCategory codeと日本語Labelが`KRL-DATA-001` §4.0に一致する。
- `AC-AI-002-02`: 分類不能時は`unknown`と`分類不明`を示す。
- `AC-AI-002-03`: `行政`、`保険`、`税金`を別のCategoryとして扱う。
- `AC-AI-002-04`: 分類に自信がなくてもUserがReviewを続けられる。
- `AC-AI-002-05`: `unknown`のCandidateを別Categoryへ推測変更せず、User確認後に保存できる。

**`FR-AI-003` 重要度判定**

- `AC-AI-003-01`: AIが重要度と短い根拠をReviewに示す。
- `AC-AI-003-02`: 重要度だけでUser確認を省略しない。
- `AC-AI-003-03`: Userは保存前に重要度を修正できる。
- `AC-AI-003-04`: 根拠不足時は`unknown/未判定`を使い、`高`を推測しない。
- `AC-AI-003-05`: `高`の判定には原文中の根拠が必要である。
- `AC-AI-003-06`: `due_at`まで3日以内の未完了ToDoを`近日期限`と表示する。

`高`の詳細Ruleと説明の品質指標はAI評価で検証する。数値閾値はここで新設しない。

**`FR-AI-004` 説明・翻訳**

- `AC-AI-004-01`: AI送信前にUserが説明言語を選択する。
- `AC-AI-004-02`: 解析後の短い説明を選択言語で表示する。
- `AC-AI-004-03`: `MOD-AI-001`から全文翻訳を開ける。
- `AC-AI-004-04`: 全文翻訳を開閉しても短い説明、期限、金額、行動を失わない。
- `AC-AI-004-05`: 不確かな語句や数値を確定した値として訳さない。
- `AC-AI-004-06`: 翻訳Errorでも抽出済みの元Resultを保持する。

長文翻訳の実測はF01で継続し、達成済みとは扱わない。

**`FR-AI-005` 対応情報抽出**

- `AC-AI-005-01`: 一つの書類から0件、1件、複数件のCandidateを返せる。
- `AC-AI-005-02`: Candidateを個別に選択できる。
- `AC-AI-005-03`: 読めない期限・金額は未確認のままにする。
- `AC-AI-005-04`: AIが返しただけのCandidateをToDoへ保存しない。

### 5.4 ToDo・通知・Dashboard

**`FR-TODO-001` ToDo確認・編集・登録**

- `AC-TODO-001-01`: 各Candidateを独立して表示する。
- `AC-TODO-001-02`: あるFieldが存在する場合、名前、行動、期限、金額、重要度を保存前に修正できる。
- `AC-TODO-001-03`: 選択して確認したCandidateだけを保存する。
- `AC-TODO-001-04`: 未選択CandidateをToDoとして表示しない。
- `AC-TODO-001-05`: 原文にない期限・金額を必須入力させない。

**`FR-TODO-002` ToDo進捗管理**

- `AC-TODO-002-01`: 未完了と完了済みを区別して表示する。
- `AC-TODO-002-02`: UserがToDoを完了に変更できる。
- `AC-TODO-002-03`: 完了日時をData Designに従って保存する。
- `AC-TODO-002-04`: 期限順または重要度順に並べ替えられる。
- `AC-TODO-002-05`: Payment ToDoの完了はUserの記録であり銀行確認と表示しない。
- `AC-TODO-002-06`: Task Plan ToDoはGoalの下にSubtaskを関連付けて表示し、進捗数はTask Plan detailの`progress.completed/total`から表示する。Detail取得失敗時は進捗を推測しない。
- `AC-TODO-002-07`: Reminder statusとReminder settingsはOpenかつ期限ありのToDoだけに表示し、Completedまたは期限なしToDoには表示しない。
- `AC-TODO-002-08`: More action modalは明示的なCloseとAndroid Backで閉じ、Delete前に確認する。

**`FR-NOT-001` 期限通知**

- `AC-NOT-001-01`: `due_at`がないToDoから期限通知を作らない。
- `AC-NOT-001-02`: 通知日を`Asia/Tokyo`基準で計算する。
- `AC-NOT-001-03`: 期限3日前と1日前に通知を生成する。
- `AC-NOT-001-04`: 通知本文にToDo名と期限を分かる形で示す。
- `AC-NOT-001-05`: 完了したToDoに未送信Reminderを送らない。
- `AC-NOT-001-06`: 期限不明のToDoを通知対象から除外する。
- `AC-NOT-001-07`: Lock screenに不要な個人情報を表示しない。
- `AC-NOT-001-08`（B5設計）: FCM経由でiOS/Androidの許可済みDeviceへ、期限3日前/1日前の09:00 JSTを予定時刻としてPushを送る。
- `AC-NOT-001-09`（B5設計）: 一時的な送信拒否は同じ予定JST日内に合計最大3回試行し、無効TokenはRevokeして再送しない。同じToDo・Rule・予定時刻・DeviceのDelivery行を重複作成しない。Provider経由の端末表示の厳密一回性は保証しない。
- `AC-NOT-001-10`（B5設計）: 完了・削除・期限変更・通知OFFで未送信Reminderを取消し、期限超過後は画面警告だけを表示する。
- `AC-NOT-001-11`（B5設計）: FCM受理を端末表示と誤認せず、Permission拒否やLogout/Account切替でもToDo操作を止めず、旧Deviceへの新規送信を停止する。

`AC-NOT-001-01/06`はDraftのIDを維持した重複条件。B5のProvider・時刻・Retry・Overdueは`KRL-API-001`の`API-NOTIF-001～004`/`JOB-NOTIF-001/002`で定義する。実機受信は`TC-NOT-004～007`の実施まで`NOT RUN`。

**`FR-DASH-001` 状況一覧表示**

- `AC-DASH-001-01`: 対応が必要なToDoを表示する。
- `AC-DASH-001-02`: 3日以内に期限が来る未完了ToDoを区別する。
- `AC-DASH-001-03`: 期限超過の未完了ToDoを区別する。
- `AC-DASH-001-04`: 完了済みToDoを履歴から確認できる。
- `AC-DASH-001-05`: 重要度を見分けられる。

### 5.5 Payment・画像

**`FR-PAY-001` 請求書画像保存**

- `AC-PAY-001-01`: Userが選択しない場合、請求書画像を保存しない。
- `AC-PAY-001-02`: 保存した画像を対象ToDoへ関連付ける。Payment行に表示する場合は同じOwner/ToDoのRecord IDにも関連付ける。
- `AC-PAY-001-03`: 画像保存Errorを示し、先に保存したToDoを失わない。
- `AC-PAY-001-04`: Barcodeが必ず支払いに使えると保証しない。
- `AC-PAY-001-05`（B4設計）: 保存済み画像を開く時だけOwner確認後に5分の表示URLを発行し、期限切れなら再取得する。ListにはURLやStorage keyを含めない。

B4の実装参照は`KRL-DATA-001` §4.3、`KRL-API-001`の`API-IMG-001/002`、`KRL-TS-001`の`TC-PAY-007`/`TC-SEC-003`とする。5分URLの実機動作はTest実施まで`NOT RUN`。

**`FR-PAY-002` 月別支払履歴**

- `AC-PAY-002-01`: 支払履歴を月とCategoryごとに確認できる。
- `AC-PAY-002-02`: 請求対象月、発行日、期限、User記録の支払日を区別して表示する。
- `AC-PAY-002-03`: UserがPayment stateを更新できる。
- `AC-PAY-002-04`: `unpaid`、`paid_by_user`、`unconfirmed`を区別する。
- `AC-PAY-002-05`: 銀行・支払先の確認済みと自動表示しない。
- `AC-PAY-002-06`: Payment historyとToDoを関連付けてもToDo履歴を失わない。
- `AC-PAY-002-07`: 同月・同Categoryに複数Payment recordを保持・表示できる。
- `AC-PAY-002-08`（B4設計）: DashboardでRecord IDごとに編集・確認後の削除ができる。`todo_id=null`でも可能で、他のRecord、ToDoおよび通知を意図せず変更しない。
- `AC-PAY-002-09`（B4設計）: ToDoを削除してもPayment recordを履歴に残し、ToDoとのLinkだけを外す。Recordを単独削除してもToDoとToDo所有の画像を残す。

B4の実装参照は`KRL-API-001`の`API-PAY-001/002`と`KRL-TS-001`の`TC-PAY-005/006`とする。設計を定義しただけで実装・Testを完了済みとは扱わない。

### 5.6 Security / Privacy

**`FR-SEC-001` 個人情報レビュー（`PROPOSED`）**

`KRL-SEC-001`に基づき、`SCR-DOC-002`でAI送信直前にPrivacy Reviewを行う。これは横断的なUser actionであり、Review UIだけで安全性を保証せず、BackendのOwner check、Private Storage、Purgeを必須とする。

- `AC-SEC-001-01`: Privacy Reviewが`confirmed`でない場合、AI送信を開始しない。
- `AC-SEC-001-02`: Sensitive candidateがある場合、理由と、実装できる場合はマスキングPreviewを表示する。
- `AC-SEC-001-03`: Userが確認したBatchだけを送信し、自動送信・自動保存を行わない。
- `AC-SEC-001-04`: Previewと検出MetadataはTransientとし、Raw PII、画像、Prompt、Provider responseをLogに出さない。
- `AC-SEC-001-05`: Notificationに書類原文、画像、識別番号、金額などのSensitive dataを含めない。
- `AC-SEC-001-06`: Account削除はLifecycle処理が完了する前にSuccessを表示しない。

Detectorの場所、My Numberを完全Blockするか警告にするか、Consent文面、AdminのRaw document権限、Audit metadataのRetentionは`TBD`である。

## 6. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/28 | MVPの16機能を一覧化。 |
| 0.2 | 2026/10/30 | Round 1 B3/F05/F09/F12/NEW-01: 7 Categoryを同期し、Draftの83 AC IDを日本語の受入条件案として整理。 |
| 0.3 | 2026/10/30 | Round 1 B4/F11/F13: 承認済みD7/D9に対応する3 ACを追加し、Payment画像とRecord lifecycleを具体化。既存83 ACはPROPOSEDのまま。 |
| 0.4 | 2026/10/30 | Round 1 B5/F03: D2で承認されたFCM、09:00 JST、Retry/Overdueの4 ACを追加。既存83 ACはPROPOSEDのまま。 |
| 0.5 | 2026/11/06 | `KRL-SEC-001`を参照する`FR-SEC-001`、Privacy ReviewのAC、Sensitive dataを含まないNotification条件を追加。Detector、Block範囲、Consent、Retentionは`PROPOSED/TBD`のまま。 |
| 0.6 | 2026/11/20 | User指示に基づきProfile UI languageとUsage Policy機能`FR-AUTH-004`、AC-AUTH-004-01〜04を追加。正式Termsの内容はDraft/TBD。 |
| 0.7 | 2026/11/20 | FR-TODO-002へTask Plan hierarchy/progress、Completed/期限なしToDoのReminder UI条件、More modal Close/Delete confirmationのACを追加。 |

