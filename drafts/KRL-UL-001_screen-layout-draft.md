---
document_id: KRL-UL-001
document_name: 基本設計書（画面）
project_name: KuraLife
version: 0.4
date: 2026/11/20
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - basic design template alignment
---

# Bản thảo 基本設計書（画面） / Screen Layout

## 1. Mục tiêu

Bản thảo này chuyển `Screen List v0.2` thành cấu trúc giống template `基本設計書(Android)` của trường.

Mỗi screen hoặc modal sẽ trở thành một sheet trong workbook. Mỗi sheet giữ header KuraLife hiện tại, sau đó có đúng ba phần:

1. **Wireframe / 画面レイアウト**: khung màn hình để nhóm nhìn và dựng UI.
2. **項目説明**: component nào có trên màn hình, ID dùng trong code, loại component và có input hay không.
3. **機能説明 / 処理内容**: screen dành cho ai, làm gì, event nào xảy ra, điều kiện lỗi và chuyển screen nào.

## 2. Form cố định của một sheet

### 2.1 Header

Header giữ theo form KuraLife đã thống nhất:

| Trường | Nội dung |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | 基本設計書（画面） |
| 文書コード | KRL-UL-001 |
| バージョン | Version hiện tại |
| 作成日 | Ngày cập nhật |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft / Confirmed |

### 2.2 Tiêu đề sheet

```text
画面レイアウト（画面名：<tên screen>, 画面ID：<Screen ID>）
```

Ví dụ:

```text
画面レイアウト（画面名：ダッシュボード, 画面ID：SCR-HOME-001）
```

### 2.3 Bảng `項目説明`

Giữ đúng các cột của template trường:

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|---|---|
| 1 | Screen title | `homeTitle` | Text | — | Tiêu đề screen |
| 2 | Main button | `readDocumentButton` | Button | — | Primary action |

Quy ước `部品` dùng các loại đơn giản:

`Text`, `Button`, `IconButton`, `Input`, `Select`, `Checkbox`, `Switch`, `List`, `Card`, `BottomSheet`, `Modal`, `Image`, `Loading`, `ErrorMessage`, `Navigation`.

`入力可` chỉ ghi `○` khi User có thể nhập, chọn, bật/tắt hoặc chỉnh sửa trực tiếp. Nút bấm không phải input.

### 2.4 Phần `機能説明`

| Mục | Nội dung |
|---|---|
| 利用者 | Ai sử dụng screen này |
| 概要 | Screen giải quyết việc gì, không mô tả quá dài |

### 2.5 Phần `処理内容`

Viết theo trình tự implement:

```text
1. Screen生成時
2. User action / component event
3. Validation hoặc state check
4. API / local state / storage xử lý
5. Success hoặc Error
6. Điều hướng sang screen tiếp theo
```

Mỗi bước phải nói rõ:

- Event bắt đầu từ component nào.
- Điều kiện nào xảy ra.
- Dữ liệu nào thay đổi.
- Hiển thị state nào.
- User quay lại hoặc Retry ở đâu.

## 3. Cách thay ảnh thiết kế final

Trong vùng wireframe của template, chèn một khung điện thoại dọc có nhãn `[WIREFRAME]`.

Wireframe cần thể hiện:

- App bar và screen title.
- Vùng dữ liệu chính.
- Component tương ứng với bảng `項目説明`.
- Primary action.
- Back/Close hoặc bottom navigation.
- State khác biệt nếu state làm thay đổi layout hoặc xử lý.

Không cần ảnh thật, icon final, animation hoặc màu final. Mục tiêu là để nhóm biết cần dựng gì và xử lý ra sao.

## 4. Danh sách sheet

| Sheet / Layout ID | Screen / Modal | Priority | Ghi chú |
|---|---|---|---|
| `UL-001` | `SCR-AUTH-001` ユーザー登録 | P0 | Form và validation |
| `UL-002` | `SCR-AUTH-002` ログイン | P0 | Auth và session |
| `UL-003` | `SCR-HOME-001` ダッシュボード | P0 | Màn hình trung tâm |
| `UL-004` | `SCR-DOC-001` 書類撮影 | P0 | Camera permission |
| `UL-005` | `SCR-DOC-002` 撮影画像確認・送信 | P0 | Quality và language |
| `UL-006` | `SCR-AI-001` AI解析結果確認 | P0 | Candidate selection |
| `UL-007` | `MOD-TODO-001` ToDo確認・詳細 | P0 | Candidate/ToDo save |
| `UL-008` | `SCR-TODO-001` ToDo一覧 | P1 | Filter và history |
| `UL-009` | `SCR-PROFILE-001` プロフィール | P1 | Notification và account |
| `UL-010` | `MOD-AI-001` 全文翻訳 | P1 | Full-height sheet |
| `UL-011` | `MOD-AUTH-001` アカウント削除確認 | P1 | Destructive action |

## 5. Bản thảo từng sheet

### 5.1 `UL-001` — `SCR-AUTH-001` ユーザー登録

**Wireframe cần có:** App bar, form đăng ký, validation message, nút đăng ký và link Login.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Screen title | `registerTitle` | Text | — | ユーザー登録 |
| 2 | Email | `registerEmailInput` | Input | ○ | Required, format check |
| 3 | Password | `registerPasswordInput` | Input | ○ | Không hiển thị plain text |
| 4 | Confirm password | `registerPasswordConfirmInput` | Input | ○ | So sánh với password |
| 5 | Validation message | `registerErrorMessage` | ErrorMessage | — | Hiện dưới field lỗi |
| 6 | Register button | `registerButton` | Button | — | `FR-AUTH-001` |
| 7 | Login link | `loginLink` | Button | — | Sang `SCR-AUTH-002` |

#### Privacy Review追加部品

| 8 | Privacy review | `privacyReviewBanner` / `sensitiveInfoWarning` | Banner/Warning | — | Required、Sensitive found、Confirmed、Blockedを区別 |
| 9 | Masking preview | `redactionPreview` | Image/Text | — | 可能な場合だけTransient表示。安全性を保証しない |
| 10 | Privacy confirmation | `privacyConfirmButton` | Checkbox/Button | ○ | Batch単位の明示確認 |

#### 機能説明

- **利用者:** User chưa có account.
- **概要:** User nhập thông tin hợp lệ và tạo account KuraLife.

#### 処理内容

1. Screen mở và hiển thị form ở trạng thái rỗng.
2. User nhập Email, Password và Confirm password.
3. Khi bấm `registerButton`, kiểm tra field rỗng, format và password confirm.
4. Nếu lỗi, hiển thị lỗi ngay dưới field; không gọi API.
5. Nếu hợp lệ, hiển thị Loading và khóa submit.
6. Register success tạo session và chuyển `SCR-HOME-001`; API error giữ User ở screen này để Retry.

### 5.2 `UL-002` — `SCR-AUTH-002` ログイン

**Wireframe cần có:** Logo/tên KuraLife, Email, Password, Login button và link đăng ký.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | App title | `loginTitle` | Text | — | KuraLife |
| 2 | Email | `loginEmailInput` | Input | ○ | User ID |
| 3 | Password | `loginPasswordInput` | Input | ○ | Secure input |
| 4 | Error message | `loginErrorMessage` | ErrorMessage | — | Auth/network error |
| 5 | Login button | `loginButton` | Button | — | Sang Dashboard |
| 6 | Register link | `registerLink` | Button | — | Sang `SCR-AUTH-001` |

#### 機能説明

- **利用者:** User đã có account.
- **概要:** Kiểm tra thông tin đăng nhập và mở dữ liệu riêng của User.

#### 処理内容

1. App mở, kiểm tra session trước khi hiển thị screen.
2. Nếu session hợp lệ, chuyển thẳng `SCR-HOME-001`; nếu không, hiển thị Login.
3. User nhập thông tin và bấm `loginButton`.
4. Validation lỗi thì hiển thị inline; network/auth lỗi thì có Retry.
5. Login success tạo session và chuyển `SCR-HOME-001`.
6. Session expired không khôi phục transient data; yêu cầu Login lại.

### 5.3 `UL-003` — `SCR-HOME-001` ダッシュボード

**Wireframe cần có:** Summary ưu tiên, ToDo preview, Payment history, CTA đọc giấy tờ và bottom navigation.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Screen title | `dashboardTitle` | Text | — | Home |
| 2 | Priority summary | `prioritySummary` | Card | — | Overdue / Due soon |
| 3 | Priority ToDo | `priorityTodoCard` | Card | — | Mở ToDo detail |
| 4 | ToDo preview | `todoPreviewList` | List | — | Tối đa 5 item |
| 5 | Payment history | `paymentHistorySection` | List | — | Expand/Collapse |
| 6 | Read document | `readDocumentButton` | Button | — | Primary -> `SCR-DOC-001` |
| 7 | Main navigation | `mainNavigation` | Navigation | — | Home / ToDo / Profile |
| 8 | Empty/Error message | `dashboardStateMessage` | ErrorMessage | — | Giữ CTA khi Empty |

#### 機能説明

- **利用者:** User đã Login.
- **概要:** Cho biết việc nào cần xử lý trước và mở các flow chính.

#### 処理内容

1. Screen mở, tải ToDo và Payment theo User hiện tại.
2. Ưu tiên hiển thị Overdue, sau đó Due soon, sau đó các ToDo chưa hoàn thành.
3. ToDo quá 5 item thì chỉ preview; nút xem thêm chuyển `SCR-TODO-001`.
4. Payment hiển thị từng record, không gộp record cùng tháng/cùng loại; nhiều record dùng Expand/Collapse.
5. Bấm `readDocumentButton` chuyển `SCR-DOC-001` và tạo transient batch.
6. API error có Retry; Empty vẫn giữ cấu trúc và CTA đọc giấy tờ.

### 5.4 `UL-004` — `SCR-DOC-001` 書類撮影

**Wireframe cần có:** Camera preview lớn, page counter, nút chụp, nút xem trang và Cancel.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Camera preview | `cameraPreview` | Image | — | Vùng camera |
| 2 | Document guide | `documentGuide` | Text | — | Hướng dẫn đặt giấy |
| 3 | Page counter | `pageCounter` | Text | — | `1/10` |
| 4 | Capture button | `captureButton` | Button | — | Chụp một trang |
| 5 | Page preview | `capturedPagePreview` | List | — | Xem trang đã chụp |
| 6 | Cancel button | `captureCancelButton` | Button | — | Confirm nếu batch có ảnh |
| 7 | Permission state | `cameraPermissionState` | Permission | — | Retry / Settings / Cancel |

#### 機能説明

- **利用者:** User muốn đọc giấy tờ.
- **概要:** Chụp 1–10 trang, chưa gửi AI tự động.

#### 処理内容

1. Mở screen, kiểm tra Camera Permission.
2. Nếu bị từ chối, hiển thị lý do, Retry, Settings và Cancel.
3. User bấm `captureButton`; ảnh được thêm vào transient batch.
4. Nếu đủ 10 trang, khóa thêm trang và hướng dẫn bắt đầu batch mới.
5. User chọn hoàn tất để sang `SCR-DOC-002`; không tự động gửi AI.

### 5.5 `UL-005` — `SCR-DOC-002` 撮影画像確認・送信

**Wireframe cần có:** Image preview, page list, quality result, language selector và Send button.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Page list | `documentPageList` | List | — | Giữ thứ tự gửi |
| 2 | Page preview | `documentPagePreview` | Image | — | Trang hiện tại |
| 3 | Page actions | `pageRetakeButton` / `pageDeleteButton` | Button | — | Không phụ thuộc drag |
| 4 | Quality result | `imageQualityState` | Text | — | OK / 注意 / NG |
| 5 | Quality message | `qualityMessage` | ErrorMessage | — | Nêu vấn đề cụ thể |
| 6 | AI language | `aiLanguageSelect` | Select | ○ | Bắt buộc trước Send |
| 7 | Send button | `sendToAiButton` | Button | — | Sang `SCR-AI-001` |

#### 機能説明

- **利用者:** User vừa chụp giấy tờ.
- **概要:** Kiểm tra page, chất lượng, Privacy Review và ngôn ngữ giải thích trước khi gửi AI.

#### 処理内容

1. Hiển thị page list theo thứ tự chụp.
2. User có thể reorder, delete hoặc retake.
3. Quality `OK` cho phép Send; `注意` cần user xác nhận; `NG` chặn Send.
4. Nếu chưa chọn AI language, Send disabled và đưa focus về selector.
5. Privacy Review phải ở trạng thái `confirmed`; `required`, `sensitive_found` chưa xác nhận hoặc `blocked/error` đều không được gửi.
6. Bấm `sendToAiButton` hiển thị Sending rồi chuyển `SCR-AI-001`.

### 5.6 `UL-006` — `SCR-AI-001` AI解析結果確認

**Wireframe cần có:** AI status, classification, importance, explanation, extracted values, translation entry, Candidate list và Save.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | AI status | `aiAnalysisState` | Loading | — | Analyzing / Error / Result |
| 2 | Classification | `documentClassification` | Text | — | 行政 / 保険 / 税金 / 分類不明 |
| 3 | Importance | `documentImportance` | Text | — | 高 / 中 / 低 / 未判定 |
| 4 | Explanation | `aiExplanation` | Card | — | Ngôn ngữ đã chọn |
| 5 | Extracted values | `extractedValues` | List | — | Due, amount, action |
| 6 | Translation button | `fullTranslationButton` | Button | — | Mở `MOD-AI-001` |
| 7 | Candidate list | `candidateList` | List | ○ | Mặc định chưa chọn |
| 8 | Candidate save | `candidateSaveButton` | Button | — | Mở `MOD-TODO-001` |
| 9 | Leave confirm | `unsavedLeaveModal` | Modal | — | `保存せずに戻りますか` |

#### 機能説明

- **利用者:** User muốn hiểu giấy tờ và chọn việc cần lưu.
- **概要:** AI result là dữ liệu tạm; chỉ Candidate được User chọn mới thành ToDo.

#### 処理内容

1. Hiển thị Analyzing, không cho hiểu nhầm là đã lưu.
2. Khi có result, hiển thị theo thứ tự kết luận → lý do → hành động.
3. Giá trị không đọc được hiển thị `未確認`, không đoán.
4. User mở全文翻訳 thì sang `MOD-AI-001`, đóng lại về screen này.
5. User chọn Candidate và mở `MOD-TODO-001` để chỉnh/sẵn sàng lưu.
6. Nếu rời screen trước khi lưu, hiển thị `保存せずに戻りますか`.
7. AI lỗi lần 2 giữ ảnh tạm để quay về Review; Cancel, App close, session expiry hoặc background quá 5 phút thì xóa.

### 5.7 `UL-007` — `MOD-TODO-001` ToDo確認・詳細

**Wireframe cần có:** Bottom sheet header, candidate fields, payment fields, image save toggle, Save và Close.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Sheet title | `todoDetailTitle` | Text | — | AI候補 hoặc ToDo detail |
| 2 | Todo title | `todoTitleInput` | Input | ○ | Required tùy trạng thái |
| 3 | Action description | `todoActionInput` | Input | ○ | Nội dung cần làm |
| 4 | Due date | `todoDueDateInput` | Input | ○ | `未確認` được phép |
| 5 | Amount / payment | `todoPaymentFields` | Input | ○ | Payment record riêng |
| 6 | Importance | `todoImportanceSelect` | Select | ○ | User sửa được |
| 7 | Save invoice image | `invoiceImageSaveSwitch` | Switch | ○ | Initial OFF |
| 8 | Image error | `invoiceImageError` | ErrorMessage | — | Retry tại detail |
| 9 | Save button | `todoSaveButton` | Button | — | Save ToDo |
| 10 | Close button | `todoCloseButton` | IconButton | — | Về screen trước |

#### 機能説明

- **利用者:** User đang kiểm tra Candidate hoặc ToDo đã lưu.
- **概要:** Chỉnh dữ liệu, lưu ToDo, ghi trạng thái Payment và tùy chọn lưu invoice image.

#### 処理内容

1. Mở từ AI, Dashboard hoặc ToDo list; xác định mode Candidate/Existing ToDo.
2. User chỉnh field; giá trị chưa biết vẫn giữ `未確認`.
3. Bấm Save; validate field cần thiết và khóa double submit.
4. ToDo save success thì hiển thị saved; Candidate tiếp theo vẫn có thể xử lý.
5. Invoice image chỉ save khi switch ON. Image save error không rollback ToDo.
6. Retry image chỉ có trong detail này; Dashboard không có Retry ảnh.
7. Complete ghi nhận hành động của User, không phải xác nhận từ ngân hàng.

### 5.8 `UL-008` — `SCR-TODO-001` ToDo一覧

**Wireframe cần có:** Header, trạng thái Filter, Task Plan group, Goal/Subtask hierarchy, progress, standalone ToDo, More action modal và Empty state.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Screen title | `todoListTitle` | Text | — | ToDo |
| 2 | View filter | `todoViewSelector` | Horizontal filter | ○ | Open / Overdue / Due soon / Completed; Open là mặc định |
| 3 | Task Plan group | `taskPlanGroup` | Card | — | Group theo `task_plan_id`; Goal nằm trên Subtask |
| 4 | Task Plan progress | `taskPlanProgress` | Progress + Text | — | Dùng `progress.completed/total` từ Task Plan detail; không tự suy ra |
| 5 | Group disclosure | `taskPlanDisclosureButton` | Button | ○ | Expand/collapse, có state cue |
| 6 | Goal/Subtask | `todoRow` / `todoSubtaskConnector` | Task row | — | Goal có label; Subtask có label, indent và connector |
| 7 | ToDo metadata | `todoRow` | Text + Chip | — | Title, due, status, importance; Reminder status chỉ cho Open+due |
| 8 | ToDo primary action | `todoQuickCompleteButton` | Primary Button | ○ | Complete ToDo đang mở |
| 9 | More | `todoMoreButton` | Secondary Button | ○ | Mở action modal |
| 10 | More modal | `todoMoreModal` | Native Modal | — | Edit, điều kiện có Reminder settings, Delete, Close; Android Back đóng |
| 11 | Reminder modal | `todoReminderSettingsModal` | Native Modal | — | Chỉ Open+due; Enabled, lead-day, 09:00 JST, Save/Cancel/Error |
| 12 | Empty message | `todoEmptyState` | Text | — | Empty message / Add CTA |

#### 機能説明

- **利用者:** User muốn xem việc cần làm và tiến độ trong từng Task Plan.
- **概要:** Xem ToDo độc lập hoặc cấu trúc Goal → Subtask, trạng thái, deadline, importance và tiến độ Subtask.

#### 処理内容

1. Mở screen, tải ToDo theo View; mặc định là Open.
2. Lấy Task Plan detail cho các plan xuất hiện, group bằng `task_plan_id` và hiển thị Goal trước Subtask.
3. Hiển thị số hoàn thành/tổng số từ API; khi tải detail thất bại, không tự tính Progress.
4. Filter chỉ đưa các ToDo tương ứng vào nội dung group; Goal có thể xuất hiện read-only làm ngữ cảnh.
5. User expand/collapse group, Complete task, hoặc mở More để Edit, Reminder settings, Delete.
6. Reminder status/settings chỉ có trên Open ToDo có deadline. Completed ToDo không có Reminder UI.
7. More modal có Close và đóng bằng Android Back; Delete chỉ gọi API sau xác nhận.

### 5.9 `UL-009` — `SCR-PROFILE-001` プロフィール

**Wireframe cần có:** Account summary, notification setting, OS permission status và danger zone.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Screen title | `profileTitle` | Text | — | Profile |
| 2 | Account summary | `accountSummary` | Card | — | Không hiển thị secret |
| 3 | OS permission | `osNotificationPermission` | Text | — | Granted / Denied |
| 4 | Notification setting | `notificationSettingSwitch` | Switch | ○ | App setting riêng |
| 5 | Schedule note | `notificationSchedule` | Text | — | 3 ngày và 1 ngày trước |
| 6 | Save button | `profileSaveButton` | Button | — | Save success/error |
| 7 | Delete account | `deleteAccountButton` | Button | — | Mở `MOD-AUTH-001` |

#### 機能説明

- **利用者:** User đã Login.
- **概要:** Quản lý account, notification và xóa account.

#### 処理内容

1. Mở Profile, tải setting hiện tại.
2. Hiển thị OS permission và App setting thành hai dòng riêng.
3. User bật/tắt App setting; không bắt buộc OS permission.
4. Save success/error hiển thị rõ.
5. Sau lần ToDo save đầu tiên, app xin OS notification permission nhưng không block flow.
6. Bấm Delete mở `MOD-AUTH-001`.

### 5.10 `UL-010` — `MOD-AI-001` 全文翻訳

**Wireframe cần có:** Full-height sheet, header Close, phân biệt 原文/翻訳 và vùng text scroll.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Sheet header | `translationHeader` | Text | — | Full translation |
| 2 | Close | `translationCloseButton` | IconButton | — | Về `SCR-AI-001` |
| 3 | Original text | `originalText` | Text | — | 原文 |
| 4 | Translated text | `translatedText` | Text | — | Scroll được |
| 5 | Translation state | `translationState` | Loading | — | Loading/Error/Result |
| 6 | Retry | `translationRetryButton` | Button | — | Chỉ retry translation |

#### 機能説明

- **利用者:** User đang xem AI result.
- **概要:** Đọc toàn bộ nội dung dịch mà không rời AI result.

#### 処理内容

1. Mở từ `fullTranslationButton`.
2. Hiển thị Loading nhưng giữ header và Close.
3. Result dài thì chỉ body scroll; không cắt text.
4. Translation error giữ short explanation và cho Retry/Close.

### 5.11 `UL-011` — `MOD-AUTH-001` アカウント削除確認

**Wireframe cần có:** Warning, nội dung ảnh hưởng, Cancel và Delete button.

#### 項目説明

| NO | 項目名 | 項目ID | 部品 | 入力可 | 備考 |
|---:|---|---|---|:---:|---|
| 1 | Modal title | `deleteModalTitle` | Text | — | Account deletion |
| 2 | Warning message | `deleteWarningMessage` | Text | — | Nêu hậu quả |
| 3 | Cancel | `deleteCancelButton` | Button | — | Đóng modal, không đổi data |
| 4 | Confirm delete | `deleteConfirmButton` | Button | — | Destructive action |
| 5 | Delete state | `deleteStateMessage` | Loading | — | Processing/Success/Error |

#### 機能説明

- **利用者:** User muốn xóa account.
- **概要:** Xác nhận cuối cùng trước thao tác không thể hoàn tác.

#### 処理内容

1. Mở từ Profile; background bị khóa tương tác.
2. Cancel đóng modal và giữ nguyên data.
3. Confirm hiển thị Deleting và khóa double submit.
4. Success vô hiệu hóa session và về `SCR-AUTH-002`.
5. Error hiển thị Retry; không hiển thị Success giả.

## 6. Quy tắc chung cho `処理内容`

| Trường hợp | Phải ghi trong xử lý |
|---|---|
| Loading | Bắt đầu ở event nào, khóa thao tác nào, kết thúc khi nào |
| Validation | Field nào lỗi, message ở đâu, có gọi API hay không |
| API success | Dữ liệu nào được lưu, state nào đổi, screen nào tiếp theo |
| API error | User thấy gì, Retry/Back ở đâu, dữ liệu có còn hay không |
| Navigation | From, trigger, condition, To |
| Privacy | Dữ liệu transient giữ bao lâu và xóa trong trường hợp nào |
| Modal | Mở từ đâu, Close về đâu, background có bị khóa không |

## 7. Bản đồ tìm chỗ sửa

| Muốn sửa | Sửa ở đâu |
|---|---|
| Header, màu, font, form PDF | PDF mẫu trong `sekkeisho/pdf/` và generator `tools/pdf/generate_kuralife_doc_pdf.py` |
| Tên, mục đích, component của screen | Đúng section `UL-###` trong bản thảo này |
| ID component | Bảng `項目説明` của đúng `UL-###` |
| Luồng xử lý, API, validation | Phần `処理内容` của đúng `UL-###` |
| Error/Loading/Empty/Permission | `処理内容` và `KRL-SF-001` UI State |
| Flow giữa screen | `KRL-SF-002-screen-flow.md` |
| FR coverage | `KRL-SF-001-screen-list-v0.2.md` |
| Quyết định privacy/payment/notification | Baseline và `KRL-SF-002` |

## 8. TBD cần nhóm review

| No. | Nội dung | Đề xuất hiện tại |
|---:|---|---|
| 1 | Tên component dùng trong React Native | Dùng ID trong bảng `項目説明` làm tên tham chiếu; tên code final quyết định ở implementation. |
| 2 | Một workbook hay nhiều workbook | Một workbook `KRL-UL-001`, mỗi Screen/Modal một sheet. |
| 3 | Wireframe làm bằng công cụ nào | Có thể dùng Figma, PowerPoint, SVG hoặc HTML export thành PNG; không bắt buộc ảnh final. |
| 4 | Chi tiết API trong `処理内容` | Chỉ ghi event, input, output và error; schema chi tiết để tài liệu API. |
| 5 | State variant | Chỉ vẽ variant làm thay đổi layout hoặc logic; state nhỏ ghi trong bảng. |

## 9. Checklist chuyển sang bản chính

- [ ] Mỗi Screen/Modal có một sheet `UL-###`.
- [ ] Header giữ đúng form KuraLife và chỉ ghi tên người dùng ở `作成者`.
- [ ] Có wireframe, không để vùng hình trống.
- [ ] Có bảng `項目説明` với `NO / 項目名 / 項目ID / 部品 / 入力可 / 備考`.
- [ ] Có `利用者` và `概要`.
- [ ] Có `処理内容` theo thứ tự event → validation → xử lý → success/error → navigation.
- [ ] Component ID trong wireframe, bảng và xử lý không mâu thuẫn.
- [ ] Error, Empty, Loading, Permission quan trọng đã được mô tả.
- [ ] Không biến AI result hoặc Candidate thành dữ liệu đã lưu khi User chưa xác nhận.
- [ ] Privacy Review được kiểm tra trước AI; preview/metadata nhạy cảm không tự động lưu dài hạn hoặc ghi log.

## 10. Lịch sử bản thảo

| Version | Date | Nội dung |
|---|---|---|
| 0.1 | 2026/10/30 | Bản thảo đầu tiên theo layout wireframe riêng. |
| 0.2 | 2026/10/30 | Chuyển cấu trúc theo `基本設計書(Android)`: 項目説明、機能説明、処理内容; giữ header KuraLife riêng. |
| 0.3 | 2026/11/06 | Bổ sung Privacy Review vào `SCR-DOC-002`, thêm component/state và gate gửi AI; phạm vi detector/masking/block vẫn `PROPOSED/TBD`. |
| 0.4 | 2026/11/20 | Cập nhật `SCR-TODO-001` theo Goal/Subtask hierarchy, API progress, điều kiện hiển thị Reminder và More modal có Close/Android Back. |
