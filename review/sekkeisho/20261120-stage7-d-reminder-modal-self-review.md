# 設計書 correction review — Stage 7-D per-ToDo reminder settings modal

- Status: `SELF-REVIEWED`; independent Antigravity review `NOT RUN` by explicit user instruction.
- Handoff: [audit/handoffs/20261120-stage7-d-reminder-modal-self-review.md](../../audit/handoffs/20261120-stage7-d-reminder-modal-self-review.md)
- Basis: user-confirmed Stage 7-D modal requirement and `KRL-API-001` v0.20 §6.2 contract. No new backend/API contract decision was introduced.

| Document | Version | Change and self-review evidence | Limitation |
|---|---|---|---|
| `sekkeisho/KRL-UL-001-screen-layout.md` §4.8–4.9, revision history | 1.13 → 1.14 | MOD-TODO-002 now specifies per-ToDo enabled and lead-day controls, 09:00 JST helper text, and draft/save error state. SCR-TODO-001 specifies a row action and modal bound to the selected ToDo, success refresh, and retained draft on failure. Frontmatter, metadata table, and revision history agree. | PDF `sekkeisho/pdf/KRL-UL-001-screen-layout.pdf`: STALE / NOT UPDATED. Self-review only. |
| `sekkeisho/KRL-SF-002-screen-flow.md` §9.1, §10.1, revision history | 2.6 → 2.7 | Specifies opening settings for one ToDo, initializing from saved values with `[3,1]` fallback, selecting one or two values from `[1,3,7]`, fixed 09:00 JST, PATCH success refresh, and failure draft retention; Profile master and OS permission remain separate. Version fields and revision history agree. | PDF `sekkeisho/pdf/KRL-SF-002-screen-flow.pdf`: STALE / NOT UPDATED. Self-review only. |
| `sekkeisho/KRL-TS-001-test-specification.md` TC-TODO-018, revision history | 1.12 → 1.13 | Adds cases for saved/default settings, lead-day bounds, targeted PATCH, refresh, failure draft retention, and Profile/OS separation. Version fields and revision history agree. | PDF `sekkeisho/pdf/KRL-TS-001-test-specification.pdf`: STALE / NOT UPDATED. UI/device execution remains NOT RUN. |

## Evidence boundary

The focused helper suite passed (7 tests), mobile TypeScript check passed, and `git diff --check` passed. These checks do not verify rendered layout, device interaction, or actual notification delivery. No `VERIFIED CLOSED` result is claimed because Antigravity was not run.
