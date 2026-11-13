---
document_id: KRL-SF-001
document_name: 画面一覧
project_name: KuraLife
version: 0.9
date: 2026/11/11
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - v0.2 design baseline
---

# 画面一覧

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | 画面一覧 |
| 文書コード | KRL-SF-001 |
| バージョン | 0.8 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - v0.2 design baseline |

## 1. 文書の目的と範囲

本書は、KuraLifeスマートフォンアプリのMVPに必要なScreen、同一フロー内の拡張ページ、Modalおよび主要なUI Stateを定義する。画面遷移、基本設計、画面レイアウト、APIおよびデータ設計が同じIDで追跡できることを目的とする。

本書の対象は次のとおりである。

- 日本在住の外国人が、日本語の生活書類を撮影し、内容を理解するための画面。
- AIの解析結果から、ユーザーが必要なToDoだけを選択して保存する画面。
- 保存したToDo、期限通知、完了履歴および月別支払履歴を確認する画面。
- React Nativeで実装するスマートフォンMVP。

本書の対象外は、Next.js Web版、自動銀行照合、関連書類チェック、対応漏れチェック、AIによる追加フォローアップ検出、公式手続き案内の詳細画面である。

## 2. 参照文書と状態の定義

### 2.1 参照文書

- [KuraLife企画書](../kikakusho/KuraLife.docx)
- [KuraLife企画書PDF](../kikakusho/KuraLife.pdf)
- [KuraLife設計ベースライン](../2026-10-28_kuralife-design-baseline.md)
- [機能一覧 KRL-FL-001](KRL-FL-001-function-list.md)
- [画面一覧 v0.1](KRL-SF-001-screen-list.md)

### 2.2 本書で使用する状態

| 状態 | 意味 |
|---|---|
| `CONFIRMED` | 企画書、ベースラインまたは既存の明確な決定で確認済み。 |
| `DESIGN DECISION v0.2` | 本書で、システム整合性とユーザー操作を基準に設計判断した内容。チーム承認前の実装基準案。 |
| `TBD` | 本書だけでは決めず、別の設計書または技術検証で決める内容。 |
| `OUT OF SCOPE` | MVPでは実装しない内容。 |

`DESIGN DECISION v0.2`は、内容を未決定のまま残さないための設計上の判断である。チームで変更する場合は、画面IDを変えずに本書と関連するScreen Flow、Basic Designを同時に更新する。

## 3. v0.2の画面設計方針

### 3.1 画面の中心となるユーザー課題

KuraLifeの中心課題は「書類を読めるか」だけではなく、「次に何をすればよいかを判断し、期限までに対応できるか」である。そのため、画面は次の順序で情報を提示する。

```text
書類を撮る
  -> 画像を確認する
  -> AIの説明を読む
  -> 必要なToDoだけ選ぶ
  -> 期限を管理する
  -> 対応後にユーザーが完了を記録する
```

### 3.2 アプリ起動時のルーティング

| 条件 | 初期表示 | 設計判断 |
|---|---|---|
| 有効なログインセッションがある | `SCR-HOME-001` | 毎回ログインを要求せず、最も頻繁な確認を短縮する。`DESIGN DECISION v0.2` |
| セッションがない | `SCR-AUTH-002` | MVPではWelcome専用画面を作らず、Loginを認証入口とする。`DESIGN DECISION v0.2` |
| セッション確認中 | `STATE-AUTH-001` | ルーティング中の一時画面を表示し、未確認の画面を先に表示しない。`DESIGN DECISION v0.2` |
| セッション期限切れ | 現在画面にエラーを表示後、`SCR-AUTH-002` | 入力中の未保存ToDoは保存済みと誤認させず、再ログイン後に自動復元しない。`DESIGN DECISION v0.2` |

Welcome、Splash、Notification Inboxを独立Screenとして作成しない。必要な表示はUI Stateまたは既存Screen内のInline領域で処理する。

### 3.3 主ナビゲーション

MVPの主ナビゲーションは3つに限定する。

| ナビゲーション | 遷移先 | 役割 |
|---|---|---|
| ホーム | `SCR-HOME-001` | 期限と現在の対応状況を最初に確認する。 |
| ToDo | `SCR-TODO-001` | 未完了、期限超過、完了履歴を一覧で管理する。 |
| Profile | `SCR-PROFILE-001` | アカウント、通知、削除を管理する。 |

書類の読み取りは主ナビゲーションの4番目にはしない。`SCR-HOME-001`の主ボタン「書類を読み取る」から開始する。これにより、読む行動と管理する行動を同じナビゲーション階層に混在させない。`DESIGN DECISION v0.2`

### 3.4 言語の分離

UI表示言語とAI説明言語は別の概念として扱う。

- MVPのUI表示言語は日本語とする。画面構造と主要操作を固定し、UI全体の多言語化は別スコープとする。`DESIGN DECISION v0.2`
- AI説明言語は、送信前に毎回選択する。選択肢は「やさしい日本語、ベトナム語、ミャンマー語、ネパール語、インドネシア語、カンボジア語」とする。`CONFIRMED`
- AI説明言語はProfileのUI表示言語設定と同じ場所に置かない。`SCR-DOC-002`の送信直前に置き、今回の書類に対する選択であることを明示する。`DESIGN DECISION v0.2`
- Camera開始前に`SCR-DOC-000`で書類種別を選び、必要な情報をUserが手動で覆うための例を表示する。これはMasking detectorや自動Redactionではなく、Stage 5の撮影前ガイドである。`CONFIRMED / Product Owner request 2026/11/11`

## 4. Screen・拡張ページ・Modal一覧

| ID | 画面名 | UI種別 | 画面の問い | 主な内容・主操作 | 関連FR | 主な遷移 | 主なUI State | 状態 |
|---|---|---|---|---|---|---|---|---|
| `SCR-AUTH-001` | ユーザー登録 | Screen | アカウントを作成できるか | 登録フォーム、入力エラー、登録実行 | `FR-AUTH-001` | 認証入口 -> `SCR-AUTH-001` -> `SCR-HOME-001` | 入力エラー、重複、Loading、Error、Success | `CONFIRMED` |
| `SCR-AUTH-002` | ログイン | Screen | 自分のデータに安全に入れるか | ログインフォーム、登録へのリンク、再試行 | `FR-AUTH-002` | 未ログイン起動 -> `SCR-AUTH-002` -> `SCR-HOME-001` | 認証エラー、Loading、Error、Session expired | `CONFIRMED` / `DESIGN DECISION v0.2` |
| `SCR-HOME-001` | ダッシュボード | Screen | 今日、何を先に対応すべきか | 期限超過、近日期限、未完了ToDo、完了件数、月別支払履歴、Record個別編集・削除、請求書画像表示、書類読取ボタン | `FR-DASH-001`, `FR-TODO-002`, `FR-NOT-001`, `FR-PAY-001`, `FR-PAY-002` | Login後、主ナビゲーション、`SCR-DOC-000`、`SCR-TODO-001`、`SCR-PROFILE-001` | Loading、Empty、Overdue、Due soon、Completed、Payment empty/multiple、Edit/Confirm、Image loading/expired/error | `CONFIRMED` / `DESIGN DECISION B4` |
| `SCR-DOC-000` | 撮影前プライバシー準備 | Screen | 撮影前に何を覆うべきか確認できるか | 書類種別選択、種別ごとの手動Masking例、「撮影準備完了」、Cancel | `FR-DOC-001`, `FR-SEC-001` | Home -> `SCR-DOC-000` -> `SCR-DOC-001` | 種別未選択、例表示、Cancel | `CONFIRMED / Product Owner request 2026/11/11` |
| `SCR-DOC-001` | 書類撮影 | Screen | 書類を読み取れる状態で撮れるか | カメラプレビュー、撮影、ページ追加、キャンセル | `FR-DOC-001` | `SCR-DOC-000` -> `SCR-DOC-001` -> `SCR-DOC-002` | Permission、Permission denied、Camera error、Capturing、Page count | `CONFIRMED` |
| `SCR-DOC-002` | 撮影画像確認・送信 | Screen | 送信前に、ページ、説明言語、個人情報の扱いを確認できるか | ページ一覧、並び替え、削除、再撮影、品質結果、Privacy Review、AI説明言語、送信 | `FR-DOC-001`, `FR-DOC-002`, `FR-AI-004`, `FR-SEC-001` | `SCR-DOC-001` -> `SCR-DOC-002` -> Privacy Review -> `SCR-AI-001`、戻る -> 撮影 | Empty、Quality OK、Quality warning、Quality NG、Privacy review required、Sensitive found、Privacy confirmed/blocked、Language未選択、Sending、Retry | `CONFIRMED` / Privacy UI `PROPOSED` |
| `SCR-AI-001` | AI解析結果確認 | Screen（同一フロー内の拡張ページ） | この書類を理解し、何を保存するか判断できるか | 分類、重要度、説明、原文確認、全文翻訳入口、ToDo候補、保存、確認を終える | `FR-AI-001`〜`FR-AI-005`, `FR-TODO-001` | `SCR-DOC-002` -> `SCR-AI-001`; `MOD-AI-001`、`MOD-TODO-001` | Analyzing、Partial/unknown、分類不明、Provider error、Retry、Candidate 0件、Candidate selection | `CONFIRMED` / `DESIGN DECISION v0.2` |
| `SCR-TODO-001` | ToDo一覧 | Screen | 保存したToDoを、どれから対応するか確認できるか | 未完了・近日期限・期限超過・完了履歴、並び替え、絞り込み | `FR-TODO-002` | Home -> ToDo、行選択 -> `MOD-TODO-001` | Loading、Empty、Filter result、Overdue、Completed、Error | `DESIGN DECISION v0.2` |
| `SCR-PROFILE-001` | プロフィール | Screen | 自分のアカウントと通知動作を管理できるか | アカウント情報、OS権限、App設定、3日前/1日前・09:00 JST、送信不可の理由、アカウント削除 | `FR-AUTH-003`, `FR-NOT-001` | 主ナビゲーション、`MOD-AUTH-001` | Loading、Save success/error、Permission/Device sync error、Delete error/success | `CONFIRMED` / `DESIGN DECISION B5` |
| `MOD-AI-001` | 全文翻訳 | Modal（モバイルではFull-height sheet） | 長い翻訳を最後まで読めるか | 全文翻訳、スクロール、原文/翻訳の区別、閉じる | `FR-AI-004` | `SCR-AI-001` -> Modal -> `SCR-AI-001` | Loading、Long text scroll、Translation error、Retry | `DESIGN DECISION v0.2` |
| `MOD-TODO-001` | ToDo確認・詳細 | Modal（モバイルではBottom sheet） | このToDoを保存・編集・完了できるか | Candidate選択、項目編集、期限・金額、保存、完了、削除、履歴 | `FR-AI-003`, `FR-AI-005`, `FR-TODO-001`, `FR-TODO-002` | `SCR-AI-001`、`SCR-HOME-001`、`SCR-TODO-001` -> Modal | Validation、Save success/error、Completed、Overdue、Unknown value | `CONFIRMED` / `DESIGN DECISION v0.2` |
| `MOD-AUTH-001` | アカウント削除確認 | Modal | 削除による影響を理解して最終確認できるか | 削除対象の説明、キャンセル、最終削除 | `FR-AUTH-003` | `SCR-PROFILE-001` -> Modal -> 成功時Login | Confirm、Cancel、Delete error、Success、Session invalidated | `DESIGN DECISION v0.2` |

### 4.1 画面ごとの主操作ルール

| Screen/Modal | Primary action | Secondary action | 禁止する誤解 |
|---|---|---|---|
| `SCR-HOME-001` | 書類を読み取る、または最優先ToDoを開く | ToDo一覧、Profile、支払履歴の月変更 | Dashboardを通知受信箱や支払確定画面と誤認させない。 |
| `SCR-DOC-001` | 撮影する | キャンセル、撮影ガイド確認 | 撮影しただけでAI送信済みと見せない。 |
| `SCR-DOC-002` | Privacy Review完了後にAIへ送信する | 再撮影、ページ編集、Privacy Review、言語変更 | 品質確認前、言語未選択またはPrivacy Review未確認で送信させない。 |
| `SCR-AI-001` | 選択したToDoを保存する | 全文翻訳、候補編集、戻る | AI候補を保存済みToDoとして表示しない。 |
| `SCR-TODO-001` | 最優先の未完了ToDoを開く | 並び替え、絞り込み、完了履歴 | `paid_by_user`を外部の支払確認と表示しない。 |
| `SCR-PROFILE-001` | 通知設定を保存する | アカウント削除 | 通知許可とAI説明言語を同じ設定として扱わない。 |
| `MOD-AUTH-001` | アカウントを削除する | キャンセル | 削除を通常のログアウトと同じ見た目にしない。 |

## 5. 画面別の設計判断

### 5.1 `SCR-HOME-001` ダッシュボード

#### 表示順

1. ページタイトルと現在の最優先状態。
2. 期限超過ToDo。存在する場合は最初に表示する。
3. 3日以内に期限を迎えるToDo。期限の近さは`due_at`で計算する。
4. その他の未完了ToDo。最大5件を表示し、残りは`SCR-TODO-001`へ遷移する。
5. 完了済み件数。リストを大きくせず、完了履歴への入口として表示する。
6. 月別支払履歴。月と「対象月未確認」を切り替え、各Payment recordを個別行で表示する。

期限超過がない場合は、近日期限の有無に応じた要約を表示する。ToDoが0件の場合も、画面の構造を消さず「書類を読み取る」主ボタンを残す。

#### 支払履歴の表示

- `billing_month`を月選択の基準にし、不明なRecordは「対象月未確認」区分に表示する。月を推測しない。
- 同じ月・同じ種類のPayment recordを1行にまとめない。
- 各行に種類、対象月、金額、期限、支払状態を表示し、展開時は発行日とUser記録の支払日も示す。
- 表示順は`due_at`の早い順（未確認は末尾）、同じ場合は`issued_at`の新しい順（未確認は末尾）、さらにRecord ID順とする。
- 状態は「未払い」「ユーザーが支払済みと記録」「未確認」を区別する。
- 支払画像は保存済みの場合だけ、対象行内の「画像を表示」からInline展開する。
- 行は`payment_record_id`で識別する。`todo_id = null`の行も履歴に残し、「ToDoなし」と示してRecord単位で編集・削除できる。Payment編集は紐付くToDo期限や通知を自動変更しない。
- 編集はDashboard内の行を展開して行い、削除は対象Recordを示す確認後に一件だけ実行する。別のPayment Screenは作らない。
- `invoice_image_id`がある行だけ「画像を表示」を出す。押した時に`API-IMG-002`で5分のURLを取得する。期限切れ・読込Errorは同じImage IDで再取得し、失敗時は画像なし/Errorを表示する。保存失敗のRetryは引き続き`MOD-TODO-001`からだけ行う。
- バーコード画像をそのまま支払える、または銀行が確認したとは表示しない。

### 5.2 `SCR-DOC-001` 書類撮影

- カメラ権限がない場合は撮影を開始せず、理由、再試行、端末設定を表示する。
- 1つの書類に対して複数ページを撮影できる。
- v0.2では最大10ページとする。11ページ目を撮影しようとした場合は追加を止め、既存ページを確認してから別の読み取りを開始する。`DESIGN DECISION v0.2`
- 撮影完了後は自動送信せず、必ず`SCR-DOC-002`で確認する。

### 5.3 `SCR-DOC-002` 撮影画像確認・送信

- Page番号は1始まりで表示し、Preview、active thumbnail、送信順を同期する。
- Horizontal page railにThumbnail、選択、各Pageの`X`削除、左右navigationを置く。左右navigationはreorderではない。
- Page順の変更は別の明示controlで行う。`Retake`専用Actionは置かず、削除後の`Add page` child captureで代替する。
- `Add page`はchild captureへ進み、成功時にReviewへ戻る。Cancelは既存batchと言語選択を保持する。
- 画像品質は次の3段階で表示する。

| 品質状態 | 条件の扱い | ユーザー操作 |
|---|---|---|
| `OK` | 画面内収まり、傾き、ぼけ、暗さ、反射、欠落に重大な問題がない。 | 送信可能。 |
| `注意` | 軽微な問題の可能性があるが、ユーザーが確認できる。 | 問題を表示し、「再撮影」または明示確認後の「このまま送信」。 |
| `NG` | 欠落、強いぼけ、強い反射など読み取り不能の可能性が高い。 | 送信不可。問題のあるページを再撮影する。 |

技術的な検出項目と閾値は画像処理の技術検証で決める。画面上は検出結果を「AIが正しく読める保証」ではなく、送信前の注意として表示する。

AI説明言語はReview内のAdd pageの下にradio-styleで置く。UI languageとは分離し、未選択の場合は送信できない。

Privacy Reviewも送信ボタンの前に置く。`required`、`sensitive_found`、`confirmed`、`blocked`を区別し、Review UIを表示しただけで安全な送信済みとは扱わない。検出方式、マスキング範囲、My NumberのBlock/Warningは`KRL-SEC-001`で`PROPOSED/TBD`として管理する。

### 5.4 `SCR-AI-001` AI解析結果確認

結果の順番は「分類 -> Explanation -> Warning/不確実性 -> Original text accordion -> Add to ToDo/Close」とする。

1. 書類分類: `行政`、`保険`、`税金`、`住居・家賃`、`公共料金`、`学校関係`、`分類不明`（codeは`KRL-DATA-001` §4.0）。
2. 重要度: `高`、`中`、`低`、または根拠不足時の`未判定`。
3. AIの短い説明。選択したAI説明言語で表示する。
4. 期限、金額、対応内容などの抽出情報。
5. 原文の確認入口と全文翻訳入口。
6. Candidateがある場合だけCandidate Reviewへの入口を表示する。Candidate選択・編集はこのScreenで行わない。

AI結果は一時的な確認データであり、結果画面を表示しただけでは保存済みにならない。Candidateは初期状態で未選択とし、ユーザーが個別に選択したものだけを保存対象にする。`DESIGN DECISION v0.2`

`未確認`は空欄にしない。期限や金額を読み取れない場合は、理由とともに`未確認`を表示し、ToDo保存自体は妨げない。ただし期限が`未確認`のToDoには期限通知を設定しない。

### 5.5 `MOD-TODO-001` AI提案ToDo確認

- `Add to ToDo`で開く別のCandidate Review。Candidateは初期未選択で、選択数を表示する。
- Candidateごとに許可されたTitle/DueをQuick editできる。
- Stage 5 MockではDraftをin-memoryで保持し、Final `Save to ToDo`までSaved ToDoを作成しない。
- Save成功後はHomeへ戻る。Partial failureでは成功済みCandidateを再送せず、未保存DraftとErrorを残す。
- Cancel/Discardは確認後にDraftを破棄してHomeへ戻る。

### 5.6 `MOD-TODO-002` ToDo確認・詳細

- Candidate表示時は「AI候補」「保存前」と表示し、保存済みToDoと外観を分ける。
- 編集できる項目は、存在する場合のToDo名、対応内容、期限、金額、重要度とする。
- 不明値をユーザーに必須入力させない。
- Paymentに関係する場合は、請求対象月、発行日、期限、ユーザーが支払済みと記録した日を別項目として扱う。
- 保存済みToDoに複数のPayment recordがある場合、Payment編集は対象`payment_record_id`をUserに示して一件だけ行う。Recordを削除した後もToDoが有効なら、そのToDo所有の保存済み画像をDetailから表示できる。
- 請求書画像保存はオプションで、初期状態はOFFとする。ONにした場合だけ保存処理を開始する。`DESIGN DECISION v0.2`
- 保存失敗時も、保存済みToDoを未保存と誤表示しない。ToDo保存結果と画像保存結果を別に通知する。
- ToDoの完了はユーザーの記録であり、銀行または支払先による確認ではない。

### 5.7 `SCR-TODO-001` ToDo一覧

表示モードは次の4つとする。

既存ToDoがある場合はListを主コンテンツとし、表示順はOverdue → Due soon → Importance → Remaining Openを基本とする。Manual AddはHeaderのsecondary actionとし、Empty stateではCTAとして表示する。RowからComplete、Quick edit、Delete confirmを実際のOwner APIで実行する。

| 表示モード | 内容 |
|---|---|
| 未完了 | 期限がない、または期限が3日より先の未完了ToDo。 |
| 近日期限 | `due_at`まで3日以内の未完了ToDo。 |
| 期限超過 | `due_at`を過ぎた未完了ToDo。 |
| 完了履歴 | ユーザーが完了と記録したToDo。完了日時を表示する。 |

初期表示は「近日期限」または「期限超過」がある場合はそれらを先に含む「要対応」ビューとする。該当がなければ未完了ビューとする。期限順を基本とし、ユーザーが重要度順に変更できる。

### 5.7 `SCR-PROFILE-001` プロフィール

- 通知設定はProfileの中に置き、独立したNotification Screenは作らない。
- 通知権限が未許可でも、ToDo保存や期限管理は利用できる。権限要求で主要フローをブロックしない。`DESIGN DECISION v0.2`
- 通知の基本スケジュールは期限の3日前と1日前。計算基準は日本時間のサーバーとする。
- MVPの送信開始は各予定日の09:00 JST。FCM経由でiOS/Androidへ送る。期限超過後はDashboard/ToDoで警告を出し、追加Pushはしない。
- 通知設定のON/OFF、端末権限の状態、通知が届かない場合の案内を分けて表示する。
- App設定ONでもOS権限が拒否/取消なら「端末設定で通知を許可してください」と明示し、送信可能とは表示しない。初回ToDo保存後の権限要求を拒否しても主要操作を続ける。
- アカウント削除は`MOD-AUTH-001`で最終確認する。データの即時削除、保持期間、バックアップの扱いは`KRL-DATA-001`で決める。

## 6. UI State一覧

| State ID | State名 | 適用対象 | 表示・動作 | 復帰操作 | 状態 |
|---|---|---|---|---|---|
| `STATE-GLOBAL-001` | Loading | API、一覧、保存 | 最終レイアウトを保ったまま処理中を表示し、二重送信を防ぐ。 | 処理完了またはRetry | `DESIGN DECISION v0.2` |
| `STATE-GLOBAL-002` | Empty | Dashboard、ToDo、支払履歴 | 空であること、意味、次の操作を同じ領域に表示する。 | 主ボタンまたは別View | `DESIGN DECISION v0.2` |
| `STATE-GLOBAL-003` | Error | API、AI、保存 | 何が失敗したか、保存済みか、次に何をするかを表示する。 | Retry、戻る、再撮影 | `CONFIRMED` / `DESIGN DECISION v0.2` |
| `STATE-GLOBAL-004` | Retry | AI、API、画像保存 | 安全な処理だけを再実行し、同じ操作の二重実行を防ぐ。 | RetryまたはCancel | `DESIGN DECISION v0.2` |
| `STATE-GLOBAL-005` | Success | 登録、ToDo保存、画像保存、削除 | 操作単位ごとの成功を明示し、次の行動へ進める。 | 次のScreenまたは閉じる | `DESIGN DECISION v0.2` |
| `STATE-AUTH-001` | Session checking/expired | 起動、全Screen | セッション確認中は操作を受け付けず、期限切れはLoginへ案内する。 | Login | `DESIGN DECISION v0.2` |
| `STATE-AUTH-002` | Validation/Auth error | 登録、Login | 該当項目の下に具体的なエラーを表示し、認証情報の存在を推測させない。 | 入力修正、Retry | `CONFIRMED` |
| `STATE-DOC-001` | Camera permission | `SCR-DOC-001` | 必要理由、再試行、端末設定を表示する。 | Retry、Settings、Cancel | `DESIGN DECISION v0.2` |
| `STATE-DOC-002` | Camera unavailable | `SCR-DOC-001` | カメラが使えないことを表示し、撮影を継続できない状態を明示する。 | Retry、Cancel | `DESIGN DECISION v0.2` |
| `STATE-DOC-003` | Image quality | `SCR-DOC-002` | `OK`、`注意`、`NG`と問題箇所を表示する。色だけで区別しない。 | Retake、Confirm send | `DESIGN DECISION v0.2` |
| `STATE-DOC-004` | Multi-page editing | `SCR-DOC-002` | 1〜10ページの順序、追加、削除、再撮影を操作できる。 | 編集完了、Back | `DESIGN DECISION v0.2` |
| `STATE-PRIV-001` | Privacy review required | `SCR-DOC-002` | AI送信前に個人情報の扱いを確認する必要があることを表示し、送信を保留する。 | Review開始、Back、Cancel | `PROPOSED` |
| `STATE-PRIV-002` | Sensitive information found | `SCR-DOC-002` | 検出候補の種類と理由を表示し、可能な場合は一時的なマスキングPreviewを示す。 | Preview、Cancel、Review継続 | `PROPOSED/TBD` |
| `STATE-PRIV-003` | Privacy confirmed | `SCR-DOC-002` | UserがBatch単位で確認したことを表示し、Backendへ確認状態を送る。 | Send、Back | `PROPOSED` |
| `STATE-PRIV-004` | Privacy blocked / error | `SCR-DOC-002` | BlockまたはPrivacy API Errorを表示し、AIへ送信せず復帰方法を示す。 | Back、Retry、Retake | `PROPOSED/TBD` |
| `STATE-AI-001` | AI analyzing | `SCR-AI-001` | 解析中であること、送信済みのページ数、Cancelを表示する。 | 完了、Cancel、Timeout | `DESIGN DECISION v0.2` |
| `STATE-AI-002` | Partial/unknown result | `SCR-AI-001`、`MOD-AI-001` | `未確認`、`分類不明`、`未判定`を明示し、推測値を表示しない。 | 編集、Candidate選択、Retry | `CONFIRMED` |
| `STATE-AI-003` | AI timeout/provider error | `SCR-AI-001` | AI結果を保存済みと表示せず、同じ画像で1回だけRetryできる。 | Retry、Back、Cancel | `DESIGN DECISION v0.2` |
| `STATE-AI-004` | Translation error | `MOD-AI-001` | 短い説明と抽出済み情報を残し、全文翻訳だけの失敗として表示する。 | Retry、Close | `DESIGN DECISION v0.2` |
| `STATE-TODO-001` | Candidate selection | `SCR-AI-001`、`MOD-TODO-001` | Candidateを個別に選択し、選択数を表示する。未選択は保存しない。 | Edit、Save | `CONFIRMED` / `DESIGN DECISION v0.2` |
| `STATE-TODO-002` | Completed/overdue | Home、ToDo、ToDo Modal | 完了、近日期限、期限超過をラベルと日付で示す。 | Open、Undo、Edit | `CONFIRMED` |
| `STATE-NOT-001` | Notification permission | Home、Profile | OS権限、App設定、3日前/1日前・09:00 JSTを別々に表示する。拒否/暫定許可/Token未登録を送信可能と混同しない。 | OS Settings、再同期、Dismiss | `CONFIRMED B5` / `DESIGN DECISION B5` |
| `STATE-PAY-001` | Payment empty/multiple | Homeの支払欄 | 月別・対象月未確認別に個別Recordを表示し、同月・同種類でも統合しない。ToDoなしのRecordも表示する。 | Month change、Expand、Edit、Delete confirm | `CONFIRMED` / `DESIGN DECISION B4` |
| `STATE-PAY-002` | Invoice image save/view | ToDo Modal、Homeの支払欄 | 保存OFF/中/済み/失敗と表示URLのLoading/期限切れ/Errorを区別する。Dashboardは保存Retryを行わない。 | Save、ModalからRetry、行からView inline/URL再取得 | `DESIGN DECISION B4` |
| `STATE-ACCOUNT-001` | Account deletion result | Profile、Delete Modal | 確認、成功、失敗、Session無効化を表示する。 | Login、Retry、Cancel | `DESIGN DECISION v0.2` |

## 7. 主要画面フロー

### 7.1 認証フロー

```text
起動
  -> Session checking
  -> 有効: SCR-HOME-001
  -> 無効: SCR-AUTH-002
       -> Login成功: SCR-HOME-001
       -> 新規登録: SCR-AUTH-001 -> 登録成功 -> SCR-HOME-001
```

### 7.2 書類からToDoを登録するフロー

```text
SCR-HOME-001
  -> 「書類を読み取る」
  -> SCR-DOC-000: 書類種別を選択、手動で覆う情報の例を確認
  -> 「撮影準備完了」
  -> SCR-DOC-001: 1〜10ページ撮影
  -> SCR-DOC-002: 順序・品質・AI説明言語を確認
       -> 品質NG: 再撮影
       -> 品質注意: 問題確認後に明示送信
       -> 品質OK: AIへ送信
  -> SCR-AI-001: 解析結果を確認
       -> 解析エラー: 1回Retry、失敗時は戻る
       -> Candidateを個別選択
       -> MOD-TODO-001: 編集、請求書画像保存を任意選択
       -> 選択ToDo保存
  -> 「確認を終える」: 保存済みToDo 0件ならSCR-HOME-001、1件以上ならSCR-TODO-001
```

### 7.3 ToDo管理フロー

```text
SCR-HOME-001 / SCR-TODO-001
  -> MOD-TODO-001
       -> 編集保存
       -> 完了を記録
       -> 削除
  -> 完了後は期限通知を停止
  -> 完了履歴はSCR-TODO-001で確認
```

### 7.4 支払管理フロー

```text
SCR-AI-001
  -> 支払に関係するCandidateを選択
  -> MOD-TODO-001で対象月、金額、期限を確認・修正
  -> 請求書画像保存を任意選択
  -> 保存後、SCR-HOME-001の月別支払欄に個別recordとして表示
  -> ユーザーが支払済みと記録
  -> 状態を paid_by_user として表示
```

### 7.5 アカウント削除フロー

```text
SCR-PROFILE-001
  -> MOD-AUTH-001
       -> Cancel: Profileへ戻る
       -> Confirm: 削除処理
            -> Success: Session無効化 -> SCR-AUTH-002
            -> Error: Profileに戻りRetry
```

## 8. FRカバレッジ

| FR ID | 対応Screen/Modal | User Action / UI State | Coverage | 補足 |
|---|---|---|---|---|
| `FR-AUTH-001` | `SCR-AUTH-001` | 登録フォーム、Validation、登録成功 | Covered | 登録項目の詳細は認証設計で定義。 |
| `FR-AUTH-002` | `SCR-AUTH-002` | Login、認証成功/失敗、Session expired | Covered | Token/Session方式はAPI設計で定義。 |
| `FR-AUTH-003` | `SCR-PROFILE-001`, `MOD-AUTH-001` | 削除説明、最終確認、成功/失敗 | Covered | データ保持・削除Lifecycleは`KRL-DATA-001`で定義。 |
| `FR-DOC-001` | `SCR-DOC-001`, `SCR-DOC-002` | 複数ページ、順序、削除、再撮影 | Covered | v0.2の最大ページ数は10。 |
| `FR-DOC-002` | `SCR-DOC-002` | 品質OK、注意、NG、再撮影 | Covered | 技術的な閾値は画像処理検証で定義。 |
| `FR-AI-001` | `SCR-AI-001` | Analyzing、結果、Partial、Error、Retry | Covered | ProviderとJSON契約は`KRL-AI-001`で定義。 |
| `FR-AI-002` | `SCR-AI-001` | 7 Categoryと分類不明 | Covered | 分類不明でも結果確認を継続できる。 |
| `FR-AI-003` | `SCR-AI-001`, `MOD-TODO-001` | 重要度、理由、ユーザー修正 | Covered | `未判定`を安全な状態として表示する。 |
| `FR-AI-004` | `SCR-DOC-002`, `SCR-AI-001`, `MOD-AI-001` | 送信前言語選択、説明、全文翻訳 | Covered | UI表示言語とAI説明言語を分離。 |
| `FR-SEC-001` | `SCR-DOC-002`, `SCR-PROFILE-001`, `MOD-AUTH-001` | Privacy Review、確認/Block、Account deletion lifecycle | Partial | Detector、Block範囲、Consent、Retentionは`KRL-SEC-001`で`PROPOSED/TBD`。 |
| `FR-AI-005` | `SCR-AI-001`, `MOD-TODO-001` | ToDo、期限、金額、未確認値 | Covered | 不明値は推測せず`未確認`。 |
| `FR-TODO-001` | `SCR-AI-001`, `MOD-TODO-001` | Candidate個別選択、編集、保存 | Covered | 未選択Candidateは保存しない。 |
| `FR-TODO-002` | `SCR-HOME-001`, `SCR-TODO-001`, `MOD-TODO-001` | 一覧、並び替え、完了、履歴 | Covered | 初期表示は要対応を優先。 |
| `FR-NOT-001` | `SCR-HOME-001`, `SCR-PROFILE-001` | 期限表示、3日前/1日前・09:00 JST、FCM/OS/App設定 | Covered at design level | `KRL-API-001`の`API-NOTIF-001～004`、`JOB-NOTIF-001/002`を参照。実機受信は未検証。 |
| `FR-DASH-001` | `SCR-HOME-001` | 未完了、近日期限、期限超過、完了、重要度 | Covered | 支払欄は別ScreenにせずInline表示。 |
| `FR-PAY-001` | `MOD-TODO-001`, `SCR-HOME-001` | 保存選択、保存中/失敗、画像Inline表示 | Covered | 初期OFF、ToDo保存とは結果を分離。 |
| `FR-PAY-002` | `SCR-HOME-001`, `MOD-TODO-001` | 月別、複数record、支払状態 | Covered | 同月・同種類のrecordを統合しない。 |

## 9. UX・アクセシビリティ共通規則

- 状態は色だけで表さず、ラベル、日付またはアイコンを併記する。特に「期限超過」「未確認」「ユーザーが支払済みと記録」は文字で表示する。
- Primary actionは1画面1つを基本とする。危険操作の削除だけは、通常操作と異なる確認Modalを使用する。
- Modalは閉じる操作を必ず表示し、モバイルでは本文だけをスクロールさせる。背景画面を誤操作できない状態にする。
- キーボード、スクリーンリーダー、端末の拡大表示を阻害しない。入力項目にはラベルを付け、エラーは該当項目と関連付ける。
- AI説明、全文翻訳、未確認値は長い文字列になる前提で、固定高さで切り捨てない。全文へ到達できる操作を用意する。
- ページ並び替えはドラッグだけに依存せず、上へ移動、下へ移動または順番入力に相当する操作を用意する。
- `Loading`、`Error`、`Empty`の状態でも、画面のタイトルと次の操作を残す。エラーには必ずRetry、戻るまたは再撮影のいずれかを表示する。
- UI文言は日本語、AI説明文は選択言語として、見出しで明確に分ける。AIの説明をシステムの確定情報として表現しない。
- 画面のレイアウトは小さいスマートフォンでも横スクロールを発生させず、表形式のPaymentは行を縦積みに変換する。
- `prefers-reduced-motion`相当の端末設定がある場合、解析中や成功時の動きは停止または短いOpacity変化にする。

## 10. v0.2で決定した内容とTBD

### 10.1 v0.2で設計判断した内容

| 項目 | v0.2の判断 | 理由 |
|---|---|---|
| 未ログイン時の入口 | `SCR-AUTH-002` Login | Welcome専用画面を増やさず、認証までの操作を短縮する。 |
| 主ナビゲーション | Home / ToDo / Profile | 役割を3つに分け、書類読取はHomeの主操作にする。 |
| UI表示言語 | MVPは日本語 | AI説明の多言語対応とUI全体の翻訳を混同せず、MVPの実装範囲を制御する。 |
| 最大ページ数 | 10ページ | 多ページ書類に対応しつつ、送信サイズと確認負荷を制御する。 |
| 品質判定 | OK / 注意 / NG | 軽微な注意と送信不可を分け、ユーザーに復帰方法を示す。 |
| AI Retry | 同じ画像で1回 | 無限Retryと重複送信を防ぎ、再撮影へ戻れるようにする。 |
| Candidate初期状態 | 未選択 | AI結果の自動保存と誤登録を防ぐ。 |
| 請求書画像保存 | 初期OFF、ToDo保存と分離 | 個人情報の保存をユーザーの明示操作に限定する。 |
| Payment表示 | Dashboard内で個別record表示 | 別Screenを増やさず、同月・同種類の複数recordを正しく保持する。 |
| Notification権限 | 主要フローをブロックしない | 通知を許可しないユーザーもToDo管理を使えるようにする。 |
| アカウント削除 | Profile内Modalで最終確認 | 誤操作を防ぎつつ、独立Screenを増やさない。 |

### 10.2 次の設計書で決めるTBD

| No. | 項目 | 決定先 |
|---:|---|---|
| 1 | メール確認とToken/Sessionの詳細 | API・認証設計。表示名は任意・空欄可。 |
| 2 | AI Provider、Model、JSON Schema、Confidence、Provider error | `KRL-AI-001` |
| 3 | 画像品質検出の技術閾値と端末別性能 | 画像処理技術検証 |
| 4 | AI送信画像と一時結果の保持・破棄タイミング | `KRL-DATA-001`、AI設計 |
| 5 | Account削除時の即時削除、保持、Backup | `KRL-DATA-001` |
| 6 | FCM/APNsのNative SDK接続、端末別Permission/Foreground動作 | 実装・実機Test。Channel、09:00 JST、Overdue PushなしはB5で定義済み。 |
| 7 | 請求書画像の端末別表示・Cache動作の実機検証 | `KRL-TS-001`。Private Storage、保存Lifecycle、Signed URL 5分は`KRL-DATA-001`/`KRL-API-001`で定義済み。 |
| 8 | 画面の最終文言、翻訳品質、実機のRTL/文字量検証 | Basic Design、Localization検証 |

## 11. 実装・レビュー前チェック

- [ ] すべての`FR-xxx`にScreen、ModalまたはUser Actionが割り当てられている。
- [ ] `SCR-DOC-001`から`SCR-AI-001`まで、ページ順・品質・言語選択・Retryが途切れずにつながる。
- [ ] AI Candidateと保存済みToDoの見た目と状態が区別されている。
- [ ] 期限、金額、分類が不明な場合に、空欄や推測値で誤解させない。
- [ ] 支払状態`unpaid`、`paid_by_user`、`unconfirmed`を画面上で区別している。
- [ ] 同月・同種類の複数Payment recordを統合していない。
- [ ] 請求書画像はユーザーが保存を選択したときだけ保存処理される。
- [ ] Camera、Notification、SessionのPermission/Errorから復帰できる。
- [ ] Modalを閉じた後に元のScreenとスクロール位置へ戻れる。
- [ ] 320px相当の幅、長い翻訳、文字拡大、キーボード操作を確認する。
- [ ] 通知を許可しなくても、ToDo保存・完了・履歴確認が利用できる。
- [ ] Privacy Review未確認、Sensitive found、Blocked/ErrorでAI送信が止まり、復帰操作がある。
- [ ] Privacy ReviewをBackendのOwner check、Private Storage、Purgeの代替として扱っていない。

## 12. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/28 | 初版案。Screen、Modal、UI State、FRカバレッジを整理。 |
| 0.2 | 2026/10/30 | 起動ルーティング、主ナビゲーション、Dashboardの情報優先順位、多ページ上限、品質状態、AI Retry、Candidate選択、Payment表示、通知権限、アクセシビリティおよびTBDの責任範囲を設計判断として明文化。 |
| 0.3 | 2026/10/30 | Round 1 B3/F05/F12/NEW-01: 7 Category、Candidate終了時の遷移、表示名の任意性を同期。 |
| 0.4 | 2026/10/30 | Round 1 B4/F11/F13: Payment行の独立操作、未リンクRecord、5分の画像表示URL取得を同期。 |
| 0.5 | 2026/10/30 | Round 1 B5/F03: FCM、09:00 JST、OS/App設定の区別と過期のUI警告を同期。 |
| 0.6 | 2026/11/06 | `FR-SEC-001`と`KRL-SEC-001`を追加し、`SCR-DOC-002`にPrivacy Reviewの状態、送信前Gate、Sensitive/Blockedの復帰を統合。検出・Block範囲は`PROPOSED/TBD`。 |
| 0.7 | 2026/11/10 | Product Owner承認のUnified Review、child Add page、Explanation/Candidate分離、Final Save boundary、ToDo list-first UXを反映。 |
| 0.8 | 2026/11/11 | HomeからCameraの前に`SCR-DOC-000`を追加。書類種別選択と、手動で覆う情報のStage 5 mock guideを定義。自動Detector/Redactionではないことを明記。 |
| 0.9 | 2026/11/13 | Stage 6 Batch 0: `SCR-DOC-002`のSending/Analyzing overlay、inline error + `Retry AI`一つのprimary action、close/save/cancel時のTransient cleanupと5分TTL fallbackを追加。別Retry blockやblank processing screenは使用しない。 |
