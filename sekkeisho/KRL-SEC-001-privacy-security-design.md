---
document_id: KRL-SEC-001
document_name: セキュリティ・個人情報保護設計書（Privacy and Security Design）
project_name: KuraLife
version: 0.4
date: 2026/11/06
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - review
---

# セキュリティ・個人情報保護設計書（Privacy and Security Design）

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | セキュリティ・個人情報保護設計書（Privacy and Security Design） |
| 文書コード | KRL-SEC-001 |
| バージョン | 0.4 |
| 作成日 | 2026/11/06 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - review |

## 1. 文書の目的

KuraLifeは、行政・保険・税金等の書類画像を扱うため、氏名、住所、保険番号、My Number、生年月日、電話番号および支払情報が含まれる可能性がある。本書は、既存の`KRL-DATA-001`、`KRL-AI-001`、`KRL-API-001`および`KRL-TS-001`に分散した個人情報保護ルールを、User Flow → Screen → API → Data → Testの順に追跡できる横断設計として整理する。

本書は技術・製品設計であり、APPI、GDPRまたはAI Providerの契約条件への法的適合を完了したことを意味しない。

## 2. 対象・範囲

### 2.1 MVPの対象

- AIへ送信するデータと長期保存するデータの最小化。
- AI送信前にUserが個人情報を確認・マスキングできるPrivacy Review。
- Transient data、User確認済みデータ、運用データの分離。
- API ownership、Private Storage、Signed URLおよびLogの保護。
- Cancel、Expiry、LogoutおよびAccount deletion時の削除。
- Notification、Admin権限およびEvidenceの個人情報保護。

### 2.2 `TBD` / `OUT OF SCOPE`

| 区分 | 内容 |
|---|---|
| `TBD` | Privacy Notice/Consentの最終文言、承認者および同意取得のタイミング |
| `TBD` | PII detectorの実装場所、精度基準およびThreshold |
| `TBD` | Profile、ToDo、Payment historyおよびInvoice imageの正式Retention期間 |
| `TBD` | Support/AdminがRaw documentを閲覧できる例外権限の有無 |
| `OUT OF SCOPE` | Public document sharing、永続Public URL、顔認識、銀行自動照合、第三者向けData export |

### 2.3 参照資料

| 資料 | 本書での役割 |
|---|---|
| `KRL-DATA-001` v0.7 | Lifecycle、Ownership、Private Storage、Purge、Account deletion |
| `KRL-AI-001` v0.6 | Provider gate、Transient AI data、Quota、Raw data rule |
| `KRL-API-001` v0.8 | API boundary、Owner check、Error、Signed URL |
| `KRL-UL-001` v0.7 | 既存Screen、Modal、UI State |
| `KRL-TS-001` v0.8 | Security、Privacy、Deletion、Notification test |
| [Yomeru_Document_Assistant — Figma](https://www.figma.com/design/9caX4MYqZsEPDFpfNQv7GZ/Yomeru_Document_Assistant?node-id=37-6) | Privacy Review、マスキング、AI状態およびError設計の参考。KuraLifeのSource of Truthではない。 |

## 3. 記載ルール

| ラベル | 意味 |
|---|---|
| `CONFIRMED` | KuraLifeの現行資料で確認済み。 |
| `DESIGN DECISION` | 確認済みの設計から導いた横断ルール。 |
| `PROPOSED` | チーム確認前の提案。実装上の確定要求ではない。 |
| `TBD` | 追加の業務判断、Provider確認またはPoCが必要。 |
| `OUT OF SCOPE` | MVPでは実装しない。 |
| `PARTIAL` | 原則はあるが、実装詳細が未確定。 |

## 4. 個人情報保護の設計原則

| ID | ルール | 状態 |
|---|---|---|
| `SEC-PR-001` | 書類読取、Candidate作成およびToDo化に必要なデータだけを収集・処理する。 | `DESIGN DECISION` |
| `SEC-PR-002` | Raw image、Raw prompt、Provider responseおよびPIIを長期Logへ出力しない。 | `CONFIRMED` |
| `SEC-PR-003` | Userが確認していないAI Result/CandidateはTransientとし、ToDoへ自動保存しない。 | `CONFIRMED` |
| `SEC-PR-004` | MobileはLaravel APIだけを利用し、DB credential、Supabase service keyおよびGemini keyを保持しない。 | `CONFIRMED` |
| `SEC-PR-005` | 全Resource APIで`user_id`のOwnershipを確認し、他Userの存在をIDから推測できないようにする。 | `CONFIRMED` |
| `SEC-PR-006` | Invoice imageはPrivate Storageへ保存し、Owner確認後にTTL 300秒のSigned URLだけを発行する。 | `CONFIRMED` |
| `SEC-PR-007` | UI上のPII検出は予防層であり、Backend Authorization、Private StorageおよびPurgeを主なSecurity boundaryとする。 | `DESIGN DECISION` |
| `SEC-PR-008` | Development/School testではMockまたは匿名化Documentだけを使い、Free Tierへ実在PIIを送らない。 | `CONFIRMED` |

## 5. データ分類

| 区分 | 例 | 主な処理場所 | 保護ルール |
|---|---|---|---|
| A — Account/Auth | email、password hash、session/token reference | Auth/Backend | SecretをResponseへ返さない。Logout/Delete時にRevokeする。 |
| B — Profile/Device | display name、UI language、timezone、Device token | Profile/Notification | Tokenは暗号化し、比較用Hashを使用する。Logout/Account切替時にRevokeする。 |
| C — Raw document | 書類画像、原文、My Number/住所領域 | Local transient、Private transient Storage、Provider request | 原則として長期保存しない。Cancel/Expired/Logout/DeleteでPurgeする。 |
| D — Derived user data | Candidate、ToDo、Payment record、Userが選択したInvoice image | PostgreSQL/Private Storage | User確認後だけ保存し、常にOwnerを確認する。 |
| E — Operations | Request ID、Status、Latency、Quota、Error code | Application/Queue/Usage log | Raw image、Prompt、Response、PII、Storage keyを含めない。Usage aggregateは最大30日。 |

## 6. Privacy Review Flow

### 6.1 Main Flow

```text
SCR-DOC-001
  -> SCR-DOC-002: 画像確認 + AI説明言語選択
  -> Privacy Review: 個人情報の確認・マスキング（PROPOSED）
  -> Userが送信を確認
  -> AnalysisSession（Transient、最大5分）
  -> SCR-AI-001: AI結果確認
  -> UserがCandidateを選択
  -> ToDo/Paymentを保存
```

### 6.2 `SCR-DOC-002`へのPrivacy Review追加 — `PROPOSED`

MVPでは新しいNavigation Screenを作らず、既存の「撮影画像確認・送信」画面にPrivacy Review領域またはStepを追加する。

1. 複数Pageを正しい順序で表示する。
2. AI送信Buttonの前に`Privacy review required`を表示する。
3. DetectorまたはUserが識別したMy Number、氏名、住所、生年月日、電話番号、Email、口座番号および保険番号の候補を表示する。
4. Userが確認、手動MaskまたはCropを行えるようにする。
5. 未処理の候補がある場合、「保護済み」と表示しない。送信Buttonには残存リスクを明示する。
6. PreviewしただけでDurable Storageへ保存しない。送信時はUserが確認したBatchだけをTransient Sessionへ渡す。

`TBD`: My Number検出時に送信を完全Blockするか、`Send with warning`を許可するか。DetectorのFalse Positive/False Negativeと、書類解析に必要な領域の関係を確認してから決定する。

### Stage 3 business API security contract

- Every ToDo, Payment and Dashboard query is scoped from the authenticated principal; `user_id` is never accepted as an ownership input.
- A Payment may link only to an active ToDo owned by the same principal. Cross-user resources return `404 RESOURCE_NOT_FOUND` to avoid existence disclosure.
- ToDo soft delete and Payment unlink are one transaction. Payment deletion affects only the requested owner record and does not delete the linked ToDo history.
- Dashboard totals are grouped by `currency_code`; no exchange-rate or bank-verification claim is made.
- API responses expose no password, token, internal owner assignment or database exception details.

### Stage 2 authentication security contract

- API authentication uses Laravel Sanctum bearer tokens for the native client; web-session authentication is not the default API mechanism.
- Access tokens receive an explicit 30-day `expires_at`; logout revokes the presented token, and expired tokens return `SESSION_EXPIRED` without exposing token material.
- Authentication responses expose only the public user summary. Password hashes, bearer tokens, and internal authentication fields are excluded from API responses and application logging.
- Register/login failures use stable JSON error codes. Login failures are rate-limited to five attempts per 15 minutes per shared email/IP key.
- Account deletion remains deferred until the approved data-lifecycle deletion slice; no deletion success response is implemented in Stage 2.

### 6.3 追加UI State

| State | Screen | 最低限の動作 |
|---|---|---|
| `PRIVACY_REVIEW_REQUIRED` | `SCR-DOC-002` | 警告を読まずに送信できない。 |
| `SENSITIVE_INFO_FOUND` | `SCR-DOC-002` | 検出された種類とMask/Crop案内を表示する。 |
| `REDACTION_PREVIEW` | `SCR-DOC-002` | Previewを表示するが、保存済みとは扱わない。 |
| `PRIVACY_CONFIRMED` | `SCR-DOC-002` | Userが確認したBatchだけを送信する。 |
| `PRIVACY_BLOCKED` | `SCR-DOC-002` | 理由と画像修正への戻り方を表示する。 |
| `TRANSIENT_EXPIRED` | `SCR-AI-001` / Modal | 画像・結果を復元せず、安全なFlowへ戻す。 |
| `DELETE_FAILED` | `SCR-PROFILE-001` / `MOD-AUTH-001` | Successと表示せず、Retry/運用Alertへ移す。 |

## 7. Access ControlとSystem Boundary

| 主体 | 許可 | 禁止 |
|---|---|---|
| User | 自分のDataをAPI経由でRead/Update/Deleteする。 | 他UserのID、Image、Sessionへアクセスする。 |
| React Native | Local stateを一時保持し、Laravel APIを呼び出す。 | DB接続、Service key保持、Public URL生成。 |
| Laravel | Ownership、Transient、Signed URLおよびDelete Jobを制御する。 | 不要なRaw PII/SecretをResponseまたはLogへ出す。 |
| Gemini Provider | 承認済みGate内で必要なRequestを受け取る。 | KuraLifeの長期保管先として扱う。 |
| Admin/Operator | 承認済み範囲のAggregate/Pseudonymous operation dataだけを見る。 | DefaultでRaw document/PIIを見る。 |

Admin/Operatorの例外権限は`TBD`とする。FigmaのAdmin画面を見たことだけから、KuraLifeのAdminがUser書類を閲覧できるとは決定しない。

## 8. Lifecycle、StorageおよびDeletion

| Data | 現行Lifecycle | Privacy上の注意 |
|---|---|---|
| Camera/Local review | Review終了、Cancel、App終了またはBackground 5分超過まで | Stage 5 Mockはin-memory stateを使い、raw image/original textをAsyncStorageまたは長期DBへ保存しない。Secure cache/Local encryptionの詳細は`TBD`。 |
| Stage 5 Candidate draft | Candidate Review終了、Cancel、Logout、User session切替またはApp終了までのin-memory transient state | Final Save前はSaved ToDoではない。App termination後の復元を保証しない。Candidate draftの長期Retentionは作らない。 |
| AnalysisSession/Page/Candidate | `expires_at = created_at + 5分`。Cancel/Expired/Logout/DeleteでTerminal化・Purge。 | Server PurgeはAppの起動状態に依存しない。 |
| Saved ToDo/Payment/Profile | 現行設計ではLong-term。 | 業務上の正式Retentionは`TBD`。User Deleteを削除起点とする。 |
| InvoiceImage | Userが選択した場合だけ保存。Private bucket、Signed URL 300秒。 | URLをDB、LogまたはListへ保存しない。 |
| Usage event | 最大30日。 | Image、Prompt、ResponseおよびPIIを含めない。 |
| Backup | DATA設計ではEncrypted backup最大7日。 | Backup provider/restore実測とRPO/RTOは別途確認する。 |

Account deletionは、Sessionを先にRevokeし、User-owned dataとStorage objectを検証可能な順序で削除する。Storage/Worker Error時はRetry可能な最小Metadataを残すが、APIからTransient本文を再取得可能にしてはならない。削除処理を正しく記録する前にSuccessを表示しない。

## 9. Log、ErrorおよびNotification

### 9.1 Log/Error

- 記録可能: `request_id`、Resource type、Internal status、Error code、Duration、Quota dateおよび必要なSession ID。
- 記録禁止: Password、Access token、Refresh token、API key、Push token、Raw image、Raw prompt、Provider response、Storage keyおよびPII。
- User向けErrorは復帰方法を示すが、書類原文や個人情報をEchoしない。

### 9.2 Notification

Push本文は現行決定どおりToDo名と期限だけとする。金額、書類原文、画像、My Numberおよび住所をNotification/Lock-screen previewへ入れない。Push発行後にToDoが削除された場合は、Tap時にOwner APIから最新状態を取得し、削除済みDataを表示しない。

## 10. Screen・Function・Data・Test対応

| Control | Screen/Flow | Data/API/AI | 既存Testまたは追加候補 |
|---|---|---|---|
| `SEC-PR-003` | `SCR-AI-001`, `MOD-TODO-001` | `KRL-DATA-001` Transient/Candidate | `TC-TODO-002/003/005/009` |
| `SEC-PR-005` | Dataを表示する全Screen | API Ownership、Laravel Authorization | `TC-SEC-001`, `TC-SEC-003` |
| `SEC-PR-006` | DashboardのInvoice area | `API-IMG-002`, Private bucket | `TC-SEC-003`, `TC-PAY-005/007` |
| `SEC-PR-008` | Development/School test flow | `KRL-AI-001`, `KRL-ADR-001` | `TC-SEC-002`, AI privacy gate |
| `FR-SEC-001` Privacy Review | `SCR-DOC-002`, `SCR-PROFILE-001`, `MOD-AUTH-001` | `KRL-AI-001`, `KRL-API-001`, `KRL-DATA-001`, `KRL-TD-001` | `TC-PRIV-001〜007` |
| Account deletion | `SCR-PROFILE-001`, `MOD-AUTH-001` | Deletion job、Storage、Backup | `TC-SEC-004`, `TC-SEC-005` |
| Notification privacy | Home/Profile/Lock screen | FCM/APNs payload | `TC-NOT-007` |

## 11. 追加Test候補

| ID | 操作 | 期待結果 | 状態 |
|---|---|---|---|
| `TC-PRIV-001` | PIIあり/なしの書類を撮影し、Privacy Reviewを確認する。 | 状態が正しく表示され、自動送信されない。 | `PROPOSED` |
| `TC-PRIV-002` | My NumberをMaskしてAIへ送信する。 | ProviderにはUserが確認したVersionだけが送られ、Previewは長期保存されない。 | `PROPOSED` |
| `TC-PRIV-003` | User AのTokenでUser BのToDo、Session、Imageを要求する。 | 404/403相当となり、ErrorからDataが推測できない。 | `PROPOSED` / `TC-SEC-001`補強 |
| `TC-PRIV-004` | Application/Queue/FCM/Analytics Logを検索する。 | Raw PII、Prompt、Response、URLおよびKeyがない。 | `PROPOSED` / `TC-SEC-002`補強 |
| `TC-PRIV-005` | Cancel、Logout、App Kill、Expiry、Storage delete failを実行する。 | Transientを再取得できず、Retry/Alertが個人情報を出さない。 | `PROPOSED` / `TC-SEC-005`補強 |
| `TC-PRIV-006` | Amount、Image、Addressを持つToDoのNotificationを確認する。 | PayloadにPrivacy対象Fieldが含まれない。 | `PROPOSED` / `TC-NOT-007`補強 |
| `TC-PRIV-007` | Default Admin/OperatorでRaw documentを開く。 | 拒否されるか、Aggregate/Pseudonymous dataだけが表示される。 | `TBD` |

## 12. 実装前に確認する事項

| No. | 決定事項 | 未決定時の影響 |
|---:|---|---|
| 1 | My Number検出時に完全Blockするか、Warning付き送信を許可するか。 | Privacy Review、UXおよびAI Flowに影響する。 |
| 2 | DetectorをOn-device、BackendまたはManual maskのどれにするか。 | PII exposure、LatencyおよびF04/E1に影響する。 |
| 3 | Privacy Notice/Consentの文言と取得タイミング。 | `SCR-AUTH-001`およびAI初回利用に影響する。 |
| 4 | Admin/SupportのRaw document例外権限。 | Role、Audit logおよびIncident processに影響する。 |
| 5 | ToDo、Payment、Invoice imageおよびBackupの正式Retention。 | DATA/TD、DeletionおよびRestoreに影響する。 |

## 13. チェックリスト

- [ ] PII classificationを保存先・送信先へ追跡できる。
- [ ] Privacy Reviewを唯一のSecurity boundaryとして扱っていない。
- [ ] Mobile bundleにDB credential、Service keyまたはGemini keyがない。
- [ ] 全ResourceとImage IDでOwner checkを行う。
- [ ] Transient SessionにExpiryとServer-side Purgeがある。
- [ ] Public URL、Raw prompt、Raw responseおよびPIIをLogへ出さない。
- [ ] NotificationにAmount、Raw document、Image、My NumberまたはAddressを入れない。
- [ ] Account deletionにRevoke、Object deletion、RetryおよびBackup policyがある。
- [ ] Test evidenceにPassword、Token、Raw imageまたは実在PIIを残さない。
- [ ] `PROPOSED`/`TBD`をProduction実装前に確認する。
- [ ] Stage 5 Mockのraw image、original text、Candidate draftがAsyncStorage、Log、長期DBに入っていない。

## 14. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.3 | 2026/11/09 | Stage 3 principal ownership, cross-user 404 policy, transactional unlink and currency-separated Dashboard security contract. |
| 0.4 | 2026/11/10 | Stage 5 in-memory Candidate draft boundary、raw image/original text non-persistence、App termination後の復元非保証を追加。Real AI retention policyは変更しない。 |
| 0.2 | 2026/11/09 | Stage 2 authentication security contract: bearer token expiry/revocation, response secrecy, rate limiting and deferred deletion boundary. |
| 0.1 | 2026/11/06 | 初版。既存のPrivacy設計を横断整理し、Yomeruの参考画面からPrivacy Review、マスキング、AI状態およびErrorの論点を追加。未確定事項は`PROPOSED`/`TBD`として保持。 |
