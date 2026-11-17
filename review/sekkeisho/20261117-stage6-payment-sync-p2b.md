# Sekkeisho correction review — Stage 6 payment sync P2B

- Task / branch / worktree: Stage 6 Payment history / Bills sync / `main` / `C:\Sites\kuralife`
- Trạng thái: `OPEN` / independent Antigravity review `NOT RUN`
- Handoff: direct Codex run; no coordinator handoff was created

## Lịch sử và cắt lớp thay đổi

| Tài liệu / mục / ID | Version cũ → mới | Nội dung thay đổi | Căn cứ | Code / API / Data / Test |
|---|---|---|---|---|
| `KRL-SF-002` Bills / Payment history | 1.9 → 2.0 | Bills có history ở đầu; Schedule month cell và payment ToDo dùng cùng occurrence; paid sync hai chiều | User đã chốt không muốn check hai lần | `payment_schedule_id`, completion service |
| `KRL-UL-001` `SCR-PAY-001` | 1.7 → 1.8 | UI hiển thị history và check cùng `payment_record` | P1 Bills UI và user-approved flow | Schedule response/client contract |
| `KRL-TD-001` `payment_records` | 1.3 → 1.4 | Thêm nullable `payment_schedule_id`, occurrence link và Schedule/History relation | Migration + focused/full tests | FK, unique schedule/month, presenter |
| `KRL-API-001` API-PAY / API-TODO-005 | 0.15 → 0.16 | Schedule trả occurrences; paid update hoàn thành linked ToDo; ToDo complete cập nhật linked payment | `PaymentSynchronizationTest` | CRUD/update/complete transaction |

## Kiểm tra tài liệu

- Frontmatter, metadata version và `改訂履歴` đã tăng đồng bộ.
- `payment_schedule_id` là nullable để payment history một lần vẫn hoạt động.
- Một Schedule chỉ có tối đa một occurrence cho mỗi `billing_month`; record không gắn Schedule vẫn cho phép nhiều bản ghi như contract cũ.
- Uncheck/reopen ToDo chưa được thêm; batch này chỉ đồng bộ hành động đánh dấu đã thanh toán.
- PDF liên quan: `STALE / NOT UPDATED`; chưa render lại PDF.

## Antigravity Challenge / Verification

| Tài liệu | Finding / phản biện | Kết quả | Bằng chứng độc lập |
|---|---|---|---|
| All four documents | Independent review chưa chạy trong direct run | `NOT RUN` | Chưa có coordinator result |

## Verification evidence của Codex

- Focused payment schedule/sync: `7 tests / 69 assertions PASS`.
- Backend full suite: `52 tests / 327 assertions PASS`.
- Mobile typecheck: `PASS`.
- Mobile Jest: `9 suites / 37 tests PASS`.
- PHP syntax cho các file backend thay đổi: `PASS`.
- Local migration `2026_11_17_170000_add_payment_schedule_id_to_payment_records_table`: `PASS`.
- `git diff --check`: `PASS`, chỉ còn line-ending warnings hiện có.
