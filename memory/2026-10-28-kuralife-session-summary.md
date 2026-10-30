# KuraLife - Tóm tắt memory ngày 2026/10/28

## 1. Cách làm việc của nhóm

- Người dùng trao đổi và review bằng tiếng Việt.
- Tài liệu chính trong `sekkeisho/` dùng tiếng Nhật.
- Làm từng phase, không làm một hơi toàn bộ hệ thống.
- Luôn làm bản thảo trong `drafts/` trước; chỉ tạo tài liệu chính sau khi nội dung đủ rõ.
- Template Excel của trường chỉ tham khảo nhóm nội dung cần có, không bắt buộc giữ dạng Excel.
- `sekkeisho/pdf/` chỉ là file xuất để nộp/in, không phải nguồn thiết kế chính.
- `AGENT.md` là quy trình vận hành của Agent; baseline là nguồn quyết định của dự án; memory là checkpoint ngắn để tiết kiệm context.

## 2. Nền tảng đã chốt

| Hạng mục | Quyết định |
|---|---|
| Frontend | React Native |
| Backend | Laravel |
| Database | PostgreSQL do Supabase cung cấp |
| Deploy backend | AWS EC2 |
| Infrastructure | CloudFormation |
| Authentication | Có đăng ký, đăng nhập và xóa tài khoản |
| Đối tượng | Người nước ngoài sống tại Nhật Bản |
| Tài liệu test chính | Giấy báo/giấy thông báo đóng bảo hiểm quốc dân do shiyakusho/city office phát hành |

## 3. Các quyết định nghiệp vụ và AI đã chốt

- Giấy tờ đầu vào là tiếng Nhật.
- Ngôn ngữ giải thích/dịch: tiếng Việt, Myanmar, Nepal, Indonesia và Campuchia.
- Hỗ trợ giấy tờ nhiều trang, giữ đúng thứ tự trang, cho phép xem/xóa/chụp lại từng trang.
- Phân loại tách riêng: `行政`, `保険`, `税金`; nếu không xác định thì dùng trạng thái tương đương `分類不明`.
- Người dùng chọn ngôn ngữ giải thích AI trước khi gửi ảnh đến AI.
- Sau khi phân tích, hiển thị giải thích theo ngôn ngữ đã chọn; có popup xem bản dịch đầy đủ.
- Sắp đến hạn được hiểu là còn 3 ngày hoặc ít hơn trước `due_at`.
- Notification dùng timezone của server Nhật Bản; nhắc trước 3 ngày và 1 ngày.
- Một tháng có thể có nhiều payment record cùng loại.
- Một giấy tờ có thể tạo nhiều ToDo; người dùng chọn từng task candidate trước khi lưu.
- Không tự lưu AI result, toàn bộ giấy tờ gốc hoặc task candidate chưa được xác nhận.
- Ảnh hóa đơn chỉ lưu khi người dùng chủ động chọn.
- Hoàn thành payment task không có nghĩa là ngân hàng hoặc đơn vị thu tiền đã xác nhận.
- Auto bank/payment verification không thuộc MVP.

## 4. Artifact đã tạo trong ngày

| Artifact | Vai trò | Trạng thái |
|---|---|---|
| `AGENT.md` | Quy trình vận hành Agent cho dự án | Đã tạo ở root |
| `2026-10-28_kuralife-design-baseline.md` | Source of truth về quyết định và phase | Đã cập nhật |
| `drafts/KRL-FL-001_function-list.md` | Bản thảo Function List tiếng Việt, có acceptance criteria | Đã tạo và chuyển vào `drafts/` |
| `sekkeisho/KRL-FL-001-function-list.md` | Function List tiếng Nhật rút gọn | Draft v0.1 |
| `sekkeisho/pdf/KRL-FL-001-function-list.pdf` | PDF Function List để nộp/in | Đã kiểm tra, 2 trang |
| `drafts/KRL-SF-001_screen-list-draft.md` | Bản thảo Screen List tiếng Việt | Đã cập nhật theo phản hồi |
| `sekkeisho/KRL-SF-001-screen-list.md` | Screen List tiếng Nhật rút gọn | Draft v0.1, có phần giới thiệu và bảng |
| `sekkeisho/pdf/KRL-SF-001-screen-list.pdf` | PDF Screen List để nộp/in | Đã kiểm tra, 3 trang |

## 5. Quyết định Screen List đã chốt

| Nội dung | Quyết định |
|---|---|
| UI language | Tách biệt với AI explanation language; danh sách ngôn ngữ và vị trí đổi UI language còn `TBD` |
| `SCR-DOC-001` | Màn hình chụp giấy tờ |
| `SCR-DOC-002` | Màn hình xem lại/kiểm tra ảnh; có chọn AI language inline ngay trước nút gửi |
| `SCR-AI-001` | Trang mở rộng trong cùng flow của `SCR-DOC-002`, không có navigation entry độc lập |
| Full translation | Popup `MOD-AI-001` là phương án `PROPOSED` |
| ToDo detail | Popup `MOD-TODO-001`, không tạo màn hình chi tiết riêng ở MVP |
| Payment history | Nằm inline trong Dashboard `SCR-HOME-001`, không tạo Payment Screen riêng |
| Saved invoice image | Hiển thị inline trong khu vực payment của Dashboard, không tạo `MOD-PAY-001` |
| Notification settings | Nằm trong Profile `SCR-PROFILE-001`, không tạo màn hình riêng |

## 6. Screen IDs hiện có

### Screen

- `SCR-AUTH-001`: ユーザー登録
- `SCR-AUTH-002`: ログイン
- `SCR-HOME-001`: ダッシュボード
- `SCR-DOC-001`: 書類撮影
- `SCR-DOC-002`: 撮影画像確認
- `SCR-AI-001`: AI解析結果 - same-flow extension page
- `SCR-TODO-001`: ToDo一覧
- `SCR-PROFILE-001`: プロフィール

### Modal

- `MOD-AI-001`: 全文翻訳 - `PROPOSED`
- `MOD-TODO-001`: ToDo詳細
- `MOD-AUTH-001`: アカウント削除確認 - `PROPOSED`

### UI State cần giữ

- Global: Loading, Empty, Error, Retry, Success.
- Camera: Permission, Permission denied, camera error.
- Document: image quality warning, multi-page editing.
- AI: analyzing, partial/unknown, timeout/provider error.
- ToDo: candidate selection, completed/overdue.
- Payment: empty/multiple records.
- Account: deletion confirmation/result.

## 7. Các điểm còn TBD quan trọng

- Tên chính xác của mẫu giấy bảo hiểm dùng để test.
- Trường đăng ký, email verification, password rule, Laravel auth package, token/session.
- AI provider/model, input/output JSON, confidence, provider error và retry.
- Camera/notification permission denied, ngưỡng chất lượng ảnh, số trang tối đa.
- Giữ hoặc xóa dữ liệu tạm khi đóng app, mất mạng hoặc AI timeout.
- Cách nhóm nhiều payment record trong Dashboard, vị trí nút lưu ảnh và lỗi lưu ảnh.
- Notification channel, notification settings chi tiết và hành vi sau overdue.
- UI language: danh sách ngôn ngữ và vị trí đổi ngôn ngữ.
- Accessibility và localization cho văn bản dịch dài, Modal và bảng dữ liệu.
- Logical data model, data lifecycle, object storage, API contract, physical PostgreSQL tables.

## 8. Thứ tự phase tiếp theo

1. Hoàn tất review `KRL-SF-001` và chốt Screen/Modal/UI State.
2. Làm `KRL-BF-001` - Business Flow.
3. Làm `KRL-SF-001` - Screen Flow chi tiết từ danh sách đã chốt.
4. Làm `KRL-BS-001` và `KRL-UL-001` - Basic Design và Screen Layout.
5. Làm `KRL-DATA-001` - Logical Data Model và data lifecycle.
6. Làm architecture/API/AI/notification/security.
7. Làm physical PostgreSQL table definition, code, test và deploy.

## 9. Quy tắc khôi phục context nhanh

Khi bắt đầu một chat mới, đọc theo thứ tự:

```text
AGENT.md
-> memory/README.md
-> memory/2026-10-28-kuralife-session-summary.md
-> 2026-10-28_kuralife-design-baseline.md (chỉ phần liên quan)
-> tài liệu của phase hiện tại
```

Sau đó xác nhận lại với người dùng nếu một quyết định mới mâu thuẫn với memory hoặc baseline. Không dùng PDF trong `sekkeisho/pdf/` để suy ra quyết định mới.

