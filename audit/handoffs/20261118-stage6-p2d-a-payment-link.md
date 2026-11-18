# Handoff: Stage 6 P2D-A AI payment candidate linkage

## Scope

- Add an explicit `payment_detected` boolean to the Gemini candidate contract and transient `analysis_candidates` data.
- When a selected AI candidate is saved, create one linked unpaid `payment_record` in the same transaction.
- Cover standalone ToDo saves and Task Plan goal/subtask saves; do not infer or create recurring schedules.
- Preserve Mock AI mode and leave quota enforcement out of scope.

## Implementation

- Backend: parser/schema, job persistence, presenter, migration, `AiPaymentRecordService`, ToDo and Task Plan controllers.
- Mobile: API contracts, result mapping, mock candidates, Candidate Review payment indication and save payloads.
- Design docs updated: `KRL-AI-001` 1.1 → 1.2, `KRL-API-001` 0.16 → 0.17, `KRL-SF-002` 2.0 → 2.1, `KRL-TD-001` 1.4 → 1.5, `KRL-UL-001` 1.8 → 1.9.

## Verification

- Migration applied in local Compose DB: PASS.
- Focused backend tests: 31 tests / 183 assertions PASS.
- Backend full suite: 55 tests / 344 assertions PASS.
- Mobile TypeScript: PASS.
- Mobile Jest: 9 suites / 37 tests PASS.
- Android Expo export: PASS.
- `git diff --check`: PASS; existing line-ending warnings remain.
- Physical-device/provider acceptance: NOT RUN.
- Formal Antigravity challenge/rebuttal/verification: NOT RUN; coordinator implementation run timed out while loading Docker environment variables, so the changes were manually integrated and rechecked in the main checkout.

## Remaining

- Next implementation batch: recurring schedule suggestion/confirmation UX.
- Device/provider acceptance remains with the user.
