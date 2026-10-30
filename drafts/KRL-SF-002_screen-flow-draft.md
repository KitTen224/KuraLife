---
document_id: KRL-SF-002
document_name: 画面フロー
project_name: KuraLife
version: 0.2
date: 2026/10/30
author: TRUONG THI KIM THUONG / Codex UX design pass
group: ASIA UNITY
status: DRAFT - review round 1 decisions applied
---

# Bản thảo `画面フロー` - KuraLife

> Đây là bản thảo flow riêng, được tách ra từ các quyết định trong `KRL-SF-001 screen-list v0.2`. Bản này chưa phải tài liệu chính thức để nộp. Mục tiêu là để review logic chuyển màn hình, nhánh lỗi và hành vi dữ liệu trước khi chuyển sang `sekkeisho/`.

## 1. Mục đích và phạm vi

Tài liệu này mô tả luồng điều hướng chính của KuraLife MVP theo chuỗi:

```text
Điều kiện trước đó -> thao tác người dùng -> xử lý hệ thống -> màn hình tiếp theo -> kết quả lưu trữ
```

Phạm vi gồm:

- Luồng khởi động, kiểm tra session, đăng ký và đăng nhập.
- Luồng chụp giấy tờ nhiều trang, kiểm tra chất lượng ảnh, chọn ngôn ngữ AI và gửi phân tích.
- Luồng đọc kết quả AI, chọn từng ToDo candidate, chỉnh sửa và lưu.
- Luồng quản lý ToDo, hoàn thành, quá hạn và xem lịch sử.
- Luồng lưu ảnh hóa đơn tùy chọn và xem payment history theo tháng trong Dashboard.
- Luồng Profile, notification permission và xóa tài khoản.
- Nhánh lỗi, Retry, Cancel, Back và xử lý dữ liệu tạm.

Không thuộc phạm vi bản thảo này:

- API request/response, JSON schema, database table và data lifecycle chi tiết.
- Thiết kế pixel-level của từng màn hình.
- Auto bank/payment verification, related-document check, missing-action check, AI follow-up detection và Next.js Web.

## 2. Nguồn và trạng thái quyết định

### 2.1 Nguồn tham chiếu

- [Kikakusho KuraLife](../kikakusho/KuraLife.docx)
- [Kikakusho PDF](../kikakusho/KuraLife.pdf)
- [Design baseline](../2026-10-28_kuralife-design-baseline.md)
- [Screen-list v0.2](../sekkeisho/KRL-SF-001-screen-list-v0.2.md)
- [Function-list](../sekkeisho/KRL-FL-001-function-list.md)

### 2.2 Nhãn trong bản thảo

| Nhãn | Ý nghĩa |
|---|---|
| `CONFIRMED` | Đã có trong kikakusho, baseline hoặc quyết định trước đó. |
| `DESIGN DECISION v0.2` | Đã được dùng làm cơ sở trong screen-list v0.2. |
| `CONFIRMED (user review 2026/10/30)` | Cậu đã xác nhận trực tiếp trong vòng review này. |
| `PROPOSED` | Đề xuất mới trong bản flow này, cần cậu review. |
| `TBD` | Chưa đủ căn cứ để quyết định ở screen-flow phase. |
| `OUT OF SCOPE` | Không xử lý trong MVP. |

### 2.3 Mã tài liệu

`KRL-SF-001` đang được dùng cho `画面一覧` trong workspace hiện tại. Theo review ngày 2026/10/30, bản flow này sử dụng chính thức mã `KRL-SF-002` để tránh trùng mã.

## 3. Danh sách Flow cần review

| Flow ID | Tên flow | Bắt đầu từ | Kết thúc chính | Trạng thái |
|---|---|---|---|---|
| `FLOW-AUTH-001` | Khởi động và xác thực | App launch | `SCR-HOME-001` hoặc Login | `DESIGN DECISION v0.2` |
| `FLOW-DOC-001` | Chụp và kiểm tra giấy tờ | `SCR-HOME-001` | `SCR-DOC-002` sẵn sàng gửi | `DESIGN DECISION v0.2` |
| `FLOW-AI-001` | Gửi AI và kiểm tra kết quả | `SCR-DOC-002` | `SCR-AI-001` | `DESIGN DECISION v0.2` |
| `FLOW-TODO-001` | Chọn và lưu ToDo candidate | `SCR-AI-001` | ToDo đã lưu hoặc quay lại | `DESIGN DECISION v0.2` |
| `FLOW-TODO-002` | Quản lý tiến độ ToDo | `SCR-HOME-001` / `SCR-TODO-001` | Hoàn thành, sửa hoặc xóa | `PROPOSED` |
| `FLOW-PAY-001` | Lưu ảnh và xem payment history | `MOD-TODO-001` | Dashboard payment record | `CONFIRMED (user review 2026/10/30)` |
| `FLOW-ACCOUNT-001` | Profile và xóa tài khoản | `SCR-PROFILE-001` | Login sau khi xóa hoặc Profile | `PROPOSED` |

### 3.1 Traceability Flow -> FR

| Flow ID | Functional Requirement liên quan |
|---|---|
| `FLOW-AUTH-001` | `FR-AUTH-001`, `FR-AUTH-002` |
| `FLOW-DOC-001` | `FR-DOC-001`, `FR-DOC-002`, `FR-AI-004` |
| `FLOW-AI-001` | `FR-AI-001`, `FR-AI-002`, `FR-AI-003`, `FR-AI-004`, `FR-AI-005` |
| `FLOW-TODO-001` | `FR-TODO-001`, `FR-AI-003`, `FR-AI-005`, `FR-PAY-001` |
| `FLOW-TODO-002` | `FR-TODO-002`, `FR-NOT-001`, `FR-DASH-001` |
| `FLOW-PAY-001` | `FR-PAY-001`, `FR-PAY-002` |
| `FLOW-ACCOUNT-001` | `FR-AUTH-003`, `FR-NOT-001` |

## 4. Sơ đồ tổng quan

Sơ đồ này giúp review “xương sống” của ứng dụng trong một lần nhìn. Mũi tên liền là happy path; mũi tên nét đứt là back, cancel hoặc error recovery.

```mermaid
%%{ init: { "flowchart": { "curve": "linear", "rankSpacing": 80, "nodeSpacing": 50, "padding": 24 }, "themeVariables": { "edgeLabelBackground": "#ffffff" } } }%%
%% Title: KuraLife MVP screen flow overview
graph LR
    launch["App launch"] --> session["Session check"]
    session -->|"valid"| home["SCR-HOME-001\nDashboard"]
    session -.->|"invalid"| login["SCR-AUTH-002\nLogin"]
    login -->|"success"| home
    home -->|"read doc"| doc["SCR-DOC-001\nCapture"]
    doc -->|"review"| review["SCR-DOC-002\nReview"]
    review -->|"send"| ai["SCR-AI-001\nAI result"]
    ai -->|"save"| todo["MOD-TODO-001\nToDo detail"]
    todo -->|"done"| home
    home -->|"manage"| list["SCR-TODO-001\nToDo list"]
    home -->|"settings"| profile["SCR-PROFILE-001\nProfile"]
    profile -.->|"delete"| delete["MOD-AUTH-001\nDelete confirm"]
    delete -.->|"success"| login

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    classDef decision fill:#F0A500,stroke:#D97706,color:#111
    class launch,home,doc,review,ai,todo,list,profile userFacing
    class session,login,delete security
```

### 4.1 Điểm cần cậu review trong sơ đồ tổng quan

1. Có đồng ý để Login là入口 khi không có session, không tạo Welcome screen riêng không?
2. Có giữ “đọc giấy tờ” là action chính trong Home, thay vì đưa Camera vào bottom navigation không?
3. Có đồng ý để `SCR-AI-001` chỉ là phần mở rộng trong flow chụp, không có入口 riêng không?
4. Có đồng ý để Payment history ở trong Dashboard, không tạo Payment Screen riêng ở MVP không?

## 5. FLOW-AUTH-001 - Khởi động và xác thực

### 5.1 Luồng chính

| Step | Actor | Điều kiện / thao tác | From | To | Trạng thái dữ liệu |
|---:|---|---|---|---|---|
| 1 | User/System | Mở app | App launch | Session checking | Chưa đọc dữ liệu người dùng |
| 2 | System | Kiểm tra session hiện tại | Session checking | `SCR-HOME-001` hoặc `SCR-AUTH-002` | Chưa tạo dữ liệu mới |
| 3 | User | Nhập thông tin đăng nhập và submit | `SCR-AUTH-002` | Loading -> Home | Session hợp lệ nếu thành công |
| 4 | User | Chọn đăng ký | `SCR-AUTH-002` | `SCR-AUTH-001` | Chưa có dữ liệu ToDo |
| 5 | User | Đăng ký thành công | `SCR-AUTH-001` | `SCR-HOME-001` | Tạo account/session |

### 5.2 Nhánh lỗi và khôi phục

| Nhánh | Điều kiện | Hiển thị | Hành động khôi phục | Cần review |
|---|---|---|---|---|
| A-01 | Session hết hạn | Thông báo session đã hết hạn | Chuyển Login; không tự restore dữ liệu AI chưa lưu | `DESIGN DECISION v0.2` |
| A-02 | Login sai | Lỗi tại form, không tiết lộ email có tồn tại hay không | Sửa form hoặc Retry | `CONFIRMED` |
| A-03 | Network error khi Login | Lỗi kết nối | Retry hoặc giữ ở Login | `CONFIRMED` |
| A-04 | Đăng ký trùng tài khoản | Lỗi theo trường | Sửa thông tin hoặc quay lại Login | `CONFIRMED` |
| A-05 | User đóng app trong auth | Lần mở sau kiểm tra session lại | Không khôi phục form nếu chưa có quyết định khác | `PROPOSED` |

## 6. FLOW-DOC-001 - Chụp và kiểm tra giấy tờ

### 6.1 Luồng chụp nhiều trang

| Step | User action | From | To | Kết quả nhìn thấy |
|---:|---|---|---|---|
| 1 | Bấm「書類を読み取る」 | `SCR-HOME-001` | `SCR-DOC-001` | Camera preview mở |
| 2 | Cấp quyền camera | Permission state | Camera preview | Có thể chụp |
| 3 | Chụp trang hiện tại | `SCR-DOC-001` | `SCR-DOC-001` | Thumbnail và số trang tăng |
| 4 | Thêm trang hoặc hoàn tất | `SCR-DOC-001` | `SCR-DOC-002` | Danh sách trang theo thứ tự |
| 5 | Xem, xóa, chụp lại hoặc sắp xếp | `SCR-DOC-002` | `SCR-DOC-002` | Số thứ tự được cập nhật |
| 6 | Chọn ngôn ngữ AI | `SCR-DOC-002` | `SCR-DOC-002` | Ngôn ngữ hiển thị ngay trước nút gửi |
| 7 | Gửi AI | `SCR-DOC-002` | `SCR-AI-001` | Chuyển sang Analyzing |

### 6.2 Giới hạn và nhánh chất lượng ảnh

| Điều kiện | To | Cho phép gửi? | Dữ liệu tạm |
|---|---|---|---|
| 1-10 trang, Quality `OK` | Gửi AI | Có | Giữ ảnh trong phiên hiện tại |
| Quality `注意` | Xác nhận gửi hoặc chụp lại | Có, sau explicit confirm | Giữ ảnh trong phiên hiện tại |
| Quality `NG` | Chụp lại trang lỗi | Không | Không gửi ảnh NG |
| 11 trang trở lên | Dừng thêm trang | Không ở cùng batch | User bắt đầu batch mới |
| Không chọn AI language | Giữ ở Review | Không | Ảnh chưa gửi |

### 6.3 Mermaid flow - capture và review

```mermaid
%%{ init: { "flowchart": { "curve": "linear", "rankSpacing": 80, "nodeSpacing": 50, "padding": 24 }, "themeVariables": { "edgeLabelBackground": "#ffffff" } } }%%
%% Title: Capture and review flow
graph LR
    home["Dashboard"] --> capture["Capture document"]
    capture --> permission{"Camera permission?"}
    permission -->|"allow"| shot["Capture page"]
    permission -.->|"deny"| permissionError["Permission error"]
    permissionError -.->|"retry"| permission
    shot --> review["Review pages"]
    review --> quality{"Image quality"}
    quality -->|"OK"| language["Choose AI language"]
    quality -->|"warning"| confirm["Confirm send"]
    quality -.->|"NG"| retake["Retake page"]
    retake -.->|"back"| review
    confirm --> language
    language --> send["Send to AI"]

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    classDef decision fill:#F0A500,stroke:#D97706,color:#111
    classDef external fill:#6B7280,stroke:#374151,color:#fff,stroke-dasharray:4
    class home,capture,shot,review,language,confirm,retake userFacing
    class permission,quality decision
    class permissionError security
    class send external
```

## 7. FLOW-AI-001 - Gửi AI và kiểm tra kết quả

### 7.1 Luồng chính

| Step | Actor | Hành động / xử lý | From | To | Dữ liệu |
|---:|---|---|---|---|---|
| 1 | User | Bấm gửi sau khi ảnh và ngôn ngữ hợp lệ | `SCR-DOC-002` | `SCR-AI-001` Analyzing | Ảnh chỉ là dữ liệu tạm |
| 2 | System | Gửi các trang theo đúng thứ tự | Analyzing | Processing | Chưa lưu AI result |
| 3 | System | Nhận kết quả có cấu trúc | Processing | Result view | Chưa lưu ToDo |
| 4 | User | Đọc loại giấy tờ, mức độ, giải thích và extracted values | Result view | Result view | User đang kiểm tra |
| 5 | User | Mở全文翻訳 nếu cần | `SCR-AI-001` | `MOD-AI-001` | Translation vẫn là dữ liệu tạm |
| 6 | User | Đóng modal | `MOD-AI-001` | `SCR-AI-001` | Không thay đổi save state |

### 7.2 Nhánh kết quả không chắc chắn

| Điều kiện | Hiển thị | Cho phép tiếp tục? | Quy tắc lưu |
|---|---|---|---|
| Không xác định loại giấy | `分類不明` | Có | User vẫn có thể chọn candidate |
| Không đọc được hạn | `期限: 未確認` | Có | Không tạo deadline notification |
| Không đọc được tiền | `金額: 未確認` | Có | Không tự tạo số tiền |
| Không đủ căn cứ về mức độ | `重要度: 未判定` | Có | User có thể sửa trong ToDo Modal |
| Translation lỗi | Giữ short explanation và extracted values | Có | Chỉ full translation thất bại |
| JSON/provider/timeout lỗi | Error + Retry | Chưa | Không tạo ToDo |

### 7.3 Retry AI

Quyết định thiết kế: khi cùng một batch ảnh lỗi lần thứ hai, giữ ảnh tạm để user quay lại Review thay vì xóa ngay. Lý do là giấy tờ có thể có nhiều trang và việc chụp lại toàn bộ sẽ tạo ma sát lớn; tuy nhiên dữ liệu vẫn phải được giới hạn trong phiên hiện tại.

```text
AI error
  -> Retry lần 1
      -> Success: hiển thị kết quả
      -> Error lần 2: giữ ảnh trong memory -> Back về Review hoặc Cancel
```

Quy tắc privacy sau lỗi lần 2:

- Ảnh chỉ được giữ trong memory của flow hiện tại; không ghi vào database, object storage hoặc file lâu dài.
- Không cho Retry lần thứ ba với cùng một batch ảnh trong cùng flow.
- User có thể quay lại Review để chụp lại, xóa hoặc thay đổi trang. Khi batch ảnh thay đổi, một lần phân tích mới được bắt đầu và retry budget được reset.
- Khi user bấm Cancel, đóng app, session hết hạn hoặc app ở background quá 5 phút, xóa ảnh và AI result chưa lưu.
- Nếu user quay lại Review mà không thay đổi batch, chỉ cho xem/chụp lại; không tự gửi lại cùng batch.

Trạng thái: `DESIGN DECISION v0.2`.

## 8. FLOW-TODO-001 - Chọn và lưu ToDo candidate

### 8.1 Quy tắc candidate

- Mỗi candidate có checkbox riêng.
- Candidate mặc định `未選択`.
- User có thể sửa từng candidate trước khi lưu.
- Chỉ candidate được chọn và bấm lưu mới trở thành ToDo đã lưu.
- Candidate bị bỏ chọn không xuất hiện trong Dashboard, ToDo list hoặc notification.

### 8.2 Luồng lưu

| Step | User action / system | From | To | Trạng thái |
|---:|---|---|---|---|
| 1 | Chọn một hoặc nhiều candidate | `SCR-AI-001` | `SCR-AI-001` | Selected candidate, chưa lưu |
| 2 | Mở candidate cần xem/sửa | `SCR-AI-001` | `MOD-TODO-001` | Draft trong memory |
| 3 | Sửa tên, nội dung, hạn, tiền, mức độ nếu có | `MOD-TODO-001` | `MOD-TODO-001` | Chưa lưu |
| 4 | Chọn lưu ảnh hóa đơn nếu cần | `MOD-TODO-001` | `MOD-TODO-001` | Image save intent = ON/OFF |
| 5 | Bấm lưu ToDo | `MOD-TODO-001` | Saving | Chặn double submit |
| 6 | Lưu thành công | Saving | `SCR-AI-001`, Home hoặc ToDo list | Nếu còn candidate chưa xử lý thì ở lại Result; nếu đã xử lý hết thì về Home/ToDo |
| 7 | User chọn tiếp candidate khác | `SCR-AI-001` | `MOD-TODO-001` | Candidate đã lưu được đánh dấu「保存済み」; candidate còn lại vẫn là dữ liệu tạm |

### 8.3 User rời flow trước khi lưu

Đây là điểm cần review vì ảnh và AI result chứa dữ liệu cá nhân. User đã xác nhận cần có confirm khi rời `SCR-AI-001` trước khi lưu.

| Hành động | Đề xuất hiện tại | Trạng thái |
|---|---|---|
| Bấm Back từ `SCR-AI-001` khi có candidate đã sửa hoặc chưa xử lý | Hiển thị confirm「保存せずに戻りますか」 | `CONFIRMED (user review 2026/10/30)` |
| Bấm Cancel trong confirm | Ở lại `SCR-AI-001` | `CONFIRMED (user review 2026/10/30)` |
| Xác nhận rời flow | Giữ ToDo đã lưu; xóa candidate, AI result và ảnh chưa lưu | `DESIGN DECISION v0.2` |
| Đóng app trước khi lưu | Lần mở lại không tự khôi phục candidate hoặc ảnh tạm | `DESIGN DECISION v0.2` |

### 8.4 Sau khi lưu một phần candidate

User **không quay tự động về `SCR-DOC-002`** sau khi lưu một số candidate. Hệ thống giữ user ở `SCR-AI-001` để xử lý candidate còn lại.

- Candidate đã lưu: hiển thị `保存済み`, không cho lưu trùng.
- Candidate chưa chọn: vẫn hiển thị để user chọn/sửa/lưu tiếp.
- User có thể chọn「画像を見直す」để quay về `SCR-DOC-002` một cách chủ động.
- Nếu user thay đổi, xóa hoặc chụp lại ảnh, kết quả AI hiện tại bị đánh dấu stale và phải phân tích lại trước khi lưu candidate tiếp.
- Nếu user đã xử lý hết candidate, hiển thị kết quả hoàn tất và cho về Home hoặc ToDo list.

Trạng thái: `DESIGN DECISION v0.2`.

## 9. FLOW-TODO-002 - Quản lý tiến độ ToDo

### 9.1 Luồng chính

```mermaid
%%{ init: { "flowchart": { "curve": "linear", "rankSpacing": 80, "nodeSpacing": 50, "padding": 24 }, "themeVariables": { "edgeLabelBackground": "#ffffff" } } }%%
%% Title: ToDo management flow
graph LR
    home["Dashboard"] --> list["ToDo list"]
    list --> detail["ToDo detail"]
    detail --> edit["Edit fields"]
    edit --> save["Save changes"]
    detail --> complete["Mark complete"]
    complete --> history["Completed history"]
    detail -.->|"delete"| delete["Delete confirm"]
    delete -.->|"cancel"| detail
    delete -->|"confirm"| list
    list -.->|"filter"| filtered["Filtered list"]

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    classDef decision fill:#F0A500,stroke:#D97706,color:#111
    class home,list,detail,edit,save,complete,history,filtered userFacing
    class delete security
```

### 9.2 Trạng thái deadline

| Trạng thái | Điều kiện | Hành vi UI | Notification |
|---|---|---|---|
| Chưa đến hạn | `due_at` còn hơn 3 ngày | Hiển thị ngày hạn | Theo lịch 3 ngày/1 ngày |
| Sắp đến hạn | Còn 3 ngày hoặc ít hơn | Label `近日期限` + ngày hạn | Gửi theo schedule nếu được phép |
| Quá hạn | Qua `due_at` và chưa hoàn thành | Label `期限超過` | Quy tắc sau overdue là `TBD` |
| Hoàn thành | User đã bấm complete | Hiển thị `完了` + `completed_at` | Dừng reminder chưa gửi |
| Chưa xác định hạn | `due_at` = `未確認` | Hiển thị `未確認` | Không tạo deadline reminder |

### 9.3 Hoàn thành payment task

Khi user đánh dấu payment task hoàn thành:

1. ToDo chuyển sang `completed` theo user action.
2. Payment record hiển thị `paid_by_user`.
3. Không hiển thị `payment confirmed` hoặc câu tương đương.
4. `paid_at` là ngày user ghi nhận, không phải ngày hệ thống tự suy luận từ ngân hàng.

## 10. FLOW-PAY-001 - Ảnh hóa đơn và payment history

### 10.1 Luồng lưu ảnh tùy chọn

| Step | Hành động | Kết quả |
|---:|---|---|
| 1 | User mở ToDo payment candidate | Thấy toggle「請求書画像を保存」OFF |
| 2 | User bật toggle | Hệ thống ghi nhận ý định lưu, chưa coi là đã lưu |
| 3 | User lưu ToDo | ToDo save và image save xử lý riêng |
| 4 | ToDo save thành công, image save thành công | Dashboard payment row có「画像を表示」 |
| 5 | ToDo save thành công, image save lỗi | ToDo vẫn tồn tại; hiển thị lỗi ảnh + Retry chỉ từ `MOD-TODO-001` |
| 6 | User không bật toggle | Không upload/lưu ảnh hóa đơn |

### 10.2 Payment record trong Dashboard

```text
Dashboard
  -> chọn billing_month
  -> hiển thị từng payment record
       -> cùng tháng + cùng loại vẫn là nhiều dòng
       -> xem amount, due_at, payment state
       -> mở ảnh inline nếu đã lưu
```

Khi có quá nhiều record trong một tháng, giữ trong cùng khu vực Payment của Dashboard bằng vùng expand/collapse; không tạo Payment Screen mới trong MVP. Retry invoice image chỉ thực hiện từ ToDo detail (`MOD-TODO-001`), không đặt Retry độc lập trong Dashboard.

Trạng thái: `CONFIRMED (user review 2026/10/30)`.

## 11. FLOW-ACCOUNT-001 - Profile, notification và xóa tài khoản

### 11.1 Notification permission

| Điểm vào | Điều kiện | Hành động |
|---|---|---|
| Profile | OS permission chưa cấp | Hiển thị「通知を許可」và hướng dẫn mở Settings |
| Profile | App setting OFF | User bật/tắt app-level notification |
| Sau lần lưu ToDo đầu tiên | Cần nhắc notification | Hiển thị prompt không chặn flow |

Vị trí prompt sau lần lưu ToDo đầu tiên đã được xác nhận. Mục tiêu là xin quyền ở thời điểm user đã hiểu giá trị của reminder, không xin ngay khi mở app. Trạng thái: `CONFIRMED (user review 2026/10/30)`.

### 11.2 Xóa tài khoản

```mermaid
%%{ init: { "flowchart": { "curve": "linear", "rankSpacing": 80, "nodeSpacing": 50, "padding": 24 }, "themeVariables": { "edgeLabelBackground": "#ffffff" } } }%%
%% Title: Account deletion flow
graph LR
    profile["Profile"] --> modal["Delete confirmation"]
    modal -.->|"cancel"| profile
    modal -->|"confirm"| processing["Deleting"]
    processing -->|"success"| login["Login"]
    processing -.->|"error"| error["Delete error"]
    error -.->|"retry"| processing

    classDef userFacing fill:#2E86AB,stroke:#1A3557,color:#fff
    classDef security fill:#EF4444,stroke:#991B1B,color:#fff
    class profile,login,error userFacing
    class modal,processing security
```

### 11.3 Quy tắc cần giữ

- Modal phải giải thích đây là thao tác khó khôi phục.
- Cancel luôn quay lại Profile, không làm thay đổi dữ liệu.
- Success phải vô hiệu hóa session và đưa user về Login.
- Error không được hiển thị như đã xóa thành công.
- Dữ liệu nào xóa ngay, dữ liệu nào giữ trong backup/log và thời điểm xóa hoàn toàn thuộc `KRL-DATA-001`, không chốt trong flow này.

## 12. Ma trận chuyển màn hình

| From | Trigger | Condition | To | Edge type | Data effect |
|---|---|---|---|---|---|
| App launch | Session check | Valid | `SCR-HOME-001` | Main | Load user data |
| App launch | Session check | Invalid | `SCR-AUTH-002` | Main | No new data |
| `SCR-AUTH-002` | Login success | Credentials valid | `SCR-HOME-001` | Main | Create session |
| `SCR-AUTH-002` | Tap register | Always | `SCR-AUTH-001` | Main | No new data |
| `SCR-AUTH-001` | Register success | Form valid | `SCR-HOME-001` | Main | Create account/session |
| `SCR-HOME-001` | Tap read document | Always | `SCR-DOC-001` | Main | Start transient batch |
| `SCR-DOC-001` | Finish capture | 1-10 pages | `SCR-DOC-002` | Main | Keep page order in memory |
| `SCR-DOC-001` | Camera denied | Permission denied | `SCR-DOC-001` state | Recovery | No image submitted |
| `SCR-DOC-002` | Retake page | Any | `SCR-DOC-001` or same page | Recovery | Replace transient page; AI result cũ trở thành stale |
| `SCR-DOC-002` | Send | Quality valid + language chosen | `SCR-AI-001` | Main | Send transient images |
| `SCR-DOC-002` | Quality NG | Detected | `SCR-DOC-002` state | Recovery | Block AI send |
| `SCR-AI-001` | Open translation | Result available | `MOD-AI-001` | Modal | No persistent save |
| `SCR-AI-001` | Select/edit candidate | Candidate exists | `MOD-TODO-001` | Modal | Draft only |
| `MOD-TODO-001` | Save | User confirms | `SCR-AI-001`, `SCR-HOME-001` hoặc `SCR-TODO-001` | Main | Persist selected ToDo; ở lại AI nếu còn candidate |
| `MOD-TODO-001` | Retry image | Toggle ON + previous image error | `MOD-TODO-001` | Recovery | Retry only from ToDo detail |
| `SCR-HOME-001` | Tap ToDo | Always | `SCR-TODO-001` | Main | Read saved ToDo |
| `SCR-TODO-001` | Tap row | Row exists | `MOD-TODO-001` | Modal | Edit saved ToDo |
| `SCR-PROFILE-001` | Tap delete | Always | `MOD-AUTH-001` | Modal | No change before confirm |
| `MOD-AUTH-001` | Confirm delete | Delete success | `SCR-AUTH-002` | Security | Invalidate session |

## 13. Quyết định đã nhận trong review 2026/10/30

| Nội dung | Quyết định | Cách áp dụng |
|---|---|---|
| Mã flow | Dùng `KRL-SF-002` | Cập nhật metadata và đường dẫn chuyển bản chính. |
| Rời `SCR-AI-001` trước khi lưu | Có confirm「保存せずに戻りますか」 | Giữ lại khi Cancel; xóa dữ liệu chưa lưu khi Confirm. |
| AI lỗi lần thứ hai | Giữ ảnh tạm trong memory để quay lại Review | Không retry lần 3 với cùng batch; xóa khi Cancel, đóng app, session hết hạn hoặc background quá 5 phút. |
| Notification permission | Xin sau lần lưu ToDo đầu tiên | Prompt không chặn việc lưu hoặc quản lý ToDo. |
| Nhiều payment record | Expand/collapse trong khu vực Payment của Dashboard | Không tạo Payment Screen riêng ở MVP. |
| Invoice image save lỗi | Retry từ ToDo detail | Không đặt Retry ảnh độc lập trong Dashboard. |
| Lưu một phần candidate | Ở lại `SCR-AI-001` | Chỉ quay lại `SCR-DOC-002` khi user chủ động xem/chụp lại ảnh. |

## 14. Các điểm còn cần góp ý trước khi chuyển bản chính

Các điểm dưới đây vẫn chưa được tự động chốt vì ảnh hưởng sang thiết kế kỹ thuật hoặc data lifecycle:

1. Khi app ở background quá 5 phút, việc purge ảnh tạm do mobile lifecycle xử lý ở tầng nào?
2. Khi user quay lại `SCR-DOC-002` và thay đổi ảnh, có cần hiển thị cảnh báo rằng AI result cũ sẽ bị xóa không?
3. Khi xử lý hết candidate, ưu tiên quay về Dashboard hay ToDo list?
4. Khi invoice image save lỗi, có hiển thị Retry ngay trong lần mở lại ToDo detail hay cần một trạng thái lỗi riêng trong record?

## 15. Checklist review

- [ ] Happy path từ Login -> Dashboard -> Capture -> Review -> AI -> ToDo save không bị vòng lặp hoặc thiếu bước.
- [ ] Mọi nhánh Permission, Quality NG, AI error, Network error và Save error đều có cách khôi phục.
- [ ] Không có nhánh nào biến AI candidate thành ToDo đã lưu nếu user chưa xác nhận.
- [ ] Không có nhánh nào tự tạo deadline, amount hoặc payment confirmation khi dữ liệu chưa rõ.
- [ ] Payment record cùng tháng/cùng loại không bị gộp.
- [ ] Modal đóng được và trả user về đúng màn hình trước đó.
- [ ] Dữ liệu tạm và dữ liệu đã lưu được phân biệt trong từng bước.
- [ ] Các điểm còn mở ở mục 14 được chốt trước khi chuyển vào `sekkeisho/`.

## 16. Bước tiếp theo

Sau khi cậu góp ý bản thảo này:

1. Review các điểm còn mở ở mục 14.
2. Loại bỏ các nhánh không cần thiết sau khi chốt.
3. Chuyển bản đã chốt sang `sekkeisho/KRL-SF-002-screen-flow.md`.
4. Cập nhật liên kết từ screen-list, business flow và sau đó mới làm Basic Design/Layout.

## 17. 改訂履歴

| Version | Date | Nội dung |
|---|---|---|
| 0.1 | 2026/10/30 | Bản thảo flow đầu tiên, gồm happy path, error flow, Mermaid và ma trận chuyển màn hình. |
| 0.2 | 2026/10/30 | Áp dụng feedback: xác nhận mã KRL-SF-002, discard confirm, retry AI/privacy, notification timing, payment expand/collapse, retry ảnh từ detail và flow xử lý candidate còn lại. |
