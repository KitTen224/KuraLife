# Handoff: Stage 3 — ToDo, Payment & Dashboard API

Status: `AWAITING VERIFICATION`
Executor: Codex
Workspace: `C:\Sites\kuralife`
Verification date: 2026-11-10
Scope: Stage 3 only; Stage 4 was not started.

## 1. Scope and design alignment

Implemented the manual ToDo, Payment record and Dashboard API slices. Stage 2 Sanctum bearer authentication, `/api/v1`, request IDs and JSON error envelopes were reused.

Canonical Markdown was read for the relevant Stage 3 sections. PDF files were not read or regenerated.

Design documents changed:

- `sekkeisho/KRL-API-001-api-design.md`: v0.10 -> v0.11
- `sekkeisho/KRL-DATA-001-data-design.md`: v0.9 -> v1.0
- `sekkeisho/KRL-TD-001-table-definition.md`: v0.9 -> v1.0
- `sekkeisho/KRL-SEC-001-privacy-security-design.md`: v0.2 -> v0.3
- `sekkeisho/KRL-TS-001-test-specification.md`: v0.9 -> v1.0
- `docs/IMPLEMENTATION_ROADMAP.md`: Stage 3 execution contract added

Design record: `review/sekkeisho/20261109-stage3-todo-payment-dashboard.md`.

Important decisions: ToDo due dates are date-only; complete is idempotent and reopen is not exposed because the canonical contract has no reopen transition; ToDo deletion is soft delete with transactional Payment unlinking; Payment `paid_by_user` is not bank verification; `billing_month` accepts `YYYY-MM` and is stored as the first day of the month; dashboard money totals are grouped by currency; existing integer user IDs are retained.

## 2. Implementation

### Database

- `2026_11_09_070000_create_stage3_master_tables.php`
- `2026_11_09_070001_create_todos_table.php`
- `2026_11_09_070002_create_todo_events_table.php`
- `2026_11_09_070003_create_payment_records_table.php`

The migrations add categories, importance levels, ToDos, ToDo events and Payment records. They include ownership foreign keys, indexes, PostgreSQL checks for state/money/date consistency and a nullable `todo_id` with `nullOnDelete` for Payment history preservation.

### API

- `POST /api/v1/todos`
- `GET /api/v1/todos`
- `GET /api/v1/todos/{id}`
- `PATCH /api/v1/todos/{id}`
- `POST /api/v1/todos/{id}/complete`
- `DELETE /api/v1/todos/{id}`
- `POST /api/v1/payment-records`
- `GET /api/v1/payment-records`
- `GET /api/v1/payment-records/{id}`
- `PATCH /api/v1/payment-records/{id}`
- `DELETE /api/v1/payment-records/{id}`
- `GET /api/v1/dashboard`
- `GET /api/v1/dashboard/payments`

All business endpoints require Sanctum bearer authentication and scope queries to the authenticated user. Cross-user resources are returned as 404. Payment links are rejected when the target ToDo belongs to another user.

## 3. Tests and runtime evidence

Commands were executed inside Docker; no PHP/Composer installation on Windows was used.

| Check | Command / evidence | Result |
|---|---|---|
| Compose config | `docker compose config` | PASS, exit 0 |
| Docker services | `docker compose ps` | PASS: app and PostgreSQL healthy |
| Health API | `curl.exe -sS -i --max-time 60 http://localhost:8080/api/v1/health` | PASS: HTTP 200, `database=up`, `X-Request-Id` present |
| Dev migration status | `docker compose exec -T app php artisan migrate:status` | PASS: 10 migrations ran, Stage 3 batch 3 |
| Dev DB integrity | PostgreSQL query on `kuralife` | PASS: `kuralife|0 users|0 profiles|0 tokens|10 migrations` |
| SQLite regression | `docker compose exec -T app php vendor/bin/phpunit --configuration phpunit.xml --display-all-issues` | PASS: 16 tests, 124 assertions, 00:59.479, exit 0 |
| PostgreSQL integration | `docker compose exec -T app php vendor/bin/phpunit --configuration phpunit.pgsql.xml --display-all-issues` | PASS: 3 tests, 14 assertions, 00:34.823, exit 0 |
| HTTP authentication/security | `_work/stage3_http_verify.ps1` | Observed expected responses: missing token 401; register 201; cross-user ToDo/Payment 404. The original process was interrupted before its final exit code. |
| HTTP lifecycle | `_work/stage3_http_finish.ps1` | PASS, exit 0: delete/unlink, invalid payment 422, payment delete 200, no password/user_id/token in responses |
| Syntax | `php -l` on changed PHP files | PASS, exit 0 |
| Diff whitespace | `git diff --check` | PASS, exit 0; only Git line-ending warnings |

The targeted pre-regression results were also PASS: Feature 5 tests/56 assertions and PostgreSQL schema 2 tests/9 assertions.

## 4. Safety and isolation

- The development database was migrated additively; no `migrate:fresh`, `db:wipe`, `down -v` or volume prune was run.
- `kuralife_pgdata` was preserved.
- PHPUnit uses the existing SQLite in-memory configuration for feature tests and the separate PostgreSQL integration database for engine-specific checks.
- HTTP smoke used a temporary `kuralife_test` database and a temporary port 18081 override. The normal app was restored with `docker compose up -d app` and confirmed with `DB_DATABASE=kuralife`.
- Development DB remained empty of test users/profile/tokens after restoration.
- Synthetic records in the dedicated test DB are not production data.

## 5. Performance observations

Measured evidence, not estimates:

1. HTTP requests took approximately 12–28 seconds in app logs because Laravel's PHP built-in server was running over the Windows bind-mounted source tree.
2. The app healthcheck initially hit its 15-second timeout while requests queued; after the temporary probe stopped, the same container recovered to `healthy` and the health API returned 200.
3. Full SQLite and PostgreSQL runs took 00:59.479 and 00:34.823 respectively; this is the dominant test/runtime feedback cost in the current bind-mounted Docker setup.

An earlier Docker Desktop named-pipe interruption blocked restore in the previous continuation, but the daemon recovered and the restore was completed safely in this run. No blind retry or destructive recovery was used.

## 6. Independent review boundary

Antigravity review was not invoked in this task. The implementation is handed off for independent review focused on:

- migration constraints and PostgreSQL behavior;
- Sanctum ownership and horizontal privilege isolation;
- ToDo delete/payment unlink transaction semantics;
- Payment state and currency aggregation semantics;
- actual HTTP response envelopes and validation errors;
- Docker health/runtime behavior and test database isolation.

Antigravity must independently reproduce the commands above. This handoff does not claim review PASS.

## 7. Remaining limitations

- Reopen is not exposed until a canonical contract explicitly supports that transition.
- No bank verification, gateway integration, exchange-rate conversion, AI candidate flow, notifications, account deletion or mobile UI is included.
- The temporary HTTP verification database is separate from development; its synthetic fixtures are not a production-data concern.

Final executor status: `STAGE3_DONE_READY_FOR_REVIEW`.
