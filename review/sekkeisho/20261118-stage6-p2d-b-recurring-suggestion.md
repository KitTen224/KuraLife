# Stage 6 P2D-B — User-confirmed recurring payment suggestion

## Source and decision

- `KRL-SF-002` §9.3 v2.1, `KRL-UL-001` §4.3A v1.9, and `KRL-API-001` API-PAY-001/API-PAY-003~006 v0.17.
- Unlinked Payment records are suggestions only. The user must explicitly save the prefilled form before a Schedule is created.
- The existing Payment record is linked only after Schedule creation; a link failure does not delete the Schedule.

## Design changes

| Document | Version | Change |
|---|---:|---|
| `KRL-API-001` | 0.17 → 0.18 | Documented two-step Schedule creation and Payment record link with non-destructive link failure. |
| `KRL-SF-002` | 2.1 → 2.2 | Added Bills suggestion, explicit Save, linking, and no-inference rules. |
| `KRL-UL-001` | 1.9 → 1.10 | Added suggestion component and prefill/save/link/error behavior. |

## Evidence and review status

- Mobile typecheck: PASS.
- Mobile Jest: 10 suites / 40 tests PASS.
- Android Expo export: PASS.
- Backend schedule/synchronization: 7 tests / 69 assertions PASS.
- Coordinator stopped before Challenge because its version guard rejected `1.9 → 2.0`; the main checkout now uses the valid revision `1.9 → 1.10`.
- Antigravity challenge/rebuttal/verification: NOT RUN; this is not an independent acceptance record.
- PDF artifacts: STALE / NOT UPDATED.
