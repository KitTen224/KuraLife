---
document_id: KRL-SEC-001
document_name: Thiết kế bảo mật và bảo vệ thông tin cá nhân
project_name: KuraLife
version: 0.1
date: 2026/11/06
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - review
---

# KRL-SEC-001 — Bản thảo thiết kế bảo mật và bảo vệ thông tin cá nhân

## 1. Mục tiêu

KuraLife xử lý ảnh giấy tờ hành chính/đóng bảo hiểm có thể chứa tên, địa chỉ, số bảo hiểm, My Number, ngày sinh và thông tin thanh toán. Bản thảo này gom các quy tắc privacy đang nằm rải rác trong `KRL-DATA-001`, `KRL-AI-001`, `KRL-API-001` và `KRL-TS-001` thành một thiết kế có thể truy vết từ User Flow → Screen → API → Data → Test.

Tài liệu này là thiết kế kỹ thuật/sản phẩm, không phải cam kết pháp lý rằng hệ thống đã tuân thủ đầy đủ APPI, GDPR hoặc quy định của nhà cung cấp AI.

## 2. Phạm vi và nguồn tham khảo

### 2.1 Trong phạm vi MVP

- Giảm dữ liệu cá nhân được gửi tới AI và lưu lâu dài.
- Cho người dùng kiểm tra/che vùng nhạy cảm trước khi gửi ảnh tới AI.
- Phân tách dữ liệu tạm thời, dữ liệu người dùng đã xác nhận và dữ liệu vận hành.
- Bảo vệ ownership ở API, private Storage, signed URL và log.
- Xóa dữ liệu khi hủy flow, hết hạn, logout và xóa tài khoản.
- Kiểm tra nội dung notification, quyền admin và evidence test.

### 2.2 Ngoài phạm vi hoặc chưa được chốt

- `TBD`: nội dung pháp lý cuối cùng của Privacy Notice/Consent và người duyệt.
- `TBD`: thời hạn lưu lâu dài cho Profile, ToDo, Payment history và Invoice image.
- `TBD`: detector/threshold phát hiện vùng PII trên thiết bị.
- `TBD`: quyền support/admin có được xem dữ liệu gốc trong trường hợp xử lý sự cố hay không.
- `OUT OF SCOPE`: chia sẻ công khai giấy tờ, public URL vĩnh viễn, nhận diện khuôn mặt, xác minh ngân hàng tự động và xuất dữ liệu cho bên thứ ba.

### 2.3 Nguồn

| Nguồn | Vai trò |
|---|---|
| `KRL-DATA-001` v0.7 | Lifecycle, ownership, private Storage, purge, account deletion |
| `KRL-AI-001` v0.6 | Provider gate, transient AI data, quota, raw prompt/response |
| `KRL-API-001` v0.8 | API boundary, owner check, error và signed URL |
| `KRL-UL-001` v0.7 | Screen/Modal/UI State hiện có |
| `KRL-TS-001` v0.8 | Security, privacy, deletion và notification test hiện có |
| [Yomeru_Document_Assistant — Figma](https://www.figma.com/design/9caX4MYqZsEPDFpfNQv7GZ/Yomeru_Document_Assistant?node-id=37-6) | Tham khảo ý tưởng về privacy review, che thông tin, trạng thái AI và lỗi; không phải nguồn thiết kế của KuraLife |

## 3. Trạng thái quyết định

| Nhãn | Cách dùng trong bản thảo |
|---|---|
| `CONFIRMED` | Đã có trong nguồn KuraLife hiện hành |
| `DESIGN DECISION` | Bổ sung kỹ thuật có thể suy ra từ các quyết định đã xác nhận |
| `PROPOSED` | Phương án cần nhóm duyệt trước khi coi là yêu cầu MVP |
| `TBD` | Thiếu quyết định hoặc cần PoC/kiểm tra provider/thực địa |
| `PARTIAL` | Đã có nguyên tắc nhưng còn thiếu chi tiết thực thi |

## 4. Nguyên tắc bảo vệ dữ liệu

| ID | Quy tắc | Trạng thái |
|---|---|---|
| SEC-PR-001 | Chỉ thu thập và xử lý dữ liệu cần cho đọc giấy tờ, tạo Candidate và ToDo. | `DESIGN DECISION` |
| SEC-PR-002 | Ảnh gốc, prompt gốc, provider response và PII không được ghi vào log dài hạn. | `CONFIRMED` |
| SEC-PR-003 | AI Result/Candidate chưa được User xác nhận là Transient; không tự biến thành ToDo. | `CONFIRMED` |
| SEC-PR-004 | Mobile chỉ gọi Laravel API; không chứa DB credential, Supabase service key hoặc Gemini key. | `CONFIRMED` |
| SEC-PR-005 | Mọi Resource API phải kiểm tra `user_id`; dữ liệu của User khác không được suy ra qua ID. | `CONFIRMED` |
| SEC-PR-006 | Invoice image dùng private Storage; chỉ phát hành signed URL khi Owner mở ảnh, TTL 300 giây. | `CONFIRMED` |
| SEC-PR-007 | Phát hiện PII trên UI chỉ là lớp phòng ngừa; backend ownership, private Storage và purge vẫn là ranh giới bảo mật chính. | `DESIGN DECISION` |
| SEC-PR-008 | Development/School test dùng mock hoặc tài liệu đã ẩn danh; không gửi PII thật qua Free Tier. | `CONFIRMED` |

## 5. Phân loại dữ liệu

| Nhóm | Ví dụ | Nơi xử lý | Chính sách |
|---|---|---|---|
| A — Account/Auth | email, password hash, session/token reference | Auth/Backend | Không trả secret; revoke khi logout/delete; ownership bắt buộc |
| B — Profile/Device | display name, UI language, timezone, device token | Profile/Notification | Token encrypt + hash đối chiếu; revoke khi logout/đổi account |
| C — Raw document | ảnh giấy tờ, nguyên văn, vùng My Number/địa chỉ | Local transient, private transient Storage, Provider request | Không lưu lâu dài mặc định; purge khi Cancel/Expired/Logout/Delete |
| D — Derived user data | Candidate, ToDo, Payment record, User-selected invoice image | PostgreSQL/private Storage | Chỉ lưu sau thao tác xác nhận phù hợp; User ownership |
| E — Operations | request ID, status, latency, quota, error code | Application/Queue/Usage log | Không có raw image, prompt, response, PII hoặc Storage key; Usage aggregate tối đa 30 ngày |

## 6. Privacy flow đề xuất

### 6.1 Luồng chính

```text
SCR-DOC-001
  -> SCR-DOC-002: xem lại ảnh + chọn ngôn ngữ AI
  -> Privacy Review: phát hiện/che vùng nhạy cảm (PROPOSED)
  -> User xác nhận gửi
  -> AnalysisSession (Transient, tối đa 5 phút)
  -> SCR-AI-001: xem kết quả
  -> User chọn Candidate
  -> ToDo/Payment được lưu
```

### 6.2 Privacy Review trên `SCR-DOC-002` — `PROPOSED`

Không tạo màn hình navigation mới ở MVP. Thêm một khu vực/step trong màn hình xem ảnh hiện có:

1. Hiển thị ảnh theo đúng thứ tự trang.
2. Hiển thị nhãn `Privacy review required` trước nút gửi AI.
3. Đánh dấu vùng nhạy cảm mà detector hoặc User xác định: My Number, tên, địa chỉ, ngày sinh, số điện thoại/email, số tài khoản và mã bảo hiểm.
4. Cho phép User kiểm tra, che/crop thủ công hoặc bỏ qua cảnh báo theo quyết định cuối cùng của nhóm.
5. Khi còn vùng chưa xử lý, không được coi là “đã bảo vệ”; nút gửi phải hiển thị cảnh báo rõ ràng.
6. Không ghi bản ảnh đã che vào Durable Storage chỉ vì User xem Preview. Nếu gửi, chỉ dùng bản đã chọn trong Transient Session.

`TBD`: Có block hoàn toàn khi phát hiện My Number hay cho phép “Send with warning”. Đây là quyết định nghiệp vụ/privacy cần nhóm chốt sau khi biết detector có false positive/false negative như thế nào.

### 6.3 Các UI State cần bổ sung

| State | Screen | Hành vi tối thiểu |
|---|---|---|
| `PRIVACY_REVIEW_REQUIRED` | `SCR-DOC-002` | Chưa cho gửi nếu chưa đọc cảnh báo |
| `SENSITIVE_INFO_FOUND` | `SCR-DOC-002` | Hiển thị loại vùng và hướng dẫn che/crop |
| `REDACTION_PREVIEW` | `SCR-DOC-002` | Cho xem bản preview, không coi là đã lưu |
| `PRIVACY_CONFIRMED` | `SCR-DOC-002` | Gửi đúng batch đã được User xác nhận |
| `PRIVACY_BLOCKED` | `SCR-DOC-002` | Giải thích lý do và cho quay lại chỉnh ảnh |
| `TRANSIENT_EXPIRED` | `SCR-AI-001`/Modal | Không khôi phục ảnh/kết quả; quay về flow an toàn |
| `DELETE_FAILED` | `SCR-PROFILE-001`/`MOD-AUTH-001` | Không hiển thị thành công; giữ trạng thái retry/alert |

## 7. Quyền truy cập và ranh giới hệ thống

| Chủ thể | Được phép | Không được phép |
|---|---|---|
| User | Đọc/sửa/xóa dữ liệu của chính mình qua API | Truy cập ID/ảnh/Session của User khác |
| React Native | Giữ state tạm và gọi API | Kết nối DB, giữ service key, tạo public URL |
| Laravel | Kiểm ownership, xử lý transient, tạo signed URL | Trả raw secret/PII không cần thiết; ghi raw PII vào log |
| Gemini Provider | Nhận request cần thiết trong gate được duyệt | Được coi là nơi lưu trữ lâu dài của KuraLife |
| Admin/Operator | Chỉ xem aggregate/pseudonymous operation data theo quyền được duyệt | Xem raw document/PII mặc định |

Quyền Admin/Operator là `TBD`; bản này không suy ra rằng admin trong Figma được xem dữ liệu người dùng KuraLife.

## 8. Lifecycle, storage và deletion

| Dữ liệu | Lifecycle hiện hành | Ghi chú privacy |
|---|---|---|
| Camera/local review | Đến khi Review kết thúc, Cancel, App đóng hoặc Background quá 5 phút | Chi tiết secure cache/local encryption là `TBD` |
| AnalysisSession/Page/Candidate | `expires_at = created_at + 5 phút`; Cancel/Expired/Logout/Delete thì terminal + purge | Server purge không phụ thuộc app còn sống |
| Saved ToDo/Payment/Profile | Long-term theo thiết kế hiện hành | Thời hạn nghiệp vụ cụ thể `TBD`; User Delete là điểm xóa |
| InvoiceImage | Chỉ lưu khi User chọn; private bucket; signed URL 300 giây | Không lưu URL trong DB/Log/List |
| Usage event | Tối đa 30 ngày | Không chứa image/prompt/response/PII |
| Backup | Encrypted backup tối đa 7 ngày theo DATA | Cần kiểm tra backup provider và restore không đưa dữ liệu về App |

Account deletion phải revoke Session trước, xóa User-owned data và Storage object theo thứ tự kiểm chứng được, giữ metadata tối thiểu để retry nếu Storage/Worker lỗi, và không báo Success trước khi bước xử lý được ghi nhận đúng.

## 9. Log, error và notification

### 9.1 Log/Error

- Cho phép: `request_id`, resource type, internal status, error code, duration, quota date và Session ID cần thiết.
- Không cho phép: password, access token, refresh token, API key, push token, raw image, raw prompt, provider response, Storage key và PII.
- Error trả cho User phải nói cách khôi phục nhưng không echo nguyên văn giấy tờ hoặc dữ liệu nhạy cảm.

### 9.2 Notification

Nội dung push chỉ gồm tên ToDo và hạn theo quyết định hiện hành. Không đưa số tiền, nguyên văn giấy tờ, ảnh, My Number hoặc địa chỉ vào notification/lock-screen preview. App phải xử lý trường hợp push đã phát hành nhưng ToDo bị xóa bằng cách đọc lại trạng thái mới qua Owner API.

## 10. Traceability

| Control | Screen/Flow | Data/API/AI | Test hiện có hoặc cần bổ sung |
|---|---|---|---|
| SEC-PR-003 | `SCR-AI-001`, `MOD-TODO-001` | `KRL-DATA-001` transient/candidate | `TC-TODO-002/003/005/009` |
| SEC-PR-005 | Tất cả Screen có dữ liệu | API ownership, Laravel authorization | `TC-SEC-001`, `TC-SEC-003` |
| SEC-PR-006 | Dashboard invoice area | `API-IMG-002`, private bucket | `TC-SEC-003`, `TC-PAY-005/007` |
| SEC-PR-008 | Dev/School test flow | `KRL-AI-001`, `KRL-ADR-001` | `TC-SEC-002`, AI privacy gate |
| Privacy Review | `SCR-DOC-002` | AI input contract, transient image | `PROPOSED: TC-PRIV-001〜004` |
| Account deletion | `SCR-PROFILE-001`, `MOD-AUTH-001` | deletion job, Storage, backup | `TC-SEC-004`, `TC-SEC-005` |
| Notification privacy | Home/Profile/Lock screen | FCM/APNs payload | `TC-NOT-007` |

## 11. Test bổ sung đề xuất

| ID | Thao tác | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| `TC-PRIV-001` | Chụp tài liệu có/không có vùng nhạy cảm, kiểm Privacy Review | Cảnh báo đúng trạng thái; không gửi tự động | `PROPOSED` |
| `TC-PRIV-002` | Che My Number rồi gửi AI | Provider chỉ nhận bản User đã xác nhận; không lưu preview lâu dài | `PROPOSED` |
| `TC-PRIV-003` | Dùng ID của User A để đọc/sửa/xem ảnh của User B | 404/403 phù hợp; không lộ dữ liệu qua error | `PROPOSED` / bổ sung cho `TC-SEC-001` |
| `TC-PRIV-004` | Tìm raw PII, prompt, response, URL và key trong mọi log | Không có dữ liệu cấm | `PROPOSED` / bổ sung cho `TC-SEC-002` |
| `TC-PRIV-005` | Cancel, logout, app kill, hết hạn Session, Storage delete fail | Transient không đọc lại được; retry/alert không làm lộ dữ liệu | `PROPOSED` / bổ sung cho `TC-SEC-005` |
| `TC-PRIV-006` | Nhận notification khi ToDo có amount/ảnh/địa chỉ | Payload không chứa trường nhạy cảm | `PROPOSED` / bổ sung cho `TC-NOT-007` |
| `TC-PRIV-007` | Admin/Operator mở raw document bằng quyền mặc định | Bị từ chối hoặc chỉ thấy aggregate/pseudonymous data | `TBD` |

## 12. Các điểm cần nhóm chốt

| No. | Quyết định | Tác động nếu chưa chốt |
|---:|---|---|
| 1 | Block My Number hoàn toàn hay cho phép Send with warning? | Ảnh hưởng Privacy Review, UX và AI flow |
| 2 | Detector chạy on-device, Backend hay chỉ manual mask? | Ảnh hưởng PII exposure, latency và F04/E1 |
| 3 | Nội dung Privacy Notice/Consent và thời điểm đồng ý? | Ảnh hưởng `SCR-AUTH-001` và AI first-use |
| 4 | Admin có cần support raw document không? | Ảnh hưởng role, audit log và incident process |
| 5 | Retention chính thức của ToDo, Payment, Invoice image và backup? | Ảnh hưởng DATA/TD, deletion và restore |

## 13. Checklist

- [ ] PII classification được map tới nơi lưu và nơi truyền.
- [ ] Privacy Review không bị hiểu là security boundary duy nhất.
- [ ] Không có Mobile DB credential, service key hoặc Gemini key.
- [ ] Owner check áp dụng cho mọi Resource và Image ID.
- [ ] Transient Session có expiry/purge server-side.
- [ ] Public URL, raw prompt, raw response và PII không vào log.
- [ ] Notification không chứa amount, raw document, image, My Number hoặc address.
- [ ] Account deletion có revoke, object deletion, retry và backup policy.
- [ ] Test evidence không chứa password, token, raw image hoặc PII thật.
- [ ] Các `PROPOSED`/`TBD` được nhóm duyệt trước khi code production.

## 14. Lịch sử sửa đổi

| Version | Date | Nội dung |
|---|---|---|
| 0.1 | 2026/11/06 | Bản thảo đầu tiên, gom privacy hiện hành và đề xuất Privacy Review dựa trên ý tưởng tham khảo từ Yomeru; giữ các quyết định chưa chốt ở `PROPOSED`/`TBD`. |
