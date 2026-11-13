# Handoff: Stage 5 — Multi-page Camera, Document Review & Mock AI

Status: `PARTIALLY COMPLETE / AWAITING INDEPENDENT REVIEW`
Executor: Codex
Workspace: `C:\Sites\kuralife`
Date: 2026-11-11
Scope: Stage 5 only. Real AI, external upload, notification and Stage 6 privacy implementation were not started.

## 1. Design trace and decisions

Relevant Markdown sources were read; PDF files were not read or regenerated:

- `docs/IMPLEMENTATION_ROADMAP.md` — Stage 5 contract: capture pages → review → mock analysis → candidate selection; candidate save requires user action.
- `sekkeisho/KRL-FL-001-function-list.md` v0.5 — `FR-DOC-001`, `FR-TODO-001`, `FR-SEC-001`.
- `sekkeisho/KRL-SF-001-screen-list-v0.2.md` v0.8 — `SCR-DOC-000` preparation, `SCR-DOC-001`, `SCR-DOC-002`, `SCR-AI-001`, language separation, candidate selection and privacy states.
- `sekkeisho/KRL-SF-002-screen-flow.md` v1.1 — preparation/capture/review/AI/candidate flow, save-before-leave boundary and transient local behavior.
- `sekkeisho/KRL-UL-001-screen-layout.md` v1.0 — preparation guide, camera, review, language, AI result and candidate controls.
- `sekkeisho/KRL-API-001-api-design.md` v0.11 — existing authenticated ToDo API; no Stage 5 backend endpoint was required.
- `sekkeisho/KRL-DATA-001-data-design.md` v1.0 — existing ToDo ownership/data contract; no image or analysis schema was added.
- `sekkeisho/KRL-SEC-001-privacy-security-design.md` v0.3 — privacy detector/redaction/consent boundaries remain `PROPOSED/TBD`.
- `sekkeisho/KRL-AI-001-ai-contract.md` v0.7 — language codes, mock/anonymized development boundary and candidate-review requirement.
- `sekkeisho/KRL-TS-001-test-specification.md` v1.0 — document, AI and candidate confirmation test cases.

Technical decisions for this stage:

- Use `expo-camera` compatible with Expo SDK 58; no Expo SDK upgrade or backend service was added.
- Use an in-memory `DocumentFlowProvider` for the transient Stage 5 session. App exit, logout or explicit discard removes local references; no image is persisted or uploaded.
- Use the confirmed maximum of 10 pages. Reorder is implemented with explicit Move up/Move down actions rather than adding a drag-and-drop dependency.
- Keep UI language and AI explanation language separate. Supported explanation codes are `ja_simple`, `vi`, `my`, `ne`, `id`, and `km`.
- Use a `MockAi` adapter with a structured `kuralife-mock-ai-result-v1` fixture. It has success, empty and failure modes and never calls a network provider.
- Candidate records start unselected. Only explicitly selected and edited candidates are sent to the existing authenticated `POST /api/v1/todos`; opening or viewing a result does not save anything.
- Image quality is represented only by local capture/review guidance. No blur, glare, OCR, PII detection, redaction or quality guarantee is claimed.

Canonical Markdown was version-bumped for the newly approved preparation step. The implementation does not resolve Stage 6 privacy detector/redaction/retention TBDs.

## 2. Implemented flow

`Home → Pre-capture privacy preparation → Capture → Review pages → Explanation language + local privacy boundary → Mock processing → Mock result → select/edit candidate → explicit Save selected as ToDo → Finish review`

Implemented screens:

- `DocumentCaptureScreen`: camera permission, preview, capture, 10-page limit, permission-denied/settings path and cancel.
- `DocumentPreparationScreen`: document type selection, manual cover guide example, Ready/Cancel boundary before camera. The guide is mock UI only and performs no detection or masking.
- `DocumentReviewScreen`: page preview, page selection, reorder, delete, add page and continue gate; no separate Retake action.
- `DocumentReviewScreen` keeps explanation language inline with the Review flow, local mock confirmation and development-only success/empty/failure fixture selector.
- `MockAiProcessingScreen`: local queued-like loading, success and failure/retry state.
- `MockAiResultScreen`: mock label, structured explanation, missing-field warning, candidate selection/editing, save boundary and discard confirmation.

## 3. Stage 4 backlog

- F4-01: fixed the mobile contract to `UserSummary.user_id: string`, matching the Laravel `UserPresenter` response (`(string) $user->getKey()`). Typecheck confirms the corrected contract compiles.
- F4-02: `userFacingError` now includes safe validation detail fields without exposing tokens or internals; new regression test added.
- F4-03: nested `**/_work/` is ignored in the Stage 4 checkpoint; backup/runtime artifacts are not staged.
- F4-04: ToDo filter controls now show an active visual state.

## 4. Verification evidence

| Check | Command | Result |
|---|---|---|
| Expo config | `npx expo config --type public` | PASS; `expo-camera` plugin and camera permission message resolved |
| TypeScript | `npm run typecheck` | PASS |
| Targeted tests | `npm test -- --runInBand src/document/mockAi.test.ts src/document/candidateFlow.test.ts src/api/client.test.ts` | PASS; 3 suites / 8 tests |
| Full mobile Jest | `npm test -- --runInBand` | PASS; 4 suites / 11 tests |
| Android export | `npx expo export --platform android` | PASS; Android bundle exported to ignored `mobile/dist` |
| Backend regression | Stage 1–4 backend tests | NOT RUN in this stage; no backend source/API/schema changed. Prior Stage 4 evidence remains valid. |
| Android preparation/camera transition | Android Studio embedded Pixel 8a API 36 emulator + Expo Go 58.0.5 | PASS for preparation selection, manual guide rendering and Ready → Camera transition; full Stage 5 flow remains partial |
| External AI call | Mock adapter/source review | PASS; no provider SDK, API key, upload or network request exists in Stage 5 flow |

## 5. Privacy and data boundary

- Camera pages are represented by local URI references in memory only.
- No raw image, OCR text, PII, prompt or provider response is logged or sent to Laravel/external AI.
- UI wording explicitly says mock processing is not PII detection, redaction, legal advice or an image-quality guarantee.
- Real privacy consent, detector placement, My Number handling, masking and retention policy remain deferred to Stage 6 decisions.
- Saved ToDos use the existing authenticated API only after an explicit user action; no Payment is created from candidates.

## 6. Performance and limitations

Measured execution:

- `npx expo install expo-camera`: approximately 14 seconds wall time; npm audit still reports the existing 24 low/moderate dependency findings.
- Targeted Jest: 12.426 seconds on the first run; later targeted run 2.803 seconds.
- Full Jest: 1.846 seconds.
- Android export: Metro Android bundle completed in approximately 9 seconds.

Remaining limitations:

- Full Android permission/capture/reorder/save flow is not yet fully verified in this continuation; preparation selection and Ready → Camera transition were observed.
- `expo-camera` requires a compatible Expo Go/native runtime; export success alone does not prove device camera behavior.
- Mock results are fixtures and must not be presented as real document analysis.

## 7. Reviewer focus

Antigravity should independently verify:

- Camera permission denial and return-to-settings behavior on Android.
- Multi-page ordering, retake/delete and 10-page boundary.
- Back/cancel behavior and transient-memory cleanup.
- Language selection persistence and separation from UI language.
- Mock success/empty/failure labels and absence of external calls.
- Candidate selection/edit/save boundary, duplicate prevention within the screen and authenticated ToDo ownership.
- Privacy wording does not imply real PII detection, consent or AI success.

## 8. Preparation flow continuation — 2026-11-11

- Home now opens `SCR-DOC-000` before `SCR-DOC-001`.
- Selectable mock types: Official notice, Payment notice, Residence document, School document and Other document.
- Selected type is transient in `DocumentFlowProvider`, shown again on the capture screen and cleared by the preparation Cancel/reset path.
- Manual black-bar examples are clearly labeled as illustration only. No raw image upload, OCR, PII detection or automatic redaction was added.
- Automated verification: `npm run typecheck` PASS, full mobile Jest PASS, `npx expo export --platform android` PASS.
- Runtime verification: Pixel 8a API 36 emulator showed the preparation screen, selected Official notice, rendered four guide rows and opened Camera after Ready.
- Remaining: Android full-flow evidence and independent Antigravity review are still required; Stage 5 remains `STAGE5_UX_PARTIALLY_COMPLETE`.

Final executor status: `STAGE5_UX_PARTIALLY_COMPLETE`.
