---
document_id: KRL-SF-001
title: KuraLife - Bản nháp danh sách màn hình
status: DRAFT
version: 0.2
date: 2026-10-28
language: Vietnamese
source: KRL-FL-001 và các quyết định giao diện của nhóm
---

# Bản nháp `画面一覧` - KuraLife

## 1. Mục đích và phạm vi

Tài liệu này là bản nháp đầu tiên cho danh sách giao diện của KuraLife. Mục tiêu là xác định giao diện nào là `Screen`, giao diện nào là `Modal`, và trạng thái nào chỉ là `UI State` trước khi làm `画面フロー`, `画面基本設計` và `画面レイアウト`.

Nguồn yêu cầu chức năng là [KRL-FL-001](../sekkeisho/KRL-FL-001-function-list.md). Các quyết định giao diện mới được đánh dấu rõ là `CONFIRMED`, `PROPOSED` hoặc `TBD`.

## 2. Quy tắc phân biệt UI

- `Screen`: màn hình có vị trí điều hướng riêng trong flow.
- `Modal`: giao diện hiển thị trên một Screen hiện tại; đóng lại để quay về Screen đó.
- `UI State`: loading, empty, error, retry, success, permission denied hoặc trạng thái dữ liệu; không tự tạo Screen riêng.
- Không xem popup bản dịch, popup chi tiết ToDo hoặc loading AI là một Screen độc lập.

## 3. Quyết định giao diện đã xác nhận

- Ngôn ngữ hiển thị UI của ứng dụng khác với ngôn ngữ giải thích AI được chọn trước khi phân tích.
- `SCR-DOC-001` và `SCR-DOC-002` là hai Screen riêng nhưng thuộc cùng một navigation flow.
- Chi tiết ToDo dùng Modal; không tạo Screen chi tiết ToDo riêng ở MVP.
- Lịch sử thanh toán nằm trong Dashboard; không tạo Screen Payment riêng ở MVP.
- Cài đặt notification nằm trong Profile; chưa tự tạo Screen cài đặt notification riêng.

## 4. Danh sách Screen và Modal

| Screen/Modal ID | Tên tiếng Nhật | Tên tiếng Việt | UI Type | Mục đích | Functional Requirement liên quan | Điều hướng chính | UI State cần thiết | Trạng thái quyết định |
|---|---|---|---|---|---|---|---|---|
| `SCR-AUTH-001` | ユーザー登録 | Đăng ký | Screen | Tạo tài khoản người dùng mới. | `FR-AUTH-001` | Mở từ luồng xác thực -> `SCR-AUTH-002` hoặc `SCR-HOME-001` | Validation error, tài khoản trùng, loading, network error, success | `CONFIRMED` |
| `SCR-AUTH-002` | ログイン | Đăng nhập | Screen | Đăng nhập và tạo phiên truy cập. | `FR-AUTH-002` | Đăng nhập thành công -> `SCR-HOME-001`; đi tới `SCR-AUTH-001` | Sai thông tin, loading, network error, session expired | `CONFIRMED` |
| `SCR-HOME-001` | ダッシュボード | Dashboard | Screen | Hiển thị ToDo, deadline, notification và lịch sử thanh toán theo tháng. | `FR-DASH-001`, `FR-TODO-002`, `FR-NOT-001`, `FR-PAY-002` | Sau đăng nhập; mở chụp giấy tờ, ToDo, Profile; payment nằm trong cùng Screen | Loading, ToDo empty, payment empty, overdue, completed, notification error | `CONFIRMED` |
| `SCR-DOC-001` | 書類撮影 | Chụp giấy tờ | Screen | Chụp giấy tờ một hoặc nhiều trang bằng camera. | `FR-DOC-001` | `SCR-HOME-001` -> `SCR-DOC-002`; hủy -> Dashboard | Camera permission, permission denied, camera unavailable, capturing, page count | `CONFIRMED` |
| `SCR-DOC-002` | 撮影画像確認 | Xem lại, kiểm tra ảnh và Privacy Review | Screen | Xem thứ tự trang, xóa/chụp lại, kiểm tra chất lượng, rà soát thông tin cá nhân và chọn ngôn ngữ AI trước khi gửi. | `FR-DOC-001`, `FR-DOC-002`, `FR-AI-004`, `FR-SEC-001` | `SCR-DOC-001` -> Privacy Review -> chọn ngôn ngữ -> gửi -> `SCR-AI-001`; quay lại chụp | Empty page, reorder, delete, retake, quality warning, privacy required/sensitive/blocked, retry | `CONFIRMED` về flow hiện tại; Privacy UI `PROPOSED` |
| `SCR-AI-001` | AI解析結果 | Kết quả phân tích AI | Screen (same flow) | Trang mở rộng sau khi gửi từ `SCR-DOC-002`, hiển thị loại giấy tờ, mức độ quan trọng, giải thích và các task candidate. | `FR-AI-001` đến `FR-AI-005`, `FR-TODO-001` | `SCR-DOC-002` -> trang mở rộng `SCR-AI-001` -> Modal dịch hoặc xác nhận ToDo; không có navigation entry riêng | Analyzing, partial result, `分類不明`, giá trị chưa xác nhận, provider error, retry | `CONFIRMED` về cùng flow; chi tiết UI `PROPOSED` |
| `SCR-TODO-001` | ToDo一覧 | Danh sách ToDo | Screen | Xem ToDo chưa hoàn thành, sắp đến hạn, quá hạn, đã hoàn thành và lịch sử. | `FR-TODO-002` | Dashboard -> danh sách -> `MOD-TODO-001`; quay lại Dashboard | Loading, empty, overdue, completed, filter result | `PROPOSED` |
| `SCR-PROFILE-001` | プロフィール | Profile | Screen | Quản lý tài khoản, cài đặt notification và các thiết lập người dùng. | `FR-AUTH-003`, `FR-NOT-001` | Dashboard -> Profile; xóa tài khoản qua `MOD-AUTH-001` | Loading, save success/error, account deletion error | `CONFIRMED` về vị trí notification; chi tiết Screen còn `PROPOSED` |
| `MOD-AI-001` | 全文翻訳 | Popup bản dịch đầy đủ | Modal | Xem toàn bộ bản dịch của giấy tờ sau phần giải thích AI. | `FR-AI-004` | Mở từ `SCR-AI-001`; đóng -> kết quả AI | Loading, nội dung dài có scroll, translation error, retry | `PROPOSED` về mã Modal |
| `MOD-TODO-001` | ToDo詳細 | Popup chi tiết ToDo | Modal | Xem, sửa, xác nhận, hoàn thành và xem lịch sử của một ToDo. | `FR-TODO-001`, `FR-TODO-002`, `FR-AI-003`, `FR-AI-005` | Mở từ Dashboard, ToDo list hoặc kết quả AI; đóng -> Screen trước | Loading, edit validation, save success/error, completed, overdue | `CONFIRMED` |
| `MOD-AUTH-001` | アカウント削除確認 | Xác nhận xóa tài khoản | Modal | Xác nhận hành động xóa tài khoản trước khi thực hiện. | `FR-AUTH-003` | Profile -> xác nhận -> kết quả hoặc quay lại Profile | Confirm, cancel, delete error, delete success, session invalidated | `PROPOSED` |

## 5. Danh sách UI State

| UI State ID | Tên state | Áp dụng cho | Ý nghĩa và xử lý dự kiến | Trạng thái |
|---|---|---|---|---|
| `STATE-GLOBAL-001` | Loading | Tất cả Screen/Modal có gọi dữ liệu | Hiển thị đang xử lý, khóa thao tác trùng nếu cần. | `PROPOSED` |
| `STATE-GLOBAL-002` | Empty | Dashboard, ToDo, payment | Chưa có dữ liệu; giải thích ngắn và đưa ra hành động tiếp theo. | `PROPOSED` |
| `STATE-GLOBAL-003` | Error | API, AI, lưu dữ liệu | Hiển thị lỗi dễ hiểu, không biến lỗi thành dữ liệu đã lưu. | `CONFIRMED` về nguyên tắc |
| `STATE-GLOBAL-004` | Retry | AI, API, lưu ảnh | Cho phép thử lại khi an toàn; dữ liệu tạm phải được xử lý rõ. | `TBD` về số lần retry |
| `STATE-GLOBAL-005` | Success | Đăng ký, lưu ToDo, lưu ảnh, xóa tài khoản | Xác nhận thao tác thành công và điều hướng phù hợp. | `PROPOSED` |
| `STATE-AUTH-001` | Validation/Authentication error | Đăng ký, đăng nhập | Hiển thị lỗi trường nhập hoặc thông tin đăng nhập sai mà không làm lộ dữ liệu nhạy cảm. | `CONFIRMED` về nguyên tắc |
| `STATE-DOC-001` | Camera permission | `SCR-DOC-001` | Xin quyền camera; nếu bị từ chối thì hướng dẫn cách thử lại hoặc mở Settings. | `TBD` về nội dung hướng dẫn |
| `STATE-DOC-002` | Image quality warning | `SCR-DOC-002` | Cảnh báo ảnh mờ, tối, nghiêng, phản sáng hoặc thiếu phần; cho phép chụp lại. | `TBD` về ngưỡng kỹ thuật |
| `STATE-DOC-003` | Multi-page editing | `SCR-DOC-002` | Hiển thị thứ tự trang và thao tác xóa, chụp lại, sắp xếp. | `CONFIRMED` về khả năng; chi tiết UI `PROPOSED` |
| `STATE-PRIV-001` | Privacy review required | `SCR-DOC-002` | Yêu cầu người dùng xem cách xử lý thông tin cá nhân trước khi gửi AI. | Review, Back, Cancel | `PROPOSED` |
| `STATE-PRIV-002` | Sensitive information found | `SCR-DOC-002` | Hiển thị candidate nhạy cảm, lý do và preview masking nếu khả thi. | Preview, Cancel, Continue review | `PROPOSED/TBD` |
| `STATE-PRIV-003` | Privacy confirmed/blocked | `SCR-DOC-002` | Chỉ cho gửi khi user đã xác nhận; trạng thái blocked/error phải quay lại flow an toàn. | Send, Retry, Retake, Back | `PROPOSED/TBD` |
| `STATE-AI-001` | AI analyzing | `SCR-AI-001` | AI đang phân tích; không tạo ToDo đã lưu trong state này. | `CONFIRMED` về nguyên tắc |
| `STATE-AI-002` | Partial/unknown result | `SCR-AI-001`, `MOD-AI-001` | Hiển thị `未確認`, `分類不明` hoặc trạng thái tương đương; yêu cầu người dùng xác nhận. | `CONFIRMED` về nguyên tắc |
| `STATE-AI-003` | AI timeout/provider error | `SCR-AI-001` | Hiển thị lỗi và hướng retry; không tạo ToDo tự động. | `TBD` về retry và dữ liệu tạm |
| `STATE-TODO-001` | Candidate selection | `SCR-AI-001`, `MOD-TODO-001` | Cho phép chọn từng task candidate; task không được chọn không trở thành ToDo đã lưu. | `CONFIRMED` |
| `STATE-TODO-002` | Completed/overdue | Dashboard, ToDo list, ToDo modal | Phân biệt chưa hoàn thành, đã hoàn thành, sắp đến hạn và quá hạn. | `CONFIRMED` về loại trạng thái |
| `STATE-PAY-001` | Payment empty/multiple records | Dashboard | Hiển thị không có record hoặc nhiều record cùng tháng/cùng loại mà không gộp sai dữ liệu. | `CONFIRMED` về dữ liệu; UI `PROPOSED` |
| `STATE-ACCOUNT-001` | Account deletion result | Profile, delete modal | Hiển thị xác nhận, thành công hoặc lỗi; xử lý phiên đăng nhập theo lifecycle đã duyệt. | `TBD` về lifecycle dữ liệu |

## 6. Bảng kiểm tra độ bao phủ FR -> UI

| FR ID | Screen/Modal | UI State hoặc User Action | Coverage | Ghi chú |
|---|---|---|---|---|
| `FR-AUTH-001` | `SCR-AUTH-001` | Nhập form, validation, đăng ký thành công | Covered | Chi tiết trường đăng ký còn `TBD` |
| `FR-AUTH-002` | `SCR-AUTH-002` | Nhập thông tin, login success/error | Covered | Session/token là thiết kế backend |
| `FR-AUTH-003` | `SCR-PROFILE-001`, `MOD-AUTH-001` | Xác nhận xóa, success/error, session invalidated | Partial | Data lifecycle còn `TBD` |
| `FR-DOC-001` | `SCR-DOC-001`, `SCR-DOC-002` | Chụp nhiều trang, xem thứ tự, xóa/chụp lại | Covered | Số trang tối đa còn `TBD` |
| `FR-DOC-002` | `SCR-DOC-002` | Quality warning, retake, retry | Covered | Ngưỡng kỹ thuật còn `TBD` |
| `FR-AI-001` | `SCR-AI-001` | Analyzing, result, partial/error/retry | Covered | Provider/retry còn `TBD` |
| `FR-AI-002` | `SCR-AI-001` | Hiển thị `行政`, `保険`, `税金`, `分類不明` | Covered | — |
| `FR-AI-003` | `SCR-AI-001`, `MOD-TODO-001` | Hiển thị mức độ, lý do, cho phép sửa | Covered | Quy tắc chi tiết mức độ còn `TBD` |
| `FR-AI-004` | `SCR-DOC-002`, `SCR-AI-001`, `MOD-AI-001` | Chọn ngôn ngữ inline trước AI, xem giải thích, mở bản dịch đầy đủ | Covered | UI language là thiết lập khác; vị trí UI language còn `TBD` |
| `FR-SEC-001` | `SCR-DOC-002`, `SCR-PROFILE-001`, `MOD-AUTH-001` | Privacy Review, confirm/block, account deletion lifecycle | Partial | Detector, masking, block scope, consent và retention là `PROPOSED/TBD` trong `KRL-SEC-001` |
| `FR-AI-005` | `SCR-AI-001`, `MOD-TODO-001` | Hiển thị ToDo candidate, deadline, amount, unknown | Covered | — |
| `FR-TODO-001` | `SCR-AI-001`, `MOD-TODO-001` | Chọn từng task, sửa, xác nhận, lưu | Covered | — |
| `FR-TODO-002` | `SCR-HOME-001`, `SCR-TODO-001`, `MOD-TODO-001` | Xem danh sách, chi tiết popup, hoàn thành, lịch sử | Covered | Filter/grouping còn `TBD` |
| `FR-NOT-001` | `SCR-HOME-001`, `SCR-PROFILE-001` | Hiển thị notification, cài đặt trong Profile | Partial | Kênh gửi và quá hạn còn `TBD` |
| `FR-DASH-001` | `SCR-HOME-001` | Hiển thị các nhóm ToDo và trạng thái | Covered | — |
| `FR-PAY-001` | Khu vực payment trong `SCR-HOME-001` | Chọn lưu ảnh và xem ảnh đã lưu inline | Partial | Vị trí nút lưu và trạng thái ảnh còn cần chốt |
| `FR-PAY-002` | Khu vực payment trong `SCR-HOME-001` | Xem tháng, nhiều record cùng loại, trạng thái thanh toán | Covered | Cách nhóm/hiển thị còn `PROPOSED` |

## 7. Đề xuất gộp hoặc tách màn hình

### Đã chốt tách

- `SCR-DOC-001` và `SCR-DOC-002` tách thành hai Screen vì thao tác camera và thao tác rà soát nhiều trang có mục đích khác nhau. Chúng vẫn nằm trong cùng một navigation flow.
- Đăng ký và đăng nhập giữ thành hai Screen riêng vì là hai luồng authentication khác nhau.

### Đã chốt gộp dưới dạng Modal

- Chi tiết ToDo dùng `MOD-TODO-001` trên Dashboard hoặc ToDo list. Cách này cho phép xem/sửa nhanh mà không làm flow chính bị phân mảnh.
- Bản dịch đầy đủ dùng Modal trên kết quả AI, không tạo Screen riêng.
- Xác nhận xóa tài khoản dùng Modal vì đây là bước xác nhận hành động nguy hiểm.

### Đã chốt đặt trong Screen hiện có

- Payment history nằm trong `SCR-HOME-001`, vì đây là một khu vực tổng quan chứ không phải một flow độc lập ở MVP.
- Notification settings nằm trong `SCR-PROFILE-001`, không tạo Screen settings notification riêng.

### Quyết định bổ sung

- `SCR-AI-001` là trang mở rộng trong cùng flow của `SCR-DOC-002`, không có navigation entry độc lập.
- Chọn ngôn ngữ AI là khu vực inline nằm ngay trước nút gửi trên `SCR-DOC-002`; không tạo `MOD-AI-002`.
- Ảnh hóa đơn đã lưu hiển thị inline trong khu vực payment của `SCR-HOME-001`; không tạo `MOD-PAY-001`.

## 8. Quyết định còn TBD

- Danh sách Screen/Modal cuối cùng và mã chính thức.
- Màn hình đầu tiên sau khi mở app và routing khi chưa đăng nhập.
- Danh sách ngôn ngữ của UI app và vị trí thay đổi UI language.
- Hành vi khi từ chối quyền camera và quyền notification.
- Số trang tối đa, ngưỡng chất lượng ảnh và hành vi khi mất mạng.
- Retry AI bao nhiêu lần, dữ liệu tạm được giữ bao lâu và hủy phiên phân tích như thế nào.
- Cách trình bày nhiều ToDo candidate trên cùng một kết quả AI.
- Cách hiển thị nhiều payment record cùng tháng/cùng loại trong Dashboard.
- Vị trí nút lưu ảnh hóa đơn và trạng thái `chưa thanh toán`, `đã thanh toán`, `chưa xác nhận`.
- Notification channel, notification permission và cách xử lý task quá hạn.
- Vị trí detector, phạm vi masking/block, consent copy, admin raw-document access và retention của privacy metadata.
- Quy tắc accessibility và localization cho đoạn dịch dài, popup và bảng nhiều dữ liệu.

## 9. Vấn đề UX cần chú ý trong User Flow

- Người dùng có thể không phân biệt được UI language và AI explanation language; hai lựa chọn phải có tên và vị trí khác nhau.
- Luồng nhiều trang cần luôn hiển thị số trang và thứ tự trang để tránh gửi thiếu hoặc sai thứ tự.
- Kết quả AI không được tạo cảm giác đã lưu; cần phân biệt rõ `candidate` và `ToDo đã xác nhận`.
- Khi AI không đọc được hạn hoặc số tiền, giao diện phải hiển thị trạng thái chưa xác nhận thay vì để trống không giải thích.
- Dashboard có cả ToDo và payment history nên cần phân nhóm rõ, tránh biến thành một màn hình quá dày thông tin.
- Modal bản dịch và Modal chi tiết ToDo phải có thao tác đóng, cuộn và quay lại rõ ràng trên màn hình nhỏ.

## 10. Bước tiếp theo

Sau khi nhóm duyệt bản nháp này, bước tiếp theo là tạo `画面フロー` cho các flow chính:

1. Đăng ký -> đăng nhập -> Dashboard.
2. Dashboard -> chụp giấy tờ nhiều trang -> kiểm tra ảnh -> chọn ngôn ngữ AI -> phân tích.
3. Kết quả AI -> xem bản dịch -> chọn/sửa ToDo -> lưu ToDo.
4. Dashboard/ToDo list -> mở popup chi tiết -> hoàn thành -> lịch sử.
5. Dashboard -> payment history -> chọn lưu/xem ảnh hóa đơn.
6. Profile -> notification settings và xóa tài khoản.

