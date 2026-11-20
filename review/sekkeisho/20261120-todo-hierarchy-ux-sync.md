# 設計書 correction review — ToDo hierarchy UX sync

- Task / branch / worktree: KuraLife ToDo UX sync / `main` / `C:\Sites\kuralife`
- Trạng thái: `NOT RUN` (independent review)
- Handoff: Chưa tạo. User đã yêu cầu nội bộ tự kiểm tra, không gọi Antigravity.

## Lỗi và căn cứ

| Tài liệu / mục / ID | Version cũ → mới | Nội dung sai và biểu hiện khi code/test | Nguồn ưu tiên hoặc bằng chứng độc lập | Sửa đổi | Code / API / Data / Test bị ảnh hưởng |
|---|---|---|---|---|---|
| `KRL-UL-001` §4.9 `SCR-TODO-001` | 1.17 → 1.18 | Mô tả list phẳng; hiện notification status trên cả completed ToDo; thao tác và trạng thái Group chưa có. | User yêu cầu Goal/Subtask progress và không cần reminder cho nhiệm vụ hoàn thành; source `mobile/src/screens/TodoScreen.tsx`, `mobile/src/todo/todoHierarchy.ts`, `mobile/src/notifications/todoReminderSettings.ts`. TypeScript pass; Jest 19 suites / 98 tests pass trong lượt code trước. | Thêm Task Plan group, API progress, Group disclosure, context row, điều kiện Reminder, More/Close và các state/fallback. | Mobile ToDo screen; dùng Task Plan detail hiện hữu, không đổi API/Data contract. |
| `KRL-SF-001` §4, §5, §6 | 0.6 → 0.7 | Screen List ghi ToDo chỉ gồm status/filter và để Filter/Grouping `TBD`. | User yêu cầu biểu diễn parent-child/progress; `TodoScreen` và `buildTodoListEntries`. | Ghi hierarchy/progress, expanded/collapsed, unavailable state và trạng thái acceptance còn chờ thiết bị. | Screen coverage cho `FR-TODO-002`; test cases `TC-TODO-019`–`021`. |
| `KRL-SF-002` §9 `FLOW-TODO-002` | 3.0 → 3.1 | Flow cũ mở ToDo detail và không ghi action modal/close; §9.1 yêu cầu Reminder status cả completed. | Source `TodoScreen.tsx`: inline Edit, More modal, `onRequestClose`; helper `canConfigureTodoReminder`. Mermaid được render bằng `mmdc` thành `_work/rendered/todo-flow-validation.png`. | Cập nhật flow và quy tắc filter/group/progress/reminder/delete. | Mobile UX; API và Data không đổi. |
| `KRL-FL-001` §5.4 `FR-TODO-002` | 0.6 → 0.7 | AC hiện tại thiếu hierarchy, tiến độ chính xác từ API, điều kiện Reminder UI và nút đóng More. | User-directed UI work và source helper/screen nêu trên. | Thêm `AC-TODO-002-06`–`08`; tổng AC tăng từ 96 lên 99; cập nhật traceability. | ToDo UI acceptance và `TC-TODO-019`–`021`. |
| `KRL-TS-001` TC-TODO-011/018, §13 | 1.16 → 1.17 | Test cũ kỳ vọng notification status trên completed rows; thiếu hierarchy/progress và More close. | `TodoScreen.tsx`, `todoHierarchy.test.ts`, `todoReminderSettings.test.ts`. | Sửa TC-TODO-011/018, thêm TC-TODO-019–021; giữ manual/device cases là `NOT RUN`. | TypeScript/Jest kiểm tra được; full UI/device acceptance chưa chạy. |
| Draft `KRL-UL-001` §5.8 | 0.3 → 0.4 | Wireframe draft vẫn nói sort control, row mở detail, view mặc định 要対応; không có parent-child, progress hoặc More Close. | User request và source screen hiện tại. | Cập nhật component inventory, flow, Reminder eligibility và revision history. | Đồng bộ draft tham chiếu với `KRL-UL-001` hiện hành. |

## Kiểm tra tài liệu

- Frontmatter `version` và bảng `バージョン` khớp trên năm tài liệu hiện hành: `PASS`.
- Mỗi tài liệu sửa có dòng `改訂履歴` với version/ngày/lý do: `PASS`.
- Thiết kế liên quan đã đồng bộ: Screen Layout, Screen List, Screen Flow, Function List, Test Specification và Screen Layout Draft. API/Data design không đổi vì contract/data không đổi.
- Mermaid `FLOW-TODO-002`: `mmdc` 11.15.0 render thành công; preview: `_work/rendered/todo-flow-validation.png`.
- PDF: `STALE / NOT UPDATED` — các PDF hiện hữu của `KRL-UL-001`, `KRL-SF-001`, `KRL-SF-002`, `KRL-FL-001`, `KRL-TS-001` chưa render/QA lại. Screen Layout Draft không có PDF tương ứng.

## Antigravity Challenge / Verification

| Tài liệu | Finding / phản biện | Kết quả `VERIFIED CLOSED` / `OPEN` / `BLOCKED` / `NOT RUN` | Bằng chứng kiểm tra độc lập |
|---|---|---|---|
| Tất cả sáu tài liệu | Independent review không được chạy theo workflow nội bộ hiện tại. | `NOT RUN` | Không có Antigravity Challenge/Verification trong task này. |

## Cần quyết định của user

- Không có quyết định mới cần chặn việc đồng bộ. Device acceptance của các test ToDo mới vẫn cần thực hiện ở đợt kiểm thử app sau.
