# Stage 3 design change record — ToDo, Payment & Dashboard API

Status: IMPLEMENTED / AWAITING INDEPENDENT REVIEW
Date: 2026-11-10

## Source trace

Stage 3 implementation was aligned against the Markdown canonical sources only:

- `docs/IMPLEMENTATION_ROADMAP.md`
- `sekkeisho/KRL-FL-001-functional-requirements.md`
- `sekkeisho/KRL-API-001-api-design.md`
- `sekkeisho/KRL-DATA-001-data-design.md`
- `sekkeisho/KRL-TD-001-table-definition.md`
- `sekkeisho/KRL-SEC-001-privacy-security-design.md`
- `sekkeisho/KRL-TS-001-test-specification.md`

PDF files were not read or regenerated.

## Decisions

| Area | Classification | Decision | Reason / evidence |
|---|---|---|---|
| ToDo ownership | CONFIRMED + technical detail | Owner is derived from the Sanctum principal; `user_id` is never mass-assigned from request data. | Existing Stage 2 auth contract and ownership security requirement. |
| ToDo due date | CONFIRMED | `due_at` is date-only. Overdue and due-soon use the Asia/Tokyo calendar date. | Avoids fabricating a time when the user entered only a date. |
| ToDo lifecycle | PROPOSED resolved technically | `open` and `completed` are exposed; complete is idempotent; reopen is not exposed because no canonical reopen transition exists. Delete is soft delete and application-transaction unlinking preserves Payment history. | API/data/security alignment and feature tests. |
| Payment meaning | CONFIRMED | Payment is a manual obligation record, not bank-verified settlement. `paid_by_user` means only user assertion. | Prevents unsupported financial claims. |
| Payment month | Technical decision | API accepts `YYYY-MM`; database stores the first day of that month. Multiple records per user/month are allowed. | Stable query/index semantics without a uniqueness assumption. |
| Money aggregation | Technical decision | Store integer minor units and currency code; dashboard totals are grouped by currency. | Prevents floating-point and cross-currency aggregation errors. |
| PostgreSQL identifiers | CONFIRMED | Stage 3 keeps existing integer `users.id`; production UUID remains a later decision gate. | No migration risk to Auth/Profile. |

## Version changes

| Document | Old | New | Affected contract |
|---|---:|---:|---|
| `KRL-API-001` | 0.10 | 0.11 | ToDo, Payment and Dashboard endpoints, filters and response shape. |
| `KRL-DATA-001` | 0.9 | 1.0 | Stage 3 entities, ownership and lifecycle semantics. |
| `KRL-TD-001` | 0.9 | 1.0 | Categories, importance levels, ToDos, events and Payment records. |
| `KRL-SEC-001` | 0.2 | 0.3 | Principal ownership, cross-user link prevention and no bank-verification claim. |
| `KRL-TS-001` | 0.9 | 1.0 | Stage 3 test matrix and isolation requirements. |

`docs/IMPLEMENTATION_ROADMAP.md` was updated with the Stage 3 execution contract; its document version was not changed because the file has no equivalent version metadata.

## Deferred decisions

The following remain deferred and were not implemented: AI candidate save, document/image processing, notifications, bank verification, account deletion, payment gateway, exchange rates, UUID production migration and analytics/caching architecture.

## Evidence status

Implementation and runtime tests passed in the Docker environment. Antigravity independent review has not been run; no review acceptance is claimed by this record.
