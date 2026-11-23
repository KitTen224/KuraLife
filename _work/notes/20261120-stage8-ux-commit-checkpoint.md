# KuraLife checkpoint — Stage 8 first UX batch

Date: 2026-11-20
Branch: `main`

## Scope saved

This checkpoint groups the user-requested, completed changes since the Stage 7 notification commit: Home and Bills UX, Profile UI language and draft usage policy, ToDo Goal/Subtask hierarchy and progress, completed-task reminder exclusion, More modal Close behavior, related mobile/API tests, roadmap updates, and synchronized Markdown 設計書. It also includes the separately authorized worktree/coordinator fix.

## Verification state

- Mobile `npm run typecheck`: PASS.
- Mobile `npm test`: PASS, 19 suites / 98 tests.
- ToDo hierarchy and reminder eligibility tests are included in that run.
- FLOW-TODO-002 Mermaid rendered with `mmdc` 11.15.0.
- Android emulator preview showed the ToDo hierarchy/progress. More modal actions and final UI acceptance were not fully device-tested.
- Expo Web preview is unavailable because `react-dom` and `react-native-web` are not installed; no dependencies were installed.
- Manual app Test 1, Test 2, real FCM/APNs/device receipt, and independent Antigravity review remain NOT RUN.
- Updated 設計書 PDFs remain stale / not regenerated.

## Documentation state

- `KRL-UL-001`: 1.18
- `KRL-SF-001`: 0.7
- `KRL-SF-002`: 3.1
- `KRL-FL-001`: 0.7
- `KRL-TS-001`: 1.17
- Screen layout draft: 0.4
- ToDo 設計書 review record: `review/sekkeisho/20261120-todo-hierarchy-ux-sync.md` (`NOT RUN` for independent review)

## Next step

Continue Stage 8 in order: user/device Test app lần 1, resolve its findings, complete UI, then Test app lần 2. AWS setup/deployment remains gated on review of Test 2 results.

## Excluded local files

- `docs/invoices.jpg` is user-owned and was not staged.
- `.taste-skill/direction.json` is a local generated direction file and was not staged.

## Update — Stage 8 Home-to-task flow (2026-11-23)

User checkpoint: about 90% of the UI from Home through image capture and task saving is complete. The user says the real flow is now stable. Keep the remaining work open for the user's next device review; do not treat the UI phase as complete yet.

### Included in this commit

- Home/Dashboard visual refresh and Home navigation/empty/loading behavior helpers.
- Before You Capture, Check and Send, Mock AI Result, and Proposed task combo visual updates, with the existing flow and actions retained.
- Privacy review resets when captured pages change; duplicate scanner page IDs are made unique.
- Local UI assets for Home and document preparation.
- PHP upload limits for the app container aligned to the existing API contract: 5 MB per file, 32 MB per request, up to 10 files. The API still enforces 30 MB total.

### Runtime and verification

- Mobile `.env.local`: `EXPO_PUBLIC_DOCUMENT_AI_MODE=real`; backend `.env`: `AI_MODE=real`. Both are local environment files and are not committed.
- Recreated only the backend app container. PostgreSQL and its volume were left running and unchanged.
- PHP runtime reported `upload_max_filesize=5M`, `post_max_size=32M`, `max_file_uploads=10`.
- `GET /api/v1/health`: `status=ok`, `database=up`.
- Mobile `npm run typecheck`: PASS. `git diff --check`: PASS. Jest: NOT RUN in this checkpoint.
- User confirmed the real upload/analysis flow is now stable; this is user-reported device feedback, not an independent device QA record.
- Antigravity review was not run per the user's instruction. No design documents were changed.

### Remaining

- Stage 8 UI is approximately 90% complete per the user. Resume with the user's real-device visual review of the Home-to-save flow and address any remaining layout or runtime findings.
- Imported `design/`, generated `.taste-skill/direction.json`, `docs/invoices.jpg`, and `docs/presentations/` are outside this commit and remain untouched.