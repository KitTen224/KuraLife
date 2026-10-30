---
document_id: KRL-UL-001
document_name: 画面レイアウト
project_name: KuraLife
version: 0.1
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - team review
---

# Bản thảo Screen Layout / 画面レイアウト

## 1. Mục đích của bản thảo

Bản thảo này chuyển `Screen List v0.2` và `Screen Flow v0.3` thành hướng dẫn bố trí màn hình để nhóm có thể dựng UI.

Ở giai đoạn này chưa cần ảnh thiết kế final. Mỗi screen sẽ dùng một wireframe đơn giản, đủ để biết:

- Nội dung nào nằm ở đâu.
- User đọc theo thứ tự nào.
- Nút chính là gì.
- Từ screen này đi đâu.
- Loading, Empty, Error hoặc Permission sẽ thay đổi phần nào.

## 2. Cách dùng template của trường

Template `画面レイアウトテンプレート(サンプル).xlsx` có hai phần:

1. Header tài liệu: tên hệ thống, mã tài liệu, version, ngày cập nhật, người cập nhật và team.
2. Vùng hình lớn: dùng để chèn ảnh screen hoặc wireframe.

### 2.1 Quy tắc điền header

| Trường | Giá trị dùng cho KuraLife |
|---|---|
| システム名 | KuraLife |
| システム名（プロジェクト名） | KuraLife |
| 文書番号 | `KRL-UL-001` |
| 最終更新日 | Ngày cập nhật thật |
| バージョン | `0.1` cho bản thảo đầu tiên |
| 更新者 | `TRUONG THI KIM THUONG` |
| 所属チーム | `ASIA UNITY` |

### 2.2 Cách dùng vùng hình

Không để trống vùng hình. Nếu chưa có ảnh thật, chèn wireframe có nhãn `[WIREFRAME]`.

Wireframe nên có:

- Khung điện thoại dọc, gần tỷ lệ 9:16.
- Safe area/status bar, App bar và tiêu đề screen.
- Các vùng nội dung chính bằng card, list, input hoặc placeholder.
- Primary action dễ nhận biết.
- Back, Close hoặc secondary action.
- Bottom navigation nếu screen có dùng navigation chính.
- Callout số `1`, `2`, `3` để nhóm đối chiếu với bảng chi tiết.

Không cần ở bản này:

- Ảnh thật hoặc icon final.
- Màu thương hiệu hoàn chỉnh.
- Spacing pixel-perfect.
- Animation.

## 3. Quy ước wireframe

### 3.1 Thứ tự đọc chung

```text
System status
  -> App bar / Screen title
  -> Main message hoặc trạng thái ưu tiên
  -> Nội dung chính
  -> Primary action
  -> Secondary action
  -> Bottom navigation hoặc vùng điều hướng
```

### 3.2 Khung wireframe mẫu

```text
┌─────────────────────────┐
│ Status bar              │
├─────────────────────────┤
│ 1  Screen title      ⋯  │  App bar
├─────────────────────────┤
│ 2  Main message         │  User cần hiểu gì trước?
│                         │
│ 3  Main content/card    │  Dữ liệu hoặc form chính
│                         │
│ 4  Secondary content    │  Chi tiết, list hoặc state
│                         │
│ 5  PRIMARY ACTION       │  Hành động chính duy nhất
├─────────────────────────┤
│ 6  Bottom navigation    │  Nếu screen có navigation
└─────────────────────────┘
```

### 3.3 Quy tắc layout

- Mỗi screen chỉ có một primary action.
- Nội dung quan trọng nhất nằm gần đầu screen.
- Button và control phải khác biệt với text tĩnh.
- Không đặt action quan trọng sát cạnh màn hình hoặc dưới vùng bàn phím.
- Text dài phải được wrap hoặc mở rộng; không cắt mất thông tin.
- Modal chỉ scroll phần nội dung, header và action chính vẫn dễ thấy.
- Trạng thái không được chỉ phân biệt bằng màu; luôn có label hoặc icon.

## 4. Danh sách layout cần làm

| Layout ID | Target | Screen / Modal | Mức độ | Variant bắt buộc |
|---|---|---|---|---|
| `UL-001` | Screen | `SCR-AUTH-001` 登録 | P0 | Validation, Loading, Error, Success |
| `UL-002` | Screen | `SCR-AUTH-002` Login | P0 | Auth error, Session expired, Loading |
| `UL-003` | Screen | `SCR-HOME-001` Dashboard | P0 | Normal, Empty, Overdue, Payment multiple |
| `UL-004` | Screen | `SCR-DOC-001` Capture | P0 | Permission, Camera error, Capturing |
| `UL-005` | Screen | `SCR-DOC-002` Review | P0 | Quality OK, 注意, NG, Language未選択 |
| `UL-006` | Screen | `SCR-AI-001` AI result | P0 | Analyzing, Unknown, Provider error |
| `UL-007` | Modal | `MOD-TODO-001` ToDo detail | P0 | Candidate, Save error, Image save error |
| `UL-008` | Screen | `SCR-TODO-001` ToDo list | P1 | Empty, Due soon, Overdue, Completed |
| `UL-009` | Screen | `SCR-PROFILE-001` Profile | P1 | Permission, Save error, Delete error |
| `UL-010` | Modal | `MOD-AI-001` Full translation | P1 | Loading, Long text, Translation error |
| `UL-011` | Modal | `MOD-AUTH-001` Delete confirm | P1 | Confirm, Error, Success |

P0 là phần cần có để dựng MVP end-to-end. P1 hoàn thiện quản lý và edge case sau khi flow chính chạy được.

## 5. Bản thảo theo từng Screen

### 5.1 `UL-001` — `SCR-AUTH-001` ユーザー登録

**Mục đích:** User tạo tài khoản mới.

```text
┌─────────────────────────┐
│ 1  ←  アカウント登録    │
├─────────────────────────┤
│ 2  アカウントを作成      │
│ 3  Email / Password      │
│    Confirm password      │
│ 4  Validation message    │
│                         │
│ 5  登録する             │
│ 6  Loginへ戻る          │
└─────────────────────────┘
```

| Callout | Thành phần | Nội dung / hành vi |
|---:|---|---|
| 1 | App bar | Back nếu được mở từ Login; không back vòng lặp. |
| 2 | Intro | Nói ngắn mục đích tạo account. |
| 3 | Form | Label luôn hiển thị; không chỉ dùng placeholder. |
| 4 | Error | Lỗi đặt ngay dưới field tương ứng. |
| 5 | Primary button | Chỉ enable khi form hợp lệ. Loading thì khóa double submit. |
| 6 | Secondary link | Sang `SCR-AUTH-002`. |

**State:** Validation error, duplicate account, Loading, Network error, Success.

### 5.2 `UL-002` — `SCR-AUTH-002` ログイン

**Mục đích:** User vào đúng dữ liệu của mình.

| Khu vực | Nội dung |
|---|---|
| App bar | Logo hoặc tên KuraLife, không cần Welcome Screen riêng. |
| Main | Email, Password, thông báo lỗi. |
| Primary | `ログイン` -> `SCR-HOME-001`. |
| Secondary | Link `アカウント登録` -> `SCR-AUTH-001`. |
| Error | Sai thông tin, network, session expired, retry. |

**Không được hiểu nhầm:** Login thành công mới tạo session; không hiển thị Dashboard trước khi session check xong.

### 5.3 `UL-003` — `SCR-HOME-001` ダッシュボード

**Mục đích:** User biết việc nào cần xử lý trước.

```text
┌─────────────────────────┐
│ 1  KuraLife          ⚙  │
├─────────────────────────┤
│ 2  今日の対応           │
│    期限超過 / 近日期限  │
├─────────────────────────┤
│ 3  最優先ToDo           │
│    title / due date     │
│    [開く]               │
├─────────────────────────┤
│ 4  その他の未完了ToDo   │
│    tối đa 5 item        │
│    [ToDo一覧を見る]     │
├─────────────────────────┤
│ 5  月別支払履歴         │
│    month / record rows  │
│    [Expand / Collapse]  │
├─────────────────────────┤
│ 6  書類を読み取る       │
├─────────────────────────┤
│ 7  Home  ToDo  Profile  │
└─────────────────────────┘
```

| Callout | Thành phần | Quy tắc implement |
|---:|---|---|
| 1 | Header | Profile/settings entry; không biến thành notification inbox. |
| 2 | Priority summary | Ưu tiên overdue, sau đó due soon. |
| 3 | Priority ToDo | Một primary item, mở `MOD-TODO-001`. |
| 4 | ToDo preview | Tối đa 5 item; phần còn lại sang `SCR-TODO-001`. |
| 5 | Payment history | Mỗi record là một row; cùng tháng/cùng loại không gộp. Có Expand/Collapse. |
| 6 | Primary action | `書類を読み取る` -> `SCR-DOC-001`. Giữ lại cả khi Empty. |
| 7 | Main navigation | Home / ToDo / Profile. |

**Variant:** Empty ToDo vẫn giữ CTA đọc giấy tờ; Overdue đưa lên đầu; nhiều Payment mở được; Error có Retry.

### 5.4 `UL-004` — `SCR-DOC-001` 書類撮影

**Mục đích:** Chụp một hoặc nhiều trang giấy tờ.

| Khu vực | Nội dung / hành vi |
|---|---|
| Header | Back hoặc Cancel; tránh mất batch mà không báo. |
| Camera area | Preview lớn, khung nhận diện giấy tờ, hướng dẫn ngắn. |
| Page counter | `1/10`; không vượt quá 10 trang trong một batch. |
| Primary | Nút chụp luôn dễ thấy, không bị che bởi safe area. |
| Secondary | Thêm trang, xem ảnh đã chụp, Cancel. |
| Permission | Nêu lý do, Retry, mở Settings, Cancel. |

**State:** Camera permission, Permission denied, Camera unavailable, Capturing, Page limit.

### 5.5 `UL-005` — `SCR-DOC-002` 撮影画像確認・送信

**Mục đích:** User kiểm tra ảnh trước khi gửi AI.

```text
┌─────────────────────────┐
│ 1  ←  画像を確認        │
├─────────────────────────┤
│ 2  Page 1/3             │
│    [image preview]      │
│    [再撮影] [削除]      │
├─────────────────────────┤
│ 3  Quality: OK/注意/NG  │
│    vấn đề nếu có        │
├─────────────────────────┤
│ 4  AI説明言語           │
│    [select language]    │
├─────────────────────────┤
│ 5  AIへ送信する         │
└─────────────────────────┘
```

| Callout | Thành phần | Quy tắc implement |
|---:|---|---|
| 1 | Back | Quay lại Camera; nếu batch chưa lưu thì giữ transient trong flow. |
| 2 | Page review | Có reorder, delete, retake; không phụ thuộc drag-only. |
| 3 | Quality | `OK` gửi được; `注意` cần user xác nhận; `NG` không gửi được. |
| 4 | AI language | Bắt buộc chọn trước khi send. UI language và AI language tách riêng. |
| 5 | Primary | `AIへ送信する` -> `SCR-AI-001`. |

### 5.6 `UL-006` — `SCR-AI-001` AI解析結果確認

**Mục đích:** User hiểu giấy tờ và chọn Candidate cần lưu.

```text
┌─────────────────────────┐
│ 1  ←  AI解析結果        │
├─────────────────────────┤
│ 2  Analyzing / result   │
│ 3  Classification       │
│    Importance           │
│ 4  Short explanation    │
│ 5  Due / Amount / Task  │
│    未確認 nếu không đọc được │
│ 6  [全文翻訳] [原文確認] │
│ 7  Candidate list       │
│    □ Candidate A        │
│    □ Candidate B        │
│ 8  選択したToDoを保存   │
└─────────────────────────┘
```

| Callout | Thành phần | Quy tắc implement |
|---:|---|---|
| 2 | AI state | Analyzing có cancel; error có retry. Không giả vờ đã lưu. |
| 3 | Classification | `行政`, `保険`, `税金`, `分類不明`. |
| 4 | Explanation | Kết luận trước, lý do sau, hành động tiếp theo. |
| 5 | Extracted values | Không đoán due date/amount; dùng `未確認`. |
| 6 | Source/translation | Mở `MOD-AI-001`, đóng lại về screen này. |
| 7 | Candidate | Mặc định chưa chọn; chọn từng Candidate. |
| 8 | Primary | Save Candidate đã chọn -> `MOD-TODO-001`; chưa save thì rời screen phải confirm. |

**Privacy:** Sau lỗi AI lần 2, giữ ảnh trong memory để quay lại Review; xóa khi Cancel, đóng app, session hết hạn hoặc background quá 5 phút.

### 5.7 `UL-007` — `MOD-TODO-001` ToDo確認・詳細

**Mục đích:** User kiểm tra, sửa và lưu từng Candidate.

| Khu vực | Nội dung / hành vi |
|---|---|
| Sheet header | Tên Candidate, nhãn `AI候補` / `保存前`, Close. |
| Main fields | ToDo title, action, due date, amount, importance. |
| Unknown value | Hiển thị `未確認`, không bắt nhập nếu chưa biết. |
| Payment fields | Billing month, issued date, due date, payment state, paid_at. |
| Invoice image | Toggle lưu ảnh, mặc định OFF; Save error và Retry riêng. |
| Primary | `保存` hoặc `変更を保存`. |
| Secondary | Cancel, Complete, Delete tùy context. |

**Quy tắc:** ToDo save thành công nhưng invoice image save lỗi thì ToDo vẫn là saved; Retry ảnh chỉ từ Modal detail này, không retry từ Dashboard.

### 5.8 `UL-008` — `SCR-TODO-001` ToDo一覧

**Mục đích:** User quản lý ToDo đã lưu.

| Khu vực | Nội dung |
|---|---|
| Header | `ToDo`, filter/sort. |
| View selector | 要対応, 未完了, 期限超過, 完了履歴. |
| List row | Title, due date, status, importance, payment state nếu có. |
| Primary row action | Mở `MOD-TODO-001`. |
| Empty state | Nói rõ chưa có ToDo và hướng sang đọc giấy tờ. |

### 5.9 `UL-009` — `SCR-PROFILE-001` プロフィール

**Mục đích:** Quản lý account và notification.

| Khu vực | Nội dung / hành vi |
|---|---|
| Account | User information; không hiển thị secret. |
| Notification permission | OS permission và App setting tách riêng. |
| Schedule | 3 ngày trước và 1 ngày trước, theo Japan time. |
| Save | Lưu setting; có Save success/error. |
| Danger zone | `アカウントを削除` -> `MOD-AUTH-001`. |

Notification Permission được hỏi sau lần save ToDo đầu tiên nhưng không block ToDo.

## 6. Bản thảo Modal

### 6.1 `UL-010` — `MOD-AI-001` 全文翻訳

- Full-height sheet trên mobile.
- Header có Close rõ ràng.
- Nội dung translation scroll được; không fixed height làm mất chữ.
- Phân biệt `原文` và bản dịch.
- Translation error chỉ ảnh hưởng phần全文; short explanation vẫn giữ.

### 6.2 `UL-011` — `MOD-AUTH-001` アカウント削除確認

- Modal tập trung vào hậu quả của việc xóa account.
- Primary là hành động nguy hiểm, màu và label khác thao tác thường.
- Secondary là Cancel.
- Confirm -> Deleting -> Success hoặc Error.
- Success thì session invalidated và về Login; Error không được hiển thị như Success.

## 7. Ma trận UI State cần vẽ

| State | Screen chính | Wireframe cần thể hiện |
|---|---|---|
| Loading | Login, Dashboard, AI, ToDo, Save | Giữ layout chính, thêm progress/disabled action. |
| Empty | Dashboard, ToDo, Payment | Giải thích ý nghĩa empty + CTA tiếp theo. |
| Error | API, AI, Save, Camera | Lý do, trạng thái dữ liệu, Retry/Back/Retake. |
| Permission | Camera, Notification | Lý do cần quyền + Retry/Settings/Cancel. |
| Unknown | AI result, ToDo detail | `未確認`, không hiển thị giá trị đoán. |
| Overdue | Dashboard, ToDo detail/list | Label và ngày rõ ràng, không chỉ dùng màu đỏ. |
| Success | Register, ToDo save, Image save, Delete | Hành động nào thành công và bước tiếp theo. |

## 8. Bản đồ tìm chỗ sửa

| Muốn sửa | Sửa ở đâu trước |
|---|---|
| Tên hoặc mục đích screen | `## 5` của bản thảo này, sau đó cập nhật `KRL-SF-001`. |
| Vị trí component trong khung | Phần `Callout` của đúng `UL-###`. |
| Button chính hoặc điều hướng | `Screen List v0.2` mục `4.1`, rồi `KRL-SF-002`. |
| Loading/Empty/Error/Permission | `## 7` và bảng UI State trong `KRL-SF-001`. |
| Candidate, Payment, Invoice image | `UL-006`, `UL-007`, `UL-003` và flow ToDo. |
| Quy tắc privacy hoặc transient data | `KRL-SF-002` FLOW-AI / FLOW-TODO và baseline. |
| Form Excel/PDF | `AGENT.md` mục 4.1–4.2, không sửa nội dung screen ở đây. |

## 9. Điểm cần nhóm review

| No. | Câu hỏi | Trạng thái đề xuất |
|---:|---|---|
| 1 | Một workbook chứa nhiều sheet theo từng `UL-###`, hay mỗi screen là một file? | `PROPOSED`: một workbook, mỗi screen một sheet. |
| 2 | Có cần vẽ cả state variant trong cùng sheet không? | `PROPOSED`: chỉ vẽ state làm thay đổi layout/logic; state nhỏ ghi chú. |
| 3 | ToDo detail dùng bottom sheet hay full screen? | `DESIGN DECISION`: bottom sheet trên mobile, nội dung dài được scroll. |
| 4 | Wireframe có cần màu final không? | `DESIGN DECISION`: chưa cần; chỉ dùng màu để phân biệt action/state nếu cần. |
| 5 | Có cần ảnh thật trước khi code không? | `DESIGN DECISION`: không; wireframe đủ cho phase layout đầu tiên. |

## 10. Checklist trước khi chuyển sang bản chính

- [ ] Mỗi `SCR` và `MOD` trong Screen List có một `UL-###`.
- [ ] Mỗi khung có title, nội dung chính, primary action và navigation.
- [ ] Không có khung hình trống hoặc chỉ ghi tên screen.
- [ ] Các state làm thay đổi implementation đã có variant hoặc chú thích.
- [ ] Không nhầm AI Candidate với ToDo đã lưu.
- [ ] Payment record, invoice image và notification có vị trí rõ ràng.
- [ ] Long text, unknown value và error có cách hiển thị không bị cắt.
- [ ] Header template có đúng mã, version, người cập nhật và team.

## 11. Lịch sử bản thảo

| Version | Date | Nội dung |
|---|---|---|
| 0.1 | 2026/10/30 | Bản thảo wireframe và quy ước thay ảnh bằng khung layout. |
