# Handoff: Stage 2 Authentication and Profile API

Status: `AWAITING VERIFICATION`
Scope: Laravel/Sanctum Authentication and Profile API only. Stage 3 was not started.

## Implementation summary

- Added Laravel Sanctum bearer-token authentication with explicit 30-day `expires_at`.
- Added register, login, authenticated session, logout/revocation, profile read and profile update.
- Added normalized email, account status, last-login timestamp, profile table and database constraints.
- Added stable JSON success/error envelopes, request IDs, validation, duplicate-email handling and login rate limiting.
- Kept account deletion deferred; no success stub was added.
- Kept PHPUnit SQLite in-memory isolation and added a separate PostgreSQL integration configuration for `kuralife_test`.

## Runtime evidence

Commands completed successfully:

```text
docker compose config                                  exit 0
docker compose build                                   exit 0
docker compose exec -T app php vendor/bin/phpunit --configuration phpunit.xml --display-all-issues
                                                        exit 0: 11 tests, 68 assertions
docker compose exec -T app php vendor/bin/phpunit --configuration phpunit.pgsql.xml --display-all-issues
                                                        exit 0: 1 test, 5 assertions
```

Real HTTP probe on an isolated temporary app configuration targeting `kuralife_test`:

```text
missing token       401 UNAUTHENTICATED
register            201
duplicate email     409 EMAIL_ALREADY_EXISTS
invalid register    422 VALIDATION_ERROR
invalid login       401 INVALID_CREDENTIALS
login/session       200
profile read/update 200
sixth bad login     429 AUTH_RATE_LIMITED
logout              200
revoked token       401 UNAUTHENTICATED
expired token       401 SESSION_EXPIRED
health              200, database up
```

Development database integrity after the probes:

```text
kuralife|0 users|0 user_profiles|0 personal_access_tokens|6 migrations
```

No volume deletion, production connection, or destructive reset was used.

## Review focus for Antigravity

1. Confirm `backend/compose.yaml`, `backend/Dockerfile`, `.env.example` and runtime service boundaries remain Docker-first.
2. Confirm `ApiAuthenticate` resets the Sanctum RequestGuard cache per request and distinguishes expired from invalid tokens.
3. Confirm password/token fields are absent from `UserPresenter`, response payloads and logs.
4. Confirm the standard PHPUnit configuration cannot target development PostgreSQL and the PostgreSQL suite targets only `kuralife_test`.
5. Confirm migrations are additive and compatible with the existing local integer `users.id`; review the documented production UUID gate before cloud work.
6. Review `review/sekkeisho/20261109-stage2-auth-profile.md`; it is OPEN / NOT RUN until independent verification.

## Known boundaries

- Account deletion is deferred to the approved data-lifecycle slice.
- React Native, ToDo, Payment, AI, Notification and deployment work were not started.
- PDF design artifacts were not regenerated; Markdown is the current Stage 2 source.
