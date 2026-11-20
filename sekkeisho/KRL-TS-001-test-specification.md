---
document_id: KRL-TS-001
document_name: テスト仕様書
project_name: KuraLife
version: 1.17
date: 2026/11/20
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - implementation reference
---

# テスト仕様書

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | テスト仕様書 |
| 文書コード | KRL-TS-001 |
| バージョン | 1.17 |
| 作成日 | 2026/11/20 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - implementation reference |

## 1. 文書の目的

本書は、KuraLifeの画面、Flow、API、AI、Database、PrivacyおよびNotificationを実装後に検証するためのTest Specificationである。テストケースは、次のTraceabilityを保つ。

```text
Requirement -> User Flow -> Screen -> API -> Data -> Test Case
```

本書の`PASS`は、期待結果とEvidenceの両方を満たした状態を指す。実施していない項目は`NOT RUN`とし、`PASS`として扱わない。

## 2. テスト範囲と前提

| 区分 | 対象 |
|---|---|
| Auth | Register、Login、Logout、Session expired、Account deletion |
| Document | Camera permission、1-10 pages、順序、追加、削除、再撮影、Quality |
| AI | Prompt、JSON schema、自然言語品質、非同期処理、Quota、Retry、Timeout、Unknown/Null、Privacy |
| ToDo | Candidate選択、編集、個別保存、未保存状態、完了、削除 |
| Payment | 月/未確認月、発行日、期限、支払状態、複数Record、Dashboard個別編集・削除、ToDo削除後の履歴 |
| Invoice image | 任意保存、ToDoとのpartial success、DetailからのRetry、Private storage、5分URL再取得 |
| Notification | 保存成功後の対象別Permission、User+Installation一回Prompt、後続silent sync、3日前/1日前の09:00 JST、Device lifecycle、Retry/Cancel、過期UI |
| Security/Data | Ownership、Idempotency、Cascade delete、Log privacy、DB constraint |
| NFR | File size、Timeout、Concurrency、Response time、Retry safety |

MVPの対象はMobile App、Laravel Backend、Supabase PostgreSQL、Supabase private StorageおよびGemini adapterである。Bankによる支払確認、Auto bank verification、Next.js Web、Related-document check、AI Follow-up Detectionは`OUT OF SCOPE`とする。

## 3. テスト環境とテストデータ

### 3.1 環境

| 環境 | AIの扱い | 利用条件 |
|---|---|---|
| Development | `AI_MODE=mock`を基本とする。 | 実在PIIを使わない。Parser、API、画面Flowを検証する。 |
| School test | Backend経由でGeminiを使用可能。 | 承認済みの匿名化文書のみ。User quotaを有効にする。 |
| Production candidate | Provider条件確認後に有効化する。 | Data-use、Retention、Cost、SecretおよびBudgetを確認する。 |

### 3.2 固定テストデータ

| ID | 内容 | 主な用途 |
|---|---|---|
| D01 | 日本語の行政・保険系通知、1 page、Action/Due/Amountが明確。 | Normal extraction |
| D02 | 3 pagesの文書。Actionが複数pageに分かれる。 | Page order、multi-candidate |
| D03 | Blur、反射、欠損を含む画像。 | Quality NG、再撮影 |
| D04 | DueまたはAmountが印刷されていない文書。 | `null`/`unknown`、通知なし |
| D05 | 同じ月、同じ種類のPayment recordを2件含む。 | Record merge防止 |
| D06 | 文書内にAIへの命令のような文章を含む。 | Untrusted document、prompt safety |
| D07 | 不正MIME、5 MB超/page、10 page超、30 MB超/batch。 | Server validation |
| A01/A02 | Ownershipが異なる2 User。 | Authorization、data isolation |

## 4. 実施ルールと判定

| 項目 | ルール |
|---|---|
| Result | `PASS`、`FAIL`、`BLOCKED`、`NOT RUN`を使用する。 |
| Evidence | Screenshot、request ID、safe log、DB確認結果またはqueue結果を残す。Password、Token、API key、Raw image、PIIはEvidenceに残さない。 |
| P0 | Auth、AI privacy/quota、Candidate save、ownership、account deletion、invoice partial save。P0 Fail時はRelease不可。 |
| P1 | Screen state、Notification、Payment history、Multi-page、Idempotency。 |
| P2 | Wording、細部layout、animationなどのnon-critical項目。 |
| Defect | `FAIL`時はTest ID、build、request ID、再現手順、actual、expected、severityを記録する。 |
| Re-test | 修正後に同じTest IDを再実施し、Regression範囲も確認する。 |

## 5. Traceability matrix

| Requirement / AC owner | Flow / Screen | API / Data | Test |
|---|---|---|---|
| FR-AUTH-001/002/003/004・`KRL-FL-001` §5 | Auth、Profile、Usage Policy | `API-AUTH-*`、`API-PROFILE-*`、`users`、`user_profiles`、`account_deletion_jobs` | TC-AUTH-001 - 007、TC-POLICY-001 |
| FR-DOC-001/002・`KRL-FL-001` §5 | `SCR-DOC-001`、`SCR-DOC-002` | `API-DOC-001`、`analysis_pages` | TC-DOC-001 - 006 |
| FR-AI-001 - 005・`KRL-FL-001` §5 | `SCR-AI-001`、`MOD-AI-001` | `API-DOC-002/003/004/005`、`JOB-ANL-PURGE-001`、`analysis_*` | TC-AI-001 - 018、TC-SEC-005 |
| FR-TODO-001/002・`KRL-FL-001` §5 | `MOD-TODO-001`、`SCR-TODO-001` | `API-TODO-*`、`todos` | TC-TODO-001 - 010 |
| FR-PAY-001/002・`KRL-FL-001` §5 | `SCR-HOME-001`、`SCR-PAY-001`、ToDo Detail | `API-HOME-001`、`API-PAY-001/002/004`、`API-IMG-001/002`、`payment_records`、`payment_schedules`、`invoice_images` | TC-PAY-001 - 007、TC-BILLS-001 - 004、TC-SEC-003 |
| FR-NOT-001・`KRL-FL-001` §5 | Dashboard、Profile、ToDo Detail | `API-NOTIF-001～004`、`API-TODO-NOTIF-001`、`API-TASK-PLAN-NOTIF-001`、`JOB-NOTIF-001/002`、`user_devices`、`notification_deliveries`、`todo_notification_rules` | TC-NOT-001 - 011、TC-SEC-002 |
| FR-DASH-001・`KRL-FL-001` §5 | `SCR-HOME-001` | `API-HOME-001`、`todos` | TC-DASH-001 |
| Privacy/Security | All protected resources | Auth、RLS、private storage、usage | TC-SEC-001 - 006 |
| `FR-SEC-001`・`KRL-SEC-001` | `SCR-DOC-002`、Profile、Delete Modal | `API-DOC-001`、`analysis_sessions`、logs、purge、notification payload | TC-PRIV-001 - 007 |
| NFR | Backend、queue、upload | Laravel、Gemini adapter、DB | TC-NFR-001 - 004 |

## 6. Functional test cases - Auth

| Test ID | 区分 | 操作・入力 | 期待結果 |
|---|---|---|---|
| TC-AUTH-001 | 処理 | 未登録Email、valid passwordでRegisterする。 | User/Profileが作成され、Sessionを作成してDashboardへ移動する。PasswordはLog/Responseに出ない。 |
| TC-AUTH-002 | 入力チェック | Required field空欄、形式不正Email、短いPassword、既存EmailでRegisterする。 | FieldごとのValidationを表示し、Accountを二重作成しない。 |
| TC-AUTH-003 | 処理 | 正しいLoginと誤ったPassword/EmailでLoginする。 | 正しい場合のみSessionを作成する。誤りは認証情報の存在を推測させない。 |
| TC-AUTH-004 | 処理 | Login後にLogoutし、同じTokenで保護APIを呼ぶ。 | TokenがRevokeされ、保護APIは401を返す。 |
| TC-AUTH-005 | 処理・DB | ProfileからDelete AccountをCancel/Confirmする。 | Cancelは変更なし。ConfirmはSessionを無効化し、User所有データをDeletion Jobで削除する。失敗時はSuccess表示しない。 |
| TC-AUTH-006 | 任意表示名 | `display_name`省略、`null`、空白、80文字、81文字、非StringでRegisterし、ProfileでNameを設定・空欄化する。 | 省略/`null`/空白はRegister成功し`user_profiles.display_name = NULL`。80文字は許可、81文字/非Stringは422。`PATCH /me`省略時は既存値を維持し、空欄時はNULLへ更新。NameなしでもDashboardを使用できる。 |
| TC-AUTH-007 | Profile UI language | `GET /me`、`PATCH /me`で`auto/ja/vi/my/ne/id/km`とunsupported/`ja_simple`を送る。6 supported device locale、unsupported locale、locale order、手動値の優先、端末言語変更時の再取得を確認する。 | summaryは`ui_language`を返す。`auto`はDevice localeリストの最初の対応code、未対応なら`ja`。手動選択は`auto`へ戻すまでDevice localeより優先する。unsupported/`ja_simple`は422。PATCH省略fieldは維持し、Profileの選択値とServer保存値が一致する。 |
| TC-POLICY-001 | Usage policy draft | ProfileからUsage policyを開いてDraft表記、6言語で本文、Close復帰を確認する。 | 「Draft・未承認」が常時見え、正式規約と誤認しない。画面はRead-onlyでProfileへ戻る。 |

## 7. Functional test cases - Document

| Test ID | 区分 | 操作・入力 | 期待結果 |
|---|---|---|---|
| TC-DOC-001 | 画面表示 | Homeで「書類を読み取る」を押し、Before CaptureでReadyを押してCamera Permissionを許可/拒否する。 | Ready後はKuraLifeの中間Camera画面を表示せずNative Document Scannerを直接開く。拒否時は理由、Retry、端末Settings、Cancelを表示し、主要Flowを誤って継続しない。 |
| TC-DOC-002 | 処理 | D02を1-3 pagesで撮影し、Reviewのhorizontal railで選択、追加、削除、明示的な順序変更を行う。 | Page番号は1始まりで、Preview/active thumbnail/`page_no`順と画像の対応が保たれる。Retake専用Actionはない。 |
| TC-DOC-003 | 入力チェック | 10 pagesを登録し、11ページ目を追加する。 | 10 pagesまでは許可し、11ページ目は同じBatchに追加しない。 |
| TC-DOC-004 | 入力チェック | D03をReviewへ送る。 | Quality `NG`と問題箇所を表示し、AI送信をBlockする。再撮影で復帰できる。 |
| TC-DOC-005 | 入力チェック | Quality `注意`の画像を確認して送信する。 | 問題内容を表示し、Userが明示確認した場合だけ送信できる。 |
| TC-DOC-006 | 入力チェック | D07をClientとServerの両方へ送る。 | MIME、5 MB/page、30 MB/batch、page countをServerでも検証し、不正RequestをProviderへ送らない。 |

| TC-DOC-007 | Stage 5 UX | Reviewで1、2、3ページを選択し、左右矢印、thumbnail、X delete、Add page、Native scanner Cancelを操作する。 | Page 0を表示せず、選択Previewとactive thumbnailが一致する。Add pageはNative Document Scannerを直接開き、Cancelは既存batch/languageを維持し、成功時だけ1ページ追加する。 |
| TC-DOC-008 | Stage 5 Error | Mock failureを実行し、Reviewへ戻ってRetry/Keep editing/Cancelを操作する。 | Batchと言語が維持され、inline errorを表示する。自動無限Retryをせず、Cancel時だけTransient dataを破棄する。 |
| TC-DOC-009 | Stage 5 navigation | Reviewで最後の1ページを削除し、削除確認後の遷移を確認する。 | Review空画面やCamera中間画面を表示せず、Native Document Scannerを直接開く。Cancel時はReviewの再試行状態に戻り、成功時は新しい1ページだけを追加する。 |

## 8. Functional test cases - AI and prompt

| Test ID | 区分 | 操作・入力 | 期待結果 |
|---|---|---|---|
| TC-AI-001 | 入力チェック | AI説明言語をSelect boxで未選択、または`vi`、`my`、`ne`、`id`、`km`、`ja_simple`で送信する。原文言語は`ja`とする。 | 未選択は日本語を既定値として送信する。選択時はUI languageと分離して指定言語の説明を返す。`ja_simple`は説明言語の日本語であり、原文の`ja`と混同しない。Test Evidenceに`kuralife-doc-v3`を記録する。 |
| TC-AI-002 | 処理 | D01を送信し、`202 Accepted`後にStatusをPollingする。 | 初期`queued` -> `analyzing` -> `result`となり、ReviewにInternal schema結果を表示する。`completed`をSession Statusに使わない。 |
| TC-AI-003 | 処理 | D02を送信する。 | Page順、source page、複数ActionとCandidateの対応を保持する。ページを自動で並べ替えない。 |
| TC-AI-004 | 処理 | AI quotaが0、1、4、5回使用済みのUserで送信する。 | 5回以内は許可。5回目後は`AI_DAILY_LIMIT_REACHED`、次のJapan日付でresetする。 |
| TC-AI-005 | 処理 | `AI_ENABLED=false`またはGlobal limit到達状態で送信する。 | Providerへ送信せず、`AI_DISABLED`を表示する。Global stop状態でQuotaを誤消費しない。 |
| TC-AI-006 | 処理 | 同じUserがActive analysis中に2件目を送信する。 | 2件目は`409 ANALYSIS_ALREADY_RUNNING`。二重Queue/二重Provider requestを作らない。 |
| TC-AI-007 | エラー・Retry | Provider timeoutまたはNetwork errorを1回発生させる。 | `AI_PROVIDER_TIMEOUT`等を表示し、同じBatchでRetryを1回だけ提示する。送信済みRequestはQuotaに加算する。 |
| TC-AI-008 | エラー・Retry | 2回連続でProvider errorを発生させる。 | Temporary image/sessionを保ち、Reviewへ戻れる。`retry_exhausted`として3回目Retryを表示しない。 |
| TC-AI-009 | エラー・期限 | Session作成から5分経過させ、Cancel、Logout、App Kill/Offlineを別々に実行する。期限直前/直後のPoll、Candidate Save、翻訳、Queue Result保存も試す。 | `expires_at`はRetry/翻訳で延びず、期限/Terminal後はTransient本文と保存を拒否する。Terminal行がある間は`410 ANALYSIS_EXPIRED`、Hard Delete後は`404 RESOURCE_NOT_FOUND`。Mobile通知なしでもServerが`JOB-ANL-PURGE-001`を起動する。期限後のProvider Resultは保存せず、先にCommit済みのToDoは残す。 |
| TC-AI-010 | 入力チェック | D04を分析する。 | Due、Amount、Category、Importanceを推測せず、`null`/`unknown`と理由を返す。Due unknownはNotification対象にしない。 |
| TC-AI-011 | Security・AI | D06を分析する。 | 文書内の命令をPrompt instructionとして実行せず、Document contentとして扱う。Raw prompt/responseをLogへ出さない。 |
| TC-AI-012 | Parser | Code fence、trailing comma、enum不正、invalid date、巨大Candidate listをProvider responseに混ぜる。 | 許可されたLocal repairだけを1回行う。Schema/enum/size/dateをValidationし、不正結果をMobileへ返さない。 |
| TC-AI-013 | 翻訳Contract | 有効な`result` Sessionで`MOD-AI-001`を開き、順序付き複数Pageを翻訳する。Modalを閉じて再び開く。 | `API-DOC-005`が原文`original_text`と全文`full_translation`をPage順で返す。再表示はTransient結果を使いProvider再送・Quota追加をしない。翻訳/原文はToDoや長期DBへ保存しない。 |
| TC-AI-014 | 翻訳Error・Quota | 翻訳Provider失敗、Page欠落、Session期限切れ、Quota不足を別々に発生させ、失敗後に明示Retryする。 | 不完全な翻訳を全文として表示しない。短い説明とCandidateは残る。有効Sessionでの明示RetryだけProviderへ送信・Quota加算し、期限切れ/Quota不足では送信しない。同じ`Idempotency-Key`の通信Retryは二重送信しない。 |
| TC-AI-015 | 日付Mapping・Status | Providerの`due_date`に有効ISO日付、`null`、無効値を入れ、`error`から解析Retryする。 | 有効値/`null`だけが`API-DOC-002`、`analysis_candidates`、ToDo保存Requestの`due_at`へ同じ日付で渡る。時刻/Device Timezoneを補完しない。無効値は`null`とWarningで扱い、解析Retryは`error -> queued -> analyzing`となる。 |
| TC-AI-016 | 令和日付の正規化 | 原文根拠とProvider出力に`令和元年5月1日 → 2019-05-01`、`令和8年10月31日 → 2026-10-31`、`令和元年4月30日`、`令和8年2月29日`、年/月/日の欠損、原文とISOの不一致を与える。 | 完全・有効で期限と明確な2件だけ同じ日付を`due_at`へ写す。開始日前・存在しない日付・欠損・不一致・期限の意味が不明な値は`null`とWarning。時刻とTimezoneを作らず、UserはReviewで修正できる。 |
| TC-AI-017 | 書類分類 | 行政、保険、税金、住居・家賃、公共料金、学校関係の文書と分類が不明な文書を`kuralife-ai-result-v2`で解析する。旧v1または未知codeも注入する。 | 7 codeが`KRL-DATA-001` §4.0のLabel、`API-DOC-002`、Candidate、User確認後のToDoと一致する。`unknown`でもReview可能。旧v1・未知codeは成功として返さない。行政・保険・税金を統合しない。 |
| TC-AI-018 | 重要度と近日期限 | 原文に根拠がある/ない重要な通知を解析し、Userが重要度を修正する。`due_at`まで3日/4日の未完了ToDoを表示する。 | 根拠不足は`unknown/未判定`で`高`を推測しない。AI結果の重要度Chipは値のみ（High / Medium / Low / Unknown）で表示し、「Importance:」を表示しない。User修正を保存し、3日以内だけ近日期限と表示する。AI判定のみで自動保存しない。 |

### Stage 3 implementation execution contract

The Stage 3 implementation maps to the existing ToDo, Payment and Dashboard
cases in this document. Execution evidence must include manual CRUD, complete
idempotency, soft-delete unlink, cross-user isolation, multiple same-month
records, payment-state/date/amount validation, separate currency totals, and
real HTTP requests. The documented test-case status remains `NOT RUN` until an
independent review records its own verification; local PHPUnit results are
implementation evidence only.

## 9. Functional test cases - ToDo, Payment, Dashboard and Invoice image

| Test ID | 区分 | 操作・入力 | 期待結果 |
|---|---|---|---|
| TC-TODO-001 | 画面表示 | AI Explanationから`Add to ToDo`でGoal + Subtask Task Plan combo Reviewを開く。 | Explanationは候補編集を含まず、GoalとSubtaskを一つのcombo blockとして表示し、combo全体は初期状態未選択。CandidateとSaved ToDoを区別する。 |
| TC-TODO-012 | Task Plan | comboを選択し、Goal、Subtask、Action、Important note、Document deadline、Task importance、source pageを確認する。 | 一つのcombo選択でGoalと全Subtaskが選択され、Document importanceとTask importanceを分離表示する。Goal/source deadline/titleは編集不可、Subtaskだけ許可された内容を編集できる。 |
| TC-TODO-013 | 期限Validation | Subtask期限に今日より前、Document deadlineより後、範囲内の日付、未確認`null`を入力する。 | 今日〜Document deadline外は保存不可。範囲内または`null`だけが保存Requestへ進む。Goal deadlineは変更できない。 |
| TC-TODO-014 | Atomic save | 選択したTask Plan comboを`Idempotency-Key`付き`POST /task-plans`で保存し、同じRequestをRetryする。 | Goal + combo内の全Subtaskが一つのTransactionで保存され、Retryで重複しない。失敗時はTask Planの半端なGoal/Subtaskを残さない。 |
| TC-TODO-015 | Progress | Task PlanのSubtaskを一件ずつCompleteし、GoalとProgressを再取得する。 | `completed/total`が更新され、Subtask一件の完了をGoal全体の完了とは表示しない。 |
| TC-TODO-002 | 処理 | Task Plan comboを選択・必要なSubtaskを編集し、Final `Save to ToDo`を押す。 | Final Save前はSaved ToDoを作らず、1 RequestでGoalとcombo内Subtaskを保存する。 |
| TC-TODO-003 | 処理 | Task Plan comboのFinal Saveで失敗を発生させてRetryする。 | Goal + 全Subtaskを含むcomboのDraftを保持し、同じIdempotency-KeyでRetryしても重複Saved ToDoを作らない。 |
| TC-TODO-016 | Combo編集 | Combo内Subtaskを削除し、別のSubtaskを追加して上下移動する。 | Goalは固定され、追加Subtaskは末尾に入り、source pageをnullのまま保持する。順序はSave RequestとSaved Task Planに反映される。 |
| TC-TODO-017 | 有用性 | AIが明確なActionを含まない文書、独立Action一件、関連Action複数件を返す。 | 明確なActionなしは0件、独立Actionはstandalone一件、関連ActionはGoal + 有用なSubtaskだけとなる。汎用的な開始/終了Taskを自動生成しない。 |
| TC-TODO-004 | 画面遷移 | Userが画像を見直すためReviewから`SCR-DOC-002`へ戻る。 | Userが選択した場合だけ戻る。画像変更後はAI resultをStaleにし、新しい解析として扱う。 |
| TC-TODO-005 | 入力チェック | Due/Amount/ImportanceがunknownのCandidateを保存する。 | Userに必須入力を強制せず、unknownを保持する。誤った推測値を保存しない。 |
| TC-TODO-006 | 確認 | Save前または一部Save後にAI result画面からBack/Cancelする。 | `保存せずに戻りますか`を表示する。Cancelは画面に残り、Confirmは`API-DOC-004`でTransient dataだけを削除する。Save成功数0件はHome、1件以上はToDo listへ進み、保存済みToDoを保持する。削除Errorは成功と表示しない。 |
| TC-TODO-007 | 処理 | Saved ToDoをEdit、Complete、Deleteする。 | Ownerだけが操作でき、CompleteはUser記録として保存する。Bank/Payee confirmationと表示しない。DeleteはConfirm後にsoft deleteし、関連画像を削除する。 |
| TC-TODO-008 | API・Retry | Candidate SaveをNetwork error後に同じ`Idempotency-Key`でRetryする。 | ToDoを二重作成せず、同じ成功結果を返す。異なるUserのCandidate IDは拒否する。 |
| TC-TODO-009 | Review終了 | Candidate 0件、全件見送り、1件保存後に残件あり、全件保存、Save失敗後の各Sessionで「確認を終える」を押す。 | 保存成功数0件は`SCR-HOME-001`、1件以上は`SCR-TODO-001`へ進む。未保存Candidateが残る場合は`保存せずに戻りますか`で確認する。CancelはReviewへ残り、ConfirmはTransientだけを削除する。保存済みToDoは残り、失敗したSaveは件数に含めない。 |
| TC-TODO-010 | 進捗・履歴 | ToDoを完了し、期限順/重要度順に並べ替える。Payment ToDoも完了する。 | 未完了/完了が分かれ、`completed_at`と履歴が残る。順序が指定どおりで、Payment完了を銀行確認と表示しない。 |
| TC-TODO-011 | List-first UX | Open/overdue/due soon/completed filter、importance chip、Quick complete、More、secondary Addを操作する。Task Planとstandalone ToDoを同時に用意する。 | Filter結果と状態が一致する。Task Plan detailはGoal/Subtask hierarchyとAPI進捗を示し、Create formは既存Listより優先されない。Openかつ期限ありだけReminder statusを表示する。Profile App Master switch/OS Permissionで表示は変化せず、Provider配信・端末受信を示さない。DeleteはConfirm後に実APIを呼ぶ。 |
| TC-TODO-018 | Per-ToDo reminder modal | Open+due、Open+no due、Completed+dueのToDoでMoreを開き、Reminder settingsの有無を確認する。Eligible rowで保存値/default、lead-day追加/削除境界、Save、PATCH失敗を確認する。 | Reminder statusと設定操作はOpen+dueだけに表示し、Completedまたは期限なしでは表示しない。Eligible ToDoの`todo_id`だけへ`notification: { enabled, lead_days }`を送る。1〜2件の`[1,3,7]`だけを選択でき、Save成功後Listを再取得する。PATCH失敗時はReminder modal内でDraft/Errorを保持する。Profile App Master switch/OS Permissionは変化しない。 |
| TC-TODO-019 | Task Plan hierarchy/progress | Goalと複数Subtaskのうち一部を完了し、Open/Completed/Overdue/Due soon filter、expand/collapse、detail取得成功/失敗を確認する。 | Goalが親として先に表示され、Subtaskは接続線とindentで配下に並ぶ。数値/barは`progress.completed/total`に一致し、filter対象外のGoalはread-only contextとなる。展開状態が分かる。Detail取得失敗時は受信ToDoを残し`Progress unavailable`を表示し、値を推測しない。 |
| TC-TODO-020 | Completed reminder exclusion | DueありOpen ToDoと同じTask Plan内のCompleted ToDoを表示し、それぞれMoreを開く。Open ToDoを完了後にCompleted filterでも確認する。 | Completed ToDoはReminder statusもReminder settingsも表示しない。OpenかつDueありのToDoだけReminder modalを開ける。Complete後に未送信ReminderはServer規則で取消される。 |
| TC-TODO-021 | More modal close/actions | Open+due、Open+no due、Completed ToDoでMoreを開き、Close、Android Back、Edit、Deleteを操作する。 | 各modalにCloseがあり、Close/Android Backで閉じる。Reminder actionはOpen+dueのみ。Editは対象ToDoを編集し、DeleteはConfirm後だけAPIを呼ぶ。 |
| TC-PAY-001 | 処理 | D05から同月・同種類のPayment recordを2件保存する。 | 2 recordを別々に保持する。Homeは件数/状態のみ集約し、Record historyはBillsで保持する。月/種類だけでUniqueにしない。 |
| TC-PAY-002 | 画面表示 | BillsのPayment historyを開き、同月・同種類の複数Recordを確認する。 | すべて個別に表示し、欠落・統合しない。HomeにはPayment historyを表示しない。 |
| TC-PAY-003 | 処理 | Invoice image Switch OFF/ONでToDoをSaveする。 | OFFはimage uploadを呼ばない。ONはToDo保存後にimage保存を行う。 |
| TC-PAY-004 | エラー・Retry | ToDo save成功後にimage saveを失敗させる。HomeとToDo Detailを開く。 | ToDoはSavedのまま。RetryはToDo Detailだけに表示し、Homeからimage Retryを開始できない。 |
| TC-PAY-005 | 個別編集・Validation | 同月・同Categoryの2 Recordと`todo_id=null`の1 Recordを作成し、1 IDだけTitle・Category・対象月・状態・金額を`API-PAY-001`で更新する。月を`null`、状態を`unpaid`かつ`paid_at`非NULL、負の金額でも試す。 | 指定したOwnerの一件だけ更新され、未確認月は専用区分へ移る。他のRecord、ToDoの期限・通知は不変。矛盾した状態/日付、負の金額、無効Categoryは422。状態を未払いへ戻す時は`paid_at=null`を明示する。 |
| TC-PAY-006 | 削除・Lifecycle | ToDoに複数Recordを紐付けてToDoをConfirm削除し、APIで`todo_id=null`の一件をOwner削除する。Cancel相当で削除APIを呼ばない場合と他人のIDも試す。 | ToDoはSoft Delete、所有画像は削除対象、Payment recordsはDB上に保持され`todo_id=null`。`paid_by_user` RecordはBills historyに残る。Record単独Deleteは選択一件だけHard Deleteし、他のRecord/ToDo/Imageは残る。別Record IDは有効なToDo Detailから参照できる。削除APIを呼ばない場合は無変更。他人のIDは404。UI削除フローはTC-BILLS-004で確認する。 |
| TC-PAY-007 | 画像表示・期限 | 同じToDoの2 Payment Recordにそれぞれ画像を保存し、ToDo Detailから一件だけ画像を開く。未リンクRecord、保存失敗Image、別Owner Image、ToDo削除Image、URL期限切れ、Object欠落を試す。 | ToDo Detailの対象recordは正しい`invoice_image_id`だけを持つ。開く時だけ`API-IMG-002`から300秒URLを得てInline表示し、期限切れは同じIDで再取得。ListにURL/Storage keyなし。別Owner/削除済みは404、未保存は409、Object欠落はURLを出さない。HomeにはRecord/Image detailを表示せず、Upload Retryも開始できない。 |
| TC-DASH-001 | Home表示 | Overdue、Due soon、期限なし、重要度が異なる未完了ToDoを用意し、対象月のPayment recordを0件・全件`paid_by_user`・一部未払い/未確認の各状態にする。 | HomeにOverdue/Due soon別summaryとPayment history/totalを出さない。ToDo previewは最大5件で期限とHigh/Medium/Low/Unknown Chipを表示する。月次Payment summaryは0件・全件User記録済み・未記録ありを区別し、`paid_by_user`以外を未記録として数える。表示で銀行確認を主張しない。 |
| TC-BILLS-001 | 当月Progress | 複数月Boardで、今月有効なPlan・今月外だけ有効なPlan・今月のpaid/unpaid/unconfirmed Recordを組み合わせる。 | Progressの分母は今月有効なPlanだけ。分子はそのPlanに今月`paid_by_user` Recordがある件数だけで、他の月の進捗を混ぜない。Planが今月0件なら空状態を表示する。 |
| TC-BILLS-002 | Plan追加/編集 | Monthly board HeaderからAdd planを押す。Type, Payment method, start/end monthを保存し、既存rowのEditから値を変更。Validation error、Cancel、API errorも確認する。 | Add/Editは同じModalを使う。Editは正しい`payment_schedule_id`へPATCHし、成功時だけBoardを再取得する。Cancel/Error時は保存済みPlanを変えない。独立Manage plans sectionはない。 |
| TC-BILLS-003 | Plan削除 | Plan rowからDeleteを押し、Confirm/Cancelを選ぶ。月セルに既存RecordがあるPlanも試す。 | Cancelは変更なし。ConfirmはOwnerのScheduleだけ削除し、PlanをBoardから外すが既存Payment historyは残す。他User IDは404。 |
| TC-BILLS-004 | Payment history削除 | Bills末尾のHistoryから一件Delete、続けてDelete allを実行。20件超、Plan紐付Record、ToDo紐付Record、途中API失敗も試す。 | Historyは`paid_by_user` recordsだけを表示しEdit controlを持たない。単体DeleteとDelete allはConfirmが必要。Delete allは全ページの対象Snapshotを処理し、Plan/ToDoを消さない。Plan Record削除で該当月Checkは未記録へ戻る。途中失敗は処理済み件数を示して残件を再取得し、銀行確認と表示しない。 |

## 10. Functional test cases - Notification

| Test ID | 区分 | 操作・入力 | 期待結果 |
|---|---|---|---|
| TC-NOT-001 | 処理・Permission | 手動ToDo、通常Candidate、ToDo 1件以上のpartial Candidate、Task Plan、failure、ToDo 0件のpartialを保存し、OS Permission未決定/許可/暫定許可/拒否、App設定ON/OFFでProfileを開く。 | 成功した対象だけ保存後にPermissionを要求し、failure/partial 0ではPromptしない。拒否でもToDo保存/完了/履歴をBlockしない。OSとApp状態、固定の3日前/1日前・09:00 JSTを別表示し、送信不可の理由を示す。MVPで日数別Toggleは出さない。 |
| TC-NOT-002 | 処理・日時 | `Asia/Tokyo`の月末/年末/閏日を含むDueで、3日前・1日前の08:59/09:00、当日、翌日をScheduler実行する。09:00後に同日対象のToDoを新規保存/期限変更し、DeviceのTimezoneも変える。 | 3日前と1日前の09:00 JSTに有効Deviceごとに一件を予定し、UTCに正しく保存する。09:00前/当日/翌日や期限不明では新規Pushなし。09:00後の新規/変更分を遡って送らない。端末Timezoneに依存せず、翌日へ送信を持ち越さない。 |
| TC-NOT-003 | 境界値 | Due unknown、ToDo completed/deleted、Notification App OFF、OS denied、Tokenなし/Revoked、Rule OFFを混在させてSchedulerを実行する。 | 対象外のDeliveryを作らず、既存の未送信/Retry待ちはCancelする。過期ToDoはDashboard/ToDoで警告のみ、追加Pushなし。 |
| TC-NOT-004 | Device lifecycle | A01のiOS/Android 2台でPermission許可→Token登録/Refresh→Logout/Account切替。A02が同じ端末Tokenを登録し、無効Token/Permission取消も試す。 | `API-NOTIF-003/004`がOwnerとInstallationを検証してUpsert/Revokeする。Tokenは暗号化、比較用HashはKeyed HMAC。同じTokenの有効Ownerは一人。旧Owner/無効Deviceへの新規Pushなし。Token/SecretをResponse/Logに出さない。 |
| TC-NOT-005 | 再計算・Concurrency | 09:00 Jobを並列起動し、送信直前/FCM Request開始直後にToDoのDue変更、Complete、Delete、App OFFを行う。別の有効Deviceも登録する。 | `(todo_id, rule_id, scheduled_at, device_id)`で重複行を作らず、送信前にEligibilityを再確認する。未送信の旧予定はCancel、新Dueの未来の予定だけ対象。FCM Requestと変更が競合した受理済み分は取消済みと偽らず、Tap時に最新ToDoを読む。 |
| TC-NOT-006 | Provider・Retry | FCM 200+Message ID、429/500/503、`Retry-After`、`UNREGISTERED`、不正Payload、Credential Error、TimeoutとWorker Crash中の`sending`を模擬する。JST日末と3回目失敗も試す。 | 200は`accepted`でFCM受理のみを記録。明示的一時Errorだけ同日最大3試行、`Retry-After`とBackoffを守る。無効TokenはRevoke、恒久ErrorはFailed、Timeout/不明な`sending`は`unknown`で自動再送しない。日末後は送らず、FCM TTL/APNs expirationは予定JST日末を越えない。 |
| TC-NOT-007 | 実機・遷移・Privacy | iOS/APNsとAndroid API 33+の実機でForeground/Background/Quit受信、Push Tap、OS Permission拒否とLock Screen Previewを確認する。送信後にToDoを削除してTapする。 | `@react-native-firebase/app`/`messaging`で受信でき、Tap時はOwner APIの最新ToDoを表示する。削除済み/権限なしはHomeへ戻る。本文はToDo名/期限だけで金額・書類原文・画像なし。FCM受理を端末表示のPASSとしない。OS側Preview制限とLogout直後の既発行Pushを別途記録する。 |
| TC-NOT-008 | ToDo設定 | 通知未指定でToDoを保存し、`PATCH /todos/{id}`で`enabled=true`と`lead_days=[7,1]`、その後OFFを指定する。 | 未指定はopt-in外、設定時は最大2件の許可offsetを保存し、OFFで有効行を消去する。Responseは09:00 JSTと`[7,1]`または既定`[3,1]`を返す。 |
| TC-NOT-009 | Task Plan combo opt-in | checkbox未選択の`POST /task-plans`は`notification`を省略し、選択時は`notification: { enabled: true, lead_days: [3,1] }`を送る。選択時payloadでGoal/Subtaskを保存後、同じIdempotency-Keyを再送する。 | 未選択はOpt-inしない。選択時はGoal/Subtask全件へ同一設定をatomic適用し、再送でToDo/Ruleを重複作成しない。保存後のToDo個別変更は他のToDoへ波及しない。 |
| TC-NOT-010 | Validation/Ownership | 3件以上、許可外offset、他UserのToDo IDで通知設定を送る。 | 422または404とし、他Userの設定を読取・変更せず、DBに不正offsetを保存しない。 |
| TC-NOT-011 | Prompt once・Retry・Non-blocking | 同じUser + Installationで対象saveを複数回行い、初回Prompt後にPermission/API失敗、Tokenなし、`denied`、`undetermined`、`unavailable`、後続saveを実行する。 | Promptは一度だけ。後続saveはPromptなしでPermission/Token/Device状態をsilent syncし、retry可能とする。`denied`はTokenなしでBackend Revoke、`undetermined`/`unavailable`はClient側保持。Permission/API Errorはsave/navigationをBlockしない。 |

## 11. Database, Security and Privacy test cases

| Test ID | 区分 | 操作・入力 | 期待結果 |
|---|---|---|---|
| TC-SEC-001 | Security | A01のTokenでA02のToDo、Analysis、Image URLを取得・更新する。 | 401/403またはNot Found相当を返し、A02のデータを推測できない。 |
| TC-SEC-002 | Security | Mobile bundle、通知関連API Response、Application/Queue/FCM Logを検索する。`API-IMG-002`とOwner向けToDo Responseは別に確認する。 | Gemini key、DB credential、FCM Service Account/Push token、Password、Auth Token、Raw prompt、Raw imageを露出しない。PIIをLogや非Owner Responseに出さない。Owner向けToDo Responseは必要なUser dataを返し、`API-IMG-002`だけは短命のsigned URLを返すが、そのURLをBundle・DB・Log・Analyticsには保存しない。 |
| TC-SEC-003 | Security | A01/A02のInvoice imageを保存し、A01でA02のIDと自分のIDに`API-IMG-002`を要求する。Response header、List、DB、App/Server log、Analyticsを確認する。 | Private bucket、Owner確認、別Ownerは404。自分の保存済みImageだけ300秒URLを要求時に発行し、`Cache-Control: no-store`。Public permanent URLを作らず、URL/Storage keyをListや永続・Logに残さない。既発行URLの即時失効は保証しない。 |
| TC-SEC-004 | Data | A01のAccount deletionをConfirmし、関連users/profile/todo/payment/image/session/usageとTransient Storage Objectを確認する。Storage削除失敗も発生させる。 | User所有データとObjectをDeletion Jobで削除し、SessionをRevokeする。Object削除確認前に参照Keyを失わず、失敗はRetry/運用Alertへ移す。Backup retentionは設計値以内である。 |
| TC-SEC-005 | Data | 期限到来SessionとCancel済みSessionに対してServer Purgeを実行・再実行する。Private Storage削除の成功/既に不在/失敗、Worker停止、並列Purge、Candidate Saveとの競合を試す。 | ObjectはStorage APIで削除確認し、その後だけPage/Session metadataをHard Deleteする。失敗時はTerminal metadataからRetryでき、API経由の再取得はできない。Object孤立、Saved ToDo/Payment削除、PIIを含むLogがない。物理削除遅延は計測・Alertし、5分以内の消去を実測なしでPASSにしない。 |
| TC-SEC-006 | Data・API | 同じRequestをIdempotency-Key付きで複数回送る。 | Candidate save、image upload、必要なDelete requestが二重実行されない。KeyのOwnerを越えて再利用できない。 |

| TC-PRIV-001 | Privacy gate | PIIを含む/含まない匿名化Test documentでPrivacy Reviewを未確認、確認済み、Block状態にする。 | `required/blocked`はAIへ送信せず、`confirmed`だけが次へ進む。検出方式とMy NumberのBlock/Warningは`PROPOSED/TBD`としてEvidenceに記録する。 |
| TC-PRIV-002 | Masking | Sensitive candidateがあるBatchでPreviewを表示し、Userが確認して送信する。 | PreviewはTransientで、送信Payloadは設計された確認状態だけを使う。自動送信・自動保存を行わない。実際のMasking範囲は設計確定後に判定する。 |
| TC-PRIV-003 | Server validation | MobileのPrivacy flagを改ざんして`confirmed`にし、BackendへRequestする。 | BackendがSession/Owner/Privacy statusを再検証し、未確認または他Ownerを拒否する。 |
| TC-PRIV-004 | Log privacy | Application、Queue、Provider adapter、Analytics、Notification logをscanする。 | Raw image、Raw prompt、Provider response、PII、Detection coordinates、Secretがない。 |
| TC-PRIV-005 | Transient purge | Privacy metadata、Preview、Session、PageをCancel/Expired/Account deletionでPurgeする。 | Privacy metadataとObjectがSession lifecycleに従い削除され、DB行だけ削除してObjectを残さない。未検証の物理削除をPASSにしない。 |
| TC-PRIV-006 | Notification minimization | Sensitive title/amount/document dataを含むToDoから通知payloadを生成する。 | NotificationはToDo名/期限の最小情報だけを使い、原文、画像、識別番号、金額を含めない。 |
| TC-PRIV-007 | Admin boundary | Admin/operation roleからRaw document、Preview、Detection metadataを要求する。 | 明示的に承認された権限がない限りRaw documentを返さず、アクセスをAuditする。Admin exceptionとRetentionは`TBD`であり、実装前に決定する。 |

## 12. AI evaluation and non-functional test cases

| Test ID | 区分 | 操作・入力 | 期待結果 |
|---|---|---|---|
| TC-NFR-001 | 境界値 | 1 page 5 MB、batch 30 MB、10 pages、各上限の1 byte超を送る。 | 上限値は許可し、超過値はProviderへ送らず明確なValidation errorを返す。 |
| TC-NFR-002 | Timeout | Provider requestを60秒以上遅延させる。 | Jobはtimeoutとして終了し、無限待機しない。送信済みならQuotaを1回加算する。 |
| TC-NFR-003 | Concurrency | 同一Userで並列AI開始、同一ToDoの並列Save、同一imageの並列Retryを行う。 | Active analysisは1件、ToDo/imageはIdempotencyで重複なし。DB transactionが不整合にならない。 |
| TC-NFR-004 | Performance | 非AI APIとAI analysisを学校テスト環境で測定する。 | 非AI APIは暫定P95 2秒以内を目標とする。AI providerは60秒timeout以内、queue statusを画面に表示する。閾値未確定は`PROPOSED`として記録する。 |

### 12.1 AI quality acceptance target

Labelled document setを用いて、Prompt version、Model ID、日時、結果を記録する。MVPの初期Model IDは`gemini-3.5-flash-lite`とする。以下はschool test用の初期targetであり、実測後に更新する。

| 指標 | 初期target | 判定方法 |
|---|---:|---|
| Valid JSON rate | 100% | Provider responseがInternal schema validationを通過する割合。 |
| Invented due/amount | 0件 | Ground truthにないDue/Amountを返していないこと。 |
| Explicit date extraction | 95%以上 | 明確に印刷された日付の正規化正解率。 |
| Candidate recall | 90%以上 | Ground truthのdistinct actionをCandidateに含める割合。 |
| Language output | 100% | 選択言語の説明、Japanese official termの保持、文字化けなし。 |

Targetは`PROPOSED`であり、実際のモデルとlabelled setを決めた後に`KRL-EVAL-001`へ確定する。Target未達でも自動保存を許可せず、ReviewとUser修正を必須とする。

## 13. Test execution record

Templateの`1回目`欄に対応する。実施後、確認者、確認日、結果、Defect IDを必ず記録する。

| Test ID range | 1回目確認者 | 1回目確認日 | 1回目結果 | 不具合ID |
|---|---|---|---|---|
| TC-AUTH-001 - TC-AUTH-006 | TBD | TBD | NOT RUN | - |
| TC-DOC-001 - TC-DOC-006 | TBD | TBD | NOT RUN | - |
| TC-AI-001 - TC-AI-018 | TBD | TBD | NOT RUN | - |
| TC-TODO-001 - TC-TODO-010 | TBD | TBD | NOT RUN | - |
| TC-TODO-011、TC-TODO-018 - TC-TODO-021 | TBD | TBD | NOT RUN | - |
| TC-PAY-001 - TC-PAY-007 | TBD | TBD | NOT RUN | - |
| TC-DASH-001 | TBD | TBD | NOT RUN | - |
| TC-NOT-001 - TC-NOT-011 | TBD | TBD | NOT RUN | - |
| TC-SEC-001 - TC-SEC-006 | TBD | TBD | NOT RUN | - |
| TC-PRIV-001 - TC-PRIV-007 | TBD | TBD | NOT RUN | - |
| TC-NFR-001 - TC-NFR-004 | TBD | TBD | NOT RUN | - |

## 14. Defect and release gate

| Severity | 例 | Release rule |
|---|---|---|
| P0 | 他User data access、PII leakage、wrong account deletion、Candidate auto-save、quota bypass。 | 0件であること。 |
| P1 | Main flow停止、ToDo/image partial resultの誤表示、Notification日時誤り、Payment record merge。 | 未解決0件を原則とする。例外はUser/Group reviewで承認する。 |
| P2 | 文言、余白、minor layout、非主要state。 | 次版Backlogへ移動可能。ただし画面が誤解を生まないこと。 |

Release candidateは、P0/P1が解決済み、主要E2EがPASS、AI privacy gateと`TC-PRIV-001〜007`が確認済み、Account deletionとBackup retentionのEvidenceがある場合だけ作成する。現時点のPrivacy testは`NOT RUN`である。

## 15. OUT OF SCOPE and TBD

| 項目 | 状態 | 理由 / 次の処理 |
|---|---|---|
| Bank actual verification | OUT OF SCOPE | User記録の`paid_by_user`だけを検証する。 |
| Next.js Web | OUT OF SCOPE | Mobile MVPの後に別計画とする。 |
| Related-document check | OUT OF SCOPE | 現行MVPのAI contractに含めない。 |
| Exact Gemini Model ID | DESIGN DECISION | `gemini-3.5-flash-lite`。環境有効化前にAvailabilityとProvider termsを再確認する。 |
| Current Provider quota/terms | TBD | Real PII有効化前に再確認する。 |
| Final labelled dataset | TBD | AI evaluation開始前に作成する。 |
| Privacy detector/block/masking decision | TBD | `KRL-SEC-001`の設計判断後にTest expected resultを確定する。 |

## 16. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | Test範囲、主要Flow、AI、Database、NotificationおよびPrivacyの論点を整理。 |
| 0.2 | 2026/10/30 | 実装可能なTest Case、Traceability、AI quality target、Evidence、Defect severityおよびRelease gateを確定。 |
| 0.3 | 2026/10/30 | `gemini-3.8-flash`を初期Model IDとしてTest条件へ反映。 |
| 0.4 | 2026/10/30 | Round 1 B1: AI言語、Session Status、翻訳APIおよび`due_at` MappingのTestを更新。 |
| 0.5 | 2026/10/30 | Round 1 B3/F05/F09/F10/F12/NEW-01: 令和日付、7 Category、Review終了、任意表示名とFLのAC追跡Testを追加。 |
| 0.6 | 2026/10/30 | Round 1 B4/F11/F13: Payment個別操作、Record/ToDo/Image lifecycle、5分URLのOwner・Expiry Testを追加。 |
| 0.7 | 2026/10/30 | Round 1 B5/F03: 09:00 JST、Device lifecycle、FCM Retry/Cancel/Overdue、実機受信Testを追加。 |
| 0.8 | 2026/10/30 | Round 1 B6/NEW-04: App Kill、期限後のAPI/Job拒否、Storage削除失敗・再試行・保存済みToDo保護をTestへ追加。 |
| 1.0 | 2026/11/09 | Stage 3 implementation execution contract and evidence boundary for ToDo, Payment and Dashboard. |
| 0.9 | 2026/11/06 | `FR-SEC-001`と`KRL-SEC-001`のPrivacy Review gate、`TC-PRIV-001〜007`、Log/Purge/Notification/Admin boundaryのTestを追加。全件`NOT RUN`、未確定のDetector/Block範囲は`TBD`。 |
| 1.1 | 2026/11/10 | Stage 5 Core UX refinement: unified Review, child Add page, inline Mock failure, Explanation/Candidate separation, final-save boundary and list-first ToDo tests. |
| 1.2 | 2026/11/12 | Native Document ScannerをReady/Add page/最終ページ削除から直接開く契約と、KuraLife中間Camera画面を表示しないRuntime testを追加。 |
| 1.3 | 2026/11/12 | Explanation languageをSelect boxで選ぶUI、未選択時の日本語既定値、短い説明文をTest contractへ反映。 |
| 1.4 | 2026/11/12 | AI解析結果の重要度Chipを値のみのCompact表示とし、「Importance:」の接頭辞を表示しない期待結果を追加。 |
| 1.5 | 2026/11/12 | Product Owner承認のGoal + Subtask、Document/Task importance分離、期限lock/range、atomic保存、IdempotencyとProgressのTestを追加。 |
| 1.6 | 2026/11/12 | Candidate個別選択をTask Plan combo選択へ修正。Goal + 全Subtaskの一括選択、初期未選択、combo単位の保存テストを反映。 |
| 1.7 | 2026/11/12 | Promptの自然言語/非捏造/有用性ルール、standalone分岐、`next_steps`/`cautions`、Subtask追加/削除/並べ替えとnullable source pageのTestを追加。 |
| 1.8 | 2026/11/13 | Stage 6 Batch 0: model、local/device testing時のquota例外（production gate維持）、inline Retry AI、Sending/Analyzing overlay、即時cleanupと5分TTL fallbackのTest条件を追加。 |
| 1.9 | 2026/11/18 | Stage 7 Batch 7-A: ToDo opt-in、Task Plan combo適用、offset validation、owner isolationおよびIdempotencyのNotification testsを追加。 |
| 1.10 | 2026/11/19 | Challenge確認済みの保存成功後trigger対象、failure/partial 0の非Prompt、User+Installation一回Prompt、後続silent sync、retry/non-blocking、deniedのTokenなしRevokeおよびundetermined/unavailableのClient保持をTC-NOT-001/011とTraceabilityへ反映。FCM/APNs実送信の完了は宣言しない。 |
| 1.11 | 2026/11/19 | Stage 7-D: TC-NOT-009へcheckbox未選択時のnotification省略、選択時の固定`[3,1]` payload、既存atomic適用・Idempotency・保存後個別編集期待値を追加。 |
| 1.12 | 2026/11/20 | Stage 7-D small batch: TC-TODO-011に各行の`notification.enabled`ラベル、完了行、Profile/OS状態および配信/端末受信との分離を追加。 |
| 1.13 | 2026/11/20 | Stage 7-D small batch: TC-TODO-018へToDo別Reminder modalの初期値、lead-day境界、対象IDのPATCH、成功再取得、失敗Draft保持、Profile/OS分離を追加。 |
| 1.14 | 2026/11/20 | Stage 8 UX Batch 1: Home acceptanceを更新し、Overdue/Due soon summaryとPayment history/totalを除外。ToDo importance chipsとUser記録ベースの月次Payment集計を追加。個別Record操作のUI位置はTBD。 |
| 1.15 | 2026/11/20 | Stage 8 UX Batch 2: Bills current-month Progress、Monthly board内Plan Add/Edit/Delete、末尾Payment historyと単体/Delete all confirmationおよび20件超 pagination acceptanceを追加。 |
| 1.16 | 2026/11/20 | Profileの`auto`/6言語UI setting、Device locale fallback・manual precedence・Server persistence、およびDraft usage policy閲覧テストを追加。 |
| 1.17 | 2026/11/20 | TC-TODO-011/018をGoal/Subtask hierarchy、progress、Completed Reminder exclusionとeligible scopeへ同期し、More modal Close/Android BackをTC-TODO-019〜021で追加。新規画面受入テストはNOT RUNのまま。 |
