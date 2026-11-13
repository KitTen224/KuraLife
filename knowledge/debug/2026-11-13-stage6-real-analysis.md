# KuraLife Stage 6 real analysis failure — 2026-11-13

## Symptom

The mobile document flow showed `The document could not be analyzed` after pressing Send.

## Root causes

1. The host Wi-Fi address changed from `10.109.0.123` to `10.105.0.133`, while `mobile/.env.local` and `backend/.env` still pointed to the old address. Expo/Metro could still load, but the mobile API request could not reach Laravel.
2. The database queue worker was not a Compose service. After the backend app container was recreated, analysis sessions stayed `queued` until their TTL expired.
3. `gemini-3.8-flash` returned provider HTTP 503 high-demand responses during the live check. Local runtime configuration now uses the available `gemini-3.5-flash-lite` model for the test.
4. The provider returned valid JSON with `schema_version: v3` because the outgoing response schema declared only `STRING`. The KuraLife parser requires `kuralife-ai-result-v2`; the provider schema now constrains that exact enum.

## Evidence

- Direct multipart upload with `docs/invoices.jpg` created an analysis session.
- With the worker running and the corrected model/configuration, the same image completed with `status=result`, a document summary, and one candidate.
- Focused PHPUnit: 7 tests / 13 assertions passed.
- PHP syntax and `git diff --check` passed.

## Prevention

- Re-check the current Wi-Fi IP whenever the development network changes and update both local API URL files.
- Start the database queue worker after recreating the app container.
- Keep the provider response schema constrained to the contract version.
