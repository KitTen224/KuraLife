---
date: 2026-11-13
category: analysis
tags: [kuralife, stage6, real-ai, privacy, transient-data, purge, react-native, laravel]
last_updated: 2026-11-13
confidence: high
related_skills: [kuralife-task-from-sekkeisho, debug-workflow.md]
---

# How will KuraLife complete the Stage 6 real-AI document flow before Payment UX?

# Summary

This plan closes the KuraLife Stage 6 vertical slice before starting Payment navigation work. The target flow is Check and send → in-screen AI processing overlay → AI explanation → either save confirmed tasks or discard and purge transient analysis data.

The plan keeps local AI testing unrestricted, fixes the Gemini model contract at `gemini-3.5-flash-lite`, removes the separate retry block from the UI, and treats the five-minute TTL as a safety fallback rather than the normal retention path.

# Important Details

### Decisions confirmed for this task

- **Quota:** Defer enforcement during the current local/device testing period. Do not block repeated tests. Quota remains a later production-readiness gate.
- **Model:** Use `gemini-3.5-flash-lite`. Update the AI contract and test/config references before implementation is handed off.
- **Retry UI:** Keep one technical retry opportunity, but do not render a separate retry card. The primary button changes from `Send AI Review` to `Retry AI`, and the error appears immediately above it.
- **Processing UI:** Do not navigate to a blank processing screen. Keep `SCR-DOC-002` visible under a dimmed modal/overlay while the upload, queue polling and provider request are active.
- **Close without save:** Closing the AI explanation or discarding the candidate draft calls server cleanup and removes transient analysis data immediately.
- **Save success:** Save the selected Goal/Subtask/ToDo/Payment transaction first. Purge the analysis session only after the durable save succeeds.
- **Cancel:** Cancel is best-effort while a provider request is in flight. Queued work must be stopped before provider execution; an already-running provider call may finish, but its result must be discarded after the session is marked cancelled.
- **TTL fallback:** Keep the five-minute server expiry. It is the recovery path for app termination, network loss or cleanup failure, not the intended retention period.
- **Scope order:** Finish this Real AI/Privacy flow before Payment navigation. Payment backend/API remains Stage 3 scope and is not changed by this plan.

### Source trace

| Requirement | Screen / flow | API / data | Test evidence to add or refresh |
|---|---|---|---|
| Stage 6 Real AI + Privacy | `SCR-DOC-002` → `SCR-AI-001` | `API-DOC-001/002`, queue job, `analysis_sessions`, `analysis_pages`, `analysis_candidates` | `AnalysisSessionTest`, provider/parser tests, mobile analysis tests |
| Retry after provider error | `SCR-DOC-002` inline error + one primary action | `API-DOC-003` or equivalent same-session retry | retry count, duplicate prevention, retry exhaustion |
| Close before durable save | AI explanation / Candidate Review close | `API-DOC-004`, transient cleanup service | `TC-SEC-005`, privacy purge tests |
| Save confirmed tasks | Candidate Review → ToDo list/Home | `API-TODO-001`, `task_plans`, `todos`, Payment transaction | idempotent save and cleanup-after-commit tests |
| Privacy gate | Check and send Privacy Review | server validation before queue/provider | required/blocked requests never reach provider |

Primary sources: [IMPLEMENTATION_ROADMAP.md](../../IMPLEMENTATION_ROADMAP.md), [KRL-AI-001](../../../sekkeisho/KRL-AI-001-ai-contract.md), [KRL-API-001](../../../sekkeisho/KRL-API-001-api-design.md), [KRL-SF-001](../../../sekkeisho/KRL-SF-001-screen-list-v0.2.md), [KRL-TS-001](../../../sekkeisho/KRL-TS-001-test-specification.md).

### Planned batches

#### Batch 0 — Contract and source alignment

- Update the model decision from `gemini-3.8-flash` to `gemini-3.5-flash-lite` in the relevant sekkeisho and test references.
- Record the local-test quota exception without silently converting the production quota requirement into `OUT OF SCOPE`.
- Align the API/UI wording for the single inline retry action.
- Define the transient lifecycle: `queued/analyzing/result/error` can end by `cancelled`, `saved-and-purged`, or `expired-and-purged`.
- Keep full translation, quota enforcement and Payment navigation outside this implementation batch.

#### Batch 1 — Check and send overlay flow

- Move the asynchronous analysis submission/polling state into the Check and send flow or a reusable hook.
- Keep the Check and send screen mounted.
- Render a dimmed overlay with a loading card while AI processing is active.
- Disable page edits and duplicate submission while the overlay is visible.
- On success, close the overlay and navigate to the AI explanation/result view.
- On failure, close the overlay, preserve the captured pages, show the safe error above the primary action and change that action to `Retry AI`.
- Remove the separate `Retry AI Review` / `Keep editing` block.

#### Batch 2 — Retry and cancellation contract

- Add or complete the same-session retry endpoint defined by `API-DOC-003`, limited to one retry.
- If failure occurs before a server session exists, submit the same pages as a new client batch with duplicate protection.
- If failure occurs after a session exists, retry that session rather than creating an uncontrolled duplicate.
- Add owner-checked cancel/discard behavior for queued, analyzing, result and error sessions.
- Do not promise immediate cancellation of an already-running external Gemini request; discard its late result safely.

#### Batch 3 — Immediate transient cleanup

- Implement one idempotent cleanup service for analysis pages, provider result, candidates and temporary storage objects.
- Close without saving: cancel/discard the session and purge immediately.
- Cancel during processing: mark cancelled and purge; the worker must re-check terminal state before and after provider execution.
- Save Task: commit durable ToDo/Goal/Subtask/Payment data first, then purge the transient analysis session after commit.
- On save failure or an uncertain network result, retain the transient session until the user can retry or the TTL fallback runs.
- Keep explicitly user-saved invoice images separate from the AI upload object; do not retain the AI upload by default.

#### Batch 4 — Server fallback and worker operation

- Add the server-side expiry purge command/job so cleanup still runs when the mobile app is killed.
- Ensure the queue worker is a durable local Compose service or is clearly supervised by the local runbook.
- Verify that a worker sees `cancelled`/`expired` before calling Gemini and drops a late provider result.
- Verify storage-delete failure is retryable and does not expose raw document data in logs.

#### Batch 5 — Verification and handoff

- Run focused backend feature/unit tests for privacy rejection, upload ownership, retry, cancel, save idempotency, cleanup and expiry.
- Run mobile typecheck and focused tests for overlay, error/retry state, duplicate-send protection and result navigation.
- Run `git diff --check` and PHP syntax checks.
- Use the anonymized sample document for a real local integration smoke test.
- User performs the final physical-device AI/provider check; this remains separate from host-side tests.
- Record any unrun device/provider evaluation as `NOT RUN`, not `PASS`.

### Acceptance criteria

1. Check and send never navigates to a blank processing page during normal AI submission.
2. The processing overlay prevents duplicate sends and page mutation while active.
3. A provider or polling error returns to Check and send with a safe error above one `Retry AI` button.
4. The retry action does not create uncontrolled duplicate active sessions and is limited to one technical retry.
5. Privacy `required` and `blocked` requests are rejected before queue/provider execution.
6. Closing the explanation without saving removes transient images, result and candidates immediately when the server is reachable.
7. Successful Task save removes transient analysis data only after the durable save transaction succeeds.
8. Failed or uncertain Task save keeps enough transient state for a safe retry and does not create duplicate ToDos.
9. Cancelled or expired sessions cannot return transient result data, and a late worker result is discarded.
10. If the app or worker stops unexpectedly, the five-minute TTL purge removes the remaining transient data.
11. Raw images, raw prompts, raw provider responses, tokens and secrets are absent from logs and mobile diagnostics.
12. Local tests are not blocked by quota enforcement.

### Explicitly not in this task

- Payment tab/navigation or Payment screen extraction.
- Production quota enforcement and provider billing limits.
- Full translation on-demand flow unless the current result UI requires it to complete the send/result slice.
- Automatic PII detector/redaction policy; current manual Privacy Review remains the accepted boundary.
- Cloud deployment, Supabase private Storage and production scheduler hardening.

### Current evidence and limitations

- The debug report records a user-confirmed Android happy path, focused mobile/backend checks, API health and provider probe success.
- The full `AnalysisSessionTest` suite was not rerun after the fixture correction in that report.
- Current source has upload/show analysis routes and a queue job, but no complete cancel/discard route, retry route, quota enforcement or server purge implementation.
- The current Compose setup does not provide a durable queue-worker service; the worker has been started manually during local testing.
- These facts make the implementation gate **CONDITIONAL** for the cleanup/operational batches. The plan itself is not implementation or acceptance evidence.

# Commands / Config

Planned verification commands after implementation:

```powershell
docker compose -f backend/compose.yaml exec -T app php artisan test --filter=AnalysisSessionTest
docker compose -f backend/compose.yaml exec -T app php artisan test --filter=GeminiDocumentAnalyzerTest
docker compose -f backend/compose.yaml exec -T app php -l app/Http/Controllers/Api/V1/AnalysisSessionController.php
git diff --check
```

Local test configuration decision:

```dotenv
GEMINI_MODEL_ID=gemini-3.5-flash-lite
# Quota enforcement is intentionally deferred for local/device testing.
```

# Notes

- Immediate deletion is the normal path; five-minute expiry is the safety net for crashes, offline devices and cleanup failures.
- A provider request already in flight cannot always be cancelled at the network level. The security guarantee is that a cancelled late result is not persisted or returned.
- Durable ToDo/Payment data is not part of transient analysis cleanup.
- Any future change to the confirmed Payment navigation decision must be handled as a separate UX/design task before implementation.

# Related Technologies

- **Mobile:** Expo SDK 58, React Native 0.88, React Navigation
- **Backend:** Laravel/PHP in Docker, Laravel queue, PostgreSQL
- **Provider:** Gemini API, `gemini-3.5-flash-lite`, `kuralife-ai-result-v2`
- **Environment:** Windows PowerShell, Expo Go, Android device/emulator

# References

- [Check-and-send AI debug report](../debug/2026-11-13_check-and-send-ai-analysis.md)
- [Stage 6 real-analysis debug note](../debug/2026-11-13-stage6-real-analysis.md)
- [Implementation roadmap](../../IMPLEMENTATION_ROADMAP.md)
- [AI contract](../../../sekkeisho/KRL-AI-001-ai-contract.md)
- [API design](../../../sekkeisho/KRL-API-001-api-design.md)
- [Screen list](../../../sekkeisho/KRL-SF-001-screen-list-v0.2.md)
- [Test specification](../../../sekkeisho/KRL-TS-001-test-specification.md)
- [Implementation readiness plan](../../../audit/implementation-readiness-plan.md)

# Status

Draft — user-confirmed implementation plan; code implementation and independent verification are not yet complete.
