# 設計書 correction review — Stage 8 Bills UX Batch 1

- Task / branch / worktree: Stage 8 UX / Bills follow-up / current `main` checkout / `C:\Sites\kuralife`
- Trạng thái: `OPEN` — Codex internal checks passed; Antigravity independent review `NOT RUN` theo chỉ dẫn trước đó của người dùng.
- Handoff: Không tạo coordinator handoff vì batch này không chạy coordinator.

## Lỗi và căn cứ

| Tài liệu / mục / ID | Version cũ → mới | Nội dung sai và biểu hiện khi code/test | Nguồn ưu tiên hoặc bằng chứng độc lập | Sửa đổi | Code / API / Data / Test bị ảnh hưởng |
|---|---|---|---|---|---|
| `2026-10-28_kuralife-design-baseline.md`, Bills UX decision | Không version hóa | Home UX batch trước ghi vị trí thao tác PaymentRecord là TBD; người dùng chốt xóa đơn lẻ/toàn bộ tại Bills, không cần Edit history record. | Quyết định mới nhất của người dùng; kiểm tra `PaymentsScreen` và payment APIs hiện có. | Ghi progress theo tháng hiện tại, plan CRUD trong Monthly board, history cuối trang, xóa từng/all paid history, modal edit plan, confirmation và tác động giữ Plan/ToDo. | UI mobile; không đổi schema/API contract. |
| `sekkeisho/KRL-UL-001-screen-layout.md` §4.3A `SCR-PAY-001` | 1.15 → 1.16 | Screen spec đặt Payment history ở đầu, progress theo toàn board, và plan form/management riêng; không nêu per-record/Delete all history. | Quyết định mới nhất của người dùng; code hiện hữu dùng Schedule PATCH/DELETE và PaymentRecord DELETE. | Progress chỉ tính plan active và paid record trong tháng hiện tại. Header có Add plan; mỗi row có Edit/Delete. Edit dùng Modal. History chuyển xuống cuối và chỉ gồm `paid_by_user`; có delete một/all bằng xác nhận. | `PaymentsScreen.tsx`; `monthlyBoardProgress.ts`; `api/client.ts`; `TC-BILLS-001 - 004`. PDF `KRL-UL-001-screen-layout.pdf` còn cũ. |
| `sekkeisho/KRL-SF-002-screen-flow.md` §9.2–9.3 | 2.8 → 2.9 | Flow còn yêu cầu payment rows/edit/delete trong Dashboard và history trên đầu Bills. | Yêu cầu Home trước đó và Bills hiện hữu. | Home chỉ dùng aggregate; Bills plan modal/row actions, current-month progress, bottom History, delete semantics và partial failure được xác định. | React Native navigation/screen behavior; không đổi API/schema. PDF `KRL-SF-002-screen-flow.pdf` còn cũ. |
| `sekkeisho/KRL-TS-001-test-specification.md` traceability, TC-PAY, TC-BILLS | 1.14 → 1.15 | Chưa có acceptance cho current-month Progress, plan modal CRUD, bottom History, bulk pagination/failure. | User requirements và API boundary hiện có; kiểm tra endpoint `payment_records?page=...` trả 20 record/trang. | Thêm TC-BILLS-001–004; TC-PAY-006/007 tiếp tục cover API lifecycle/image behavior. | `PaymentsScreen`, `api.paymentRecords.listAll`, API client Jest test, progress unit tests. PDF `KRL-TS-001-test-specification.pdf` còn cũ. |

## Kiểm tra tài liệu

- Frontmatter `version` và bảng `バージョン` khớp: `KRL-UL-001` 1.16, `KRL-SF-002` 2.9, `KRL-TS-001` 1.15.
- Dòng `改訂履歴` có version/ngày/lý do: có trong cả ba tài liệu.
- Các 設計書 liên quan đã đồng bộ hoặc lý do chưa sửa: baseline, screen layout, flow và test specification đồng bộ. Backend API/schema không thay đổi.
- PDF liên quan: `STALE / NOT UPDATED` — chưa render/QA.

## Antigravity Challenge / Verification

| Tài liệu | Finding / phản biện | Kết quả | Bằng chứng kiểm tra độc lập |
|---|---|---|---|
| KRL-UL-001 | `NOT RUN` theo chỉ dẫn người dùng không gọi Antigravity cho internal checks. | `NOT RUN` | Chưa có independent review. |
| KRL-SF-002 | `NOT RUN` theo chỉ dẫn người dùng không gọi Antigravity cho internal checks. | `NOT RUN` | Chưa có independent review. |
| KRL-TS-001 | `NOT RUN` theo chỉ dẫn người dùng không gọi Antigravity cho internal checks. | `NOT RUN` | Chưa có independent review. |

## Kiểm tra nội bộ của Codex

- `npm test -- --runTestsByPath src/payments/monthlyBoardProgress.test.ts src/api/client.test.ts` — PASS, 2 suites / 15 tests.
- `npm test -- --runInBand` — PASS, 16 suites / 77 tests.
- `npm run typecheck` — PASS, exit code 0.
- `git diff --check -- ...` — PASS; chỉ có thông báo Git chuẩn hóa LF/CRLF.
- App render/device preview — `NOT RUN`; app-wide test vẫn thuộc giai đoạn tiếp theo sau UX batches.

## Cần quyết định của user

- Không chặn batch này. Delete all được xác định là xóa toàn bộ History record đang `paid_by_user`; Record chưa hoàn tất vẫn ở trạng thái hiện tại.
