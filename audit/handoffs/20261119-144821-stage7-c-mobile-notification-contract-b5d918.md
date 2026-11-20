# Agent handoff — 20261119-144821-stage7-c-mobile-notification-contract-b5d918

- Task: ﻿Stage 7-C batch: wire the existing per-ToDo notification API contract into the mobile API client.

Source trace (authoritative Markdown):
- `sekkeisho/KRL-API-001-api-design.md` v0.20, API-TODO-NOTIF-001 / API-TASK-PLAN-NOTIF-001 (§5 rows 128-129; §5.3 lines 235-241): optional `notification` request object `{ enabled: boolean, lead_days?: [1|3|7, ...] }` on manual ToDo create, ToDo update, and Task Plan create; Todo/Task Plan responses include `{ enabled, lead_days, time: "09:00", timezone: "Asia/Tokyo" }`. Disabled is per-ToDo and does not change the app master switch. Task Plan applies one object to Goal and selected Subtasks atomically.
- `sekkeisho/KRL-TS-001-test-specification.md` v1.10, TC-NOT-008 and TC-NOT-009 (§10): per-ToDo opt-in response/settings and Task Plan combo contract.
- `sekkeisho/KRL-TD-001-table-definition.md` v1.6, §4.2 `todo_notification_rules`: supported offsets are 1/3/7 and are explicitly separate from Profile App setting.
- Gate: `audit/implementation-readiness-plan.md` §1-2 permits notification mock/client contract work under CONDITIONAL; no real FCM/APNs delivery.

Current evidence: Backend `TodoController` and `TaskPlanController` accept the notification object; `TodoPresenter` includes the response summary; `TodoNotificationTest` covers individual opt-in/update and Task Plan combo/idempotency. Mobile `Todo` currently omits the response field, and `api.todos.create`, `api.todos.update`, and `api.taskPlans.create` do not type/forward the request object.

Implement this narrow API-client batch:
1. Add mobile request/response TypeScript types matching the confirmed contract.
2. Add optional `notification` input to manual ToDo create, ToDo update, and Task Plan create API methods; preserve omission semantics and existing Idempotency-Key behavior.
3. Extend `mobile/src/api/client.test.ts` to assert all three request shapes and typed response summaries, with enabled/disabled and `[7,1]` examples.
4. Do not change screen UI, backend, provider/native configuration, design documents, or app-level `NotificationSettings` behavior.

Allowed files: `mobile/src/api/contracts.ts`, `mobile/src/api/client.ts`, `mobile/src/api/client.test.ts` only.

Checks: `cmd.exe /c npm --prefix mobile test -- --runInBand src/api/client.test.ts`; `cmd.exe /c npm --prefix mobile run typecheck`; automatic `git diff --check`. No network install; if the isolated worktree lacks dependencies, use existing local dependencies via offline setup or report the environment blocker without changing the lockfile.

Reversible technical assumptions: encode the request's maximum-two offsets as a TypeScript union array but leave count enforcement to the already confirmed server contract; model fixed response time/timezone as strings for forward-compatible parsing. No 設計書 changes expected.
- Status: `VERIFIED`
- Mode: `reviewed`
- Docker access: `standard sandbox (workspace-write)`
- Worktree: `C:\Sites\kuralife-agent-worktrees\20261119-144821-stage7-c-mobile-notification-contract-b5d918`
- Branch: `agents/20261119-144821-stage7-c-mobile-notification-contract-b5d918`

- Base HEAD: `483094fd691b09caccfb89f3acf092e68afe6144`
- Pre-existing changes copied from source:
  - `tools/agent_orchestrator.py`
  - `tools/test_agent_orchestrator.py`

- Overlay mode: `declared`
- Pre-existing changes not overlaid:
  - `backend/src/routes/console.php`
  - `mobile/src/notifications/device.test.ts`
  - `audit/handoffs/20261119-141357-stage7-b4b-sync-tests-bf677c.md`
  - `backend/src/tests/Feature/NotificationDispatchScheduleTest.php`
  - `docs/invoices.jpg`

- Allowed paths: `['mobile/src/api/contracts.ts', 'mobile/src/api/client.ts', 'mobile/src/api/client.test.ts']`
- Coordinator checks: `['cmd.exe /c npm --prefix mobile test -- --runInBand src/api/client.test.ts', 'cmd.exe /c npm --prefix mobile run typecheck']`

Reports below are CLI outputs. Check the run logs for process evidence.

## Codex — Proposal / Implementation (round 1)

```json
{
  "summary": "Implemented Stage 7-C per-ToDo notification types and API forwarding in the three allowed mobile files. Requested Jest and TypeScript checks are blocked because dependencies are unavailable in this worktree.",
  "status": "blocked",
  "evidence": "Source trace: sekkeisho/KRL-API-001-api-design.md v0.20, API-TODO-NOTIF-001 / API-TASK-PLAN-NOTIF-001 (§5 rows 128–129; §5.3 lines 235–241); sekkeisho/KRL-TS-001-test-specification.md v1.10, TC-NOT-008/009; sekkeisho/KRL-TD-001-table-definition.md v1.6 §4.2. Added request and response types, exposed the response summary on Todo, and forwarded optional notification inputs for ToDo create/update and Task Plan create. Tests cover enabled/disabled settings, [7,1], response summaries, omission, and existing idempotency headers. Only the three declared mobile files were changed by this task; pre-existing changes in tools/agent_orchestrator.py and tools/test_agent_orchestrator.py were left untouched.",
  "tests": [
    "BLOCKED: cmd.exe /c npm --prefix mobile test -- --runInBand src/api/client.test.ts — jest was not recognized; no mobile or root local Jest binary exists.",
    "BLOCKED: cmd.exe /c npm --prefix mobile run typecheck — tsc was not recognized; no mobile or root local TypeScript binary exists.",
    "PASS: git diff --check (exit code 0)."
  ],
  "decision_request": "",
  "findings": [],
  "responses": [],
  "results": [
    {
      "id": "client_test",
      "status": "blocked",
      "evidence": "Command could not start Jest because dependencies are absent in the isolated worktree; no local Jest binary was found."
    },
    {
      "id": "typecheck",
      "status": "blocked",
      "evidence": "Command could not start TypeScript because dependencies are absent in the isolated worktree; no local tsc binary was found."
    },
    {
      "id": "diff_check",
      "status": "verified_closed",
      "evidence": "git diff --check exited 0."
    }
  ],
  "design_changes": [],
  "design_reviews": []
}
```

## Codex — Proposal / Implementation (round 2)

```json
{
  "summary": "Implemented the Stage 7-C mobile per-ToDo notification API contract in the three allowed files.",
  "status": "done",
  "evidence": "Proposal/source basis: sekkeisho/KRL-API-001-api-design.md v0.20, API-TODO-NOTIF-001 and API-TASK-PLAN-NOTIF-001 (§5 rows 128–129; §5.3 lines 235–241); sekkeisho/KRL-TS-001-test-specification.md v1.10, TC-NOT-008/009 (§10); sekkeisho/KRL-TD-001-table-definition.md v1.6, §4.2. Added typed request and response summaries, exposed the response summary on Todo, and forwarded optional notification input for ToDo create/update and Task Plan create. The tests cover enabled and disabled settings, [7,1], response summaries, omitted notification fields on all three methods, and preserved idempotency keys for create operations. Only the three declared mobile files were changed for this task. Existing changes in tools/agent_orchestrator.py, tools/test_agent_orchestrator.py, and the coordinator-generated handoff were left untouched. No 設計書 changes were needed. Memory context used: Stage 7 checkpoint distinguishes client/mock work from real provider delivery.\n",
  "tests": [
    "PASS: cmd.exe /c npm --prefix mobile test -- --runInBand src/api/client.test.ts — 1 suite, 10 tests passed.",
    "PASS: cmd.exe /c npm --prefix mobile run typecheck.",
    "PASS: git diff --check."
  ],
  "decision_request": "",
  "findings": [],
  "responses": [],
  "results": [
    {
      "id": "client_test",
      "status": "verified_closed",
      "evidence": "Focused API client test suite passed: 10 tests."
    },
    {
      "id": "typecheck",
      "status": "verified_closed",
      "evidence": "Mobile TypeScript check completed with exit code 0."
    },
    {
      "id": "diff_check",
      "status": "verified_closed",
      "evidence": "git diff --check completed with exit code 0."
    }
  ],
  "design_changes": [],
  "design_reviews": []
}
```

## Antigravity — Challenge (round 2)

```json
{
  "decision_request": "",
  "design_changes": [],
  "design_reviews": [],
  "evidence": "Independently reviewed mobile/src/api/contracts.ts, mobile/src/api/client.ts, and mobile/src/api/client.test.ts against sekkeisho/KRL-API-001-api-design.md v0.20 (§5 rows 128-129, §6.2 lines 235-241), sekkeisho/KRL-TS-001-test-specification.md v1.10 (§10 TC-NOT-008/009), sekkeisho/KRL-TD-001-table-definition.md v1.6 (§4.4 line 124, §6 line 176), audit/implementation-readiness-plan.md (§1-2 CONDITIONAL gate for notification mock/contract work), and backend contract files (TodoController.php, TaskPlanController.php, TodoPresenter.php, TodoNotificationPreferenceService.php, TaskPlanPresenter.php, DashboardController.php, TodoNotificationTest.php). Verified: (1) TodoNotificationInput and TodoNotificationSummary in contracts.ts match the confirmed request/response contract and reversible assumptions, and Todo.notification is consistently present across TodoController, TaskPlanPresenter, and DashboardController via TodoPresenter::summary; (2) api.todos.create, api.todos.update, and api.taskPlans.create in client.ts type and forward optional notification while preserving JSON omission semantics and existing Idempotency-Key headers; (3) app-level NotificationSettings and api.notifications behavior are untouched; (4) no sekkeisho changes were reported or needed. Found one MINOR discrepancy in mobile/src/api/client.test.ts:127 where the disabled response fixture mocks lead_days: [] instead of the contract's default [3, 1]. Runtime tests, typecheck, and git diff --check could not be executed in this read-only Challenge turn and are marked NOT RUN.",
  "findings": [
    {
      "evidence": "Line 127 mocks the disabled PATCH /todos/42 response summary as { enabled: false, lead_days: [] as Array<1 | 3 | 7>, time: '09:00', timezone: 'Asia/Tokyo' }. However, sekkeisho/KRL-API-001-api-design.md v0.20 (§6.2 lines 237-239), sekkeisho/KRL-TS-001-test-specification.md v1.10 (§10 TC-NOT-008 line 201: 'OFFで有効行を消去する。Responseは09:00 JSTと[7,1]または既定[3,1]を返す。'), and backend/src/app/Support/TodoNotificationPreferenceService.php (lines 41-46: 'lead_days' => $leadDays !== [] ? $leadDays : self::DEFAULT_LEAD_DAYS where DEFAULT_LEAD_DAYS = [3, 1]) always return the default lead_days [3, 1] when enabled is false, never an empty array []. Line 157 of the same test file already uses lead_days: [3, 1] for enabled: false.",
      "expected": "Update disabledNotification at mobile/src/api/client.test.ts:127 to use lead_days: [3, 1] so the contract test fixture accurately reflects the confirmed disabled response summary from KRL-TS-001 TC-NOT-008 and TodoNotificationPreferenceService::summary().",
      "id": "F-001",
      "location": "mobile/src/api/client.test.ts:127",
      "severity": "MINOR"
    }
  ],
  "responses": [],
  "results": [],
  "status": "done",
  "summary": "Independent Challenge review of Stage 7-C mobile per-ToDo notification API contract wiring completed. Production types and client forwarding in mobile/src/api/contracts.ts and mobile/src/api/client.ts match KRL-API-001 v0.20, KRL-TS-001 v1.10, KRL-TD-001 v1.6, and the Laravel backend contract. Recorded one MINOR finding (F-001) in mobile/src/api/client.test.ts:127 where the mocked disabled response uses lead_days: [] instead of the confirmed default [3, 1]. Command checks were not executed in this read-only phase and are marked NOT RUN.",
  "tests": [
    "NOT RUN: cmd.exe /c npm --prefix mobile test -- --runInBand src/api/client.test.ts (read-only Challenge phase; not executed or independently observed).",
    "NOT RUN: cmd.exe /c npm --prefix mobile run typecheck (read-only Challenge phase; not executed or independently observed).",
    "NOT RUN: git diff --check (read-only Challenge phase; not executed or independently observed)."
  ]
}
```

## Codex — Rebuttal (round 2)

```json
{
  "summary": "Accepted and fixed F-001 in the allowed test file.",
  "status": "done",
  "evidence": "The disabled response fixture now uses lead_days [3,1], matching KRL-TS-001 TC-NOT-008 and the adjacent omission test. No design documents were changed. ",
  "tests": [
    "PASS: cmd.exe /c npm --prefix mobile test -- --runInBand src/api/client.test.ts — 1 suite, 10 tests passed.",
    "PASS: cmd.exe /c npm --prefix mobile run typecheck.",
    "PASS: git diff --check."
  ],
  "decision_request": "",
  "findings": [],
  "responses": [
    {
      "id": "F-001",
      "disposition": "ACCEPT",
      "evidence": "Updated mobile/src/api/client.test.ts:127 so disabledNotification uses lead_days: [3, 1]. This matches TC-NOT-008’s confirmed disabled summary default; the focused Jest suite and TypeScript check pass."
    }
  ],
  "results": [],
  "design_changes": [],
  "design_reviews": []
}
```

## Antigravity — Verification (round 2)

```json
{
  "decision_request": "",
  "design_changes": [],
  "design_reviews": [],
  "evidence": "Independently verified F-001 and the full Stage 7-C mobile API-client implementation by reading mobile/src/api/contracts.ts, mobile/src/api/client.ts, mobile/src/api/client.test.ts, sekkeisho/KRL-API-001-api-design.md v0.20 (§5 rows 128-129, §6.2 lines 235-241), sekkeisho/KRL-TS-001-test-specification.md v1.10 (§10 TC-NOT-008/009 lines 201-202), and backend/src/app/Support/TodoNotificationPreferenceService.php (lines 10-47). F-001 is closed: mobile/src/api/client.test.ts:127 now defines disabledNotification with lead_days: [3, 1] as Array<1 | 3 | 7>, matching KRL-TS-001 TC-NOT-008, TodoNotificationPreferenceService::summary(), and the adjacent omission test at line 157. Production contract types (TodoNotificationInput, TodoNotificationSummary, Todo.notification) and client forwarding (api.todos.create, api.todos.update, api.taskPlans.create) preserve omission semantics and Idempotency-Key headers without altering app-level NotificationSettings or api.notifications. No design documents were modified (design_changes/design_reviews empty). Coordinator checks reassessment: the declared Jest client suite (src/api/client.test.ts), mobile TypeScript check (npm --prefix mobile run typecheck), and git diff --check adequately cover the acceptance criteria for this static/mocked API-client contract batch (request serialization, omission, idempotency headers, response summary parsing, and mobile-wide type compatibility with required Todo.notification); live mobile-to-backend HTTP execution and real FCM/APNs delivery remain out of scope for this batch. Coordinator pre-Verification runs exited 0 for all three checks; Antigravity did not invoke commands directly in this read-only Verification turn, and the coordinator runs the declared post-Verification checks.",
  "findings": [],
  "responses": [],
  "results": [
    {
      "evidence": "Verified in mobile/src/api/client.test.ts:127 that disabledNotification was updated from lead_days: [] to lead_days: [3, 1] as Array<1 | 3 | 7> (with enabled: false, time: '09:00', timezone: 'Asia/Tokyo') and asserted at line 148 after PATCH /todos/42 with { notification: { enabled: false } }. This matches sekkeisho/KRL-TS-001-test-specification.md v1.10 (§10 TC-NOT-008 line 201), sekkeisho/KRL-API-001-api-design.md v0.20 (§6.2 lines 237-239), backend/src/app/Support/TodoNotificationPreferenceService.php (lines 10 and 41-46), and the omission test fixture at mobile/src/api/client.test.ts:157. Coordinator pre-Verification checks exited 0 for Jest client.test.ts, mobile typecheck, and git diff --check.",
      "id": "F-001",
      "status": "verified_closed"
    }
  ],
  "status": "verified",
  "summary": "Verification passed for Stage 7-C mobile per-ToDo notification API contract wiring. Finding F-001 is verified closed in mobile/src/api/client.test.ts:127, no design documents were changed, and coordinator pre-Verification checks (git diff --check, focused Jest client suite, and mobile typecheck) all passed with exit code 0.",
  "tests": [
    "PASS (coordinator pre-Verification exit_code 0; not directly executed by Antigravity in read-only Verification): git diff --check",
    "PASS (coordinator pre-Verification exit_code 0; not directly executed by Antigravity in read-only Verification; scheduled post-Verification): cmd.exe /c npm --prefix mobile test -- --runInBand src/api/client.test.ts",
    "PASS (coordinator pre-Verification exit_code 0; not directly executed by Antigravity in read-only Verification; scheduled post-Verification): cmd.exe /c npm --prefix mobile run typecheck",
    "NOT RUN (out of scope for Stage 7-C client contract batch): live mobile-to-backend integration and real FCM/APNs push delivery"
  ]
}
```

## Coordinator checks

```json
[
  {
    "argv": [
      "git",
      "diff",
      "--check"
    ],
    "exit_code": 0,
    "stdout": "check-01-stdout.txt",
    "stderr": "check-01-stderr.txt"
  },
  {
    "argv": [
      "cmd.exe",
      "/c",
      "npm",
      "--prefix",
      "mobile",
      "test",
      "--",
      "--runInBand",
      "src/api/client.test.ts"
    ],
    "exit_code": 0,
    "stdout": "check-02-stdout.txt",
    "stderr": "check-02-stderr.txt"
  },
  {
    "argv": [
      "cmd.exe",
      "/c",
      "npm",
      "--prefix",
      "mobile",
      "run",
      "typecheck"
    ],
    "exit_code": 0,
    "stdout": "check-03-stdout.txt",
    "stderr": "check-03-stderr.txt"
  }
]
```
