---
date: 2026-11-10
category: debug
tags: [expo-go, android, laravel, docker, php, windows, api-latency]
last_updated: 2026-11-10
confidence: high
related_skills: [debug-workflow.md, knowledge-capture.md]
---

# Why did Expo Go Android login time out in KuraLife local Docker, and how was it fixed?

# Summary

Expo Go Android was not primarily failing because of an old session token. The local Laravel API was spending long periods starting and serving requests inside a PHP CLI server running over a Windows Docker bind mount; requests queued behind one worker and sometimes exceeded the mobile client's 30-second timeout. The local runtime was adjusted to use four PHP workers and CLI OPcache with a larger realpath cache, then the app container was recreated and verified.

# Important Details

### Root cause

- The backend source was mounted from Windows into Docker with `./src:/var/www/html`, including approximately 8,982 vendor files.
- Laravel was served by the PHP CLI server with one effective worker, so concurrent health, session, login, and dashboard requests queued behind each other.
- PHP CLI OPcache was disabled in the worker processes, and the realpath cache was too small for the mounted Laravel/vendor tree.
- The mobile client aborts API requests after 30 seconds. Slow `/auth/session`, `/dashboard`, and `/auth/login` requests therefore appeared in Expo Go as a connection loss or sign-out.

### Observed before the fix

- `/auth/login`: approximately 17–27 seconds.
- `/auth/session`: approximately 27–43 seconds.
- `/dashboard`: approximately 30–37 seconds.
- `/auth/logout`: up to approximately 49 seconds.
- Direct PostgreSQL access from the app container was approximately 10 ms, so the database was not the primary bottleneck.

### Changes made

- `backend/compose.yaml`
  - Added `PHP_CLI_SERVER_WORKERS: ${PHP_CLI_SERVER_WORKERS:-4}`.
  - Started Laravel with `php artisan serve --no-reload` so PHP CLI worker processes are created reliably.
- `backend/docker/php/Dockerfile`
  - Enabled `opcache.enable_cli=1`.
  - Set `opcache.validate_timestamps=0` for the local container image.
  - Set `realpath_cache_size=4096K` and `realpath_cache_ttl=600`.
- `backend/README.md`
  - Documented that the Windows Docker development path uses these settings and that the app container must be recreated after source changes so OPcache is refreshed.
- No mobile API contract, authentication behavior, database schema, or design document was changed.

### Verification

- `docker compose config --quiet`: passed.
- App and PostgreSQL containers: `healthy`.
- Runtime inspection confirmed four PHP CLI workers.
- Runtime inspection confirmed CLI OPcache enabled and timestamp validation disabled.
- `GET /api/v1/health`: HTTP 200 in approximately 5–6 seconds after the fix, below the former 30-second mobile timeout.
- Backend test suite: 19 tests passed, 144 assertions.
- Direct Expo Go Android manual retest: NOT RUN by the agent; the user confirmed the connection was stable after the fix.
- Independent Antigravity four-round review: NOT RUN for this direct runtime fix.
- Worktree cleanup: NOT RUN because the coordinator worktree still contains uncommitted changes that do not match the main worktree.

# Commands / Config

Recreate the local app container after changing the Dockerfile or source runtime settings:

```powershell
cd C:\Sites\kuralife\backend
docker compose --env-file .env -f compose.yaml up -d --build --force-recreate app
```

Start Expo Go with a clean Metro cache when a stale bundle is suspected:

```powershell
cd C:\Sites\kuralife\mobile
npx expo start --lan -c
```

Relevant local Docker configuration:

```yaml
environment:
  PHP_CLI_SERVER_WORKERS: ${PHP_CLI_SERVER_WORKERS:-4}
command: ["sh", "-lc", "exec php artisan serve --no-reload --host=0.0.0.0 --port=8000"]
```

Relevant local PHP configuration:

```dockerfile
opcache.enable_cli=1
opcache.validate_timestamps=0
realpath_cache_size=4096K
realpath_cache_ttl=600
```

# Notes

- `opcache.validate_timestamps=0` is intentional for this local Docker image. Recreate the app container after source changes; otherwise a worker may continue using cached PHP code.
- This is a local Windows Docker development optimization. It is not a production PHP runtime recommendation.
- The existing database volume was preserved; no `docker compose down -v` or database reset was used.
- A backup was created before the configuration edits at `_work/backups/20261110-132040-local-api-latency-pre`.
- The temporary coordinator worktree has no active process, but it remains registered because it contains uncommitted changes in `.gitignore`, `tools/agent_orchestrator.py`, `tools/test_agent_orchestrator.py`, and a backend tree that differs from the current worktree. It must not be removed with `--force` without an explicit discard decision.

# Related Technologies

- **Frontend**: Expo Go / React Native Android client
- **Backend**: Laravel 13, PHP 8.4 CLI server
- **Database**: PostgreSQL 16
- **Runtime**: Docker Compose on Windows Docker Desktop
- **Transport**: LAN access from Android to the local backend

# References

- [Backend Compose configuration](C:/Sites/kuralife/backend/compose.yaml)
- [Local PHP image configuration](C:/Sites/kuralife/backend/docker/php/Dockerfile)
- [Backend development notes](C:/Sites/kuralife/backend/README.md)
- [Pre-change backup](C:/Sites/kuralife/backend/_work/backups/20261110-132040-local-api-latency-pre)

# Status
Verified
