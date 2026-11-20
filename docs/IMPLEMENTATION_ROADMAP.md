---
document: KuraLife Implementation Roadmap
status: Stage 7 mock-acceptance closed; Stage 8 UX and app testing next
updated: 2026-11-20
source_priority: current user decision > design baseline > sekkeisho Markdown > readiness plan
---

# KuraLife Implementation Roadmap

Tài liệu này là roadmap canonical duy nhất cho implementation hiện tại. Nó tách
`Product Requirements`, `Design Decisions` và `Implementation Stages` để tránh
biến chi tiết kỹ thuật thành yêu cầu sản phẩm hoặc biến đề xuất thành quyết định
đã duyệt.

## 1. Phạm vi và trạng thái nguồn

### Product Requirements

Các yêu cầu MVP sau được giữ nguyên từ design baseline và 設計書 Markdown:

- KuraLife là mobile app cho người nước ngoài sống tại Nhật Bản; frontend chính là React Native.
- Backend là Laravel; database là PostgreSQL do Supabase cung cấp ở môi trường đích.
- MVP có đăng ký/đăng nhập, Profile, đọc giấy tờ nhiều trang, AI review, Candidate → ToDo, tiến độ ToDo, Payment history và Dashboard.
- AI Candidate không tự trở thành dữ liệu lâu dài; chỉ ToDo do người dùng xác nhận mới được lưu.
- `行政`, `保険`, `税金` được giữ là các category riêng; `due_at` là ngày nullable, không tự thêm giờ hoặc timezone.
- Notification dùng giờ Nhật Bản, nhắc trước 3 ngày và 1 ngày; hoàn thành Payment ToDo chỉ là ghi nhận của người dùng.
- Next.js Web, auto bank verification, related-document check và AI follow-up detection vẫn deferred/out of scope của MVP hiện tại.

Nguồn chính: design baseline; `sekkeisho/KRL-FL-001-function-list.md` v0.5;
`sekkeisho/KRL-API-001-api-design.md` v0.9;
`sekkeisho/KRL-DATA-001-data-design.md` v0.8;
`sekkeisho/KRL-TD-001-table-definition.md` v0.8.

### Design Decisions

| Quyết định | Trạng thái | Cách roadmap sử dụng |
|---|---|---|
| API base path `/api/v1`, JSON UTF-8, field API `snake_case` | DESIGN DECISION | Dùng từ Stage 1 cho health endpoint; payload nghiệp vụ còn được đóng băng ở Stage 2/3. |
| Laravel Sanctum Bearer token, hạn 30 ngày | DESIGN DECISION trong API | Chỉ triển khai ở Stage 2; Stage 1 không làm Auth. |
| `due_at` nullable date và không suy diễn thời gian | CONFIRMED trong Data/API/Test | Giữ trong migration/API về sau; không ảnh hưởng health foundation. |
| Topology đích mobile → Laravel → Supabase PostgreSQL | CONFIRMED; INF v0.1 còn Draft/partial | Stage 1 dùng PostgreSQL local thay Supabase; AWS/CloudFormation để Stage 9, sau Stage 8 app-test gate. |
| PHP/Laravel version, local image, port, Compose layout | IMPLEMENTATION DECISION cho Stage 1 | Chọn PHP 8.4, Laravel 13.11, PostgreSQL 16, một app container + một db container. PHP 8.4 là yêu cầu của dependency lock đã resolve. Không sửa INF vì đây là local foundation, không phải AWS decision. |
| Queue, cache, storage, FCM, Gemini, secret store, TLS proxy | TBD/Deferred | Không thêm service ở Stage 1; chốt tại stage có dependency thực tế. |

Các mục `PROPOSED`, `TBD`, `Draft` trong 設計書 không được nâng thành
`CONFIRMED` bởi roadmap này. Readiness `PASS` chỉ là gate bắt đầu code, không
phải runtime PASS hoặc release approval.

## 2. Dependency graph

```text
Stage 0 roadmap alignment
        |
        v
Stage 1 Docker + Laravel + PostgreSQL foundation
        |
        +--> Stage 2 Authentication + Profile API
        |          |
        |          v
        +--> Stage 3 ToDo + Payment + Dashboard API
        |          |
        |          v
        +--> Stage 4 React Native foundation
                   |
                   v
             Stage 5 Camera + Review + Mock AI flow
                   |
                   v
             Stage 6 Real AI + Privacy implementation
                   |
                   +--> Stage 7 Notification
                   |
                   v
             Stage 8 UX polish + two full app-test rounds
                   |
                   v
             Stage 9 AWS setup + deployment
```

Stage 2 và Stage 3 đều phụ thuộc nền Stage 1. Stage 4 có thể bắt đầu sau khi
API foundation ổn định, nhưng phải dùng contract đã được chốt. Stage 5 cần
mobile foundation và các API/mock boundary; Stage 6 cần privacy gate, provider
terms và dữ liệu test anonymized. Stage 7 cần Auth/Profile, ToDo ownership và
device contract. Stage 7 đã được người dùng chấp nhận sau khi chạy luồng mock;
push thật được chuyển sang Stage 8 app-test rounds. Stage 9 chỉ bắt đầu sau
khi Stage 8 Test app lần 2 có kết quả chấp nhận được.

Không còn dependency vòng tròn: backend foundation không chờ mobile; mobile
không đưa vào Docker Compose; AI, Storage, FCM và AWS không chặn Stage 1.

## 3. Stages và vertical slices

| Stage | Vertical slice có thể chạy | Điều kiện kỹ thuật cần chốt trước stage | Definition of Done |
|---|---|---|---|
| 0. Roadmap finalization | Roadmap được trace tới source và không chồng phase | MVP boundary, source priority, deferred list | Roadmap này được cập nhật; dependency và DoD của từng stage rõ; không sửa MVP. |
| 1. Docker backend foundation | Compose khởi động app + PostgreSQL; `/api/v1/health` trả kết quả DB; migration và PHPUnit chạy | Docker Desktop, PHP/Laravel image, PostgreSQL image, local env, port binding | `docker compose config`, build, startup, DB health, Laravel bootstrap, DB connection, migration, health, PHPUnit, restart và persistence đều có evidence thực tế. |
| 2. Authentication & Profile API | Register → login → session → logout/profile trên local DB | Auth response/error, Sanctum token lifecycle, ownership, display name, deletion boundary | API và migration chạy; tests cho validation, token revoke, ownership và password secrecy; chưa claim mobile E2E. |
| 3. ToDo, Payment & Dashboard API | User-confirmed ToDo → list/progress; Payment records → Dashboard | Candidate save/idempotency, Payment record identity, pagination/sorting, response contract | CRUD/ownership/constraint/partial lifecycle tests chạy; không tự lưu Candidate chưa xác nhận. |
| 4. React Native Foundation | Mobile app chạy trên host/emulator và gọi local API | API base URL theo host/emulator/device, secure token storage, navigation baseline | App bootstrap/navigation/API client test chạy; không đưa mobile vào backend Compose. |
| 5. Camera, Review & Mock AI Flow | Capture nhiều trang → review → mock analysis → candidate selection | Camera permission/error states, page order, quality boundary, mock schema, transient expiry | Mock flow chạy; Candidate chỉ lưu qua user action; E1 image-quality gate vẫn tách riêng nếu chưa có evidence. |
| 6. Real AI & Privacy | Privacy Review → provider adapter → result/candidate, có retry/expiry/purge | Provider data-use/cost, anonymized corpus, privacy states, retention, queue/storage boundary | Provider contract, semantic validation, privacy rejection, quota, purge và no-PII logging có evidence; không dùng PII trước gate. |
| 7. Notification | ToDo due date → Task Plan combo opt-in → ToDo settings/status → mock provider path | Per-ToDo preference, 09:00 JST, retry/cancel, token/permission lifecycle | CLOSED FOR CURRENT IMPLEMENTATION by user decision after user-run mock flow was reported OK. Coordinator-verified batches remain distinguished from user-reported UI acceptance. Scheduler concurrency and real FCM/APNs/device receipt remain `NOT RUN`; carry to Stage 8 app tests. |
| 8. UX polish and app acceptance | UX adjustments → Test app 1 → complete UI → Test app 2 | User feedback, local API/mock availability, test scenarios and acceptance notes | Follow the ordered 8.1–8.4 plan in §9. Test 2 records whole-app regression and real notification checks as `PASS`, `FAIL`, `BLOCKED`, or `NOT RUN`; do not infer delivery from mock acceptance. AWS work is gated on this stage. |
| 9. AWS setup and deployment | Accepted local app → AWS/Supabase environment → controlled deployment | Region, VPC, EC2, TLS, secrets, backup/restore, monitoring, RPO/RTO and cost | CloudFormation validation, security review, deploy, smoke/E2E, backup/restore and rollback evidence; deployment itself requires explicit user release authorization. |

## 4. Stage 1 execution contract

### In scope

- Docker Compose với một `app` container và một `db` container.
- PHP 8.4 CLI image, Laravel 13.11 skeleton mới, Composer trong Docker.
- PostgreSQL 16 local container với named volume `kuralife_pgdata`.
- Local environment variables qua `backend/.env` (không commit); `.env.example` chỉ chứa placeholder.
- API routing `/api/v1/health`, request ID và database connectivity check.
- Laravel default migration baseline và PHPUnit feature test cho health contract.
- Hướng dẫn start/stop/restart/persistence trong `backend/README.md`.

### Explicitly out of scope

Auth, Profile API, ToDo, Payment, Dashboard, Camera, AI, Notification,
Supabase/AWS, Redis, Nginx, MinIO, queue worker, scheduler, production TLS,
production database và mobile business logic.

### Stage 1 assumptions

- Local app chỉ bind `127.0.0.1`; không công khai ra LAN.
- PostgreSQL port host mặc định là `54329`, app port host mặc định là `8080`.
- `docker compose down` giữ named volume; `down -v` là thao tác phá hủy và
  không nằm trong quy trình thông thường.
- Migration không tự chạy trong container startup; chạy explicit để dễ debug và
  tránh thay đổi schema ngoài ý muốn.

## 5. Stage 1 verification matrix

| Check | Evidence required | Status / evidence date |
|---|---|---|
| Compose config | `docker compose config` exit 0 | PASS - 2026-11-09 |
| Docker build | app image build exit 0 | PASS - 2026-11-09 |
| Startup | app/db containers running | PASS - 2026-11-09 |
| PostgreSQL health | Compose health `healthy` | PASS - 2026-11-09 |
| Laravel bootstrap | `php artisan about`/route inventory | PASS - 2026-11-09 |
| DB connection | `php artisan migrate:status` and health route | PASS - 2026-11-09 |
| Migration | `php artisan migrate --force` exit 0 | PASS - 2026-11-09 |
| API health | HTTP `GET /api/v1/health` with DB status | PASS - 2026-11-09 |
| PHPUnit | `php artisan test` exit 0 | PASS - 2026-11-09 |
| Restart persistence | recreate app/db process without volume removal, recheck migration/health | PASS - 2026-11-09 |
| Secret handling | `.env` ignored, no real secret in tracked files/logs | PASS - 2026-11-09 |

The verification table is updated only after commands are actually executed.

## 6. Source traceability for Stage 1

```text
Product/architecture requirement
  -> Laravel backend + PostgreSQL local foundation
  -> /api/v1 routing + health endpoint
  -> PostgreSQL connection + migration baseline
  -> PHPUnit + runtime Compose checks
```

Supporting sources: `KRL-INF-001` v0.1 §2-§3 for backend/database boundary;
`KRL-API-001` v0.9 §4 for `/api/v1`, JSON and request ID;
`KRL-TD-001` v0.8 §2, §8-§9 for PostgreSQL and migration/security rules;
`KRL-TS-001` v0.9 §1-§4 for evidence and `NOT RUN` semantics;
`audit/implementation-readiness-plan.md` §1-§3 for local schema/migration gate.

## 7. Handoff rule

After Stage 1, Antigravity reviews only Docker, Laravel bootstrap, PostgreSQL,
environment/secrets handling, API health and runtime evidence. Review status is
independent and is not implied by this roadmap or by passing local tests.

## Stage 3 just-in-time execution contract

Stage 3 implements the confirmed ToDo, Payment history and Dashboard MVP slice.
Manual ToDo and Payment CRUD are the active backend boundary; AI Candidate save,
invoice images, notifications, bank verification, account deletion and analytics
platform behavior remain deferred. ToDo dates are date-only, ToDo deletion is
soft delete with transactional Payment unlink, and Payment amounts are grouped
by currency without conversion. The local integer `users.id` compatibility
decision remains in force; production UUID alignment is still a pre-cloud gate.

## 8. Stage 2 just-in-time execution contract

Stage 2 uses the existing Auth/Profile MVP contract without adding business
features. The implementation decisions below resolve technical ambiguity only:

- Native API authentication uses Laravel Sanctum bearer tokens. Each issued
  token receives an explicit 30-day `expires_at`, matching the current API
  design decision; web sessions are not the mobile API authentication boundary.
- Registration normalizes email to lowercase, stores the normalized value in
  `users.email_normalized`, creates a one-to-one `user_profiles` row, and
  stores only a framework password hash. Login rate limiting counts failed
  credential attempts at five per 15 minutes and uses a shared cache store.
- PHPUnit remains SQLite `:memory:` by default. PostgreSQL integration tests
  use the independently named local database `kuralife_test`; no test command
  may target `kuralife`.
- The Stage 1 Laravel baseline already ran with integer `users.id`. Stage 2
  keeps that non-destructive compatibility shape for local migrations; UUID
  alignment for a new production schema is a pre-cloud migration decision and
  is not silently claimed as implemented here.
- `DELETE /api/v1/me` (account deletion) is not implemented in Stage 2. It is
  deferred to the data-lifecycle/account-deletion slice after ToDo, Payment,
  private image and purge contracts are available; Stage 2 must not return a
  fake success for it.

Stage 2 is complete only after the API contract, additive migrations, isolated
  PHPUnit suites, real HTTP checks, development DB integrity check and health
  regression all have recorded evidence. This does not authorize Stage 3.

## 9. Stage 8 UX and app-test roadmap

Keep this order. Record findings from each test before moving to the next step.

| Step | Work | Exit evidence |
|---|---|---|
| 8.1 UI/UX adjustments | Review current screens and flows; apply agreed polish items in small batches. Keep business/API behavior unchanged unless a separate decision approves it. | Updated UI and a short list of remaining UX findings. |
| 8.2 Test app lần 1 | Run the main app flow locally with mock data and the local API; record crashes, broken navigation, validation, API errors and notification-setting behavior. | Dated test notes with device/runtime, steps, results and defects. |
| 8.3 Complete UI | Resolve Test 1 findings and finish screens, loading/empty/error states, accessibility and visual consistency needed for the report. | UI checklist reviewed; unresolved items explicitly accepted or deferred. |
| 8.4 Test app lần 2 | Re-run the full app regression after UI completion. Include notification scheduler/concurrency and, when native provider/device setup is available, FCM/APNs receipt. Record provider acceptance separately from device display. | Test 2 report with `PASS`/`FAIL`/`BLOCKED`/`NOT RUN` per area. Stage 9 stays gated until results are reviewed. |

### Stage 7 closure record

- User reports the photo-to-mock-analysis → Task Plan combo notification opt-in → ToDo review flow worked as expected. This is user-reported mock-flow acceptance, not independent device verification.
- The local mock fixture uses a Goal due `2026-11-21` and a preparatory Subtask due `2026-11-20`. Notification status confirms saved preference only; it does not confirm a push was scheduled, accepted by a provider or displayed on a device.
- Stage 7 implementation is closed for transition into UX work. Real FCM/APNs, device receipt, scheduler concurrency and whole-app regression remain deferred to Stage 8 app tests and retain their actual evidence status.
- No `sekkeisho` version change is implied by this roadmap update. Existing PDFs and design-review statuses are unchanged.
