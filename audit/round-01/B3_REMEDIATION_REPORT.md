# KuraLife — Báo cáo chỉnh sửa thiết kế Batch B3

- **Ngày:** 2026-10-30
- **Phạm vi:** F05, F09, F10, F12, NEW-01; chỉ sửa 設計書 Markdown và baseline phụ thuộc trực tiếp.
- **Quyết định nhóm trong chat:** 7 category code cho MVP; `KRL-FL-001` sở hữu AC; sau Review, 0 ToDo đã lưu → `SCR-HOME-001`, ≥1 ToDo → `SCR-TODO-001`; `display_name` tùy chọn và cho phép trống.
- **Backup trước sửa:** [`_work/backups/20261030-132343-b3-f10/`](../../_work/backups/20261030-132343-b3-f10/). Tên thư mục được tạo lúc bắt đầu F10; sau đó đã bổ sung bản sao của các file còn lại trước khi sửa chúng.

## 1. Kết quả theo finding

| Finding | Trạng thái thiết kế | Căn cứ và phần còn lại |
|---|---|---|
| F05 | `FIXED` | `KRL-DATA-001` §4.0 định nghĩa 7 code/label; AI schema, API, seed, Screen và Test cùng dùng bộ này. Prompt không còn mặc định mọi giấy tờ là hành chính. Chưa chạy mô hình hoặc migration. |
| F09 | `PARTIALLY_FIXED` | `KRL-FL-001` v0.2 có đủ 83 AC ID từ draft bằng tiếng Nhật và nối FR → TC ở mức nhóm. Nội dung AC được ghi rõ `PROPOSED`; nhóm chưa duyệt từng tiêu chí. Các AC phụ thuộc E1, B4, B5, B6 vẫn chờ kết quả/thiết kế tương ứng. |
| F10 | `FIXED` ở mức contract | Quy tắc `令和N年M月D日`/`元年` → ISO, kiểm ngày hợp lệ và đối chiếu với cụm gốc; thiếu hoặc mơ hồ → `null` + Warning. Có test case `TC-AI-016`. Chưa chạy parser hoặc AI thực tế. |
| F12 | `FIXED` ở mức thiết kế | “確認を終える” hoặc Confirm Back: 0 ToDo lưu thành công → Home, ≥1 → ToDo list; xóa transient qua `API-DOC-004`, giữ ToDo đã lưu. Có test `TC-TODO-006/009`. |
| NEW-01 | `FIXED` ở mức thiết kế | `display_name` tùy chọn khi đăng ký, chuẩn hóa trống thành `NULL`, có thể cập nhật/xóa ở Profile. API, UI, Data, Table, Test thống nhất. |

Không xử lý F01, F03, F04, F07, F08, F11, F13, F14 hoặc NEW-04 trong batch này. Những AC nói tới các chức năng đó vẫn là đề xuất và không đóng các finding ngoài B3.

## 2. Root cause, thay đổi nguồn và phụ thuộc

| Root cause | Trước → sau | File nguồn | File phụ thuộc trực tiếp |
|---|---|---|---|
| F05: danh mục DB/AI quá hẹp so với 企画書 và quyết định nhóm | 4 code → 7 code `administrative/insurance/tax/housing/utility/school/unknown`; AI result schema v1 → v2. | [KRL-DATA-001](../../sekkeisho/KRL-DATA-001-data-design.md) §4.0 | [KRL-TD-001](../../sekkeisho/KRL-TD-001-table-definition.md) seed; [KRL-AI-001](../../sekkeisho/KRL-AI-001-ai-contract.md) prompt/schema; [KRL-API-001](../../sekkeisho/KRL-API-001-api-design.md) validation; [KRL-SF-001 v0.2](../../sekkeisho/KRL-SF-001-screen-list-v0.2.md), [KRL-UL-001](../../sekkeisho/KRL-UL-001-screen-layout.md) label; [KRL-TS-001](../../sekkeisho/KRL-TS-001-test-specification.md) `TC-AI-017`. |
| F09: AC chỉ nằm trong draft tiếng Việt | 83 AC ID được rà soát, diễn đạt tiếng Nhật, giữ `PROPOSED` và nối tới Test; thêm `TC-AI-018`, `TC-TODO-010`, `TC-DASH-001` để thu hẹp khoảng trống truy vết. | [KRL-FL-001](../../sekkeisho/KRL-FL-001-function-list.md) §5 | `KRL-TS-001` §5, §8–9; [baseline](../../2026-10-28_kuralife-design-baseline.md). |
| F10: prompt/parser chỉ nhận ISO, thiếu quy tắc 和暦 | `kuralife-doc-v2` → `kuralife-doc-v3`; Reiwa đầy đủ đổi theo `2018+N`, `元年=1`; trước `2019-05-01`, ngày không tồn tại, thiếu thành phần hoặc bất đồng nguyên văn → `null`. | `KRL-AI-001` §6.2/6.5 | `KRL-API-001` `API-DOC-002`, `KRL-TS-001` `TC-AI-016`, [KRL-ADR-001](../../sekkeisho/KRL-ADR-001-gemini-development-policy.md), baseline. Mốc bắt đầu era đối chiếu với [内閣府](https://www.cao.go.jp/others/soumu/gengou/index.html). |
| F12: chưa chốt điểm rời Review | Thay “Home hoặc ToDo” bằng quy tắc theo số Save thành công; 0 Candidate vẫn cho đọc kết quả trước khi kết thúc; Back/Finish cần xác nhận khi còn Candidate chưa lưu. | [KRL-SF-002](../../sekkeisho/KRL-SF-002-screen-flow.md) §8/11 | `KRL-SF-001 v0.2`, `KRL-UL-001`, `KRL-API-001` `API-DOC-004`, `KRL-TS-001` `TC-TODO-006/009`, baseline. |
| NEW-01: Profile có tên nhưng Register không nhận và DB chưa nêu NULL | `display_name` tùy chọn, trim, tối đa 80 ký tự; bỏ trống/`null` → SQL `NULL`; `PATCH /me` phân biệt field vắng và field rỗng. | `KRL-API-001` `API-AUTH-001`/`API-PROFILE-002`, `KRL-DATA-001` | `KRL-TD-001`, `KRL-UL-001`, `KRL-SF-001 v0.2`, `KRL-TS-001` `TC-AUTH-006`, baseline. |

`KRL-SF-001-screen-list-v0.2.md` giữ tên file lịch sử để không làm đứt các liên kết hiện có; version trong frontmatter và metadata đã tăng thành 0.3. `KRL-SF-001-screen-list.md` v0.1 và PDF cũ không được sửa trong batch này.

## 3. Kiểm chứng và regression

- Đã đối chiếu F05/F10 với 企画書; Reiwa bắt đầu ngày 2019-05-01 theo 内閣府. Quy tắc hiện chỉ xử lý dạng `令和` đầy đủ; ký hiệu tắt và era khác không được tự suy đoán.
- Kiểm tra tĩnh 11 file đã sửa: frontmatter/metadata version khớp, liên kết Markdown nội bộ tồn tại, bảng có số cột nhất quán, code fence cân bằng. 83/83 AC ID của draft có mặt, không trùng ID; TC mới vẫn nằm trong `KRL-TS-001`.
- `git diff --check` đạt. Git đưa cảnh báo chuyển LF/CRLF khi thao tác file Windows, không báo lỗi whitespace.
- Đã rà soát các enum 4 code, tham chiếu điều hướng `TBD`, test range cũ trong tài liệu B3 hiện hành. `kuralife-doc-v2` còn trong lịch sử B1, không phải cấu hình hiện hành.
- **`NOT_RUN`:** app/AI parser, DB migration, test case runtime, hiệu năng, PDF export/render và kiểm thử trên thiết bị. B2/E1 vẫn chưa có bộ ảnh có nhãn.

## 4. Quyết định và rủi ro còn lại

1. Nhóm cần review **nội dung** 83 AC trong `KRL-FL-001` trước khi chuyển bất kỳ AC nào từ `PROPOSED` sang `CONFIRMED`. Việc chọn file sở hữu AC không đồng nghĩa phê duyệt nội dung draft.
2. `AC-DOC-002-*` vẫn cần E1 về phát hiện chất lượng ảnh; các AC liên quan notification, payment và account deletion có điều kiện triển khai phụ thuộc B5, B4, B6. Không coi chúng đã được nghiệm thu.
3. Thay đổi category enum đòi hỏi client/backend/schema v2 được triển khai đồng bộ sau này; không chấp nhận raw AI schema v1 như v2. Chưa có code ứng dụng nên chưa có kiểm thử tương thích runtime.
4. B4 là batch kế tiếp theo backlog: cần chốt TTL/cách cấp lại signed URL (D7) và thao tác edit/delete payment record độc lập (D9) trước khi sửa thiết kế.

Không sửa 企画書, code ứng dụng, migration, AWS/Supabase, template, PDF; không commit hoặc push.
