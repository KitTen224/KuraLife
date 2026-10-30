---
document_id: KRL-XXX-001
document_name: 文書名
project_name: KuraLife
version: 0.1
date: YYYY/MM/DD
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft
---

# 文書名

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | 文書名 |
| 文書コード | KRL-XXX-001 |
| バージョン | 0.1 |
| 作成日 | YYYY/MM/DD |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft |

## 1. 文書の目的

この文書で何を定義するかを短く書く。

## 2. 対象・範囲

- 対象機能または対象画面。
- MVPで扱う範囲。
- `OUT OF SCOPE`にする範囲。

## 3. 記載ルール

| ラベル | 意味 |
|---|---|
| `CONFIRMED` | 既に確認済みの内容。 |
| `DESIGN DECISION` | システム整合性とユーザー操作を基準に決めた内容。 |
| `PROPOSED` | 提案中で、確認が必要な内容。 |
| `TBD` | 次の設計書または技術検証で決める内容。 |
| `OUT OF SCOPE` | MVPでは実装しない内容。 |
| `PARTIAL` | 一部だけ決まっている内容。 |

## 4. 本文

実装に必要な情報を、短い文章と表で書く。

## 5. 画面・機能・データの対応

| ID | 名称 | 目的 | 状態 | 備考 |
|---|---|---|---|---|
| XXX-001 | 名称 | 目的 | `TBD` | — |

## 6. エラー・例外・復帰

| 条件 | 表示 | User action | 復帰先 |
|---|---|---|---|
| Error | エラー内容 | RetryまたはBack | 元のScreen |

## 7. TBD

| No. | 項目 | 決定先 |
|---:|---|---|
| 1 | 未決定事項 | 次の設計書 |

## 8. チェックリスト

- [ ] IDと関連要件を追跡できる。
- [ ] Error、Empty、Loadingなど必要な状態がある。
- [ ] `TBD`と`CONFIRMED`を混同していない。
- [ ] PDFにしたときに表が切れない。

## 9. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | YYYY/MM/DD | 初版。 |
