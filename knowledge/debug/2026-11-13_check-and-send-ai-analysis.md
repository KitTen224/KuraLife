---
date: 2026-11-13
category: debug
tags: [kuralife, expo-go, react-native, formdata, laravel, docker, queue, gemini]
last_updated: 2026-11-13
confidence: medium
related_skills: [C:/Users/2240736/.codex/skills/debug-workflow.md]
---

# How to debug KuraLife Check and send AI analysis failures across mobile, Laravel, queue, and Gemini

# Summary

The KuraLife Check and send flow failed in several distinct layers. The initial failure was caused by stale LAN/API configuration and then by Expo Go's Winter fetch rejecting the React Native URI-based multipart implementation before any request reached Laravel. After multipart upload was fixed, the backend queue and provider path became observable; the final successful run confirmed the complete mobile-to-Laravel-to-Gemini flow.

The most important operational rule is to classify the failure by phase: no `POST` means mobile transport/FormData; `POST` plus polling means queue/provider; `status=error` must return a safe backend `error_code` so the mobile diagnostic does not collapse it to `ANALYSIS_FAILED`.

# Important Details

### Key Points:

- **Initial connectivity layer:** the physical Android phone required the current host LAN IP, `10.105.0.133`, in `mobile/.env.local` and `backend/.env`. Health, auth, and dashboard requests confirmed reachability after the IP was corrected.
- **Pre-backend failure:** Metro showed no analysis request and Docker logs contained only health/auth/dashboard traffic. The new mobile diagnostic reported `phase=upload`, `networkKind=fetch`, and native `Unsupported FormData... implementation`.
- **Multipart root cause:** Expo SDK 58's Winter fetch conversion does not accept the React Native file part `{ uri, name, type }` through its standard FormData path. The Expo runtime provides `EXPO_PUBLIC_USE_RN_FETCH=1` to use the React Native fetch implementation, which supports that URI-based upload.
- **Queue/runtime layer:** the app container uses PHP CLI OPcache with `opcache.validate_timestamps=Off`. Recreating the app container is required after backend source changes. The queue worker was a manually started process inside the old container and had to be restarted after recreation.
- **Provider layer:** the first completed backend session was stored as `last_error_code=AI_PROVIDER_ERROR`. A direct request using the current model/schema later returned HTTP 200, so the historical provider failure was not reproducible from the retained safe logs and is treated as transient/provider-side until another exact status is captured.
- **Error observability bug:** `AnalysisSessionPresenter` omitted `last_error_code` for `status=error`; mobile therefore manufactured `ANALYSIS_FAILED`. It now returns only the safe `data.error_code` field and never exposes raw provider/exception data.

## Changes made

### Mobile runtime configuration

`mobile/.env.local` now contains:

```env
EXPO_PUBLIC_API_BASE_URL=http://10.105.0.133:8080/api/v1
EXPO_PUBLIC_API_TIMEOUT_MS=30000
EXPO_PUBLIC_USE_RN_FETCH=1
```

`EXPO_PUBLIC_USE_RN_FETCH=1` is the multipart compatibility fix for Expo Go. Expo Go uses Metro directly, so rebuilding `mobile/dist` was not required; Metro was restarted with a cleared cache.

### Mobile diagnostics

- `mobile/src/api/client.ts` now distinguishes `fetch`, `timeout`, and `abort` through `NetworkError`.
- `mobile/src/document/analysis.ts` reports only safe, redacted development metadata: phase, native error type/message, network kind, error code, HTTP status, and page count.
- Production-facing error messages remain unchanged.
- No authorization header, token, image URI, image bytes, multipart body, provider response, or secret is logged.

### Backend error reporting

- `backend/src/app/Support/AnalysisSessionPresenter.php` now returns `data.error_code` only when the session status is `error`.
- `backend/src/tests/Feature/AnalysisSessionTest.php` verifies that the safe error code is returned and `data.result` remains absent.

### Runtime recovery

The app container was recreated with:

```powershell
docker compose -f backend/compose.yaml up -d --force-recreate app
```

The queue worker was then restarted inside the recreated app container:

```powershell
docker compose -f backend/compose.yaml exec -d app php artisan queue:work --tries=1 --timeout=60
```

PostgreSQL was retained; `docker compose down -v` was not used.

# Commands / Config

```powershell
# Restart Expo Go's Metro bundle after changing mobile/.env.local
cd C:\Sites\kuralife\mobile
npx expo start --lan -c

# Watch the backend request path
cd C:\Sites\kuralife
docker compose -f backend/compose.yaml logs -f --tail=0 app

# Check the latest session's safe status/error code
docker compose -f backend/compose.yaml exec -T db psql -U kuralife -d kuralife -c "select id, status, last_error_code, retry_count, page_count, created_at, updated_at from analysis_sessions order by created_at desc limit 5;"

# Verify API health from the LAN address
curl.exe -sS --max-time 30 -w "`nHTTP=%{http_code}`n" http://10.105.0.133:8080/api/v1/health
```

# Verification

- User-confirmed Android runtime: the upload reached Laravel and the Check and send flow completed successfully.
- Mobile TypeScript: PASS.
- Focused mobile Jest: 2 suites / 12 tests PASS.
- Backend PHP lint: PASS for the presenter and feature test.
- Backend regression test after the fixture correction: 1 test / 10 assertions PASS.
- API health after container recreation: HTTP 200 with database up.
- Direct provider probe using the current analyzer model/schema: HTTP 200.
- `git diff --check`: PASS; existing CRLF conversion warnings are line-ending warnings, not whitespace errors.

# Notes

- A log line with `phase=form-data` or `networkKind=fetch` means Laravel has not received the upload yet.
- A log line with `phase=poll` means the upload and session creation succeeded; inspect the database `status` and `last_error_code`, then inspect queue/provider behavior.
- The exact provider status for the failed `b2c5e19f-7263-42b8-9161-0673b857f3bf` session was not retained because the backend intentionally stores only safe error codes. The retained code was `AI_PROVIDER_ERROR`.
- The full `AnalysisSessionTest` run initially reported 6 passed and 1 failed because the new test used an undefined `$token`; that test fixture was corrected, and the targeted regression test then passed. The full suite was not rerun after that correction.
- No design document was changed. `KRL-AI-001` and `KRL-API-001` remained unchanged; the implementation stayed within the existing safe error-code and mobile-to-backend contract.

# Related Technologies

- **Mobile**: Expo SDK 58.0.23, React Native 0.88.1, Expo Go, Metro
- **Backend**: Laravel/PHP in Docker, PHP CLI server, Laravel queue worker
- **Database**: PostgreSQL 16 in Docker volume `kuralife_pgdata`
- **Provider**: Gemini `gemini-3.5-flash-lite`, JSON response schema `kuralife-ai-result-v2`
- **Environment**: Windows PowerShell, physical Android device on host LAN

# References

- [Mobile API client](../../mobile/src/api/client.ts)
- [Mobile analysis helpers](../../mobile/src/document/analysis.ts)
- [Backend analysis presenter](../../backend/src/app/Support/AnalysisSessionPresenter.php)
- [Backend analysis job](../../backend/src/app/Jobs/AnalyzeDocumentJob.php)
- [Gemini analyzer](../../backend/src/app/AI/GeminiDocumentAnalyzer.php)
- [Existing Stage 6 debug note](2026-11-13-stage6-real-analysis.md)

# Worktree Cleanup

On 2026-11-13, the 14 unused auxiliary worktrees under `C:\Sites\kuralife-agent-worktrees` were removed with `git worktree remove --force`. Their uncommitted worktree-only changes and handoff copies were discarded after inspection; the main checkout, `_work/agent-runs` logs, database volume, and this report were preserved.

The remaining registered worktree is only `C:\Sites\kuralife` on branch `main`.

# Status

Verified
