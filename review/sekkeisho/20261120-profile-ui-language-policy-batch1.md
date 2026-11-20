# 設計書 correction review — Profile UI language / Usage Policy Batch 1

- Task / branch / worktree: Profile UI language + Usage Policy Batch 1 / current `main` checkout / `C:\Sites\kuralife`
- Trạng thái: `OPEN` — Codex đã kiểm tra nội bộ; Antigravity independent review `NOT RUN` theo chỉ dẫn người dùng.
- Handoff coordinator: Không tạo; lượt này không gọi Antigravity/coordinator theo chỉ dẫn trước đó của người dùng.

## Phạm vi và truy vết

- Yêu cầu người dùng: Profile có lựa chọn UI language; mặc định theo ngôn ngữ thiết bị; lưu lựa chọn User trên Server; sáu ngôn ngữ đồng bộ với AI explanation selector; thêm Usage Policy entry.
- Requirement: `FR-AUTH-004`, `AC-AUTH-004-01..04` (`KRL-FL-001` v0.6).
- Flow/Screen: `KRL-SF-002` v3.0 §10.3; `KRL-UL-001` v1.17 §4.9, §4.11.
- API/Data: `KRL-API-001` v0.21 §6.4; `KRL-DATA-001` v1.4 §4; `KRL-TD-001` v1.7 §4.1.
- Test: `KRL-TS-001` v1.16 TC-AUTH-007, TC-POLICY-001.
- Readiness: Auth/Profile cơ bản `PASS`; thay đổi UI/API/DB local được phép. Không áp dụng provider hay cloud.
- Git trước task: `main` ahead 10, nhiều thay đổi Stage 7/8 chưa commit; đã giữ nguyên. Chỉ Profile feature mới được thêm trong lượt này.

## 設計書 updates

| Tài liệu / mục | Version cũ → mới | Căn cứ và thay đổi | Ảnh hưởng |
|---|---|---|---|
| `2026-10-28_kuralife-design-baseline.md` — quyết định 2026-11-20 | Không version hóa | Quyết định người dùng xác nhận: Profile, auto theo thiết bị, sáu ngôn ngữ, lưu Server, Usage Policy Draft. Ghi `TBD` về operator/legal/content trước phát hành. | Chốt UI options; nội dung policy vẫn Draft. |
| `KRL-FL-001-function-list.md` §2/§5 | 0.5 → 0.6 | Thêm `FR-AUTH-004`, `AC-AUTH-004-01..04` và trace test. | Requirement source cho Profile setting/policy entry. |
| `KRL-SF-001-screen-list.md` §4–6 | 0.5 → 0.6 | Thêm `SCR-POLICY-001`, `STATE-POLICY-001` và coverage `FR-AUTH-004`; chỉ rõ phần còn Partial. | Đồng bộ danh sách Screen/State/FR. PDF chưa có thay đổi. |
| `KRL-SF-001-screen-list.md` §4–6 | 0.5 → 0.6 | Thêm `SCR-POLICY-001`, `STATE-POLICY-001` và coverage `FR-AUTH-004`; chỉ rõ phần còn Partial. | Đồng bộ danh sách Screen/State/FR. PDF chưa có thay đổi. |
| `KRL-UL-001-screen-layout.md` §3/§4.9/§4.11 | 1.16 → 1.17 | Profile language list, auto/fallback, save behavior; thêm `SCR-POLICY-001` với Draft badge. | Mobile Profile/UsagePolicy screens. PDF còn cũ. |
| `KRL-SF-002-screen-flow.md` §10.3 | 2.9 → 3.0 | Auto/manual language precedence, locale refresh, server-save behavior và policy route. | Navigation/locale flow. PDF còn cũ. |
| `KRL-API-001-api-design.md` §6.4 / Stage 2 summary | 0.20 → 0.21 | User summary thêm `ui_language`; `PATCH /me` hỗ trợ `auto/ja/vi/my/ne/id/km`, validation, field omission semantics. | ProfileController, UserPresenter, mobile API/auth context. PDF còn cũ. |
| `KRL-DATA-001-data-design.md` §4 | 1.3 → 1.4 | `ui_language=auto` lưu Device locale preference; khác AI explanation language. | UserProfile semantics. PDF còn cũ. |
| `KRL-TD-001-table-definition.md` §4.1 | 1.6 → 1.7 | `user_profiles.ui_language` default/allowed values; migrate old `ja` initial values to `auto`. | Additive local migration. PDF còn cũ. |
| `KRL-TS-001-test-specification.md` traceability/§6 | 1.15 → 1.16 | Thêm Profile locale, persistence, invalid code, fallback, precedence và Terms draft expectations. | Mobile unit/API, Laravel feature test, future device review. PDF còn cũ. |

## Implementation

- Backend: `PATCH /me` accepts only `auto`, `ja`, `vi`, `my`, `ne`, `id`, `km`; summary includes the saved value. Migration changes legacy `ja` preference to `auto` and changes its default.
- Mobile: added `expo-localization` `~58.0.5`; refreshes device locales on Android app foreground. `auto` selects the first supported language in device order, fallback `ja`. Manual choice is stored in User Profile and takes precedence.
- UI covered in this batch: Profile, bottom navigation labels, and Usage Policy page. Other app screens remain English and require follow-up localization batches before the six-language UI feature is complete.
- Usage Policy is a multilingual in-app Draft, visibly marked non-final. Text avoids naming operator/jurisdiction/retention promises; those remain TBD pending user review.
- Backup: `_work/backups/20261120-125342-profile-ui-language/` (pre-edit copies of all existing files in scope).

## Internal verification

- `mobile`: `npm test -- --runInBand` — PASS, 18 suites / 93 tests.
- `mobile`: `npm run typecheck` — PASS, exit 0.
- `git diff --check` — PASS; only Git LF/CRLF normalization warnings.
- PHP syntax: `ProfileController.php`, `UserPresenter.php`, new migration, `AuthProfileTest.php` — PASS (`php -l`).
- Laravel feature test: `NOT RUN TO COMPLETION`. Container PHP 8.4.28 started PHPUnit; `--debug` reached first test preparation and remained there until 30s timeout; bounded 45s attempt also timed out without test completion. Host PHP 8.2.24 is below Composer requirement 8.4.1. No backend behavioral PASS is claimed.
- Device/rendered UI: `NOT RUN`; no current device test requested/available in this batch.

## Chưa hoàn tất / giới hạn

- Antigravity Challenge / Rebuttal / Verification: `NOT RUN` by user direction; review status stays `OPEN`.
- PDF versions of the changed 設計書 are `STALE / NOT UPDATED`.
- Six-language translation coverage currently applies to Profile, bottom navigation and Usage Policy only. Remaining screens must be translated in subsequent small batches.
- Usage Policy is not approved for legal publication. Operator identity, contact, applicable law, data handling/retention and liability terms are still `TBD`.
