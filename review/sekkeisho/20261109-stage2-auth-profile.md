# KuraLife Stage 2 design review record

Status: OPEN / NOT RUN (Antigravity independent review pending)
Date: 2026-11-09
Scope: Authentication and Profile API only

## Source-traced changes

| Document | Version | Change | Evidence / impact |
|---|---:|---|---|
| `sekkeisho/KRL-API-001-api-design.md` | 0.9 -> 0.10 | Sanctum bearer-token contract, explicit 30-day expiry, public user summary, Stage 2 error/rate-limit contract, account deletion deferred | Implemented routes/controllers and PHPUnit plus real HTTP evidence |
| `sekkeisho/KRL-DATA-001-data-design.md` | 0.8 -> 0.9 | Documented local Stage 1 integer user-id compatibility and production UUID alignment gate | Existing non-destructive baseline migration was preserved; no destructive rewrite was run |
| `sekkeisho/KRL-TD-001-table-definition.md` | 0.8 -> 0.9 | Documented the same local compatibility constraint for Stage 2 migrations | `users.id` already exists as integer in the development database |
| `sekkeisho/KRL-SEC-001-privacy-security-design.md` | 0.1 -> 0.2 | Added Stage 2 token, response secrecy, rate-limit and deletion-boundary contract | Security behavior is covered by feature tests and HTTP probes |

## Decision state

- CONFIRMED: register, login, authenticated session, logout, profile read/update, password secrecy, ownership boundary, validation and unauthorized handling.
- IMPLEMENTATION DECISION: Laravel Sanctum bearer tokens with explicit `expires_at` after 30 days; five failed logins per 15 minutes using a shared email/IP key.
- DEFERRED: account deletion and its complete data-lifecycle/retry policy; no fake success endpoint was added.
- TBD / later gate: production UUID migration and cloud deployment alignment. This does not block the local Stage 2 slice.

## Artifact status

The Markdown design documents were updated. PDF artifacts were not read or regenerated per task scope and are therefore `STALE / NOT UPDATED` relative to the Markdown versions. No Antigravity challenge or verification has been performed in this task.
