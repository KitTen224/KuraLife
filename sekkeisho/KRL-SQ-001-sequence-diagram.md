---
document_id: KRL-SQ-001
document_name: シーケンス図
project_name: KuraLife
version: 0.1
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - B7/F08
---

# シーケンス図

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | シーケンス図 |
| 文書コード | KRL-SQ-001 |
| バージョン | 0.1 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - B7/F08 |

## 1. 目的・読み方

MVPの非同期処理とデータ境界を時系列で確認する。Messageは既存の`KRL-API-001`、`KRL-AI-001`、`KRL-DATA-001`、`KRL-SF-002`を参照する。実装完了や実機検証を意味しない。青はUser/Mobile、紫はLaravel/Worker、金はDB/Storage、灰は外部Providerを表す。Mermaidの`sequenceDiagram`では`classDef`を使えないため、Participantの`box`色で役割を分ける。

画像Quality判定の閾値はB2/F04のE1未実施につき`TBD`。この文書は判定アルゴリズムを追加しない。Account削除の完全完了時点とBackupの実装・Restore条件はB6/F07で`TBD`。`KRL-DATA-001`の「暗号化Backupは最大7日」という設計上の上限は維持する。

## 2. SQ-ANL-001：撮影からAI解析、Candidate保存

```mermaid
%% Title: KuraLife document analysis and selected ToDo save
sequenceDiagram
    autonumber
    box rgb(234,244,250) User and Mobile
        actor User as 利用者
        participant Mobile as React Native
    end
    box rgb(237,238,252) Laravel
        participant API as Web API
        participant Worker as AI Worker
    end
    box rgb(255,247,224) Data
        participant DB as PostgreSQL
        participant Storage as Private Storage
    end
    box rgb(244,246,248) Provider
        participant Gemini as Gemini API
    end
    User->>Mobile: 複数Page撮影と順序確認
    Mobile->>Mobile: Quality確認
    alt Quality NG
        Mobile-->>User: Page別の再撮影案内
    else 送信可能
        User->>Mobile: AI説明言語を選択
        Mobile->>API: API-DOC-001 解析開始
        API->>Storage: 順序付きPageを一時保存
        API->>DB: Sessionをqueuedで作成
        API->>Worker: 解析Jobを投入
        API-->>Mobile: 202 queuedとSession ID
        Worker->>DB: Ownerと期限を確認
        Worker->>Storage: 順序付きPageを取得
        Worker->>Gemini: Schema付き解析Request
        Gemini-->>Worker: Structured Result
        Worker->>DB: 検証済みCandidateとresultを保存
        loop ResultになるまでPolling
            Mobile->>API: API-DOC-002 Session取得
            API->>DB: Statusと期限を確認
            API-->>Mobile: queued/analyzing/result
        end
        Mobile-->>User: 結果とCandidateを表示
        User->>Mobile: 保存するCandidateを選択・編集
        Mobile->>API: API-TODO-001 Candidateを1件保存
        API->>DB: Sessionを排他確認しToDoをCommit
        API-->>Mobile: 201 Saved ToDo
        opt 確認を終える
            Mobile->>API: API-DOC-004 Transient終了
            API-->>Mobile: 202 Purge受付
        end
    end
```

Quality `NG`はProviderへ送らずQuotaも消費しない。`API-DOC-001`が`queued`を返し、Workerが`analyzing`から`result`へ進める。Candidateは選択した一件だけDurable ToDoへ保存する。未選択Candidateや画像はSession期限とPurgeの対象である。

## 3. SQ-ANL-002：AI失敗、1回Retry、全文翻訳

```mermaid
%% Title: KuraLife AI retry and on-demand translation
sequenceDiagram
    autonumber
    box rgb(234,244,250) Mobile
        participant Mobile as React Native
    end
    box rgb(237,238,252) Laravel
        participant API as Web API
        participant Worker as AI Worker
    end
    box rgb(255,247,224) Data
        participant DB as PostgreSQL
        participant Storage as Private Storage
    end
    box rgb(244,246,248) Provider
        participant Gemini as Gemini API
    end
    Mobile->>API: API-DOC-002 Status取得
    API->>DB: Session確認
    API-->>Mobile: errorとRetry可能
    Mobile->>API: API-DOC-003 Retry
    API->>DB: retry_countと期限を確認
    API->>Worker: 同じBatchを再投入
    API-->>Mobile: queued
    Worker->>Storage: 一時Pageを取得
    Worker->>Gemini: 2回目の解析Request
    alt 解析成功
        Gemini-->>Worker: 検証可能なResult
        Worker->>DB: resultとCandidateを保存
        Mobile->>API: API-DOC-002 Result取得
        API-->>Mobile: result
        opt 全文翻訳を開く
            Mobile->>API: API-DOC-005 翻訳Request
            API->>DB: resultと期限とQuotaを確認
            API->>Gemini: 順序付きPageを翻訳
            Gemini-->>API: 全Pageの翻訳
            API->>Storage: 期限付き翻訳を一時保存
            API-->>Mobile: original_textとfull_translation
        end
    else 再度失敗
        Gemini-->>Worker: Error
        Worker->>DB: errorとretry_exhaustedを記録
        Mobile->>API: API-DOC-002 Status取得
        API-->>Mobile: error、3回目Retryなし
    end
```

Providerへ送信した解析/翻訳Requestは既存のQuota規則で数える。2回目の解析Error後もReviewに戻るための一時画像はSession期限内だけ保持する。全文翻訳は`result`で`MOD-AI-001`を開いた時だけ要求し、Session期限を延長しない。翻訳Provider呼出しの同期/非同期の実装方式は`KRL-API-001`で定義された`200 OK`の契約を変えない。

## 4. SQ-ANL-003：App Kill後のServer Purge

```mermaid
%% Title: KuraLife server-side transient purge after app exit
sequenceDiagram
    autonumber
    box rgb(234,244,250) Mobile
        participant Mobile as React Native
    end
    box rgb(237,238,252) Laravel
        participant API as Web API
        participant Purge as Purge Worker
    end
    box rgb(255,247,224) Data
        participant DB as PostgreSQL
        participant Storage as Private Storage
    end
    Mobile->>Mobile: App KillまたはOffline
    Note over Mobile,API: ClientのDelete通知は到達しない場合がある
    Purge->>DB: expires_at到来Sessionを走査
    DB-->>Purge: SessionとObject Key
    Purge->>DB: Terminal化とCandidate破棄
    opt 期限後にMobileが再アクセス
        Mobile->>API: API-DOC-002 取得
        API->>DB: 期限またはTerminal確認
        API-->>Mobile: 410 またはPurge後404
    end
    Purge->>Storage: Pageと翻訳Objectを削除
    alt 削除を確認
        Storage-->>Purge: 削除済みまたは不在
        Purge->>DB: PageとSession metadataをHard Delete
    else Storage失敗
        Storage-->>Purge: Error
        Purge->>DB: TerminalとObject Keyを保持
        Note over Purge,DB: 次回走査で再試行し遅延をAlert
    end
```

`expires_at`はSession作成から5分で固定し、Read/Save/翻訳とWorkerの結果保存前にServerが期限を検査する。Storage障害中も期限後のAPIアクセスは拒否するが、物理削除を5分以内に完了したと見なさない。Save済みToDo/Paymentは通常のTransient Purgeで消さない。

## 5. SQ-PAY-001：ToDo保存とInvoice imageの部分失敗

```mermaid
%% Title: KuraLife optional invoice image save and partial failure
sequenceDiagram
    autonumber
    box rgb(234,244,250) User and Mobile
        actor User as 利用者
        participant Mobile as React Native
    end
    box rgb(237,238,252) Laravel
        participant API as Web API
    end
    box rgb(255,247,224) Data
        participant DB as PostgreSQL
        participant Storage as Private Storage
    end
    User->>Mobile: Candidateを確認し画像保存を選択
    Mobile->>API: API-TODO-001 ToDo保存
    API->>DB: ToDoと必要なPaymentをCommit
    API-->>Mobile: 201 ToDoとPayment Record ID
    opt 画像保存がON
        Mobile->>API: API-IMG-001 Image Upload
        API->>DB: OwnerとToDoとRecordを確認
        API->>Storage: Private Objectを保存
        alt Upload成功
            Storage-->>API: Object保存済み
            API->>DB: invoice_imagesをsavedにする
            API-->>Mobile: Image IDとsaved
        else Upload失敗
            Storage-->>API: Error
            API->>DB: image状態をfailedにする
            API-->>Mobile: ToDoはSaved、Imageだけfailed
            Mobile-->>User: ToDo Detailで画像Retryを案内
        end
    end
```

画像保存OFFでは`API-IMG-001`を呼ばない。失敗後のRetryは`MOD-TODO-001`だけから行い、Dashboardは画像表示時に`API-IMG-002`から5分URLを取得する。同月・同種類のPayment Recordを統合しない。

## 6. SQ-ACC-001：Account削除要求と非同期Cleanup

```mermaid
%% Title: KuraLife account deletion request and data cleanup
sequenceDiagram
    autonumber
    box rgb(234,244,250) User and Mobile
        actor User as 利用者
        participant Mobile as React Native
    end
    box rgb(237,238,252) Laravel
        participant API as Web API
        participant DeleteJob as Deletion Job
    end
    box rgb(255,247,224) Data
        participant DB as PostgreSQL
        participant Storage as Private Storage
    end
    User->>Mobile: MOD-AUTH-001で削除を確認
    Mobile->>API: API-ACCOUNT-001 DELETE me
    API->>DB: Session revokeとAccount deleting
    API->>DeleteJob: Account削除Jobを開始
    API-->>Mobile: 削除受付とSession無効化
    Mobile-->>User: Loginへ戻る
    DeleteJob->>DB: OwnerのObject参照を取得
    DeleteJob->>Storage: InvoiceとTransient Objectを削除
    alt Object削除を確認
        Storage-->>DeleteJob: 削除済み
        DeleteJob->>DB: 関連Dataを削除しJob完了
    else Storage失敗
        Storage-->>DeleteJob: Error
        DeleteJob->>DB: 参照を保持しRetry待ち
    end
```

削除要求受付と全Objectの物理削除完了は別時点である。Backupの最大7日という設計上の上限とは別に、実際のBackup/Restore方法と最終完了表示の時点はB6/F07の未決定事項であり、この図はその値を確定しない。

## 7. Traceabilityと未決定事項

| Diagram | Requirement / Screen | API・Job / Data | Test |
|---|---|---|---|
| `SQ-ANL-001` | `FR-DOC-001/002`, `FR-AI-001/005`, `FR-TODO-001`; `SCR-DOC-001/002`, `SCR-AI-001`, `MOD-TODO-001` | `API-DOC-001/002/004`, `API-TODO-001`; `analysis_sessions/pages/candidates`, `todos` | `TC-DOC-001～006`, `TC-AI-002/003`, `TC-TODO-001～003/009` |
| `SQ-ANL-002` | `FR-AI-001/004`; `SCR-AI-001`, `MOD-AI-001` | `API-DOC-002/003/005`; `analysis_sessions`, Private Storage | `TC-AI-007/008/013/014` |
| `SQ-ANL-003` | `FR-AI-001/004`; `SCR-AI-001` | `API-DOC-002/004`, `JOB-ANL-PURGE-001`; `TBL-ANL-001～003` | `TC-AI-009`, `TC-SEC-004/005` |
| `SQ-PAY-001` | `FR-TODO-001`, `FR-PAY-001`; `MOD-TODO-001`, `SCR-HOME-001` | `API-TODO-001`, `API-IMG-001/002`; `todos`, `payment_records`, `invoice_images` | `TC-PAY-003/004/007`, `TC-SEC-003` |
| `SQ-ACC-001` | `FR-AUTH-003`; `SCR-PROFILE-001`, `MOD-AUTH-001`, `SCR-AUTH-002` | `API-ACCOUNT-001`, `account_deletion_jobs`; User関連DataとPrivate Object | `TC-AUTH-005`, `TC-SEC-004` |

- `TBD`: B2/F04の画像Quality閾値と端末別判定。`SQ-ANL-001`はその結果だけを扱う。
- `TBD`: Account削除の完全完了時点、Backup/Restoreの実装。`SQ-ACC-001`を実装確定としない。
- `NOT RUN`: Mermaid render、実機/API/Storage/Job実行。CLI rendererはChromium起動に失敗し、BrowserによるローカルFileの表示はURL policyにより拒否された。静的検査だけでは描画成功を証明しない。

## 8. チェックリスト

- [ ] Mermaidの5図が構文ErrorなしでRenderできる。
- [x] MessageとIDを現行API/Data/Testに照合した。
- [x] `CONFIRMED`と`TBD`を混同せず、未決定の値を追加していない。
- [x] Quality GateとAccount deletionの未決定を残した。

## 9. 改訂履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1 | 2026/10/30 | Round 1 B7/F08: AI非同期・Retry・Purge、画像保存の部分失敗、Account削除の時系列を追加。 |
