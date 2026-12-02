# KuraLife backend — Laravel + PostgreSQL

Local development API used by the KuraLife mobile app. The API supports
authentication and profiles, ToDos and task plans, recurring payment plans and
history, document-analysis flows, and notification settings. Docker Compose
starts the API, PostgreSQL, queue worker, and scheduler. See the [root README](../README.md)
for the complete multilingual clone-to-app guide.

## Prerequisites

- Docker Desktop with Compose v2.
- No PHP, Composer or PostgreSQL installation on Windows is required.
- The app image uses PHP 8.4 because the resolved Laravel dependency lock requires PHP 8.4.1 or newer.

## First start from a clean checkout

From PowerShell:

```powershell
Set-Location C:\Sites\kuralife\backend
Copy-Item .env.example .env
docker compose build
docker compose run --rm --no-deps app sh -lc "mkdir -p bootstrap/cache storage/framework/cache storage/framework/sessions storage/framework/testing storage/framework/views storage/logs && chmod -R ug+rwX bootstrap/cache storage"
docker compose run --rm --no-deps app composer install --no-interaction --prefer-dist
docker compose run --rm --no-deps app php artisan key:generate --force
docker compose up -d
docker compose exec app php artisan migrate --force
docker compose ps
```

The API is available only on the local machine:

```text
http://localhost:8080/api/v1/health
```

`docker compose up -d` also starts the local queue `worker` and `scheduler`
services. The worker processes `AnalyzeDocumentJob`; the scheduler runs the
five-minute transient-session purge every minute. Inspect them with:

```powershell
docker compose ps
docker compose logs --tail=100 worker scheduler
```

PostgreSQL is available to local tools at `127.0.0.1:54329`; application
containers use the Compose hostname `db:5432`.

## Verification commands

```powershell
docker compose config
docker compose exec app php artisan about
docker compose exec app php artisan migrate:status
docker compose exec app php artisan test
docker compose exec app php artisan schedule:list
Invoke-RestMethod http://localhost:8080/api/v1/health
```

`php artisan test` runs through `tests/bootstrap.php`, which fails before
loading tests if `APP_ENV`, database connection, database name, or runtime
drivers are not isolated from the development database. It uses SQLite
`:memory:` for the default suite. PostgreSQL integration tests use the separate
`kuralife_test` database and `phpunit.pgsql.xml`:

```powershell
docker compose exec app php vendor/bin/phpunit --configuration phpunit.xml
docker compose exec app php vendor/bin/phpunit --configuration phpunit.pgsql.xml
```

Before any PostgreSQL integration run, verify the target explicitly:

```powershell
docker compose exec db psql -U kuralife -d kuralife_test -c "select current_database();"
```

The default PHPUnit suite must never target `kuralife`. Account deletion is
deferred; Stage 2 exposes no `DELETE /api/v1/me` success path.

The health endpoint performs a database connectivity check and returns HTTP
503 if PostgreSQL is unavailable. `X-Request-Id` is accepted or generated and
returned in the response.

For the Windows Docker Desktop development path, the app container enables
CLI OPcache, disables timestamp validation, uses a larger realpath cache, and
runs four PHP CLI server workers because the Laravel source is bind-mounted
from the host filesystem. This is a local-development setting; it does not
define the production PHP runtime. Recreate the app container after source
changes so OPcache is refreshed. Override `PHP_CLI_SERVER_WORKERS` in
`backend/.env` only when measuring a different local concurrency profile.

## Stop and restart

```powershell
docker compose stop
docker compose start
docker compose restart
docker compose down
```

`docker compose down` does not remove the named `kuralife_pgdata` volume. Do
not run `docker compose down -v` as part of normal development because it
deletes the local database volume.

## Composer in Docker

Use the app container so Composer is not installed on Windows:

```powershell
docker compose run --rm app composer install
docker compose run --rm app composer validate --no-check-publish
```

The generated `composer.lock` and Laravel application source are the local
Stage 1 baseline. Do not commit `backend/.env`, application keys or real
credentials.
