---
date: 2026-10-28
category: analysis
tags: [kuralife, sekkei, design-documents, react-native, laravel, supabase, postgresql, aws, cloudformation, ec2]
last_updated: 2026-10-28
confidence: high
related_skills: [knowledge-capture.md, spreadsheets/SKILL.md, presentations/SKILL.md]
---

# KuraLife design baseline: confirmed decisions and phase-specific TBD items

## Summary

This file is the working source of truth for the KuraLife 設計書 workflow. It records decisions already confirmed by the project proposal and the team, separates unresolved decisions by the 設計書 where they are needed, and defines when Codex must remind the team about those decisions.

This file does not replace the official 企画書 and does not authorize implementation by itself. The official proposal remains the source for product scope; this file records the confirmed technical choices and the working rules for creating the design documents consistently.

## Status labels

- `CONFIRMED`: confirmed by the official 企画書 or by an explicit team decision.
- `PROPOSED`: a design suggestion that still needs team confirmation.
- `TBD`: not decided yet. Do not silently choose it as if it were approved.
- `OUT OF SCOPE`: not part of the current MVP.

## Source priority

1. Official KuraLife 企画書.
2. School-provided 設計書 templates and submission requirements.
3. Explicit decisions recorded in this file or in an approved decision record.
4. Design proposals made during the current 設計書 work.

When sources conflict, record the conflict and mark it `TBD`. Do not silently select one option.

## Confirmed project baseline

### Product scope

- `CONFIRMED`: KuraLife is a smartphone application for foreign residents living in Japan.
- `CONFIRMED`: The primary frontend is React Native.
- `CONFIRMED`: Next.js Web is an optional extension only if time remains after the smartphone MVP.
- `CONFIRMED`: The MVP includes document photography, image-quality checking, AI analysis and explanation, document classification, importance assessment, simple Japanese or selected-language explanation, AI extraction of tasks/deadlines/amounts, user review and correction, selective ToDo saving, ToDo progress management, deadline notifications, dashboard, optional invoice-image saving, and monthly payment-history management.
- `CONFIRMED`: A single document may produce multiple candidate ToDos. The user must be able to select and save each ToDo individually.
- `CONFIRMED`: AI results and the complete original document are not stored by default.
- `CONFIRMED`: Only user-confirmed ToDo information is persistently stored by default.
- `CONFIRMED`: Invoice images are stored only when the user explicitly chooses to save them.
- `CONFIRMED`: Completion status and payment history are stored according to the approved data design.
- `CONFIRMED`: A user marking a payment task complete is not proof that a bank or billing company confirmed the payment.

### Technology decisions

- `CONFIRMED`: Mobile frontend: React Native.
- `CONFIRMED`: Backend: Laravel.
- `CONFIRMED`: Database: PostgreSQL provided by Supabase.
- `CONFIRMED`: Backend deployment target: AWS EC2.
- `CONFIRMED`: AWS infrastructure deployment: CloudFormation.
- `CONFIRMED`: User authentication and registration are included.
- `TBD`: Exact Laravel authentication package and token/session strategy.
- `TBD`: AI provider and model.
- `TBD`: Object storage choice for user-selected invoice images.
- `TBD`: Queue, scheduler, cache, monitoring, backup, and secret-management services.

### Data semantics that must remain explicit

Payment-related data must distinguish all of the following fields when they apply:

- Month in which the charge applies: `billing_month`.
- Invoice issue date: `issued_at`.
- Payment deadline: `due_at`.
- Date the user marks payment complete: `paid_at`.
- Payment state: `unpaid`, `paid_by_user`, or `unconfirmed`.

The application must not infer a bank-confirmed payment from `paid_by_user`.

## Document-code system

Document IDs use the following structure:

```text
KRL-[DOCUMENT_TYPE]-[NUMBER]
```

Examples:

```text
KRL-FL-001    Function list
KRL-BF-001    Business flow
KRL-SF-001    Screen flow
KRL-BS-001    Basic design
KRL-TD-001    Table definition
KRL-API-001   API/interface design
KRL-AI-001    AI contract
KRL-TS-001    Test specification
KRL-ADR-001   Architecture or technical decision record
```

Traceability IDs remain simple:

```text
FR-001    Functional requirement
US-001    User story or use case
AC-001    Acceptance criterion
SCR-001   Screen
API-001   API
TBL-001   Table or logical entity
TC-001    Test case
```

The required traceability direction is:

```text
Requirement -> User Flow -> Screen -> API -> Data -> Test Case
```

Every `FR-xxx` must have a unique ID and a status. `TBD` requirements must remain visibly marked until confirmed.

## School template policy

Use the school templates as the primary editable artifacts and preserve their sheets, merged cells, formulas, drawings, sample layout, and existing formatting unless a change is necessary for KuraLife content.

Current mapping:

| Design need | Primary template | Policy |
|---|---|---|
| Function requirements | `school_templates/機能一覧テンプレート2(サンプル).xlsx` or `機能一覧表テンプレート(サンプル).xlsx` | Choose one only; the final choice is `TBD`. |
| Business flow | `school_templates/業務フローテンプレート(サンプル).xlsx` | Use for the end-to-end user business process. |
| Screen flow | `school_templates/画面フローテンプレート(サンプル).xlsx` | Use for screen transitions and error branches. |
| Screen layout | `school_templates/画面レイアウトテンプレート(サンプル).xlsx` | Use for visual layout per screen. |
| Basic design | `school_templates/基本設計書テンプレート(サンプル).xlsx` | Use as the main screen/function design workbook. |
| API | `school_templates/07_API兼インターフェース設計書(WebAPI).xlsx` | Use for API list and input/output parameters. |
| Database | `school_templates/テーブル定義書テンプレート.xlsx` | Use only after the logical data model is approved. |
| Sequence | `school_templates/シーケンス図テンプレート(サンプル).xlsx` | Use for the critical capture-to-ToDo flow and selected exception flows. |
| Test | `school_templates/テスト仕様書テンプレート(サンプル).xlsx` | Use for functional and exception test cases. |
| Project plan | `school_templates/WBSテンプレート(サンプル).xlsx` | Use for work breakdown, ownership, and schedule. |

The Android basic-design workbook is a reference for structure only. It contains another application's screen names and sample content, so it must not be copied as KuraLife requirements.

## Design documents and phase ownership

### Phase 0 - Source and template check

Primary documents:

- `KRL-INV-001`: template inventory and mapping.
- `KRL-ADR-001`: decision log.

Decisions to request here:

- `TBD`: Which of the two near-duplicate `機能一覧` templates is required by the school.
- `TBD`: Which school documents are mandatory for submission.
- `TBD`: Whether the existing PDF 企画書 is sufficient or an editable school template must also be submitted.

Do not start filling design sheets until the selected template set is known.

### Phase 1 - Requirements and function design

Primary documents:

- `KRL-FL-001`: function list.
- `KRL-REQ-001`: requirements, MVP boundary, acceptance criteria, and traceability.

Decisions to request here:

- `TBD`: MVP document categories used for the first working demo.
- `TBD`: MVP explanation languages.
- `TBD`: exact user/account lifecycle, including logout and account deletion behavior.
- `TBD`: exact definition of importance levels and who may change them.
- `TBD`: acceptance criteria for AI extraction, ToDo saving, payment history, and notifications.

The requirements phase must explicitly keep the following out of scope: Next.js Web, 対応漏れチェック, 関連書類チェック, Procedure Flow, and AI Follow-up Detection.

### Phase 2 - Business and screen flow

Primary documents:

- `KRL-BF-001`: business flow.
- `KRL-SF-001`: screen flow.

Decisions to request here:

- `TBD`: Behavior when camera permission is denied.
- `TBD`: Behavior for blurry, dark, tilted, reflective, or partial images.
- `TBD`: Whether multi-page documents are supported in the MVP.
- `TBD`: Behavior when the user closes the app before saving a ToDo.
- `TBD`: Behavior for network loss and AI timeout.
- `TBD`: Whether one AI analysis may be retried and how retry affects temporary data.
- `TBD`: Exact flow for selecting some ToDos and rejecting others.
- `TBD`: Exact flow for invoice-image save failure.

Every exception must have an observable user-facing result and a safe recovery action.

### Phase 3 - Screen specification and wireframe

Primary documents:

- `KRL-BS-001`: basic design.
- `KRL-UL-001`: screen layout.

Decisions to request here:

- `TBD`: Final screen list and screen IDs.
- `TBD`: Empty, loading, error, retry, and permission states for every screen.
- `TBD`: Exact wording for unknown values and AI uncertainty.
- `TBD`: How selected languages are chosen and changed.
- `TBD`: Notification settings screen and reminder controls.
- `TBD`: Accessibility and localization rules for long translated text.

Every screen must link to at least one `FR-xxx` and one flow transition.

### Phase 4 - Logical data model and data lifecycle

Primary document:

- `KRL-DATA-001`: logical entities, relationships, lifecycle, privacy, cache, logs, deletion, and access control.

Decisions to request here:

- `TBD`: Final logical entities and relationships.
- `TBD`: Whether a minimal document reference is needed without retaining the full document.
- `TBD`: Lifetime and deletion point for camera images, AI input, AI output, cache, and logs.
- `TBD`: Whether user-confirmed AI fields require provenance or source snippets.
- `TBD`: Account deletion cascade.
- `TBD`: Relationship between a document-processing session, multiple ToDos, invoice image, payment record, and task history.
- `TBD`: Recurring payment identity and month uniqueness rules.
- `TBD`: Supabase access boundary and which operations may use service credentials.

No permanent `documents`, `document_images`, or `ai_analysis_sessions` table may be added without a documented business reason.

### Phase 5 - System architecture and technology decisions

Primary document:

- `KRL-ADR-001`: architecture and technical decisions.

Confirmed architecture direction:

```text
React Native mobile app -> Laravel backend on AWS EC2 -> Supabase PostgreSQL
                                      |
                                      -> AI provider [TBD]
                                      -> invoice-image storage [TBD]
```

Infrastructure decisions to request here:

- `TBD`: EC2 instance shape, OS, PHP version, web server, and process manager.
- `TBD`: CloudFormation stack boundaries and parameters.
- `TBD`: Network design, security groups, TLS termination, and allowed outbound traffic.
- `TBD`: Secret storage and rotation.
- `TBD`: Queue and scheduler implementation for notifications and AI jobs.
- `TBD`: Object storage and signed URL strategy for user-selected invoice images.
- `TBD`: Logging, monitoring, backup, restore, and deployment rollback.

### Phase 6 - Physical database, API, AI, notification, and security design

Primary documents:

- `KRL-TD-001`: PostgreSQL physical table definition.
- `KRL-API-001`: Laravel API/interface design.
- `KRL-AI-001`: AI contract.
- Relevant sections of `KRL-BS-001` and `KRL-DATA-001`: notification and security.

API decisions to request here:

- `TBD`: Authentication mechanism, token/session lifetime, refresh behavior, and logout invalidation.
- `TBD`: Endpoint names, request/response format, error format, and status codes.
- `TBD`: Upload size/type limits and multi-page request format.
- `TBD`: Idempotency and retry behavior for AI analysis and ToDo saving.
- `TBD`: Pagination and sorting for ToDo and payment history.

AI decisions to request here:

- `TBD`: Provider, model, region, retention policy, and terms for submitted images.
- `TBD`: Input schema and output JSON schema.
- `TBD`: Classification values and importance values.
- `TBD`: Difference between extracted facts and AI inference.
- `TBD`: Representation of unknown dates, amounts, and actions.
- `TBD`: Validation before display and confirmation before persistence.
- `TBD`: Handling malformed JSON, unsupported documents, low confidence, timeout, and provider errors.

Notification decisions to request here:

- `TBD`: Local notification or server push.
- `TBD`: Default reminder timings.
- `TBD`: Time zone and due-date boundary.
- `TBD`: Behavior after a task is completed, edited, or overdue.

Physical table design must distinguish `billing_month`, `issued_at`, `due_at`, `paid_at`, and payment state. Database constraints must prevent invalid combinations where practical.

### Phase 7 - Test, evaluation, and deployment

Primary documents:

- `KRL-TS-001`: test specification.
- `KRL-EVAL-001`: evaluation plan, either as a section in the test workbook or a small Markdown companion.
- `KRL-WBS-001`: final schedule and release tasks.

Decisions to request here:

- `TBD`: Test document set and anonymization rules.
- `TBD`: AI accuracy measures and acceptable threshold.
- `TBD`: Image-quality test matrix.
- `TBD`: Usability comparison method against a general AI chat plus separate task management.
- `TBD`: Test devices and supported OS versions.
- `TBD`: AWS deployment environment and release acceptance criteria.
- `TBD`: Backup restore test and privacy deletion test.

## Exception baseline for MVP

Until a more specific decision is approved in the relevant 設計書, use these safe defaults as `PROPOSED`, not as confirmed requirements:

- Camera permission denied: explain the required permission and provide a retry path; do not continue to AI.
- Low-quality image: show the detected problem and request retake; do not send automatically.
- Missing date or amount: show `unknown` or `未確認`; never invent a value.
- Malformed AI response: treat analysis as failed, keep no unconfirmed ToDo, and offer retry.
- User edits result: save only the edited value after explicit confirmation.
- User rejects a ToDo: do not persist that ToDo.
- Multiple ToDos: show each candidate separately with an individual selection control.
- Network timeout: show retry and preserve only the minimum temporary state needed for that retry.
- User closes before saving: discard unconfirmed AI/ToDo data unless a later decision explicitly approves temporary recovery.
- Payment completion: record user confirmation only; do not label it as external verification.

These defaults must be reviewed during `KRL-BF-001`, `KRL-SF-001`, and `KRL-AI-001`.

## Team ownership

| Role | Main responsibility | Primary design documents |
|---|---|---|
| Member 1 | Requirements, scope, traceability, WBS | `KRL-FL`, `KRL-REQ`, `KRL-WBS` |
| Member 2 | UX, business flow, screen flow, layout | `KRL-BF`, `KRL-SF`, `KRL-BS`, `KRL-UL` |
| Member 3 | AI integration and image quality | `KRL-AI` and image-processing sections |
| Member 4 | Laravel backend, API, EC2, CloudFormation | `KRL-API`, architecture sections, deployment |
| Member 5 | Logical/physical data and privacy | `KRL-DATA`, `KRL-TD` |
| Member 6 | Testing, evaluation, integration review | `KRL-TS`, `KRL-EVAL`, release verification |

The team has six members but seven concern areas were listed in the proposal. Treat image processing as part of the AI role and infrastructure as part of the backend/deployment role unless the team decides otherwise.

## Working rule for future 設計書 sessions

At the start of each 設計書 task:

1. Read this baseline file.
2. Identify the phase and document being designed.
3. Remind the team only about the `TBD` items listed for that phase.
4. Do not reopen unrelated decisions unless new evidence creates a conflict.
5. Record newly confirmed decisions in this file with date and source.
6. Update the traceability links before marking the 設計書 complete.

The team will work one 設計書 at a time. Do not attempt to resolve every `TBD` in advance.

## References

- [Asia Unity one-sheet proposal](kikakusho/Asia%20Unity_%E3%83%AF%E3%83%B3%E3%82%B7%E3%83%BC%E3%83%88%E4%BC%81%E7%94%BB%E6%9B%B8.pdf)
- [KuraLife project proposal](kikakusho/KuraLife.pdf)
- [School templates](school_templates/)
- [Existing WBS pointer](ASIA_UNITY_WBS.txt)

## Status

Draft baseline - confirmed technical decisions recorded on 2026-10-28. Update this file whenever the team approves a new architecture, scope, data, API, AI, or deployment decision.
