# Handoff: Stage 4 — React Native Foundation & Real API Integration

Status: `CLOSED / ACCEPTED BY ANTIGRAVITY`
Executor: Codex
Workspace: `C:\Sites\kuralife`
Date: 2026-11-10
Scope: Stage 4 only; Camera, AI, Notification, account deletion and Stage 5+ were not started.

## 1. Design alignment

Relevant Markdown sources were read: `docs/IMPLEMENTATION_ROADMAP.md`, `KRL-FL-001`, `KRL-SF-001`, `KRL-SF-002`, `KRL-UL-001`, `KRL-API-001`, `KRL-SEC-001`, `KRL-TS-001` and the Stage 3 handoff. PDF files were not read or regenerated.

Confirmed Stage 4 screen boundary:

- Auth: Register and Login.
- Home: Dashboard with real ToDo preview and Payment history inside the Home screen, including per-record Payment edit/delete.
- ToDo: list, supported filters, manual ToDo creation and completion.
- Profile: read/update display name and logout.
- Main navigation: Home / ToDo / Profile.

Camera capture, AI result/review, Notification settings and Account deletion remain deferred. No product language or business policy was changed.

Technical decisions:

- Expo SDK 58 managed app with TypeScript.
- React Navigation native stack and bottom tabs.
- `fetch` API client with typed contracts and normalized `ApiError`.
- `expo-secure-store` for the Bearer token; no AsyncStorage, public token env or token logging.
- Simple AuthContext for session restore, 401 recovery and logout; no second state-management library.
- `EXPO_PUBLIC_API_BASE_URL` is non-secret configuration only. Android Emulator default is `http://10.0.2.2:8080/api/v1`.
- For the current physical-phone path, `.env.local` uses `http://10.108.1.127:8080/api/v1`; Compose publishes only the app on `10.108.1.127:8080`, while PostgreSQL remains bound to `127.0.0.1:54329`.
- Local request timeout is 30 seconds because Stage 3 runtime logs measured 12–28 second responses through the Windows bind mount.

## 2. Stage 3 backlog integration

The minimal backend fixes required before mobile integration were implemented and regression-tested:

- F3-01: partial Payment PATCH now validates existing cast dates when checking date consistency.
- F3-02: PostgreSQL uses explicit `NULLS LAST`; SQLite keeps a compatible fallback.
- F3-04: ToDo detail returns `payment_record_ids`.
- F3-05: Payment DELETE now follows the canonical `204 No Content` contract and returns `X-Request-Id`.

No broad Stage 3 refactor or schema change was made. F3-03 metadata and unrelated backlog items remain outside this task.

## 3. Files and implementation

Mobile foundation:

- `mobile/App.tsx`
- `mobile/app.json`
- `mobile/package.json` / `mobile/package-lock.json`
- `mobile/src/api/client.ts` and `contracts.ts`
- `mobile/src/auth/AuthContext.tsx` and `tokenStorage.ts`
- `mobile/src/navigation/AppNavigator.tsx`
- `mobile/src/screens/auth/LoginScreen.tsx`
- `mobile/src/screens/auth/RegisterScreen.tsx`
- `mobile/src/screens/DashboardScreen.tsx`
- `mobile/src/screens/TodoScreen.tsx`
- `mobile/src/screens/ProfileScreen.tsx`
- `mobile/src/components/Ui.tsx`, `theme.ts`, `utils/format.ts`
- `mobile/.env.example`, `mobile/README.md`, `mobile/jest.config.js`

Mobile does not include nested scaffold agent rules. The generated scaffold-only `AGENTS.md` and `.claude` files were kept outside `mobile/` under `_work/mobile-scaffold-copy/` for recovery reference.

## 4. Verification evidence

| Check | Command / evidence | Result |
|---|---|---|
| TypeScript | `npm run typecheck` | PASS, exit 0 |
| Mobile unit tests | `npm test -- --runInBand` | PASS, 2 suites / 5 tests |
| Android bundle | `npx expo export --platform android` | PASS, Android bundle exported to ignored `mobile/dist` |
| Dependency inventory | `npm ls --depth=0` | PASS, no invalid/missing direct dependencies |
| Dependency audit | `npm audit --omit=dev` | NOT CLEAN: 24 low/moderate transitive findings; `npm audit fix --force` proposes an Expo downgrade and was not run |
| Backend targeted F3 tests | PHPUnit Feature filter | PASS, 8 tests / 76 assertions |
| Backend full SQLite | PHPUnit `phpunit.xml` | PASS, 19 tests / 144 assertions, 01:17.664 |
| Backend PostgreSQL | PHPUnit `phpunit.pgsql.xml` | PASS, 3 tests / 14 assertions, 00:54.420 |
| Backend health | `GET http://localhost:8080/api/v1/health` | PASS, HTTP 200, database up |
| LAN health | `GET http://10.108.1.127:8080/api/v1/health` | PASS, HTTP 200, database up; host-side evidence only |
| Docker | `docker compose ps` | PASS, app/db healthy |
| Android runtime | Expo Go on physical phone | NOT VERIFIED: phone-side Expo Go request has not been observed |
| Android tools | `adb` / emulator | NOT VERIFIED: `adb` is not installed/available on this host; Android Studio is not required for the Wi-Fi path |
| Web fallback | `npx expo start --web` | NOT RUN: web dependencies are not part of the Android foundation |
| Mobile real HTTP UI flow | Login/register/session/navigation on Android | NOT VERIFIED; requires emulator/device |

The Stage 3 HTTP smoke evidence already covers real backend register/login/session/ownership/lifecycle responses. It is not claimed as a mobile UI runtime test.

### External local API latency fix integration

The external debug report at `docs/knowledge/debug/2026-11-10-expo-go-android-local-api-latency.md` was compared with both worktrees and the source currently used by the main workspace. The confirmed A/B changes were committed as `0a5466e` (`fix(dev): reduce Laravel API latency for Expo Go Android`):

- `backend/compose.yaml`: four PHP CLI workers and `--no-reload`.
- `backend/docker/php/Dockerfile`: CLI OPcache enabled and realpath cache increased.
- `backend/README.md`: local bind-mount/OPcache startup guidance.
- Debug report retained as implementation evidence.

Runtime evidence after the commit:

- `docker compose config --quiet`: PASS.
- `docker compose build app`: PASS.
- `docker compose up -d --force-recreate app`: PASS; app and PostgreSQL healthy.
- `docker top backend-app-1`: PASS; four PHP worker processes observed.
- Container PHP inspection: `PHP_CLI_SERVER_WORKERS=4`, `opcache.enable_cli=1`, `opcache.validate_timestamps=0`, `realpath_cache_size=4096K`, `realpath_cache_ttl=600`.
- `GET http://10.108.1.127:8080/api/v1/health`: PASS, HTTP 200; measured warm request 10.206731 seconds on this host.
- SQLite PHPUnit: PASS, 19 tests / 144 assertions, 01:04.679.
- PostgreSQL PHPUnit: PASS, 3 tests / 14 assertions, 00:43.331.
- No volume reset or destructive database command was used. Final read-only inspection observed the existing local state `users=1|todos=0|payments=0|tokens=1`; this is not presented as a clean-database assertion.

Classification of the external worktree changes:

- A/B: the latency fix and supporting documentation above were integrated/retained.
- D: `.gitignore`, `tools/agent_orchestrator.py` and `tools/test_agent_orchestrator.py` were identical between worktrees and were not re-committed.
- No unique C change from the external worktree was imported.

This evidence is host/container-side. The user reported stable Expo Go connectivity, but independent Android UI/device E2E remains `NOT VERIFIED`.

## 5. Security and data handling

- Access tokens use SecureStore and are cleared on logout even if server revoke fails.
- Expired/revoked 401 responses clear local auth and return to Login.
- Passwords are only held in form state during submission and are not persisted or logged.
- API errors expose normalized messages; token/password/query details are not shown.
- User-marked Payment state is displayed as `paid_by_user`, never as bank verified.
- Currency totals remain separated; date-only fields are displayed without fabricated time.
- Backend development PostgreSQL remained protected; no Docker volume reset or destructive migration was used.

## 6. Performance and retries

Measured command durations:

- Expo scaffold install: approximately 1 minute.
- Mobile `npm install`: 26 seconds; Expo dependency install: 19 seconds.
- Android export: initial 27 seconds, final 9 seconds.
- Mobile Jest: 2.925 seconds.
- Backend full SQLite: 01:17.664; PostgreSQL: 00:54.420.
- External API latency remediation and runtime verification: approximately 2 minutes for app recreation/warm-up; SQLite 01:04.679; PostgreSQL 00:43.331; warm LAN health request 10.206731 seconds.

Observed retries/blockers:

- Wrong CLI version was corrected after `create-expo-app@58.0.23` returned `ETARGET`.
- Scaffold copying was corrected after an unintended `node_modules` copy interrupted; generated files were preserved outside the source tree.
- Expo web smoke was not expanded because it would add non-Android dependencies and the required Android runtime is still unavailable.
- The external debug worktree was not removed because it still contains uncommitted and ignored local data; it is preserved for safe recovery.

## 7. Independent review boundary

Antigravity accepted Stage 4 closure on 2026-11-10. The following limitations remain recorded and were not misrepresented as device-level PASS:

- SecureStore/session restore and 401/logout behavior.
- API base URL behavior on Emulator versus physical device.
- Real Android navigation and UI states.
- ToDo/Payment response mapping and currency/date display.
- F3 backlog fixes and backend regression evidence.
- Dependency audit findings before any production distribution.

Final executor status: `STAGE4_CLOSED`.
