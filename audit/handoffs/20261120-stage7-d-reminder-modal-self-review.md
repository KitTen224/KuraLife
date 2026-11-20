# Handoff: Stage 7-D per-ToDo reminder settings modal

## Scope and source

- Objective: allow editing one saved ToDo's notification opt-in and lead days from its row.
- Confirmed inputs: Stage 7-D plan supplied by the user; `sekkeisho/KRL-API-001-api-design.md` v0.20 §6.2; `KRL-UL-001` v1.13; `KRL-SF-002` v2.6; `KRL-TS-001` v1.12.
- Readiness: mobile UI against the existing typed `PATCH /todos/{id}` contract. No backend, provider, Profile, or OS permission changes.
- The coordinator run `20261120-102118-stage7-d-reminder-modal-review-20e0f1` timed out before completing its review rounds. On the user's explicit instruction, this batch was completed with Codex self-review and local checks; Antigravity was not called. This record does not represent an Antigravity review or coordinator `VERIFIED` status.

## Implementation

- `mobile/src/screens/TodoScreen.tsx`: per-row Reminder settings button and modal for the selected ToDo; reads its stored enabled/lead-day values, saves only that ToDo via `api.todos.update`, refreshes the list on success, and keeps the draft open with an error on failure.
- `mobile/src/notifications/todoReminderSettings.ts` and `.test.ts`: `[1,3,7]` options, `[3,1]` fallback, one-to-two selection constraint, notification-only payload builder, and focused unit tests.
- `sekkeisho/KRL-UL-001-screen-layout.md`: v1.13 → v1.14.
- `sekkeisho/KRL-SF-002-screen-flow.md`: v2.6 → v2.7.
- `sekkeisho/KRL-TS-001-test-specification.md`: v1.12 → v1.13, adding TC-TODO-018.
- No other dirty files were copied from the timed-out worktree.

## Self-review and checks

- Confirmed the modal is bound to `reminderTodo.todo_id`; the payload contains only `notification: { enabled, lead_days }`.
- Confirmed selected days remain one or two values from `[1,3,7]`; fallback is `[3,1]`; scheduled time is described as fixed `09:00 JST`.
- Confirmed the modal does not read or mutate Profile master-switch or OS permission state.
- Confirmed the three sekkeisho documents have matching frontmatter and metadata-table versions and dated revision-history entries. These are self-reviewed only; no independent Antigravity closure is claimed.
- `cmd.exe /c npm --prefix mobile test -- --runInBand src/notifications/todoReminderSettings.test.ts`: 1 suite, 7 tests passed, exit 0.
- `cmd.exe /c npm --prefix mobile run typecheck`: passed, exit 0.
- `git diff --check`: passed, exit 0.
- PDF artifacts: `STALE / NOT UPDATED`.
- Rendered UI and device interaction: `NOT RUN`; user may test the app flow.

## Status

- Code and Markdown updates are in the shared main checkout, verified against the isolated worktree by SHA256.
- Local implementation checks: `PASS`.
- Independent Antigravity review / coordinator status: `NOT RUN` per user instruction; the timed-out run remains isolated and retains its `TIMEOUT` status.
- Rendered/device QA: `NOT RUN`.
