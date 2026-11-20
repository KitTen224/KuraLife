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
