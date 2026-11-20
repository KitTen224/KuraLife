---
document_id: KRL-SF-001
document_name: 画面一覧
project_name: KuraLife
version: 0.7
date: 2026/11/20
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft
---

# 画面一覧

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | 画面一覧 |
| 文書コード | KRL-SF-001 |
| バージョン | 0.7 |
| 作成日 | 2026/11/20 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft（初版案） |

## 1. 文書概要

本書は、KuraLifeにおける画面、ModalおよびUI Stateの構成を整理するための設計資料である。各画面の目的、関連する機能要件、主な画面遷移および必要な状態を定義し、後続の画面フロー設計、画面基本設計、画面レイアウト設計の基礎とする。

| 項目 | 内容 |
|---|---|
| 対象アプリ | 日本在住の外国人向けスマートフォンアプリ |
| 主な対象書類 | 市区町村が発行する国民健康保険に関する納付書類 |
| 本書の範囲 | 画面一覧、Modal一覧、UI State一覧、機能要件との対応 |
| 参照文書 | KRL-FL-001 機能一覧 |

## 2. 本書の記載内容

| 項目 | 説明 |
|---|---|
| 画面・Modal一覧 | 独立画面、同一フロー内の拡張ページ、Modalの目的と遷移を示す |
| UI State一覧 | Loading、Empty、Error、Retry、Permissionなど、画面内で必要な状態を示す |
| FRカバレッジ | 各機能要件がどの画面・Modal・User Actionで利用されるかを示す |
| 未決定事項 | 次の設計工程で確認が必要な項目を示す |

## 3. UI種別

| UI種別 | 定義 |
|---|---|
| Screen | 独立した画面遷移を持つ画面 |
| Screen（同一フロー内の拡張ページ） | 直前の画面から続くページ。独立した入口は持たない |
| Native system flow | OSまたはNative libraryが表示し、アプリは開始・結果・Cancel/Errorだけを管理する画面 |
| Modal | 現在の画面の上に表示し、閉じると元の画面へ戻るUI |
| UI State | Loading、Empty、Error、Retry、Success、Permissionなどの状態 |

## 4. 画面・Modal一覧

| ID | 画面名 | UI種別 | 目的 | 関連FR | 主な遷移 | 主なUI State | 決定状態 |
|---|---|---|---|---|---|---|---|
| SCR-AUTH-001 | ユーザー登録 | Screen | ユーザーを新規登録する | FR-AUTH-001 | 認証入口 -> SCR-AUTH-001 -> SCR-AUTH-002 または SCR-HOME-001 | 入力エラー、重複、Loading、Error、Success | CONFIRMED |
| SCR-AUTH-002 | ログイン | Screen | 登録済みユーザーがログインする | FR-AUTH-002 | SCR-AUTH-001 または認証入口 -> SCR-AUTH-002 -> SCR-HOME-001 | 認証エラー、Loading、Error、Session expired | CONFIRMED |
| SCR-HOME-001 | ダッシュボード | Screen | ToDo、期限、通知、月別支払履歴を表示する | FR-DASH-001、FR-TODO-002、FR-NOT-001、FR-PAY-002 | ログイン後。書類撮影、ToDo、Profileへ遷移 | ToDo Empty、支払履歴 Empty、Overdue、Completed、Error | CONFIRMED |
| SCR-DOC-001 | 書類撮影（Native Document Scanner） | Native system flow | `expo-camera`のNative Document Scannerで1ページ以上の書類を撮影する | FR-DOC-001 | SCR-HOME-001 -> SCR-DOC-000 -> Native Scanner -> SCR-DOC-002 | Camera permission、Permission denied、Scanner error、Cancel | CONFIRMED |
| SCR-DOC-002 | 撮影画像確認 | Screen | ページ順、削除、再撮影、画質を確認し、送信前にAI説明言語を選択する | FR-DOC-001、FR-DOC-002、FR-AI-004 | SCR-DOC-001 -> SCR-DOC-002 -> 言語選択 -> SCR-AI-001 | Empty、ページ編集、画質警告、Retry、言語未選択 | CONFIRMED |
| SCR-AI-001 | AI解析結果 | Screen（同一フロー内の拡張ページ） | 書類分類、Document重要度、説明、翻訳入口、Task Plan候補を表示する | FR-AI-001〜FR-AI-005、FR-TODO-001 | SCR-DOC-002 -> SCR-AI-001。独立したNavigation入口は持たない | Analyzing、Partial、分類不明、未確認、Provider error、Retry | CONFIRMED |
| SCR-TODO-001 | ToDo一覧 | Screen | Standalone ToDoとTask Plan Goal/Subtaskの関係・Subtask進捗を表示し、期限・重要度・状態を管理する | FR-TODO-002 | SCR-HOME-001 -> SCR-TODO-001。行のMoreからEdit/Reminder/Delete | Loading、Empty、Overdue、Completed、Filter result、Expanded/Collapsed、Progress unavailable、More action modal | PROPOSED（現在のUI実装案。User device acceptance pending） |
| SCR-PROFILE-001 | プロフィール | Screen | アカウント、通知設定、ユーザー設定を管理する | FR-AUTH-003、FR-NOT-001 | SCR-HOME-001 -> SCR-PROFILE-001 | Loading、保存成功、保存エラー、削除エラー | CONFIRMED（通知設定の配置） |
| SCR-POLICY-001 | 利用ポリシー | Screen | Profileから利用ポリシーDraftを閲覧する | FR-AUTH-004 | SCR-PROFILE-001 -> SCR-POLICY-001 -> SCR-PROFILE-001 | Draft notice、Read-only | CONFIRMED（画面追加）／Draft文面は要承認 |
| MOD-AI-001 | 全文翻訳 | Modal | AI解析後の全文翻訳を表示する | FR-AI-004 | SCR-AI-001 -> MOD-AI-001 -> SCR-AI-001 | Loading、長文Scroll、Translation error、Retry | PROPOSED |
| MOD-TODO-001 | ToDo詳細 | Modal | Goal + Subtask候補の確認、combo選択、Subtaskの追加/削除/並べ替え/編集、Task Plan保存、完了、進捗確認を行う | FR-TODO-001、FR-TODO-002、FR-AI-003、FR-AI-005 | SCR-HOME-001、SCR-TODO-001、SCR-AI-001から表示 | 入力エラー、保存成功、保存エラー、Partial/Progress、Completed、Overdue | CONFIRMED |
| MOD-AUTH-001 | アカウント削除確認 | Modal | アカウント削除を最終確認する | FR-AUTH-003 | SCR-PROFILE-001 -> MOD-AUTH-001 | Confirm、Cancel、Error、Success、Session invalidated | PROPOSED |

## 5. UI State一覧

| State ID | State名 | 適用対象 | 必要な動作 |
|---|---|---|---|
| STATE-GLOBAL-001 | Loading | API、AI、一覧、保存 | 処理中を表示し、二重送信を防止する |
| STATE-GLOBAL-002 | Empty | Dashboard、ToDo、支払履歴 | 未登録であることと次の操作を表示する |
| STATE-GLOBAL-003 | Error | API、AI、保存 | エラー内容を表示し、保存済みと誤認させない |
| STATE-GLOBAL-004 | Retry | AI、API、画像保存 | 安全な再試行を提供する。回数と一時データ保持はTBD |
| STATE-GLOBAL-005 | Success | 登録、ToDo保存、画像保存、削除 | 成功を表示し、次の画面または状態へ遷移する |
| STATE-DOC-001 | Camera permission | SCR-DOC-001 | 初回はOS prompt、再Prompt不可の場合だけ設定案内を表示する |
| STATE-DOC-002 | Image quality warning | SCR-DOC-002 | ぼけ、暗さ、傾き、反射、欠落を警告し再撮影を促す |
| STATE-DOC-003 | Multi-page editing | SCR-DOC-002 | ページ順、削除、再撮影、追加を操作できる |
| STATE-AI-001 | AI analyzing | SCR-AI-001 | 解析中を表示し、未確認の結果をToDoとして保存しない |
| STATE-AI-002 | Partial / unknown result | SCR-AI-001、MOD-AI-001 | 未確認、分類不明などを明示し、ユーザー確認を求める |
| STATE-AI-003 | AI timeout / Provider error | SCR-AI-001 | エラーと再試行を表示し、自動保存しない |
| STATE-TODO-001 | Task Plan combo selection | SCR-AI-001、MOD-TODO-001 | GoalとSubtaskを一つのcomboとして選択し、combo単位で保存する。Subtaskの個別選択は行わない |
| STATE-TODO-003 | Task Plan progress | MOD-TODO-001、SCR-TODO-001 | GoalとSubtaskの親子関係を示し、Task Plan APIの完了数/総数と展開状態を表示する。Detail取得失敗時は進捗を推測しない |
| STATE-TODO-002 | Completed / Overdue | Dashboard、SCR-TODO-001、MOD-TODO-001 | 未完了、完了、近日期限、期限超過を区別する |
| STATE-PAY-001 | Payment empty / multiple records | SCR-HOME-001の支払欄 | 同月・同種類の複数recordを統合せず表示する |
| STATE-ACCOUNT-001 | Account deletion result | SCR-PROFILE-001、MOD-AUTH-001 | 確認、成功、失敗、Session無効化を表示する |
| STATE-POLICY-001 | Usage policy draft | SCR-POLICY-001 | Draft statusを常時示し、正式規約と誤認させない |

## 6. FRカバレッジ

| FR ID | 対応UI | UI State / User Action | Coverage | 備考 |
|---|---|---|---|---|
| FR-AUTH-001 | SCR-AUTH-001 | 入力、Validation、登録成功 | Covered | 登録項目はTBD |
| FR-AUTH-002 | SCR-AUTH-002 | 入力、認証成功/失敗 | Covered | Session/TokenはAPI設計で定義 |
| FR-AUTH-003 | SCR-PROFILE-001、MOD-AUTH-001 | 削除確認、成功、失敗 | Partial | データ削除LifecycleはTBD |
| FR-AUTH-004 | SCR-PROFILE-001、SCR-POLICY-001 | UI language自動/手動保存、利用ポリシー閲覧 | Partial | 他Screenの翻訳は後続Batch、文面はDraft/TBD |
| FR-DOC-001 | SCR-DOC-001、SCR-DOC-002 | 複数ページ、順序、削除、再撮影 | Covered | 最大ページ数はTBD |
| FR-DOC-002 | SCR-DOC-002 | 画質警告、再撮影、Retry | Covered | 技術閾値はTBD |
| FR-AI-001 | SCR-AI-001 | 解析中、結果、Partial、Error | Covered | Provider/RetryはTBD |
| FR-AI-002 | SCR-AI-001 | 行政、保険、税金、分類不明 | Covered | — |
| FR-AI-003 | SCR-AI-001、MOD-TODO-001 | 重要度表示、理由、修正 | Covered | 詳細ルールはTBD |
| FR-AI-004 | SCR-DOC-002、SCR-AI-001、MOD-AI-001 | 送信前の言語選択、説明、全文翻訳 | Covered | UI言語とは別設定 |
| FR-AI-005 | SCR-AI-001、MOD-TODO-001 | ToDo、期限、金額、未確認値 | Covered | — |
| FR-TODO-001 | SCR-AI-001、MOD-TODO-001 | 候補選択、編集、確認、保存 | Covered | — |
| FR-TODO-002 | SCR-HOME-001、SCR-TODO-001、MOD-TODO-001 | 一覧、Goal/Subtask progress、完了、履歴 | Covered | Current UI hierarchy is a proposed implementation baseline; manual device acceptance pending |
| FR-NOT-001 | SCR-HOME-001、SCR-PROFILE-001 | 通知表示、Profile内設定 | Partial | Channel/OverdueはTBD |
| FR-DASH-001 | SCR-HOME-001 | ToDo状態と支払欄の表示 | Covered | — |
| FR-PAY-001 | SCR-HOME-001の支払欄 | 保存選択、保存画像のInline表示 | Partial | 保存ボタン位置はTBD |
| FR-PAY-002 | SCR-HOME-001の支払欄 | 月別、複数record、支払状態 | Covered | 表示GroupingはTBD |

## 7. 未決定事項

| No. | 項目 | 状態 |
|---:|---|---|
| 1 | UI表示言語の対応言語と変更場所 | TBD |
| 2 | 認証入口と未ログイン時の初期画面 | TBD |
| 3 | カメラ/通知Permission拒否時の詳細動作 | TBD |
| 4 | 画像品質の技術閾値、最大ページ数、AI Retry | TBD |
| 5 | AI解析中断時の一時データ保持と破棄 | TBD |
| 6 | 同月・同種類PaymentのDashboard内Grouping | TBD |
| 7 | 請求書画像の保存ボタン位置と保存失敗時の表示 | TBD |
| 8 | Notification Channel、Overdue時の扱い、Accessibility | TBD |

## 8. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/28 | 画面一覧、Modal一覧、UI State一覧の初版。 |
| 0.2 | 2026/11/12 | `SCR-DOC-001`をKuraLife独自の中間Camera画面ではなくNative Document Scanner連携として整理。Before Captureから直接開く遷移と、Permission/Cancel/Error stateを更新。 |
| 0.3 | 2026/11/12 | Product Owner承認のTask Plan（Goal + Subtask）表示、選択、進捗Stateを追加。 |
| 0.4 | 2026/11/12 | GoalとSubtaskを一つのTask Plan comboとして選択するUIへ変更。個別Subtask selectionを廃止し、combo selectionを正規の状態として定義。 |
| 0.5 | 2026/11/12 | Combo内Subtaskの追加・削除・並べ替えと、AIがstandaloneまたはGoal + Subtaskを返せる可変Task形を反映。 |
| 0.6 | 2026/11/20 | Profile UI language設定とDraft利用ポリシー画面`SCR-POLICY-001`、FR-AUTH-004の画面/State coverageを追加。 |
| 0.7 | 2026/11/20 | SCR-TODO-001へTask PlanのGoal/Subtask group、API由来のSubtask progress、Expanded/Collapsed・Progress unavailable stateとMore action modalを追加。 |

