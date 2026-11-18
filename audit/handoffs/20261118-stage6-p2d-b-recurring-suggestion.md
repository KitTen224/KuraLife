# Handoff: Stage 6 P2D-B user-confirmed recurring payment suggestion

## Scope

- Show Payment records without `payment_schedule_id` as Bills suggestions.
- Selecting a suggestion only pre-fills the existing form.
- Explicit Save creates a Schedule, then links the original Payment record.
- Link failure preserves the Schedule and shows an actionable error; no automatic retry or delete.
- No AI recurrence inference, future occurrence generation, new migration, or provider verification.

## Implementation

- Added pure helpers/tests under `mobile/src/payments/`.
- Updated `mobile/src/screens/PaymentsScreen.tsx` to filter suggestions, prefill locally, create Schedule, and link via existing Payment PATCH.
- Updated design docs: `KRL-API-001` 0.17 → 0.18, `KRL-SF-002` 2.1 → 2.2, `KRL-UL-001` 1.9 → 1.10.

## Verification

- Mobile typecheck: PASS.
- Mobile Jest: 10 suites / 40 tests PASS.
- Android Expo export: PASS.
- Backend PaymentSchedule + PaymentSynchronization: 7 tests / 69 assertions PASS.
- Coordinator `git diff --check`: PASS.
- Formal Antigravity challenge/rebuttal/verification: NOT RUN. Coordinator stopped at the design-version guard before challenge because the screen-layout version used `1.9 → 2.0`; main checkout corrected this to the repository-required revision `1.9 → 1.10` and reran local verification.
- PDF artifacts: not regenerated; existing PDFs remain STALE / NOT UPDATED.
