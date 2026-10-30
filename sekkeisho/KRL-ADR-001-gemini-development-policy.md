---
document_id: KRL-ADR-001
document_name: Gemini API利用・開発方針
project_name: KuraLife
version: 0.3
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - implementation reference
---

# Gemini API利用・開発方針

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | Gemini API利用・開発方針 |
| 文書コード | KRL-ADR-001 |
| バージョン | 0.3 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - implementation reference |

## 1. 文書の目的

本書は、KuraLifeにおけるGemini APIの利用方法、開発段階、費用管理、PrivacyおよびModel選定をチームで共有するためのArchitecture Decision Recordである。

現在は設計と基本機能を決める段階であり、将来の利用者数と使用量は確定していない。そのため、今すぐ長期費用を固定するのではなく、利用回数を制御できる仕組みを先に実装し、実測値をもとに次の判断を行う。

## 2. 決定事項

| 項目 | 決定内容 | 状態 |
|---|---|---|
| Provider | MVPの初期ProviderはGemini APIとする。 | DESIGN DECISION |
| Primary model | `gemini-3.8-flash`をMVPの初期Model IDとする。 | DESIGN DECISION |
| Access path | `React Native -> Laravel Backend -> Gemini API`とし、Mobileから直接呼び出さない。 | CONFIRMED |
| Key management | Gemini API keyはBackendのsecret/envだけに保存し、Git、Mobile bundle、Response、Logへ出さない。 | CONFIRMED |
| User quota | 1 Userあたり1日5 provider requests。Resetは`Asia/Tokyo`の00:00。 | CONFIRMED |
| Global control | `AI_ENABLED`と`AI_GLOBAL_DAILY_LIMIT`で全体停止と費用上限を管理する。 | DESIGN DECISION |
| Output | Gemini Structured OutputsでJSON schemaを指定し、Laravel側でも意味的にValidationする。 | DESIGN DECISION |
| Development data | DevelopmentとSchool testはMockまたは匿名化文書だけを使う。 | CONFIRMED |
| Production data | 実在PIIは、Providerの現行Data-use、Retention、契約、CostおよびBudgetを確認した後だけ使用する。 | DESIGN DECISION |

## 3. Model selection

### 3.1 Primary model: `gemini-3.8-flash`

KuraLifeの処理は、単純な翻訳だけではなく、次の処理を同時に必要とする。

- 日本語の行政・保険書類画像を読む。
- 複数ページを順番どおりに扱う。
- Due、Amount、Action、Category、Importanceを抽出する。
- ベトナム語、ミャンマー語、ネパール語、インドネシア語、カンボジア語などで説明する。
- CandidateをJSON schemaにしたがって返す。

`gemini-3.8-flash`は、Googleの現行Model一覧でStableとして提供され、ImageとPDFを入力でき、Structured Outputsをサポートする。KuraLifeの「画像理解 + structured extraction + 多言語説明」という組み合わせに必要な機能を一つのModelで満たすため、MVPのPrimary modelに決定する。

### 3.2 Alternatives

| Model | 判定 | 理由 |
|---|---|---|
| `gemini-3.8-flash` | Primary | 画像/PDF、Structured Outputs、安定版、品質と速度のバランス。 |
| `gemini-3.5-flash-lite` | Benchmark fallback | 低コスト・高volume向け。ただし、細かい日付・金額・複数Candidateの品質を測定してから採用する。 |
| `gemini-2.5-flash` | Not selected | 既存利用者向けに継続提供されるが、新規Projectは最新Modelを使う方針とする。 |
| `gemini-3.1-pro-preview` | OUT OF SCOPE | MVPの通常書類解析には高価・Previewであり、まずFlashで十分かを検証する。 |

Model名はMobileに公開せず、Backendの`GEMINI_MODEL_ID`から変更できるようにする。Modelを変更する場合は、Prompt version、AI quality test、Cost reviewおよびRegression testを実施する。

## 4. API利用と費用管理

### 4.1 Request flow

```text
1. Userが書類を撮影する。
2. Mobileが画像のMIME、size、page数とQualityを確認する。
3. LaravelがUser ownership、Active session、Quota、Global limitを確認する。
4. 制限以内ならQueue jobを作成する。
5. Backend adapterがordered pages、English prompt、JSON schemaをGeminiへ送る。
6. BackendがResponseをparse、semantic validationしてReviewへ返す。
7. UserがCandidateを確認してからToDoを保存する。
```

### 4.2 Quota rule

| Rule | 内容 |
|---|---|
| Product quota | 5 provider requests/User/day。これはGemini Free Tierの保証値ではない。 |
| Count timing | BackendがProviderへ送信した時点で1回とする。Provider errorでも消費する。 |
| No count | Quality NG、Quota block、Global stop、Server validationでProviderへ送らなかったRequest。 |
| Retry | AI retryは同じBatchで1回まで。Retryも1回として数える。 |
| Usage log | 日付、User reference、Model ID、Prompt version、page数、status、duration、estimated usageだけを保存する。 |
| Retention | Usage aggregateは30日。Raw image、Raw prompt、Raw response、PIIはUsage logに保存しない。 |

## 5. PrivacyとFree Tierの扱い

GoogleのGemini API Additional Termsでは、Unpaid Servicesに送信したContentとResponseがGoogleの製品改善などに利用される場合がある。一方、Paid ServicesではPrompt、Image等のFileおよびResponseを製品改善に使用しないと説明されている。

したがって、次のGateを設ける。

| 段階 | 利用方法 | PII rule |
|---|---|---|
| Development | `AI_MODE=mock`または匿名化文書 | 実在の名前、住所、保険番号、書類画像を送らない。 |
| School test | Backend経由のGemini Free Tierまたは承認済み環境 | 匿名化・テスト用文書だけ。Quota、Usage、Logを確認する。 |
| Public release candidate | Paid serviceを含むProvider条件を比較する。 | Data-use、Retention、DPA、Budget、削除方法を確認するまで実在PIIを送らない。 |

Free Tierは基本機能の動作確認とAI quality測定のための手段であり、実在PIIを本番処理する根拠にはしない。

## 6. 開発を3段階に分ける

### 第1段階: 設計・基本機能のテスト

- Screen、Flow、DB、API、AI contractを確定する。
- `AI_MODE=mock`でCapture、Review、Candidate save、Quota、Error flowを実装する。
- `gemini-3.8-flash`へ接続するAdapterとStructured Outputs parserを実装する。
- D01-D07の匿名化文書でJSON、date、amount、Candidate、languageを確認する。

### 第2段階: アプリ開発・学校内テスト

- 書類撮影、Quality check、AI analysis、ToDo、期限管理を完成する。
- User quota 5/day、Retry、Timeout、Global stop、Usage aggregateを有効にする。
- `KRL-TS-001`のP0/P1、AI quality target、Security/Privacy testを実施する。
- Model ID、Prompt version、Latency、Token usage、Error rateを記録する。
- `gemini-3.5-flash-lite`を使う場合は、Primaryとの比較結果を残す。

### 第3段階: 一般公開の検討

- 利用者数、Request数、Token usage、Error rate、Provider quotaを確認する。
- Free Tierで足りるか、Paid serviceが必要かを判断する。
- 日次・月次Budget、Global kill switch、Secret rotation、Monitoringを確定する。
- 実在PIIを扱う場合は、Data-use、Retention、DPA、Account deletionとBackupを再確認する。

## 7. 実装引き継ぎ値

```text
AI_MODE=mock
AI_ENABLED=true
GEMINI_MODEL_ID=gemini-3.8-flash
GEMINI_THINKING_LEVEL=low
AI_PROMPT_VERSION=kuralife-doc-v3
AI_DAILY_USER_LIMIT=5
AI_GLOBAL_DAILY_LIMIT=<environment-specific>
GEMINI_TIMEOUT_SECONDS=60
AI_USAGE_RETENTION_DAYS=30
```

これらはBackend secret/configで管理し、`.env`、API key、実値をGitへCommitしない。`AI_GLOBAL_DAILY_LIMIT`はSchool test開始前に、Teamが想定する費用上限から決める。

## 8. 完了条件と残りの確認

| 項目 | 状態 | 次の処理 |
|---|---|---|
| Primary model | DESIGN DECISION | `gemini-3.8-flash`をAPI/AI/Test documentへ反映済み。 |
| Prompt/JSON schema | DESIGN DECISION | `KRL-AI-001`のStructured OutputsとSemantic validationを実装する。 |
| User quota | CONFIRMED | Backend counterと`KRL-TD-001`のusage tableで実装する。 |
| Current provider terms | TBD | Environment有効化前に公式Terms/Pricingを確認する。 |
| Labelled dataset | TBD | `KRL-EVAL-001`で作成し、AI quality targetを測定する。 |
| Public budget | PROPOSED | School testの実測後に上限を決める。 |

## 9. 参考資料

- Models / Gemini 3.8 Flash: https://ai.google.dev/gemini-api/docs/models / https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash
- Pricing / Structured outputs / Image understanding / Additional Terms: https://ai.google.dev/gemini-api/docs/pricing / https://ai.google.dev/gemini-api/docs/structured-output / https://ai.google.dev/gemini-api/docs/image-understanding / https://ai.google.dev/gemini-api/terms

## 10. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | Gemini利用、3段階開発、Quota、Privacy、費用管理および`gemini-3.8-flash`のModel選定を整理。 |
| 0.2 | 2026/10/30 | Round 1 B1: `ja_simple`説明Instructionの更新に合わせ、解析Prompt Versionを`kuralife-doc-v2`へ変更。 |
| 0.3 | 2026/10/30 | Round 1 B3/F05/F10: 7 Categoryと令和日付の変換・根拠照合Instructionに合わせ、解析Prompt Versionを`kuralife-doc-v3`へ変更。 |
