# Stage 6 P2D-A — AI payment candidate linkage

## Scope and source trace

- Requirement: saving a payment-related AI candidate must also create its Payment history record without a second manual entry.
- Source documents: `KRL-AI-001`, `KRL-API-001`, `KRL-SF-002`, `KRL-TD-001`, `KRL-UL-001`.
- Decision boundary: `payment_detected=true` is the only creation signal; recurring schedule inference is deferred.

## Design changes

| Document | Version | Change |
|---|---:|---|
| `KRL-AI-001` | 1.1 → 1.2 | Required boolean `payment_detected`; prompt/parser rule; false never creates a Payment record. |
| `KRL-API-001` | 0.16 → 0.17 | Atomic Payment record creation for standalone and Task Plan saves; idempotency and null schedule link. |
| `KRL-SF-002` | 2.0 → 2.1 | Candidate Review save links Payment history and does not infer recurring schedules. |
| `KRL-TD-001` | 1.4 → 1.5 | Transient `analysis_candidates.payment_detected` field. |
| `KRL-UL-001` | 1.8 → 1.9 | Candidate Review displays payment facts and unpaid-save behavior. |

## Evidence

- Focused backend: 31 tests / 183 assertions PASS.
- Backend full suite: 55 tests / 344 assertions PASS.
- Mobile typecheck and Jest: PASS; 9 suites / 37 tests.
- Android Expo export: PASS.
- Migration applied: PASS.

## Review status

- Codex implementation: integrated in the main checkout and manually reviewed.
- Antigravity challenge/rebuttal/verification: NOT RUN because the coordinator implementation run timed out while loading Docker environment variables. This record must not be treated as an independent acceptance record.
- PDF artifacts: not regenerated; any existing PDFs remain STALE / NOT UPDATED.
