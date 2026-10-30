---
document_id: KRL-INF-001
document_name: インフラ設計書
project_name: KuraLife
version: 0.1
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - partial (D5 parameters TBD)
---

# インフラ設計書

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | インフラ設計書 |
| 文書コード | KRL-INF-001 |
| バージョン | 0.1 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - partial (D5 parameters TBD) |

## 1. 文書の目的と状態

Round 1 B6/F07のAWS・Supabase境界を定義する。CloudFormationによるAWS構築とEC2上のLaravel Backendは`CONFIRMED`。2026/10/30のD5回答により、MVPでは1台のEC2にAPI、Queue Worker、Schedulerを置く構成を`CONFIRMED B6`とする。Instance/AMI/Runtime等は未承認であり、本書はTemplate作成・Deployの承認を意味しない。

## 2. MVP構成と責任境界

| Component | 配置・責任 | 状態 |
|---|---|---|
| Mobile | React Native。HTTPSでLaravel APIだけを呼ぶ。DB credential、Supabase service key、Gemini/FCM secretを含めない。 | `CONFIRMED` |
| AWS EC2 | 1台でTLS reverse proxy、Laravel API、AI/Notification/PurgeのQueue Worker、Schedulerを稼働させる。 | `CONFIRMED B6/D5` |
| Supabase PostgreSQL | Durable data、Transient Session、Queue用Dataの候補。接続方法とQueue/Cache driverは未決定。 | DBは`CONFIRMED`、driverは`TBD` |
| Supabase private Storage | Userが選択したInvoice imageと期限付きTransient Objectを分離したPrivate領域で管理する。Signed URLは`API-IMG-002`で要求時に5分だけ発行する。 | `CONFIRMED B4` / `DESIGN DECISION` |
| External services | BackendだけがGemini API、FCM HTTP v1とAPNs連携のFCM、Secret Storeへ接続する。 | `CONFIRMED B5` / AI設計 |
| CloudFormation | EC2、Network/Security Group、IAM等AWS側Resourceを再現可能なTemplateで管理する。Resource範囲とParameterは次の決定で固定する。 | 必須、Templateは`NOT STARTED` |

Web/Worker/Schedulerが同一EC2なので、Host停止中はAPI・AI処理・09:00 JSTのPush・Purgeの全てが停止する。再起動後の期限切れSessionはServer側で再走査し、古いPushを翌日へ送らない。可用性、容量と復旧時間の実測前に本番稼働可能とは判断しない。

## 3. Network・TLS・Secret

| 項目 | 設計境界 | 未決定・検証 |
|---|---|---|
| Inbound | Mobileから公開APIへのHTTPSをReverse proxyで終端する。DB/Queue/管理用PortをInternetへ公開しない。 | 短期利用できるDomainを後で選定する予定。Domain名、DNS管理権限、Certificate発行/更新、HTTP 80の要否、管理Access方式、Subnet/VPCは`TBD` |
| Outbound | EC2からSupabase DB/Storage、Gemini、FCM、AWS Secret Storeへの必要な通信だけを許可する。 | Supabase接続方式/Port、宛先制御方式、NATの要否 |
| Identity | EC2 Instance RoleにSecret読取と運用に必要な最小権限を付与する。Mobile・Repository・CloudFormation Output・UserDataにSecret値を入れない。 | SSM Parameter Store SecureStringかSecrets Managerか、Rotation手順 |
| TLS | EC2上のReverse proxyで公開APIのTLSを終端する。Backendから外部ServiceへのTLSも検証する。 | Proxy製品、Certificate管理、Domainと証明書Owner |

AWS Regionは米国内を使う方針が確認済みだが、`us-east-1`等の具体的なRegion codeは`TBD`。短期Domainの候補は未選定であり、DNSの制御と証明書の自動更新が確認できるまで公開Endpointの完成とは扱わない。

CloudFormationのDynamic referenceには利用制約があり、特にEC2 `UserData`にSecretを展開する設計は採用しない。Instance Roleで実行時に取得する方式の詳細はSecret Store選定後に記す。

## 4. Worker・Scheduler・Data lifecycle

| Job / Interface | 役割 | 失敗時の原則 | Trace |
|---|---|---|---|
| AI Analysis / Translation | Laravel QueueでProvider送信前とResult保存前にSession期限を再検査する。 | 期限後Resultを保存しない。Providerへ送信済みのRequestはQuota記録に従う。 | `FR-AI-001/004`, `KRL-AI-001`, `API-DOC-001～005` |
| `JOB-ANL-PURGE-001` | Serverで期限到来/Terminal Sessionを検出し、Private Storage Objectを削除確認してからmetadataを消す。App Killに依存しない。 | Storage障害時はTerminal metadataを残して再試行・Alert。保存済みToDoは保持。 | `NEW-04`, `TC-AI-009`, `TC-SEC-005` |
| `JOB-NOTIF-001/002` | 09:00 `Asia/Tokyo`に3日前/1日前のReminderをDevice別に作成・FCM送信する。 | B5の最大3試行、Cancel/Unknown、同日限りの方針を維持。 | `FR-NOT-001`, `TC-NOT-001～007` |
| Account deletion | Authを無効化し、DB行とPrivate Objectを対象にする。 | Object参照を失う前に削除確認し、失敗をJob/Alertへ残す。 | `FR-AUTH-003`, `TC-SEC-004` |

Schedulerは同一EC2で1分単位のTickを想定し、期限Sessionを継続走査する。これは`DESIGN DECISION`であり、Laravel Versionとプロセス管理方式は実装前に確認する。APIは`expires_at`で即時アクセス拒否するが、Host/Storage障害中の物理削除を5分以内と保証できない。遅延を計測しRelease gateで判定する。

## 5. Backup・Restore・Rollback

| 対象 | 現時点の扱い | Gate |
|---|---|---|
| Supabase DB | `KRL-DATA-001`に暗号化Backup最大7日という設計記述がある。Provider Planの実際のRetention/PITRと削除済みUser復元時の隔離手順は未確認。 | `TBD`：Backup方法、Retention、RPO/RTO、Restore演習 |
| Private Storage | Invoice imageとTransient ObjectはDBだけのBackupでは復元/削除整合性を保証できない。Transientは復元対象にしない方針を検討する。 | `TBD`：Storage Backup/Restore・Orphan検出 |
| EC2 / App release | CloudFormationのStack変更とLaravelアプリReleaseは別のRollback手順を要する。 | `TBD`：Image/Artifact管理、Schema互換性、Rollback手順 |
| Monitoring | API/Worker/SchedulerのHeartbeat、Queue滞留、Purge遅延、09:00 Push、Backup失敗を観測する。LogにPIIやSecretを含めない。 | `TBD`：監視Service、閾値、通知先 |

## 6. CloudFormation Templateの着手条件

`infrastructure/kuralife-ec2-stack.yml`は本書の未決定値を埋めた後に作る。Auditの`t4g.small`、Ubuntu 24.04、Nginx、PHP 8.3、Supervisorは提案値であり、チーム決定として扱わない。

| Parameter / Resource | 必要な決定 |
|---|---|
| EC2 | Instance typeとArchitecture、AMI/OS、Disk容量・暗号化、Update方法 |
| Runtime | PHP/Laravel Version、Reverse proxy、Queue/Cache driver、Worker/ SchedulerのProcess manager |
| Network | 米国内の具体的なAWS Region、VPC/Subnet、Security Group ingress/egress、短期Domain、DNS管理権限、TLS Certificate、管理Access |
| IAM / Secret | Instance Role policy、SSMまたはSecrets Manager、Rotationと監査 |
| Operation | Logs/metrics/alerts、Backup/Restore、RPO/RTO、Rollback、環境別Parameter |

Template完成後にSyntax/Schemaの静的Validation、変更差分、Secret混入検査を行う。AWSでのDeploy、通信、復旧とPurge時間の実測は別の実行Gateであり、本Batchでは`NOT RUN`。

## 7. Traceability・TBD

| Finding | Requirement / API / Data / Test | 現状態 |
|---|---|---|
| F07 | EC2/CloudFormation baseline → 本書 → `FR-AI-001`, `FR-NOT-001`, `FR-AUTH-003` → `KRL-TS-001` | `PARTIALLY_FIXED`：Topologyのみ承認、Templateと運用Parameterが未完 |
| NEW-04 | `FR-AI-001/004` → `API-DOC-002/004/005`, `JOB-ANL-PURGE-001` → `TBL-ANL-001～003`/Private Object → `TC-AI-009`, `TC-SEC-004/005` | 設計Contractを作成、物理削除の実測は`NOT RUN` |

## 8. チェックリスト

- [x] 1 EC2の責任境界とSupabase/外部Serviceとの接続を定義した。
- [x] Server-side PurgeのOwner、期限、失敗時の再試行と既保存ToDo保護を追跡した。
- [ ] D5のRuntime/Network/Secret/Backup Parameterをチームが決定した。
- [ ] CloudFormation Templateを作成して静的Validationした。
- [ ] 実機・AWS・Supabaseで通信、Purge、Backup Restore、Rollbackを実測した。

## 9. 参考資料・改訂履歴

- [AWS CloudFormation Dynamic references](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/dynamic-references.html) — Secretの参照方式と`UserData`制約。
- [Laravel Task Scheduling](https://laravel.com/docs/12.x/scheduling) — Scheduler Tick、重複防止。実際のLaravel Versionで再確認する。
- [Supabase Storage Delete Objects](https://supabase.com/docs/guides/storage/management/delete-objects) — ObjectはStorage APIで削除し、DB metadata削除だけで済ませない。
- [Supabase Database Backups](https://supabase.com/docs/guides/platform/backups) — Plan別Backup方式の確認が必要。

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | Round 1 B6/F07/NEW-04: 承認済み1 EC2 TopologyとServer Purgeの配置、未決定のCloudFormation/運用Parameterを明記。 |
