# 設計書 correction review — Stage 8 Home UX Batch 1

- Task / branch / worktree: Stage 8 UX 8.1 / current `main` checkout / `C:\Sites\kuralife`
- Trạng thái: `OPEN` — Codex đã đồng bộ nội bộ; Antigravity independent review `NOT RUN` theo chỉ dẫn trước đó của người dùng.
- Handoff: Không tạo coordinator handoff vì batch này không chạy coordinator.

## Lỗi và căn cứ

| Tài liệu / mục / ID | Version cũ → mới | Nội dung sai và biểu hiện khi code/test | Nguồn ưu tiên hoặc bằng chứng độc lập | Sửa đổi | Code / API / Data / Test bị ảnh hưởng |
|---|---|---|---|---|---|
| `2026-10-28_kuralife-design-baseline.md`, các quyết định UI Dashboard lịch sử và mục `2026-11-20 - Home UX decision` | Không version hóa | Quyết định cũ yêu cầu Payment history/record controls ở Dashboard, xung đột yêu cầu người dùng ngày 2026-11-20. | Quyết định mới nhất của người dùng; Bills hiện có history view, nhưng chưa có thao tác sửa/xóa từng PaymentRecord. | Đánh dấu các vị trí Dashboard cũ là `SUPERSEDED`; ghi quyết định mới: bỏ Overdue/Due soon, thêm importance chip, thay Payment history/total bằng monthly summary; CRUD location là `PROPOSED/TBD`. | Chỉ thay đổi bố cục Home; không đổi API/schema. |
| `sekkeisho/KRL-UL-001-screen-layout.md` §4.3 `SCR-HOME-001` | 1.14 → 1.15 | Home spec còn các priority summary, payment history và CRUD detail. | Yêu cầu người dùng; `DashboardController` cung cấp `payment_summary.state_counts`; `DashboardScreen` trước sửa đã hiển thị history và Payment totals. | Home spec chỉ còn ToDo preview (có importance chip), monthly payment summary và document action. Individual Payment edit/delete location để `TBD`. | `mobile/src/screens/DashboardScreen.tsx`; `monthlyPaymentStatus.ts`; `TC-DASH-001`. PDF `KRL-UL-001-screen-layout.pdf` còn cũ. |
| `sekkeisho/KRL-SF-002-screen-flow.md` §3 | 2.7 → 2.8 | Câu mô tả Home vẫn gắn Payment history với Dashboard. | Yêu cầu người dùng và hiện trạng có Bills history screen. | Home hiển thị ToDo preview + monthly status; Bills giữ history; không định vị CRUD cá nhân trong batch này. | Navigation/Screen behavior; không đổi API. PDF `KRL-SF-002-screen-flow.pdf` còn cũ. |
| `sekkeisho/KRL-TS-001-test-specification.md` TC-PAY-001/002/006/007, TC-DASH-001 | 1.13 → 1.14 | Test Dashboard đòi hiển thị Payment rows/history và không bao phủ monthly aggregate. | Yêu cầu người dùng; `payment_summary` gồm record count và state counts. | Chuyển expectation history sang Bills/ToDo Detail khi phù hợp; thêm 0 record / all paid / remaining states, importance chips và xác nhận không tuyên bố bank verification. UI location cho Payment CRUD để `TBD`. | `mobile/src/dashboard/monthlyPaymentStatus.test.ts` (6 cases). PDF `KRL-TS-001-test-specification.pdf` còn cũ. |

## Kiểm tra tài liệu

- Frontmatter `version` và bảng `バージョン` khớp: `KRL-UL-001` 1.15, `KRL-SF-002` 2.8, `KRL-TS-001` 1.14.
- Dòng `改訂履歴` có version/ngày/lý do: có trong cả ba tài liệu.
- Các 設計書 liên quan đã đồng bộ hoặc lý do chưa sửa: baseline, Screen Layout, Screen Flow và Test Specification đồng bộ cho Home. API, database và notification design không đổi.
- PDF liên quan: `STALE / NOT UPDATED` — chưa render/QA.

## Antigravity Challenge / Verification

| Tài liệu | Finding / phản biện | Kết quả | Bằng chứng kiểm tra độc lập |
|---|---|---|---|
| KRL-UL-001 | `NOT RUN` theo chỉ dẫn người dùng không gọi Antigravity cho internal check. | `NOT RUN` | Không có independent reviewer evidence. |
| KRL-SF-002 | `NOT RUN` theo chỉ dẫn người dùng không gọi Antigravity cho internal check. | `NOT RUN` | Không có independent reviewer evidence. |
| KRL-TS-001 | `NOT RUN` theo chỉ dẫn người dùng không gọi Antigravity cho internal check. | `NOT RUN` | Không có independent reviewer evidence. |

## Kiểm tra nội bộ của Codex

- `npm test -- --runInBand` — PASS, 15 suites / 72 tests; includes 6 monthly status/month-label checks.
- `npm run typecheck` — PASS, exit code 0.
- `git diff --check -- ...` — PASS, chỉ có thông báo chuẩn hóa LF/CRLF.
- App render/device preview — `NOT RUN`; KuraLife preview không có sẵn trong các app đang mở. App test đầy đủ vẫn thuộc giai đoạn sau theo roadmap.

## Cần quyết định của user

- Không chặn Home batch. Batch Bills kế tiếp cần chốt và triển khai nơi sửa/xóa PaymentRecord sau khi các nút đó được bỏ khỏi Home.
